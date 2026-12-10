'use server'

import { headers } from 'next/headers';
import prisma from '@/lib/prisma';
import type { Prisma } from '@/generated/prisma/client';
import { getAuthenticatedUser } from '@/lib/auth';
import { checkRateLimit, getClientIpFromHeaders } from '@/lib/rate-limit';
import { getServicePriceOverrides } from '@/lib/pricing-server';
import {
  MAINTENANCE_ADDONS,
  MAINTENANCE_PACKAGES,
  MIN_PAYABLE_AMOUNT,
  calculateBuildBreakdown,
  calculateEndgameBreakdown,
  calculateMaintenanceBreakdown,
  calculatePromoDiscount,
  calculateQuestOrderTotals,
  isEndgameMode,
  isGameServer,
  isPaymentMethod,
  sanitizeBuildConfig,
  sanitizeMaintenanceConfig,
  type EndgameConfig,
  type PriceOverrideMap,
} from '@/lib/pricing';
import { CHARACTERS } from '@/lib/data/characters';
import { HOLOGRAM_BOSSES } from '@/lib/data/bosses';

/** Batas wajar untuk mencegah payload raksasa dari klien. */
const MAX_QUESTS_PER_ORDER = 500;
const MAX_CART_ITEMS = 20;
const MAX_ENDGAME_TEAMS = 20;
const MAX_TEAM_SIZE = 3;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type CheckoutPayload = {
  questIds?: string[];
  /** Konfigurasi Build Karakter mentah dari klien — akan di-sanitize & dihitung ulang di server. */
  buildConfig?: unknown;
  /** Konfigurasi End-Game Planner mentah dari klien — akan divalidasi & dihitung ulang di server. */
  endgameConfig?: unknown;
  /** Konfigurasi Maintenance Akun mentah dari klien — akan di-sanitize & dihitung ulang di server. */
  maintenanceConfig?: unknown;
  /** Multi-Service Cart mentah dari klien — setiap item divalidasi & dihitung ulang di server. */
  cartItems?: unknown[];
  /** Kode promo opsional — divalidasi dan dikunci kuotanya secara atomik di server. */
  promoCode?: string;
  paymentMethod: string;
  loginMethod: string;
  gameEmail: string;
  gameServer: string;
  contactWhatsapp: string;
  customerNote?: string;
};

export type CheckoutResult =
  | { success: true; orderId: string; calculatedTotal: number }
  | { success: false; message: string; requiresAuth?: boolean };

const CHARACTER_BY_ID = new Map(CHARACTERS.map((c) => [c.id, c]));
const BOSS_BY_ID = new Map(HOLOGRAM_BOSSES.map((b) => [b.id, b]));

class PromoValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PromoValidationError';
  }
}

/** Validasi & normalisasi End-Game config dari klien. Mengembalikan null bila tidak valid. */
function sanitizeEndgameConfig(input: unknown): EndgameConfig | null {
  if (!input || typeof input !== 'object') return null;
  const raw = input as Record<string, unknown>;
  if (!isEndgameMode(raw.mode)) return null;
  if (!Array.isArray(raw.teams) || raw.teams.length > MAX_ENDGAME_TEAMS) return null;

  const teams: string[][] = [];
  for (const team of raw.teams) {
    if (!Array.isArray(team)) return null;
    const ids = Array.from(new Set(team.filter((id): id is string => typeof id === 'string')));
    if (ids.length > MAX_TEAM_SIZE) return null;
    if (ids.some((id) => !CHARACTER_BY_ID.has(id))) return null;
    teams.push(ids);
  }

  let bosses: string[] = [];
  if (raw.mode === 'Hologram') {
    if (!Array.isArray(raw.bosses)) return null;
    bosses = Array.from(new Set(raw.bosses.filter((id): id is string => typeof id === 'string')));
    if (bosses.some((id) => !BOSS_BY_ID.has(id))) return null;
  }

  return { mode: raw.mode, teams, bosses };
}

function normalizeWhatsapp(raw: unknown): string | null {
  const cleaned = String(raw ?? '').trim().replace(/[^\d+\s-]/g, '');
  const digits = cleaned.replace(/\D/g, '');
  if (digits.length < 9 || digits.length > 16) return null;
  return cleaned;
}

async function computeQuestBundleServer(questIds: string[]) {
  const selectedQuests = await prisma.quest.findMany({
    where: { id: { in: questIds } },
    include: { category: true },
  });

  if (selectedQuests.length !== questIds.length) {
    return { error: 'Terdapat quest yang tidak valid.' as const };
  }

  const categoryIds = Array.from(
    new Set(selectedQuests.map((q) => q.categoryId).filter((id): id is string => id !== null)),
  );

  const allCategoryQuests =
    categoryIds.length > 0
      ? await prisma.quest.findMany({
          where: { categoryId: { in: categoryIds } },
          include: { category: { select: { name: true } } },
        })
      : [];

  const uncategorizedSelected = selectedQuests.filter((q) => q.categoryId === null);

  // Selalu gunakan harga efektif: q.priceOverride ?? q.flatPrice
  const catalogForCalc = [
    ...allCategoryQuests.map((q) => ({
      id: q.id,
      name: q.name,
      flatPrice: q.priceOverride ?? q.flatPrice,
      categoryId: q.categoryId,
      categoryName: q.category?.name ?? null,
      isChain: q.isChain,
      seriesName: q.seriesName,
    })),
    ...uncategorizedSelected.map((q) => ({
      id: q.id,
      name: q.name,
      flatPrice: q.priceOverride ?? q.flatPrice,
      categoryId: null,
      categoryName: null,
      isChain: q.isChain,
      seriesName: q.seriesName,
    })),
  ];

  const questTotals = calculateQuestOrderTotals(questIds, catalogForCalc);
  return {
    totalAmount: questTotals.totalAmount,
    items: questTotals.items.map((it) => ({
      questId: it.questId,
      priceAtTimeOfOrder: it.priceAtTimeOfOrder,
    })),
  };
}

async function computeBuildEntryServer(buildConfig: unknown, overrides: PriceOverrideMap) {
  const config = sanitizeBuildConfig(buildConfig);
  if (!config.resonatorId) {
    return { error: 'Pilih Resonator terlebih dahulu.' as const };
  }
  const resonator = await prisma.character.findUnique({ where: { id: config.resonatorId } });
  if (!resonator) {
    return { error: 'Resonator tidak valid.' as const };
  }
  const breakdown = calculateBuildBreakdown(config, overrides);
  if (breakdown.total <= 0) {
    return { error: 'Pilih minimal satu layanan Build Karakter.' as const };
  }
  return {
    total: breakdown.total,
    metadata: {
      type: 'CHARACTER_BUILD' as const,
      config: { ...config },
      resonator: { id: resonator.id, name: resonator.name, element: resonator.element, rarity: resonator.rarity },
      breakdown: { ...breakdown },
    },
  };
}

function computeEndgameEntryServer(endgameConfig: unknown, overrides: PriceOverrideMap) {
  const config = sanitizeEndgameConfig(endgameConfig);
  if (!config) {
    return { error: 'Konfigurasi End-Game tidak valid.' as const };
  }
  if (!config.teams.some((t) => t.length > 0)) {
    return { error: 'Atur komposisi tim di Team Planner terlebih dahulu.' as const };
  }
  const breakdown = calculateEndgameBreakdown(config, overrides);
  return {
    total: breakdown.total,
    metadata: {
      type: 'ENDGAME_PLANNER' as const,
      mode: config.mode,
      teams: config.teams
        .filter((t) => t.length > 0)
        .map((t) => t.map((id) => ({ id, name: CHARACTER_BY_ID.get(id)!.name }))),
      bosses: config.bosses.map((id) => ({ id, name: BOSS_BY_ID.get(id)!.name })),
      breakdown: { ...breakdown },
    },
  };
}

function computeMaintenanceEntryServer(maintenanceConfig: unknown, overrides: PriceOverrideMap) {
  const config = sanitizeMaintenanceConfig(maintenanceConfig);
  if (!config) {
    return { error: 'Konfigurasi paket Maintenance Akun tidak valid.' as const };
  }
  const breakdown = calculateMaintenanceBreakdown(config, overrides);
  if (breakdown.total <= 0) {
    return { error: 'Pilih paket Maintenance Akun terlebih dahulu.' as const };
  }
  const pkg = MAINTENANCE_PACKAGES.find((p) => p.id === config.packageId)!;
  const addonLabels = MAINTENANCE_ADDONS.filter((a) => config.addonIds.includes(a.id)).map((a) => a.name);
  return {
    total: breakdown.total,
    metadata: {
      type: 'MAINTENANCE' as const,
      config: { ...config },
      packageLabel: pkg.name,
      addonLabels,
      breakdown: { ...breakdown },
    },
  };
}

export async function processCheckout(payload: CheckoutPayload): Promise<CheckoutResult> {
  const ip = getClientIpFromHeaders(await headers());
  const rl = await checkRateLimit(`checkout:${ip}`, { limit: 5, windowMs: 60_000 });
  if (!rl.allowed) {
    return {
      success: false,
      message: 'Terlalu banyak percobaan checkout. Silakan tunggu 1 menit lalu coba lagi.',
    };
  }

  const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim();
  if (!serverKey) {
    console.error('Checkout aborted: MIDTRANS_SERVER_KEY is missing');
    return { success: false, message: 'Konfigurasi pembayaran server belum lengkap. Hubungi admin.' };
  }

  // Wajib login akun Google aktif sebelum memesan (mitigasi order spam & perlindungan privasi invoice)
  const authUser = await getAuthenticatedUser();
  if (!authUser) {
    return {
      success: false,
      requiresAuth: true,
      message: 'Silakan masuk dengan akun Google terlebih dahulu untuk melakukan pemesanan.',
    };
  }
  const userId = authUser.id;
  const userEmail = authUser.email;

  const paymentMethod = String(payload.paymentMethod ?? '').trim();
  const loginMethod = String(payload.loginMethod ?? '').trim();
  const gameEmail = String(payload.gameEmail ?? '').trim();
  const gameServer = String(payload.gameServer ?? '').trim();
  const contactWhatsapp = normalizeWhatsapp(payload.contactWhatsapp);
  const rawNote = String(payload.customerNote ?? '').trim();
  const customerNote = rawNote ? rawNote.slice(0, 300) : null;
  const promoCodeRaw = String(payload.promoCode ?? '').trim().toUpperCase();

  if (!paymentMethod || !loginMethod || !gameEmail || !gameServer) {
    return { success: false, message: 'Mohon lengkapi data akun dan metode pembayaran terlebih dahulu.' };
  }
  if (gameEmail.length > 150 || !EMAIL_REGEX.test(gameEmail)) {
    return { success: false, message: 'Format email akun game tidak valid.' };
  }
  if (!contactWhatsapp) {
    return { success: false, message: 'Mohon masukkan Nomor WhatsApp aktif yang valid (9–16 digit).' };
  }
  if (!isGameServer(gameServer)) {
    return { success: false, message: 'Pilihan server game tidak valid.' };
  }
  if (!isPaymentMethod(paymentMethod)) {
    return { success: false, message: 'Metode pembayaran tidak valid.' };
  }
  if (loginMethod !== 'Kuro Games') {
    return { success: false, message: 'Metode login tidak didukung.' };
  }

  const serviceOverrides = await getServicePriceOverrides();

  let subtotal = 0;
  let orderItemsData: { questId: string; priceAtTimeOfOrder: number }[] = [];
  let metadata: Prisma.InputJsonValue | undefined;

  const isMultiCart = Array.isArray(payload.cartItems) && payload.cartItems.length > 0;

  if (isMultiCart) {
    const rawCart = payload.cartItems!;
    if (rawCart.length > MAX_CART_ITEMS) {
      return { success: false, message: `Maksimal ${MAX_CART_ITEMS} layanan dalam satu keranjang.` };
    }

    const collectedQuestIds = new Set<string>();
    const nonQuestEntries: Prisma.InputJsonValue[] = [];

    for (const rawEntry of rawCart) {
      if (!rawEntry || typeof rawEntry !== 'object' || Array.isArray(rawEntry)) {
        return { success: false, message: 'Item keranjang tidak valid.' };
      }
      const entry = rawEntry as Record<string, unknown>;
      const kind = entry.kind;

      if (kind === 'QUEST_BUNDLE') {
        const ids = Array.isArray(entry.questIds)
          ? entry.questIds.filter((id): id is string => typeof id === 'string' && id.trim() !== '')
          : [];
        if (ids.length === 0) {
          return { success: false, message: 'Item paket quest di keranjang kosong.' };
        }
        for (const id of ids) collectedQuestIds.add(id);
      } else if (kind === 'CHARACTER_BUILD') {
        const res = await computeBuildEntryServer(entry.buildConfig, serviceOverrides);
        if ('error' in res && res.error) return { success: false, message: res.error };
        subtotal += res.total!;
        nonQuestEntries.push(res.metadata as unknown as Prisma.InputJsonValue);
      } else if (kind === 'ENDGAME_PLANNER') {
        const res = computeEndgameEntryServer(entry.endgameConfig, serviceOverrides);
        if ('error' in res && res.error) return { success: false, message: res.error };
        subtotal += res.total!;
        nonQuestEntries.push(res.metadata as unknown as Prisma.InputJsonValue);
      } else if (kind === 'MAINTENANCE') {
        const res = computeMaintenanceEntryServer(entry.maintenanceConfig, serviceOverrides);
        if ('error' in res && res.error) return { success: false, message: res.error };
        subtotal += res.total!;
        nonQuestEntries.push(res.metadata as unknown as Prisma.InputJsonValue);
      } else {
        return { success: false, message: 'Jenis layanan di keranjang tidak dikenal.' };
      }
    }

    if (collectedQuestIds.size > MAX_QUESTS_PER_ORDER) {
      return { success: false, message: 'Total quest di keranjang melebihi batas per pesanan.' };
    }

    let questSubtotal = 0;
    if (collectedQuestIds.size > 0) {
      const qRes = await computeQuestBundleServer(Array.from(collectedQuestIds));
      if ('error' in qRes && qRes.error) return { success: false, message: qRes.error };
      questSubtotal = qRes.totalAmount!;
      orderItemsData = qRes.items!;
      subtotal += questSubtotal;
    }

    metadata = {
      type: 'MULTI_SERVICE_CART',
      items: nonQuestEntries,
      questSubtotal,
    };
  } else {
    // ─── Kompatibilitas Mundur: Single-Service Checkout ───
    const { buildConfig, endgameConfig, maintenanceConfig } = payload;
    const questIds = Array.isArray(payload.questIds)
      ? Array.from(new Set(payload.questIds.filter((id): id is string => typeof id === 'string' && id.trim() !== '')))
      : [];

    const hasBuild = buildConfig !== undefined && buildConfig !== null;
    const hasEndgame = endgameConfig !== undefined && endgameConfig !== null;
    const hasMaintenance = maintenanceConfig !== undefined && maintenanceConfig !== null;
    const nonQuestCount = Number(hasBuild) + Number(hasEndgame) + Number(hasMaintenance);

    if (questIds.length === 0 && nonQuestCount === 0) {
      return { success: false, message: 'Tidak ada quest atau layanan yang dipilih.' };
    }
    if (nonQuestCount > 1) {
      return {
        success: false,
        message: 'Gunakan Keranjang Layanan untuk menggabungkan beberapa kategori sekaligus.',
      };
    }
    if (questIds.length > MAX_QUESTS_PER_ORDER) {
      return { success: false, message: 'Jumlah quest melebihi batas per pesanan.' };
    }

    if (questIds.length > 0) {
      const qRes = await computeQuestBundleServer(questIds);
      if ('error' in qRes && qRes.error) return { success: false, message: qRes.error };
      subtotal += qRes.totalAmount!;
      orderItemsData = qRes.items!;
    }
    if (hasBuild) {
      const bRes = await computeBuildEntryServer(buildConfig, serviceOverrides);
      if ('error' in bRes && bRes.error) return { success: false, message: bRes.error };
      subtotal += bRes.total!;
      metadata = bRes.metadata as unknown as Prisma.InputJsonValue;
    }
    if (hasEndgame) {
      const eRes = computeEndgameEntryServer(endgameConfig, serviceOverrides);
      if ('error' in eRes && eRes.error) return { success: false, message: eRes.error };
      subtotal += eRes.total!;
      metadata = eRes.metadata as unknown as Prisma.InputJsonValue;
    }
    if (hasMaintenance) {
      const mRes = computeMaintenanceEntryServer(maintenanceConfig, serviceOverrides);
      if ('error' in mRes && mRes.error) return { success: false, message: mRes.error };
      subtotal += mRes.total!;
      metadata = mRes.metadata as unknown as Prisma.InputJsonValue;
    }
  }

  subtotal = Math.round(subtotal);
  if (!Number.isSafeInteger(subtotal) || subtotal <= 0) {
    return { success: false, message: 'Total pembayaran tidak valid.' };
  }

  const paymentDeadline = new Date(Date.now() + 24 * 60 * 60 * 1000);
  let createdOrder: { id: string; totalAmount: number; promoCodeId: string | null };

  try {
    createdOrder = await prisma.$transaction(async (tx) => {
      let appliedPromoId: string | null = null;
      let discountAmount = 0;

      if (promoCodeRaw) {
        const promo = await tx.promoCode.findUnique({ where: { code: promoCodeRaw } });
        const now = new Date();

        if (!promo || !promo.isActive) {
          throw new PromoValidationError('Kode promo tidak ditemukan atau sudah tidak aktif.');
        }
        if (promo.validFrom > now) {
          throw new PromoValidationError('Kode promo belum berlaku.');
        }
        if (promo.validUntil && promo.validUntil < now) {
          throw new PromoValidationError('Kode promo sudah kedaluwarsa.');
        }
        if (subtotal < promo.minOrderAmount) {
          throw new PromoValidationError('Total pesanan belum memenuhi syarat minimal kode promo.');
        }

        const updatedPromo = await tx.promoCode.updateMany({
          where: {
            id: promo.id,
            isActive: true,
            ...(promo.maxUses !== null ? { usedCount: { lt: promo.maxUses } } : {}),
          },
          data: { usedCount: { increment: 1 } },
        });

        if (updatedPromo.count !== 1) {
          throw new PromoValidationError('Kuota kode promo sudah habis.');
        }

        discountAmount = calculatePromoDiscount(subtotal, promo);
        appliedPromoId = promo.id;
      }

      const finalTotal = Math.max(MIN_PAYABLE_AMOUNT, subtotal - discountAmount);
      const effectiveDiscount = Math.max(0, subtotal - finalTotal);

      return tx.order.create({
        data: {
          totalAmount: finalTotal,
          discountAmount: effectiveDiscount,
          promoCodeId: appliedPromoId,
          userId,
          userEmail,
          status: 'PENDING',
          paymentMethod,
          loginMethod,
          gameEmail,
          gameServer,
          contactWhatsapp,
          customerNote,
          paymentDeadline,
          ...(metadata !== undefined && { metadata }),
          ...(orderItemsData.length > 0 && {
            items: {
              create: orderItemsData,
            },
          }),
        },
        select: { id: true, totalAmount: true, promoCodeId: true },
      });
    });
  } catch (err) {
    if (err instanceof PromoValidationError) {
      return { success: false, message: err.message };
    }
    throw err;
  }

  // ─── INTEGRASI MIDTRANS (Snap API — 1 transaksi gabungan) ───
  try {
    const isProd = process.env.MIDTRANS_IS_PRODUCTION === 'true';
    const apiUrl = isProd
      ? 'https://app.midtrans.com/snap/v1/transactions'
      : 'https://app.sandbox.midtrans.com/snap/v1/transactions';

    const authHeader = 'Basic ' + Buffer.from(serverKey + ':').toString('base64');

    const midtransPayload = {
      transaction_details: {
        order_id: createdOrder.id,
        gross_amount: createdOrder.totalAmount,
      },
      customer_details: {
        email: gameEmail,
        first_name: loginMethod,
        phone: contactWhatsapp,
      },
    };

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        Authorization: authHeader,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(midtransPayload),
      signal: AbortSignal.timeout(10000),
    });

    const midtransData = await response.json();

    if (response.ok && midtransData.token) {
      await prisma.order.update({
        where: { id: createdOrder.id },
        data: {
          paymentUrl: midtransData.redirect_url,
          paymentRef: midtransData.token,
        },
      });
    } else {
      console.error('Midtrans Create Transaction Error:', midtransData);
      throw new Error(midtransData.error_messages?.[0] || 'Failed to create Midtrans transaction');
    }
  } catch (error) {
    console.error('Failed to communicate with Midtrans:', error);
    await prisma
      .$transaction(async (tx) => {
        await tx.order.update({
          where: { id: createdOrder.id },
          data: { status: 'FAILED' },
        });
        if (createdOrder.promoCodeId) {
          await tx.promoCode.updateMany({
            where: { id: createdOrder.promoCodeId, usedCount: { gt: 0 } },
            data: { usedCount: { decrement: 1 } },
          });
        }
      })
      .catch((e) => console.error('Failed to mark order FAILED / rollback promo:', e));

    return { success: false, message: 'Terjadi kesalahan saat memproses pembayaran dengan Midtrans.' };
  }

  return {
    success: true,
    orderId: createdOrder.id,
    calculatedTotal: createdOrder.totalAmount,
  };
}
