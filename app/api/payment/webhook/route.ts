import { NextResponse } from 'next/server';
import crypto from 'node:crypto';
import prisma from '@/lib/prisma';
import { notifyOrderPaidToDiscord } from '@/lib/discord';
import { sendOrderPaidEmail } from '@/lib/email';
import { checkRateLimit, getClientIpFromHeaders } from '@/lib/rate-limit';

function verifyMidtransSignature(expectedHex: string, providedHex: unknown): boolean {
  if (
    typeof providedHex !== 'string' ||
    !/^[0-9a-f]{128}$/i.test(providedHex) ||
    !/^[0-9a-f]{128}$/i.test(expectedHex)
  ) {
    return false;
  }
  const a = Buffer.from(expectedHex.toLowerCase(), 'hex');
  const b = Buffer.from(providedHex.toLowerCase(), 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function POST(req: Request) {
  const ip = getClientIpFromHeaders(req.headers);

  try {
    const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim();
    if (!serverKey) {
      console.error('Webhook aborted: MIDTRANS_SERVER_KEY is not configured');
      return NextResponse.json({ success: false, message: 'Server configuration error' }, { status: 500 });
    }

    let body: Record<string, unknown>;
    try {
      const parsed: unknown = await req.json();
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('Non-object JSON payload');
      }
      body = parsed as Record<string, unknown>;
    } catch {
      const rl = await checkRateLimit(`webhook-bad:${ip}`, { limit: 15, windowMs: 60_000 });
      console.warn('Malformed webhook JSON from IP:', ip);
      if (!rl.allowed) {
        return NextResponse.json({ success: false, message: 'Too many invalid requests' }, { status: 429 });
      }
      return NextResponse.json({ success: false, message: 'Invalid JSON payload' }, { status: 400 });
    }

    const {
      order_id,
      status_code,
      gross_amount,
      signature_key,
      transaction_status,
      fraud_status,
    } = body;

    if (!order_id || !signature_key) {
      const rl = await checkRateLimit(`webhook-bad:${ip}`, { limit: 15, windowMs: 60_000 });
      console.warn('Webhook missing required fields from IP:', ip);
      if (!rl.allowed) {
        return NextResponse.json({ success: false, message: 'Too many invalid requests' }, { status: 429 });
      }
      return NextResponse.json({ success: false, message: 'Missing required fields' }, { status: 400 });
    }

    console.info('Midtrans webhook notification:', {
      order_id: String(order_id),
      status_code: String(status_code ?? ''),
      transaction_status: String(transaction_status ?? ''),
    });

    // Validasi signature (SHA512 constant-time) TERLEBIH DAHULU — notifikasi Midtrans sah tidak pernah diblokir 429
    const expectedHash = crypto
      .createHash('sha512')
      .update(String(order_id) + String(status_code ?? '') + String(gross_amount ?? '') + serverKey)
      .digest('hex');

    if (!verifyMidtransSignature(expectedHash, signature_key)) {
      const rl = await checkRateLimit(`webhook-bad:${ip}`, { limit: 15, windowMs: 60_000 });
      console.error('Invalid webhook signature:', { ip, order_id: String(order_id) });
      if (!rl.allowed) {
        return NextResponse.json({ success: false, message: 'Too many invalid requests' }, { status: 429 });
      }
      return NextResponse.json({ success: false, message: 'Invalid signature' }, { status: 400 });
    }

    // Ambil order dari database SEBELUM mengubah status apa pun
    const order = await prisma.order.findUnique({
      where: { id: String(order_id) },
      select: { id: true, status: true, totalAmount: true, promoCodeId: true },
    });

    if (!order) {
      console.error('Webhook for unknown order:', order_id);
      return NextResponse.json({ success: false, message: 'Order not found' }, { status: 404 });
    }

    // Validasi nominal: gross_amount dari Midtrans (mis. "75000.00") harus sama dengan total di DB
    if (Math.round(Number(gross_amount)) !== order.totalAmount) {
      console.error('Webhook amount mismatch:', { order_id, gross_amount, expected: order.totalAmount });
      return NextResponse.json({ success: false, message: 'Amount mismatch' }, { status: 400 });
    }

    // Tentukan status Prisma berdasarkan transaction_status dari Midtrans
    let orderStatus = 'PENDING';
    const txStatus = String(transaction_status ?? '');
    const fraud = typeof fraud_status === 'string' ? fraud_status : '';

    if (txStatus === 'settlement' || (txStatus === 'capture' && (!fraud || fraud === 'accept'))) {
      orderStatus = 'PAID';
    } else if (['expire', 'cancel', 'deny'].includes(txStatus)) {
      orderStatus = 'EXPIRED';
    }

    // Idempotency: jangan pernah mundurkan order yang sudah dibayar / sedang dikerjakan / selesai
    const isFinalized = ['PAID', 'PROCESSING', 'COMPLETED'].includes(order.status);
    if (isFinalized && (orderStatus === 'EXPIRED' || orderStatus === 'PAID')) {
      return NextResponse.json({ success: true, message: 'Order already finalized, ignored' }, { status: 200 });
    }

    let transitionedToPaid = false;

    if (orderStatus === 'PAID') {
      // Atomic compare-and-swap: cegah notifikasi Discord/Resend ganda bila 2 webhook masuk bersamaan
      const updated = await prisma.order.updateMany({
        where: { id: order.id, status: { notIn: ['PAID', 'PROCESSING', 'COMPLETED'] } },
        data: { status: 'PAID' },
      });
      transitionedToPaid = updated.count === 1;
    } else if (orderStatus === 'EXPIRED' && order.status === 'PENDING') {
      if (order.promoCodeId) {
        // Lepaskan kuota promo secara atomik ketika tagihan PENDING kedaluwarsa sebelum dibayar
        await prisma.$transaction(async (tx) => {
          const updated = await tx.order.updateMany({
            where: { id: order.id, status: 'PENDING' },
            data: { status: 'EXPIRED' },
          });
          if (updated.count === 1 && order.promoCodeId) {
            await tx.promoCode.updateMany({
              where: { id: order.promoCodeId, usedCount: { gt: 0 } },
              data: { usedCount: { decrement: 1 } },
            });
          }
        });
      } else {
        await prisma.order.updateMany({
          where: { id: order.id, status: 'PENDING' },
          data: { status: 'EXPIRED' },
        });
      }
    }

    if (transitionedToPaid) {
      const fullOrder = await prisma.order.findUnique({
        where: { id: order.id },
        include: {
          items: {
            include: { quest: { select: { name: true, region: true } } },
          },
        },
      });
      if (fullOrder) {
        // Non-blocking: kegagalan Discord atau Resend email tidak pernah membatalkan HTTP 200 ke Midtrans
        await Promise.allSettled([
          notifyOrderPaidToDiscord(fullOrder),
          sendOrderPaidEmail(fullOrder),
        ]);
      }
    }

    return NextResponse.json({ success: true, message: 'Webhook processed' }, { status: 200 });
  } catch (error) {
    console.error('Webhook error:', error);
    return NextResponse.json({ success: false, message: 'Internal Server Error' }, { status: 500 });
  }
}
