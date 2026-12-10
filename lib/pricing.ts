/**
 * SINGLE SOURCE OF TRUTH — Logika kalkulasi harga & konstanta pesanan untuk seluruh layanan.
 *
 * Fungsi utama: calculateFlatPrice(), calculateQuestOrderTotals(), calculateBuildBreakdown(), calculateEndgameBreakdown()
 * Digunakan oleh: prisma/seed.ts, components/QuestCatalogUI.tsx, components/BuildCatalog.tsx, app/dashboard/planner/page.tsx, app/actions/checkout.ts
 */

import { getDiscountGroupKey } from "./data/sub-regions";

export type CategoryType = 'MAIN' | 'COMPANION' | 'EXPLORATION' | 'MAP_EXPLORATION' | 'SIDE' | 'EVENT';

export const ORDER_STATUSES = ["PENDING", "PAID", "PROCESSING", "COMPLETED", "EXPIRED", "FAILED"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === "string" && (ORDER_STATUSES as readonly string[]).includes(value);
}

export const PAYMENT_METHODS = ["QRIS", "E-Wallet", "Virtual Account", "Transfer Bank"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export function isPaymentMethod(value: unknown): value is PaymentMethod {
  return typeof value === "string" && (PAYMENT_METHODS as readonly string[]).includes(value);
}

export const SERVERS = ["SEA", "ASIA", "AMERICA", "EUROPE", "HK-MO-TW"] as const;
export type GameServer = (typeof SERVERS)[number];

export function isGameServer(value: unknown): value is GameServer {
  return typeof value === "string" && (SERVERS as readonly string[]).includes(value);
}

export const FULL_REGION_DISCOUNT_MULTIPLIER = 0.9;

/**
 * Menghitung flatPrice berdasarkan tipe kategori, nama quest, astriteReward, dan priceOverride.
 *
 * Aturan:
 * - MAIN: astriteReward <= 100 → astriteReward * 200, sisanya (>100) → astriteReward * 150
 * - COMPANION: astriteReward * 200 (fallback 35000 jika astriteReward === 0)
 * - EXPLORATION, SIDE, MAP_EXPLORATION, default:
 *   1. priceOverride ada → return priceOverride
 *   2. astriteReward === 0 → return 2000 (base fee)
 *   3. Selain itu → astriteReward * 200
 */
export function calculateFlatPrice(quest: {
  name: string;
  categoryType: CategoryType;
  astriteReward: number;
  priceOverride?: number | null;
}): number {
  switch (quest.categoryType) {
    case 'MAIN': {
      // astriteReward <= 100 → astriteReward * 200
      // astriteReward > 100 → astriteReward * 150
      const multiplier = quest.astriteReward <= 100 ? 200 : 150;
      return quest.astriteReward * multiplier;
    }

    case 'COMPANION':
      // astriteReward * 200, fallback 35000 jika astriteReward === 0
      return quest.astriteReward > 0 ? quest.astriteReward * 200 : 35000;

    case 'EXPLORATION':
    case 'SIDE':
    case 'MAP_EXPLORATION':
    default:
      // 1. priceOverride → return langsung
      if (quest.priceOverride !== null && quest.priceOverride !== undefined) {
        return quest.priceOverride;
      }
      // 2. astriteReward === 0 → base fee 2000
      if (quest.astriteReward === 0) {
        return 2000;
      }
      // 3. Kalkulasi standar
      return quest.astriteReward * 200;
  }
}

/**
 * Backward-compatible wrapper — dipakai oleh app/actions/side-quests.ts
 * yang hanya mengirim { priceOverride, astriteReward }.
 */
export function calculateQuestPrice(quest: {
  priceOverride: number | null;
  astriteReward: number;
}): number {
  return calculateFlatPrice({
    name: '',
    categoryType: 'SIDE',
    astriteReward: quest.astriteReward,
    priceOverride: quest.priceOverride,
  });
}

/**
 * Menghitung total harga dari array quest menggunakan calculateQuestPrice.
 */
export function calculateSeriesPrice(
  quests: { priceOverride: number | null; astriteReward: number }[]
): number {
  return quests.reduce((sum, q) => sum + calculateQuestPrice(q), 0);
}

export interface PricedQuestInput {
  id: string;
  name: string;
  flatPrice: number | null;
  categoryId: string | null;
  categoryName?: string | null;
  isChain?: boolean;
  seriesName?: string | null;
}

export interface QuestOrderTotalsResult {
  totalAmount: number;
  items: { questId: string; priceAtTimeOfOrder: number; discounted: boolean }[];
  discountedGroupKeys: Set<string>;
}

/**
 * Menghitung total harga & rincian harga per quest dengan aturan diskon 10% yang IDENTIK
 * antara UI (QuestCatalogUI) dan Server (processCheckout):
 * - Untuk region dengan sub-region (Huanglong: Jinzhou/Mengzhou; Lahai Roi: Lahai Roi/Roya Frostland/Dimmr Plains),
 *   diskon 10% berlaku apabila 100% quest dalam satu sub-region tersebut dipilih.
 * - Untuk kategori lainnya, diskon 10% berlaku apabila 100% quest dalam kategori tersebut dipilih.
 * - Pembulatan Math.round dilakukan per item agar jumlah OrderItem.priceAtTimeOfOrder === Order.totalAmount.
 */
export function calculateQuestOrderTotals(
  selectedIdsInput: Iterable<string>,
  allCatalogQuests: PricedQuestInput[],
): QuestOrderTotalsResult {
  const selectedIdSet = new Set(selectedIdsInput);

  // Untuk chain series, QuestCatalogUI menempatkan seluruh seri ke bucket berdasarkan nama quest pertama
  // (setelah diurutkan alfabetis berdasarkan name). Kita replikasi aturan yang persis sama.
  const chainFirstQuestName = new Map<string, string>();
  for (const q of allCatalogQuests) {
    if (q.isChain && q.categoryId) {
      const seriesKey = `${q.categoryId}::${q.seriesName || "Unknown Series"}`;
      const prev = chainFirstQuestName.get(seriesKey);
      if (!prev || q.name.localeCompare(prev) < 0) {
        chainFirstQuestName.set(seriesKey, q.name);
      }
    }
  }

  const groupQuests = new Map<string, PricedQuestInput[]>();
  const questGroupMap = new Map<string, string | null>();

  for (const q of allCatalogQuests) {
    const repName =
      q.isChain && q.categoryId
        ? chainFirstQuestName.get(`${q.categoryId}::${q.seriesName || "Unknown Series"}`) ?? q.name
        : q.name;
    const groupKey = getDiscountGroupKey(q.categoryId, q.categoryName, repName);
    questGroupMap.set(q.id, groupKey);
    if (groupKey) {
      const bucket = groupQuests.get(groupKey) || [];
      bucket.push(q);
      groupQuests.set(groupKey, bucket);
    }
  }

  const discountedGroupKeys = new Set<string>();
  for (const [groupKey, bucket] of groupQuests) {
    if (bucket.length > 0 && bucket.every((q) => selectedIdSet.has(q.id))) {
      discountedGroupKeys.add(groupKey);
    }
  }

  let totalAmount = 0;
  const items: { questId: string; priceAtTimeOfOrder: number; discounted: boolean }[] = [];

  for (const q of allCatalogQuests) {
    if (!selectedIdSet.has(q.id)) continue;
    const groupKey = questGroupMap.get(q.id) ?? null;
    const discounted = groupKey !== null && discountedGroupKeys.has(groupKey);
    const multiplier = discounted ? FULL_REGION_DISCOUNT_MULTIPLIER : 1;
    const priceAtTimeOfOrder = Math.round((q.flatPrice || 0) * multiplier);
    totalAmount += priceAtTimeOfOrder;
    items.push({ questId: q.id, priceAtTimeOfOrder, discounted });
  }

  return { totalAmount, items, discountedGroupKeys };
}

/* ═══════════════════════════════════════════════════════════════════
   BUILD KARAKTER
   Dipakai oleh: components/BuildCatalog.tsx (UI) & app/actions/checkout.ts (server)
   ═══════════════════════════════════════════════════════════════════ */

/**
 * Harga ascension per Rank (berlaku untuk Resonator & Weapon).
 * Harga bersifat KUMULATIF: target Rank 4 dari Rank 1 = 5k + 5k + 5k = Rp 15.000.
 */
export const ASCENSION_RANKS = [
  { rank: 1, level: 40, price: 0 }, // titik awal (baseline)
  { rank: 2, level: 50, price: 5000 },
  { rank: 3, level: 60, price: 5000 },
  { rank: 4, level: 70, price: 5000 },
  { rank: 5, level: 80, price: 10000 },
  { rank: 6, level: 90, price: 10000 },
] as const;

export const MIN_RANK = 1;
export const MAX_RANK = 6;

export const WEAPON_CONVERTER_DISCOUNT = 5000;

/** Inherent Skill & Bonus Node sudah termasuk di setiap paket skill. */
export const FORTE_SKILLS = [
  { id: "basic", label: "Basic Attack", price: 15000 },
  { id: "skill", label: "Resonance Skill", price: 15000 },
  { id: "circuit", label: "Forte Circuit", price: 15000 },
  { id: "liberation", label: "Resonance Liberation", price: 15000 },
  { id: "intro", label: "Intro Skill", price: 15000 },
] as const;

export type ForteSkillId = (typeof FORTE_SKILLS)[number]["id"];

export const ECHO_BUILD_PRICE = 25000;

export interface BuildConfig {
  resonatorId: string;
  rankFrom: number;
  rankTo: number;
  weaponFrom: number;
  weaponTo: number;
  weaponConverter: boolean;
  forte: string[];
  echoBuild: boolean;
}

export interface BuildPriceBreakdown {
  level: number;
  forte: number;
  weapon: number;
  weaponDiscount: number;
  echo: number;
  total: number;
}

export type PriceOverrideMap = Record<string, number>;

export interface ServicePriceDefinition {
  key: string;
  label: string;
  category: "BUILD" | "ENDGAME" | "MAINTENANCE";
  defaultPrice: number;
}

export function getEffectivePrice(
  key: string,
  defaultPrice: number,
  overrides?: PriceOverrideMap,
): number {
  const val = overrides?.[key];
  return typeof val === "number" && Number.isFinite(val) && val >= 0 ? Math.round(val) : defaultPrice;
}

/** Jumlahkan harga setiap Rank di atas `from` hingga `to` (inklusif), mendukung ServicePriceConfig overrides. */
export function ascensionPrice(from: number, to: number, overrides?: PriceOverrideMap): number {
  return ASCENSION_RANKS.filter((r) => r.rank > from && r.rank <= to).reduce(
    (sum, r) => sum + getEffectivePrice(`build.rank.${r.rank}`, r.price, overrides),
    0,
  );
}

export function rankLevel(rank: number): number | undefined {
  return ASCENSION_RANKS.find((r) => r.rank === rank)?.level;
}

function clampRank(value: unknown): number {
  const n = Math.trunc(Number(value));
  if (!Number.isFinite(n)) return MIN_RANK;
  return Math.min(MAX_RANK, Math.max(MIN_RANK, n));
}

/**
 * Normalisasi input BuildConfig yang TIDAK TERPERCAYA (dari klien) menjadi
 * bentuk valid: rank di-clamp 1–6, `to >= from`, forte hanya ID yang dikenal (unik).
 * Field asing (mis. `breakdown`, `price`) dibuang.
 */
export function sanitizeBuildConfig(input: unknown): BuildConfig {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const rankFrom = clampRank(raw.rankFrom);
  const weaponFrom = clampRank(raw.weaponFrom);
  const validForte = new Set<string>(FORTE_SKILLS.map((s) => s.id));
  const forte = Array.isArray(raw.forte)
    ? Array.from(new Set(raw.forte.filter((f): f is string => typeof f === "string" && validForte.has(f))))
    : [];

  return {
    resonatorId: typeof raw.resonatorId === "string" ? raw.resonatorId.trim() : "",
    rankFrom,
    rankTo: Math.max(rankFrom, clampRank(raw.rankTo)),
    weaponFrom,
    weaponTo: Math.max(weaponFrom, clampRank(raw.weaponTo)),
    weaponConverter: raw.weaponConverter === true,
    forte,
    echoBuild: raw.echoBuild === true,
  };
}

/** Rincian harga Build Karakter per komponen. Input diasumsikan sudah di-sanitize. */
export function calculateBuildBreakdown(
  config: BuildConfig,
  overrides?: PriceOverrideMap,
): BuildPriceBreakdown {
  const level = ascensionPrice(config.rankFrom, config.rankTo, overrides);
  const forte = FORTE_SKILLS.filter((s) => config.forte.includes(s.id)).reduce(
    (sum, s) => sum + getEffectivePrice(`build.forte.${s.id}`, s.price, overrides),
    0,
  );
  const weaponBase = ascensionPrice(config.weaponFrom, config.weaponTo, overrides);
  const converterDiscountMax = getEffectivePrice(
    "build.weaponConverterDiscount",
    WEAPON_CONVERTER_DISCOUNT,
    overrides,
  );
  const weaponDiscount =
    config.weaponConverter && weaponBase > 0 ? Math.min(converterDiscountMax, weaponBase) : 0;
  const weapon = weaponBase - weaponDiscount;
  const echo = config.echoBuild ? getEffectivePrice("build.echoBuild", ECHO_BUILD_PRICE, overrides) : 0;
  return { level, forte, weapon, weaponDiscount, echo, total: level + forte + weapon + echo };
}

/** Total harga Build Karakter. */
export function calculateBuildPrice(config: BuildConfig, overrides?: PriceOverrideMap): number {
  return calculateBuildBreakdown(config, overrides).total;
}

/* ═══════════════════════════════════════════════════════════════════
   END-GAME PLANNER (ToA / Whiwa / Matrix / Tactical Hologram)
   Dipakai oleh: app/dashboard/planner/page.tsx (UI) & app/actions/checkout.ts (server)
   ═══════════════════════════════════════════════════════════════════ */

export const ENDGAME_MODES = ["ToA", "Whiwa", "Matrix", "Hologram"] as const;
export type EndgameMode = (typeof ENDGAME_MODES)[number];

export const ENDGAME_MODE_LABELS: Record<EndgameMode, string> = {
  ToA: "Tower of Adversity",
  Whiwa: "Whimpering Wastes",
  Matrix: "Matrix",
  Hologram: "Tactical Hologram",
};

/** Harga dasar per tim yang terisi. */
export const ENDGAME_MODE_PRICES: Record<EndgameMode, number> = {
  ToA: 75000,
  Whiwa: 60000,
  Matrix: 50000,
  Hologram: 100000,
};

/** Biaya tambahan per boss target (khusus Tactical Hologram). */
export const HOLOGRAM_BOSS_PRICE = 25000;

export interface EndgameConfig {
  mode: EndgameMode;
  /** Setiap tim berisi ID karakter (maks. 3). Tim kosong boleh ada, tidak dihitung. */
  teams: string[][];
  /** ID boss target (hanya berpengaruh pada mode Hologram). */
  bosses: string[];
}

export interface EndgamePriceBreakdown {
  base: number;
  filledTeams: number;
  teamCost: number;
  bossCount: number;
  bossCost: number;
  total: number;
}

export function isEndgameMode(value: unknown): value is EndgameMode {
  return typeof value === "string" && (ENDGAME_MODES as readonly string[]).includes(value);
}

export function calculateEndgameBreakdown(
  config: EndgameConfig,
  overrides?: PriceOverrideMap,
): EndgamePriceBreakdown {
  const base = getEffectivePrice(`endgame.${config.mode}`, ENDGAME_MODE_PRICES[config.mode], overrides);
  const filledTeams = config.teams.filter((team) => team.length > 0).length;
  const teamCost = base * Math.max(1, filledTeams);
  const bossCount = config.mode === "Hologram" ? config.bosses.length : 0;
  const bossUnitPrice = getEffectivePrice("endgame.hologramBoss", HOLOGRAM_BOSS_PRICE, overrides);
  const bossCost = bossCount * bossUnitPrice;
  return { base, filledTeams, teamCost, bossCount, bossCost, total: teamCost + bossCost };
}

/** Total harga End-Game: harga mode × jumlah tim terisi (min. 1) + boss Hologram. */
export function calculateEndgamePrice(config: EndgameConfig, overrides?: PriceOverrideMap): number {
  return calculateEndgameBreakdown(config, overrides).total;
}

/* ═══════════════════════════════════════════════════════════════════
   MAINTENANCE AKUN (Daily / Weekly / Monthly + Add-ons)
   Dipakai oleh: components/MaintenanceCatalog.tsx (UI) & app/actions/checkout.ts (server)
   ═══════════════════════════════════════════════════════════════════ */

export const MAINTENANCE_PACKAGES = [
  {
    id: "daily",
    name: "Rawat Akun Harian",
    durationDays: 1,
    price: 15000,
    description: "Cocok untuk hari sibuk agar Waveplate & Daily Activity tidak terbuang.",
    features: [
      "Daily Activity 100/100 + klaim 60 Astrite",
      "Habiskan 240 Waveplates sesuai target material",
      "Klaim Pioneer Podcast (Battle Pass) harian",
    ],
  },
  {
    id: "weekly",
    name: "Rawat Akun Mingguan",
    durationDays: 7,
    price: 85000,
    description: "7 hari penuh rawat akun + seluruh rutinitas mingguan.",
    features: [
      "Semua manfaat Rawat Akun Harian selama 7 hari",
      "Clear 3× Weekly Boss (Calamity Class)",
      "Fantasies of the Thousand Gateways mingguan",
      "Klaim seluruh misi mingguan Pioneer Podcast",
    ],
  },
  {
    id: "monthly",
    name: "Rawat Akun Bulanan (Full Patch)",
    durationDays: 30,
    price: 300000,
    description: "30 hari terima beres — akun tetap mengikuti meta tanpa grinding.",
    features: [
      "Semua manfaat Rawat Akun Mingguan selama 30 hari",
      "Manajemen Waveplates & Crystal Solvent terarah",
      "Prioritas antrean booster Apiao Boost",
      "Laporan progres berkala via WhatsApp",
    ],
  },
] as const;

export type MaintenancePackageId = (typeof MAINTENANCE_PACKAGES)[number]["id"];

export const MAINTENANCE_ADDONS = [
  {
    id: "echo-farm",
    name: "Echo Farming Harian (Overworld)",
    price: 25000,
    description: "Farming rute Echo target untuk mempercepat build karakter utama.",
  },
  {
    id: "weekly-boss",
    name: "Extra Weekly Boss & Thousand Gateways",
    price: 20000,
    description: "Tambahan pembersihan boss mingguan & mode Fantasies of the Thousand Gateways.",
  },
  {
    id: "event-clear",
    name: "Penyelesaian Event Terbatas",
    price: 35000,
    description: "Selesaikan event terbatas yang sedang berlangsung selama masa rawat akun.",
  },
  {
    id: "tacet-field",
    name: "Fokus Tacet Field / Material Build",
    price: 15000,
    description: "Alokasi khusus untuk Tacet Field & material upgrade Resonator pilihan.",
  },
] as const;

export type MaintenanceAddonId = (typeof MAINTENANCE_ADDONS)[number]["id"];

export interface MaintenanceConfig {
  packageId: MaintenancePackageId;
  addonIds: MaintenanceAddonId[];
  quantity: number;
  serverTimeNote?: string;
}

export interface MaintenancePriceBreakdown {
  packageId: MaintenancePackageId;
  addonIds: MaintenanceAddonId[];
  packageBase: number;
  quantity: number;
  packageSubtotal: number;
  addonsTotal: number;
  total: number;
}

const VALID_MAINTENANCE_PACKAGE_IDS = new Set<string>(MAINTENANCE_PACKAGES.map((p) => p.id));
const VALID_MAINTENANCE_ADDON_IDS = new Set<string>(MAINTENANCE_ADDONS.map((a) => a.id));

export function isMaintenancePackageId(value: unknown): value is MaintenancePackageId {
  return typeof value === "string" && VALID_MAINTENANCE_PACKAGE_IDS.has(value);
}

/**
 * Sanitasi input MaintenanceConfig mentah dari klien.
 * Mengembalikan null bila paket tidak valid atau tidak dipilih.
 */
export function sanitizeMaintenanceConfig(input: unknown): MaintenanceConfig | null {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const raw = input as Record<string, unknown>;
  if (!isMaintenancePackageId(raw.packageId)) return null;

  const qtyNum = Math.trunc(Number(raw.quantity ?? 1));
  const quantity = Number.isFinite(qtyNum) ? Math.min(12, Math.max(1, qtyNum)) : 1;

  const addonIds = Array.isArray(raw.addonIds)
    ? Array.from(
        new Set(
          raw.addonIds.filter(
            (id): id is MaintenanceAddonId => typeof id === "string" && VALID_MAINTENANCE_ADDON_IDS.has(id),
          ),
        ),
      )
    : [];

  const note =
    typeof raw.serverTimeNote === "string" && raw.serverTimeNote.trim()
      ? raw.serverTimeNote.trim().slice(0, 200)
      : undefined;

  return {
    packageId: raw.packageId,
    addonIds,
    quantity,
    ...(note !== undefined && { serverTimeNote: note }),
  };
}

export function calculateMaintenanceBreakdown(
  config: MaintenanceConfig,
  overrides?: PriceOverrideMap,
): MaintenancePriceBreakdown {
  const pkg = MAINTENANCE_PACKAGES.find((p) => p.id === config.packageId)!;
  const packageBase = getEffectivePrice(`maintenance.${pkg.id}`, pkg.price, overrides);
  const packageSubtotal = packageBase * config.quantity;
  const addonsTotal = MAINTENANCE_ADDONS.filter((a) => config.addonIds.includes(a.id)).reduce(
    (sum, a) => sum + getEffectivePrice(`maintenance.addon.${a.id}`, a.price, overrides),
    0,
  );
  return {
    packageId: config.packageId,
    addonIds: [...config.addonIds],
    packageBase,
    quantity: config.quantity,
    packageSubtotal,
    addonsTotal,
    total: packageSubtotal + addonsTotal,
  };
}

export function calculateMaintenancePrice(
  config: MaintenanceConfig,
  overrides?: PriceOverrideMap,
): number {
  return calculateMaintenanceBreakdown(config, overrides).total;
}

/** Daftar seluruh kunci ServicePriceConfig yang dapat diedit admin pada /admin/pricing. */
export const DEFAULT_SERVICE_PRICE_DEFINITIONS: ServicePriceDefinition[] = [
  ...ASCENSION_RANKS.filter((r) => r.rank > 1).map((r) => ({
    key: `build.rank.${r.rank}`,
    label: `Build Ascension Rank ${r.rank} (Lv. ${r.level})`,
    category: "BUILD" as const,
    defaultPrice: r.price,
  })),
  ...FORTE_SKILLS.map((s) => ({
    key: `build.forte.${s.id}`,
    label: `Forte Skill: ${s.label}`,
    category: "BUILD" as const,
    defaultPrice: s.price,
  })),
  {
    key: "build.echoBuild",
    label: "Build Echo Stats",
    category: "BUILD",
    defaultPrice: ECHO_BUILD_PRICE,
  },
  {
    key: "build.weaponConverterDiscount",
    label: "Diskon Weapon Converter",
    category: "BUILD",
    defaultPrice: WEAPON_CONVERTER_DISCOUNT,
  },
  ...ENDGAME_MODES.map((m) => ({
    key: `endgame.${m}`,
    label: `End-Game: ${ENDGAME_MODE_LABELS[m]} (per Tim)`,
    category: "ENDGAME" as const,
    defaultPrice: ENDGAME_MODE_PRICES[m],
  })),
  {
    key: "endgame.hologramBoss",
    label: "Target Boss Tactical Hologram (per Boss)",
    category: "ENDGAME",
    defaultPrice: HOLOGRAM_BOSS_PRICE,
  },
  ...MAINTENANCE_PACKAGES.map((p) => ({
    key: `maintenance.${p.id}`,
    label: `Maintenance: ${p.name}`,
    category: "MAINTENANCE" as const,
    defaultPrice: p.price,
  })),
  ...MAINTENANCE_ADDONS.map((a) => ({
    key: `maintenance.addon.${a.id}`,
    label: `Add-on Maintenance: ${a.name}`,
    category: "MAINTENANCE" as const,
    defaultPrice: a.price,
  })),
];

/* ═══════════════════════════════════════════════════════════════════
   PROMO CODE DISCOUNT (Single Source of Truth)
   Dipakai oleh: app/actions/promo.ts (preview) & app/actions/checkout.ts (server)
   ═══════════════════════════════════════════════════════════════════ */

/** Batas minimum nominal pembayaran Midtrans Snap (IDR). */
export const MIN_PAYABLE_AMOUNT = 1000;

export interface PromoDiscountInput {
  discountType: string;
  discountValue: number;
  maxDiscount?: number | null;
  minOrderAmount?: number;
}

/**
 * Menghitung potongan promo sah dalam IDR.
 * Memastikan hasil akhir pembayaran (subtotal - discount) selalu >= MIN_PAYABLE_AMOUNT (Rp 1.000).
 */
export function calculatePromoDiscount(subtotal: number, promo: PromoDiscountInput): number {
  const cleanSubtotal = Math.max(0, Math.round(subtotal));
  if (cleanSubtotal <= MIN_PAYABLE_AMOUNT) return 0;
  if (promo.minOrderAmount && cleanSubtotal < promo.minOrderAmount) return 0;

  let rawDiscount = 0;
  if (promo.discountType === "PERCENT") {
    const pct = Math.min(100, Math.max(0, promo.discountValue));
    rawDiscount = Math.round((cleanSubtotal * pct) / 100);
    if (promo.maxDiscount !== null && promo.maxDiscount !== undefined && promo.maxDiscount > 0) {
      rawDiscount = Math.min(rawDiscount, promo.maxDiscount);
    }
  } else if (promo.discountType === "FIXED") {
    rawDiscount = Math.max(0, Math.round(promo.discountValue));
  }

  const maxAllowedDiscount = Math.max(0, cleanSubtotal - MIN_PAYABLE_AMOUNT);
  return Math.min(rawDiscount, maxAllowedDiscount);
}

