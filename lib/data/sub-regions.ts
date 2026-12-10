/**
 * Konfigurasi pembagian Sub-Region untuk region besar (Huanglong & Lahai Roi).
 * Dipakai bersama oleh:
 * - components/QuestCatalogUI.tsx (struktur menu & perhitungan diskon UI)
 * - lib/pricing.ts & app/actions/checkout.ts (validasi diskon 10% per sub-region di server)
 */

export interface SubRegionConfig {
  id: string;
  label: string;
  areas: string[];
}

// Keyed by formatted region name. Regions not listed here have no sub-regions.
// Areas not listed in any sub-region fall back to the first sub-region.
export const SUB_REGION_CONFIG: Record<string, SubRegionConfig[]> = {
  Huanglong: [
    {
      id: "jinzhou",
      label: "Jinzhou",
      areas: [
        "Norfall Barrens", "Desorock Highland", "Dim Forest", "Jinzhou City",
        "Central Plains", "Tiger's Maw", "Wuming Bay", "Gorges of Spirits",
        "Port City of Guixu", "Mt. Firmament",
      ],
    },
    {
      id: "mengzhou",
      label: "Mengzhou",
      areas: [
        "Whining Aix's Mire", "Xuanfang Hold", "Western Fang Peaks",
        "Eastern Xuan Peaks", "Southern Yuan Hills", "Simulacrum Nexus",
      ],
    },
  ],
  "Lahai Roi": [
    {
      id: "lahai-roi",
      label: "Lahai Roi",
      areas: [
        "Etching Plains", "Startorch Academy", "Starward Riseway", "Rebirth Uplands",
        "Solisia Landing", "Sealed Fissure", "Starblind Crashsite",
      ],
    },
    {
      id: "roya-frostland",
      label: "Roya Frostland",
      areas: [
        "Fangspire Chasm", "Bjartr Woods", "Stagnant Run", "Giant's Gaze",
        "Frostlands Transit Port", "Upphaf Forest Ruins", "Mount Gjallar",
      ],
    },
    {
      id: "dimmr-plains",
      label: "Dimmr Plains",
      areas: ["Mawburrow Desert", "Tidelost Forest", "Dimmr Deep", "Silent Crag"],
    },
  ],
};

export function formatRegionName(name: string): string {
  return name.replace(/^(Main Quest|Exploration Quests?|Side Quests?|Map Exploration 100%)\s*-\s*/i, "").trim();
}

/**
 * Menentukan kunci grup diskon untuk satu quest.
 * - Jika kategori memiliki sub-region (Huanglong / Lahai Roi), diskon 10% dihitung per sub-region
 *   (contoh: "<categoryId>::jinzhou"). Untuk chain quest, gunakan representativeName = nama quest pertama di seri
 *   agar konsisten dengan pengelompokan bucket di QuestCatalogUI.
 * - Jika kategori tidak memiliki sub-region, diskon 10% dihitung per kategori penuh ("<categoryId>").
 */
export function getDiscountGroupKey(
  categoryId: string | null,
  categoryName: string | null | undefined,
  representativeQuestName: string,
): string | null {
  if (!categoryId) return null;
  const formatted = formatRegionName(categoryName || "");
  const subs = SUB_REGION_CONFIG[formatted];
  if (!subs || subs.length === 0) {
    return categoryId;
  }
  const idx = subs.findIndex((s) => s.areas.includes(representativeQuestName));
  const sub = subs[idx >= 0 ? idx : 0];
  return `${categoryId}::${sub.id}`;
}
