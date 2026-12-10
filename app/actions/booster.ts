'use server';

import { revalidatePath } from 'next/cache';
import prisma from '@/lib/prisma';
import { getBoosterSession } from '@/lib/auth';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ALLOWED_BOOSTER_STATUSES = new Set(['PROCESSING', 'COMPLETED']);
const ALLOWED_CURRENT_STATUSES = new Set(['PAID', 'PROCESSING', 'COMPLETED']);

export type BoosterActionResult =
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
 * Server Action khusus Booster untuk memperbarui progres (`0-100%`), status (`PROCESSING` | `COMPLETED`),
 * dan bukti penyelesaian HTTPS (`proofImageUrl`) HANYA pada pesanan yang ditugaskan kepadanya.
 */
export async function updateAssignedOrderByBooster(payload: {
  orderId: string;
  status: string;
  progress: number;
  proofImageUrl?: string | null;
}): Promise<BoosterActionResult> {
  const session = await getBoosterSession();
  if (!session) {
    return {
      success: false,
      message: 'Akses ditolak. Akun Anda tidak memiliki sesi Booster aktif.',
    };
  }

  const orderId = String(payload.orderId ?? '').trim();
  if (!UUID_REGEX.test(orderId)) {
    return { success: false, message: 'ID pesanan tidak valid.' };
  }

  const nextStatus = String(payload.status ?? '').trim().toUpperCase();
  if (!ALLOWED_BOOSTER_STATUSES.has(nextStatus)) {
    return {
      success: false,
      message: 'Booster hanya dapat mengubah status pesanan ke PROCESSING atau COMPLETED.',
    };
  }

  const trimmedProof = payload.proofImageUrl ? String(payload.proofImageUrl).trim() : '';
  if (trimmedProof && (trimmedProof.length > 500 || !isValidHttpsProofUrl(trimmedProof))) {
    return {
      success: false,
      message: 'URL bukti pengerjaan harus menggunakan protokol https:// yang valid (maks. 500 karakter).',
    };
  }

  const existing = await prisma.order.findUnique({
    where: { id: orderId },
    select: {
      id: true,
      status: true,
      assignedBoosterId: true,
      completedAt: true,
    },
  });

  // Anti-IDOR ketat antar-booster: tolak jika pesanan bukan milik booster yang sedang login
  if (!existing || existing.assignedBoosterId !== session.booster.id) {
    return {
      success: false,
      message: 'Pesanan tidak ditemukan atau tidak ditugaskan kepada akun Booster Anda.',
    };
  }

  if (!ALLOWED_CURRENT_STATUSES.has(existing.status)) {
    return {
      success: false,
      message: 'Pesanan belum berstatus PAID sehingga belum dapat dikerjakan.',
    };
  }

  const rawProgress = Number(payload.progress);
  const clamped = Number.isFinite(rawProgress) ? Math.min(100, Math.max(0, Math.round(rawProgress))) : 0;
  const nextProgress = nextStatus === 'COMPLETED' ? 100 : Math.min(99, clamped);

  try {
    await prisma.order.update({
      where: { id: orderId },
      data: {
        status: nextStatus,
        progress: nextProgress,
        proofImageUrl: trimmedProof || null,
        ...(nextStatus === 'COMPLETED' && !existing.completedAt ? { completedAt: new Date() } : {}),
      },
    });
  } catch (err) {
    console.error('[booster] updateAssignedOrderByBooster error:', err);
    return { success: false, message: 'Gagal menyimpan pembaruan progres pesanan.' };
  }

  revalidatePath('/');
  revalidatePath('/dashboard');
  revalidatePath('/pesanan-saya');
  revalidatePath('/booster');
  revalidatePath('/admin/orders');
  revalidatePath('/admin/analytics');
  revalidatePath(`/invoice/${orderId}`);

  return {
    success: true,
    message:
      nextStatus === 'COMPLETED'
        ? 'Pesanan ditandai SELESAI (100%).'
        : `Progres pesanan diperbarui ke ${nextProgress}%.`,
  };
}
