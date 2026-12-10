'use server';

import { revalidatePath } from 'next/cache';
import prisma from '@/lib/prisma';
import { getAdminSession, getAuthenticatedUser } from '@/lib/auth';
import { verifyReviewToken } from '@/lib/review-token';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type ReviewActionResult =
  | { success: true; message?: string }
  | { success: false; message: string };

function isValidHttpsProofUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

/**
 * Server Action khusus Admin untuk menyimpan/menghapus URL bukti penyelesaian (`proofImageUrl`).
 * Hanya menerima URL https:// yang valid (tolak javascript:, data:, http://).
 */
export async function updateOrderProofAdmin(payload: {
  orderId: string;
  proofImageUrl: string | null;
}): Promise<ReviewActionResult> {
  const admin = await getAdminSession();
  if (!admin) {
    return { success: false, message: 'Akses ditolak. Sesi admin tidak valid.' };
  }

  const orderId = String(payload.orderId ?? '').trim();
  if (!UUID_REGEX.test(orderId)) {
    return { success: false, message: 'ID pesanan tidak valid.' };
  }

  const trimmedUrl = payload.proofImageUrl ? String(payload.proofImageUrl).trim() : '';
  if (trimmedUrl && (trimmedUrl.length > 500 || !isValidHttpsProofUrl(trimmedUrl))) {
    return {
      success: false,
      message: 'URL bukti pengerjaan harus menggunakan protokol https:// yang valid.',
    };
  }

  const existing = await prisma.order.findUnique({ where: { id: orderId }, select: { id: true } });
  if (!existing) {
    return { success: false, message: 'Pesanan tidak ditemukan.' };
  }

  await prisma.order.update({
    where: { id: orderId },
    data: { proofImageUrl: trimmedUrl || null },
  });

  revalidatePath('/');
  revalidatePath('/dashboard');
  revalidatePath('/admin/orders');
  revalidatePath(`/invoice/${orderId}`);

  return { success: true, message: trimmedUrl ? 'Bukti pengerjaan disimpan.' : 'Bukti pengerjaan dihapus.' };
}

/**
 * Server Action pelanggan untuk mengirim ulasan & rating 1-5 satu kali pada pesanan COMPLETED.
 * Otorisasi: hanya diizinkan jika pemilik sesi Google cocok dengan `order.userEmail`
 * ATAU membawa `reviewToken` HMAC-SHA256 valid yang diterbitkan oleh `/invoice/[id]`.
 */
export async function submitOrderReview(payload: {
  orderId: string;
  rating: number;
  reviewText?: string;
  reviewToken?: string;
}): Promise<ReviewActionResult> {
  const orderId = String(payload.orderId ?? '').trim();
  if (!UUID_REGEX.test(orderId)) {
    return { success: false, message: 'ID pesanan tidak valid.' };
  }

  const rating = Math.trunc(Number(payload.rating));
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    return { success: false, message: 'Rating harus berupa angka 1 sampai 5 bintang.' };
  }

  const cleanText = String(payload.reviewText ?? '').trim().slice(0, 500);

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { id: true, status: true, rating: true, userId: true, userEmail: true },
  });

  if (!order) {
    return { success: false, message: 'Pesanan tidak ditemukan.' };
  }
  if (order.status !== 'COMPLETED') {
    return { success: false, message: 'Ulasan hanya dapat dikirim setelah pesanan selesai (COMPLETED).' };
  }
  if (order.rating !== null) {
    return { success: false, message: 'Ulasan untuk pesanan ini sudah pernah dikirim sebelumnya.' };
  }

  const authUser = await getAuthenticatedUser();
  const authorizedBySession = Boolean(
    authUser &&
      ((order.userId && authUser.id === order.userId) ||
        (order.userEmail && authUser.email === order.userEmail.trim().toLowerCase())),
  );
  const authorizedByToken = !order.userId && verifyReviewToken(order.id, payload.reviewToken);

  if (!authorizedBySession && !authorizedByToken) {
    return { success: false, message: 'Anda tidak memiliki izin untuk menilai pesanan ini.' };
  }

  await prisma.order.update({
    where: { id: order.id },
    data: {
      rating,
      reviewText: cleanText || null,
    },
  });

  revalidatePath('/');
  revalidatePath('/dashboard');
  revalidatePath(`/invoice/${order.id}`);
  revalidatePath('/pesanan-saya');

  return { success: true, message: 'Terima kasih! Ulasan Anda telah tersimpan.' };
}
