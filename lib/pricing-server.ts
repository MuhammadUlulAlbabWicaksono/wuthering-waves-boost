import prisma from "@/lib/prisma";
import {
  DEFAULT_SERVICE_PRICE_DEFINITIONS,
  type PriceOverrideMap,
} from "@/lib/pricing";

/**
 * Mengambil seluruh override harga non-Quest (`ServicePriceConfig`) dari database
 * dan mengembalikannya sebagai map `{ [key]: price }` untuk dipakai di Server Component & checkout.
 */
export async function getServicePriceOverrides(): Promise<PriceOverrideMap> {
  try {
    const rows = await prisma.servicePriceConfig.findMany({
      select: { key: true, price: true },
    });
    const map: PriceOverrideMap = {};
    for (const r of rows) {
      map[r.key] = r.price;
    }
    return map;
  } catch (err) {
    console.warn("[pricing-server] Gagal membaca ServicePriceConfig, menggunakan default SSOT:", err);
    return {};
  }
}

export async function getServicePriceRowsForAdmin() {
  const overrides = await getServicePriceOverrides();
  return DEFAULT_SERVICE_PRICE_DEFINITIONS.map((def) => ({
    ...def,
    currentPrice: overrides[def.key] ?? def.defaultPrice,
    isOverridden: overrides[def.key] !== undefined && overrides[def.key] !== def.defaultPrice,
  }));
}
