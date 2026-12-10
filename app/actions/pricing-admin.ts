'use server';

import { revalidatePath } from 'next/cache';
import prisma from '@/lib/prisma';
import { getAdminSession } from '@/lib/auth';
import { DEFAULT_SERVICE_PRICE_DEFINITIONS } from '@/lib/pricing';

export type PricingAdminResult =
  | { success: true; message?: string }
  | { success: false; message: string };

const DEF_MAP = new Map(DEFAULT_SERVICE_PRICE_DEFINITIONS.map((d) => [d.key, d]));

/**
 * Mengubah atau mereset (null) `Quest.priceOverride` untuk 1 quest.
 */
export async function updateQuestPriceOverrideAdmin(payload: {
  questId: string;
  priceOverride: number | null;
}): Promise<PricingAdminResult> {
  const admin = await getAdminSession();
  if (!admin) {
    return { success: false, message: 'Akses ditolak. Sesi admin tidak valid.' };
  }

  const questId = String(payload.questId ?? '').trim();
  if (!questId) {
    return { success: false, message: 'ID quest tidak valid.' };
  }

  let nextOverride: number | null = null;
  if (payload.priceOverride !== null && payload.priceOverride !== undefined) {
    const val = Math.trunc(Number(payload.priceOverride));
    if (!Number.isFinite(val) || val < 0) {
      return { success: false, message: 'Harga override harus berupa bilangan bulat >= 0.' };
    }
    nextOverride = val;
  }

  const existing = await prisma.quest.findUnique({ where: { id: questId }, select: { id: true, name: true } });
  if (!existing) {
    return { success: false, message: 'Quest tidak ditemukan.' };
  }

  await prisma.quest.update({
    where: { id: questId },
    data: { priceOverride: nextOverride },
  });

  revalidatePath('/dashboard');
  revalidatePath('/admin/pricing');
  return {
    success: true,
    message: nextOverride === null ? `Override harga ${existing.name} direset.` : `Harga ${existing.name} diperbarui.`,
  };
}

/**
 * Mengubah atau mereset override harga layanan non-Quest (`ServicePriceConfig`).
 */
export async function updateServicePriceConfigAdmin(payload: {
  key: string;
  price: number | null;
}): Promise<PricingAdminResult> {
  const admin = await getAdminSession();
  if (!admin) {
    return { success: false, message: 'Akses ditolak. Sesi admin tidak valid.' };
  }

  const def = DEF_MAP.get(payload.key);
  if (!def) {
    return { success: false, message: 'Kunci konfigurasi harga tidak dikenal.' };
  }

  if (payload.price === null) {
    await prisma.servicePriceConfig.deleteMany({ where: { key: def.key } });
  } else {
    const val = Math.trunc(Number(payload.price));
    if (!Number.isFinite(val) || val < 0) {
      return { success: false, message: 'Harga harus berupa bilangan bulat >= 0.' };
    }
    await prisma.servicePriceConfig.upsert({
      where: { key: def.key },
      update: { price: val, label: def.label, category: def.category },
      create: { key: def.key, label: def.label, category: def.category, price: val },
    });
  }

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/planner');
  revalidatePath('/admin/pricing');
  return { success: true, message: `Harga "${def.label}" berhasil disimpan.` };
}
