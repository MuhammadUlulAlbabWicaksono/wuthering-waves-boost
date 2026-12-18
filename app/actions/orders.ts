'use server';

import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';
import prisma from '@/lib/prisma';
import { getAdminSession } from '@/lib/auth';
import { isOrderStatus, type OrderStatus } from '@/lib/pricing';
import { extractServiceItemsFromOrder, type TrackedServiceItem } from '@/lib/order-summary';
import { checkRateLimit, getClientIpFromHeaders } from '@/lib/rate-limit';
import { UUID_REGEX } from '@/lib/validators';

export interface TrackedOrderDTO {
  id: string;
  status: string;
  progress: number;
  totalAmount: number;
  paymentMethod: string;
  gameServer: string;
  createdAtIso: string;
  updatedAtIso: string;
  serviceItems: TrackedServiceItem[];
}

export type TrackOrderResult =
  | { success: true; order: TrackedOrderDTO }
  | { success: false; message: string };

/**
 * Server Action publik untuk halaman /lacak-pesanan.
 * Hanya menerima UUID valid dan mengembalikan DTO aman (tanpa email, nomor WA, maupun token pembayaran).
 */
export async function trackOrderById(rawInput: string): Promise<TrackOrderResult> {
  const ip = getClientIpFromHeaders(await headers());
  const rl = await checkRateLimit(`track:${ip}`, { limit: 20, windowMs: 60_000 });
  if (!rl.allowed) {
    return {
      success: false,
      message: 'Terlalu banyak permintaan pelacakan. Coba lagi sebentar.',
    };
  }

  const cleaned = String(rawInput ?? '').trim();
  if (!UUID_REGEX.test(cleaned)) {
    return {
      success: false,
      message: 'Format No Invoice tidak valid. Salin No Invoice lengkap (format UUID) dari halaman Invoice Anda.',
    };
  }

  const order = await prisma.order.findUnique({
    where: { id: cleaned },
    include: {
      items: {
        include: {
          quest: { select: { name: true, region: true } },
        },
      },
    },
  });

  if (!order) {
    return {
      success: false,
      message: 'Pesanan tidak ditemukan. Pastikan No Invoice yang Anda masukkan sudah benar.',
    };
  }

  const normalizedProgress =
    order.status === 'COMPLETED'
      ? 100
      : order.status === 'PENDING' || order.status === 'EXPIRED' || order.status === 'FAILED'
        ? 0
        : Math.min(100, Math.max(0, order.progress));

  return {
    success: true,
    order: {
      id: order.id,
      status: order.status,
      progress: normalizedProgress,
      totalAmount: order.totalAmount,
      paymentMethod: order.paymentMethod,
      gameServer: order.gameServer,
      createdAtIso: order.createdAt.toISOString(),
      updatedAtIso: order.updatedAt.toISOString(),
      serviceItems: extractServiceItemsFromOrder(order.metadata, order.items),
    },
  };
}

export type AdminUpdateResult =
  | { success: true }
  | { success: false; message: string };

/**
 * Server Action khusus Admin untuk mengubah status dan persentase progres pengerjaan pesanan.
 * Dilindungi di sisi server dengan verifikasi sesi Google NextAuth + whitelist ADMIN_EMAILS.
 */
export async function updateOrderStatusAdmin(payload: {
  orderId: string;
  status: string;
  progress: number;
}): Promise<AdminUpdateResult> {
  const admin = await getAdminSession();
  if (!admin) {
    return { success: false, message: 'Akses ditolak. Sesi admin tidak valid.' };
  }

  const orderId = String(payload.orderId ?? '').trim();
  if (!UUID_REGEX.test(orderId)) {
    return { success: false, message: 'ID pesanan tidak valid.' };
  }

  if (!isOrderStatus(payload.status)) {
    return { success: false, message: 'Status pesanan tidak dikenal.' };
  }

  const nextStatus: OrderStatus = payload.status;
  const rawProgress = Number(payload.progress);
  let nextProgress = Number.isFinite(rawProgress) ? Math.min(100, Math.max(0, Math.round(rawProgress))) : 0;

  if (nextStatus === 'COMPLETED') {
    nextProgress = 100;
  } else if (nextStatus === 'PENDING' || nextStatus === 'EXPIRED' || nextStatus === 'FAILED') {
    nextProgress = 0;
  }

  const existing = await prisma.order.findUnique({
    where: { id: orderId },
    select: { id: true, completedAt: true },
  });
  if (!existing) {
    return { success: false, message: 'Pesanan tidak ditemukan.' };
  }

  try {
    await prisma.order.update({
      where: { id: orderId },
      data: {
        status: nextStatus,
        progress: nextProgress,
        ...(nextStatus === 'COMPLETED' && !existing.completedAt ? { completedAt: new Date() } : {}),
      },
    });
  } catch (err) {
    console.error('[orders] updateOrderStatusAdmin error:', err);
    return { success: false, message: 'Gagal memperbarui status pesanan.' };
  }

  revalidatePath('/');
  revalidatePath('/dashboard');
  revalidatePath('/pesanan-saya');
  revalidatePath('/admin/orders');
  revalidatePath('/admin/analytics');
  revalidatePath(`/invoice/${orderId}`);

  return { success: true };
}

/**
 * Server Action khusus Admin untuk menugaskan atau melepas Booster pada sebuah pesanan.
 */
export async function assignBoosterAdmin(payload: {
  orderId: string;
  boosterId: string | null;
}): Promise<AdminUpdateResult> {
  const admin = await getAdminSession();
  if (!admin) {
    return { success: false, message: 'Akses ditolak. Sesi admin tidak valid.' };
  }

  const orderId = String(payload.orderId ?? '').trim();
  if (!UUID_REGEX.test(orderId)) {
    return { success: false, message: 'ID pesanan tidak valid.' };
  }

  const boosterId = payload.boosterId ? String(payload.boosterId).trim() : null;
  if (boosterId) {
    if (!UUID_REGEX.test(boosterId)) {
      return { success: false, message: 'ID booster tidak valid.' };
    }
    const booster = await prisma.booster.findUnique({ where: { id: boosterId }, select: { id: true } });
    if (!booster) {
      return { success: false, message: 'Booster tidak ditemukan.' };
    }
  }

  try {
    await prisma.order.update({
      where: { id: orderId },
      data: { assignedBoosterId: boosterId },
    });
  } catch (err) {
    console.error('[orders] assignBoosterAdmin error:', err);
    return { success: false, message: 'Pesanan tidak ditemukan atau gagal menugaskan booster.' };
  }

  revalidatePath('/admin/orders');
  revalidatePath('/admin/analytics');
  return { success: true };
}

/**
 * Server Action khusus Admin untuk menambah atau memperbarui profil Booster.
 */
export async function upsertBoosterAdmin(payload: {
  id?: string;
  name: string;
  discordTag?: string;
  whatsapp?: string;
  specialty?: string;
  isActive?: boolean;
}): Promise<AdminUpdateResult> {
  const admin = await getAdminSession();
  if (!admin) {
    return { success: false, message: 'Akses ditolak. Sesi admin tidak valid.' };
  }

  const name = String(payload.name ?? '').trim().slice(0, 80);
  if (name.length < 2) {
    return { success: false, message: 'Nama booster minimal 2 karakter.' };
  }

  const data = {
    name,
    discordTag: payload.discordTag?.trim().slice(0, 80) || null,
    whatsapp: payload.whatsapp?.trim().slice(0, 30) || null,
    specialty: payload.specialty?.trim().slice(0, 120) || null,
    isActive: payload.isActive !== false,
  };

  if (payload.id) {
    const cleanBoosterId = String(payload.id).trim();
    if (!UUID_REGEX.test(cleanBoosterId)) {
      return { success: false, message: 'ID booster tidak valid.' };
    }
    try {
      await prisma.booster.update({ where: { id: cleanBoosterId }, data });
    } catch (err) {
      console.error('[orders] upsertBoosterAdmin update error:', err);
      return { success: false, message: 'Booster tidak ditemukan atau gagal diperbarui.' };
    }
  } else {
    await prisma.booster.create({ data });
  }

  revalidatePath('/admin/orders');
  revalidatePath('/admin/analytics');
  return { success: true };
}
