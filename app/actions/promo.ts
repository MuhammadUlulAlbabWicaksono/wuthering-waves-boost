'use server';

import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';
import prisma from '@/lib/prisma';
import { getAdminSession } from '@/lib/auth';
import { calculatePromoDiscount, MIN_PAYABLE_AMOUNT } from '@/lib/pricing';
import { checkRateLimit, getClientIpFromHeaders } from '@/lib/rate-limit';
import { UUID_REGEX } from '@/lib/validators';

export type PromoPreviewResult =
  | {
      success: true;
      code: string;
      description: string | null;
      discountType: string;
      discountValue: number;
      discountAmount: number;
      finalTotal: number;
    }
  | { success: false; message: string };

export type PromoAdminActionResult =
  | { success: true; message?: string }
  | { success: false; message: string };

/**
 * Validasi kode promo read-only untuk preview di UI checkout.
 * Tidak mengubah `usedCount`; validasi final & penguncian kuota dilakukan secara atomik di `processCheckout`.
 */
export async function validatePromoCodePreview(
  rawCode: string,
  subtotalInput: number,
): Promise<PromoPreviewResult> {
  const ip = getClientIpFromHeaders(await headers());
  const rl = await checkRateLimit(`promo-preview:${ip}`, { limit: 20, windowMs: 60_000 });
  if (!rl.allowed) {
    return {
      success: false,
      message: 'Terlalu banyak percobaan cek promo. Silakan tunggu sebentar.',
    };
  }

  const code = String(rawCode ?? '').trim().toUpperCase();
  const subtotal = Math.round(Number(subtotalInput));

  if (!code || code.length > 40) {
    return { success: false, message: 'Masukkan kode promo yang valid.' };
  }
  if (!Number.isFinite(subtotal) || subtotal <= 0) {
    return { success: false, message: 'Pilih layanan terlebih dahulu sebelum menerapkan kode promo.' };
  }

  const promo = await prisma.promoCode.findUnique({
    where: { code },
  });

  if (!promo || !promo.isActive) {
    return { success: false, message: 'Kode promo tidak ditemukan atau sudah tidak aktif.' };
  }

  const now = new Date();
  if (promo.validFrom > now) {
    return { success: false, message: 'Kode promo belum berlaku.' };
  }
  if (promo.validUntil && promo.validUntil < now) {
    return { success: false, message: 'Kode promo sudah kedaluwarsa.' };
  }
  if (promo.maxUses !== null && promo.usedCount >= promo.maxUses) {
    return { success: false, message: 'Kuota penggunaan kode promo ini sudah habis.' };
  }
  if (subtotal < promo.minOrderAmount) {
    const minStr = new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(promo.minOrderAmount);
    return {
      success: false,
      message: `Minimal transaksi untuk kode ini adalah ${minStr}.`,
    };
  }

  const discountAmount = calculatePromoDiscount(subtotal, promo);
  if (discountAmount <= 0) {
    return {
      success: false,
      message: `Total belanja terlalu kecil untuk dipotong (minimal pembayaran Rp ${MIN_PAYABLE_AMOUNT.toLocaleString('id-ID')}).`,
    };
  }

  const finalTotal = Math.max(MIN_PAYABLE_AMOUNT, subtotal - discountAmount);
  return {
    success: true,
    code: promo.code,
    description: promo.description,
    discountType: promo.discountType,
    discountValue: promo.discountValue,
    discountAmount,
    finalTotal,
  };
}

export interface UpsertPromoPayload {
  id?: string;
  code: string;
  description?: string;
  discountType: 'PERCENT' | 'FIXED';
  discountValue: number;
  maxDiscount?: number | null;
  minOrderAmount?: number;
  maxUses?: number | null;
  validUntil?: string | null;
  isActive?: boolean;
}

export async function upsertPromoCodeAdmin(
  payload: UpsertPromoPayload,
): Promise<PromoAdminActionResult> {
  const admin = await getAdminSession();
  if (!admin) {
    return { success: false, message: 'Akses ditolak. Sesi admin tidak valid.' };
  }

  const code = String(payload.code ?? '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '');
  if (!/^[A-Z0-9_-]{3,32}$/.test(code)) {
    return {
      success: false,
      message: 'Kode promo harus 3–32 karakter (huruf kapital, angka, tanda hubung/underscore).',
    };
  }

  const discountType = payload.discountType === 'FIXED' ? 'FIXED' : 'PERCENT';
  const discountValue = Math.trunc(Number(payload.discountValue));
  if (!Number.isFinite(discountValue) || discountValue <= 0) {
    return { success: false, message: 'Nilai diskon harus lebih besar dari 0.' };
  }
  if (discountType === 'PERCENT' && discountValue > 100) {
    return { success: false, message: 'Diskon persentase maksimal 100%.' };
  }

  const maxDiscountRaw =
    payload.maxDiscount !== null && payload.maxDiscount !== undefined && String(payload.maxDiscount) !== ''
      ? Math.trunc(Number(payload.maxDiscount))
      : null;
  const maxDiscount = maxDiscountRaw !== null && Number.isFinite(maxDiscountRaw) && maxDiscountRaw > 0 ? maxDiscountRaw : null;

  const minOrderRaw = Math.trunc(Number(payload.minOrderAmount ?? 0));
  const minOrderAmount = Number.isFinite(minOrderRaw) && minOrderRaw > 0 ? minOrderRaw : 0;

  const maxUsesRaw =
    payload.maxUses !== null && payload.maxUses !== undefined && String(payload.maxUses) !== ''
      ? Math.trunc(Number(payload.maxUses))
      : null;
  const maxUses = maxUsesRaw !== null && Number.isFinite(maxUsesRaw) && maxUsesRaw > 0 ? maxUsesRaw : null;

  let validUntil: Date | null = null;
  if (payload.validUntil && String(payload.validUntil).trim() !== '') {
    const parsedDate = new Date(payload.validUntil);
    if (Number.isNaN(parsedDate.getTime())) {
      return { success: false, message: 'Format tanggal batas berlaku tidak valid.' };
    }
    validUntil = parsedDate;
  }

  const description = payload.description?.trim() ? payload.description.trim().slice(0, 200) : null;
  const isActive = payload.isActive !== false;

  try {
    if (payload.id) {
      const cleanPromoId = String(payload.id).trim();
      if (!UUID_REGEX.test(cleanPromoId)) {
        return { success: false, message: 'ID promo tidak valid.' };
      }
      await prisma.promoCode.update({
        where: { id: cleanPromoId },
        data: {
          code,
          description,
          discountType,
          discountValue,
          maxDiscount,
          minOrderAmount,
          maxUses,
          validUntil,
          isActive,
        },
      });
    } else {
      await prisma.promoCode.create({
        data: {
          code,
          description,
          discountType,
          discountValue,
          maxDiscount,
          minOrderAmount,
          maxUses,
          validUntil,
          isActive,
        },
      });
    }
  } catch (err) {
    console.error('[promo] upsert error:', err);
    return { success: false, message: 'Gagal menyimpan promo (pastikan kode belum digunakan).' };
  }

  revalidatePath('/admin/promos');
  return { success: true, message: `Kode promo ${code} berhasil disimpan.` };
}

export async function togglePromoCodeAdmin(
  promoId: string,
  nextActive: boolean,
): Promise<PromoAdminActionResult> {
  const admin = await getAdminSession();
  if (!admin) {
    return { success: false, message: 'Akses ditolak. Sesi admin tidak valid.' };
  }

  const cleanId = String(promoId ?? '').trim();
  if (!UUID_REGEX.test(cleanId)) {
    return { success: false, message: 'ID promo tidak valid.' };
  }

  try {
    await prisma.promoCode.update({
      where: { id: cleanId },
      data: { isActive: nextActive },
    });
  } catch (err) {
    console.error('[promo] toggle error:', err);
    return { success: false, message: 'Kode promo tidak ditemukan atau gagal diperbarui.' };
  }

  revalidatePath('/admin/promos');
  return { success: true };
}

export async function deletePromoCodeAdmin(promoId: string): Promise<PromoAdminActionResult> {
  const admin = await getAdminSession();
  if (!admin) {
    return { success: false, message: 'Akses ditolak. Sesi admin tidak valid.' };
  }

  const cleanId = String(promoId ?? '').trim();
  if (!UUID_REGEX.test(cleanId)) {
    return { success: false, message: 'ID promo tidak valid.' };
  }

  const linkedOrders = await prisma.order.count({ where: { promoCodeId: cleanId } });
  if (linkedOrders > 0) {
    return {
      success: false,
      message: `Promo sudah dipakai pada ${linkedOrders} pesanan sehingga tidak bisa dihapus. Nonaktifkan saja.`,
    };
  }

  try {
    await prisma.promoCode.delete({ where: { id: cleanId } });
  } catch (err) {
    console.error('[promo] delete error:', err);
    return { success: false, message: 'Kode promo tidak ditemukan atau gagal dihapus.' };
  }

  revalidatePath('/admin/promos');
  return { success: true, message: 'Kode promo berhasil dihapus.' };
}
