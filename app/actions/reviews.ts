'use server';

import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';
import prisma from '@/lib/prisma';
import { getAdminSession, getAuthenticatedUser } from '@/lib/auth';
import { checkRateLimit, getClientIpFromHeaders } from '@/lib/rate-limit';
import { verifyReviewToken } from '@/lib/review-token';
import { UUID_REGEX, isValidHttpsProofUrl } from '@/lib/validators';

export type ReviewActionResult =
  | { success: true; message?: string }
  | { success: false; message: string };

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
      message: 'URL bukti pengerjaan harus menggunakan https:// dari host gambar tepercaya (Imgur, Discord CDN, Cloudinary, atau Vercel Blob).',
    };
  }

  const existing = await prisma.order.findUnique({ where: { id: orderId }, select: { id: true } });
  if (!existing) {
    return { success: false, message: 'Pesanan tidak ditemukan.' };
  }

  try {
    await prisma.order.update({
      where: { id: orderId },
      data: { proofImageUrl: trimmedUrl || null },
    });
  } catch (err) {
    console.error('[reviews] updateOrderProofAdmin error:', err);
    return { success: false, message: 'Gagal menyimpan URL bukti pengerjaan.' };
  }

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
  const ip = getClientIpFromHeaders(await headers());
  const rl = await checkRateLimit(`review:${ip}`, { limit: 10, windowMs: 60_000 });
  if (!rl.allowed) {
    return {
      success: false,
      message: 'Terlalu banyak percobaan pengiriman ulasan. Silakan coba lagi sebentar.',
    };
  }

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

  // Atomic compare-and-swap: cegah race condition (TOCTOU) penulisan ulasan ganda secara bersamaan
  const updated = await prisma.order.updateMany({
    where: { id: order.id, status: 'COMPLETED', rating: null },
    data: {
      rating,
      reviewText: cleanText || null,
    },
  });

  if (updated.count !== 1) {
    return { success: false, message: 'Ulasan untuk pesanan ini sudah pernah dikirim sebelumnya.' };
  }

  revalidatePath('/');
  revalidatePath('/dashboard');
  revalidatePath(`/invoice/${order.id}`);
  revalidatePath('/pesanan-saya');

  return { success: true, message: 'Terima kasih! Ulasan Anda telah tersimpan.' };
}
