import {
  ENDGAME_MODE_LABELS,
  FORTE_SKILLS,
  MAINTENANCE_ADDONS,
  MAINTENANCE_PACKAGES,
  isEndgameMode,
  rankLevel,
} from '@/lib/pricing';

export interface TrackedServiceItem {
  label: string;
  detail?: string;
  price: number;
}

function asRecord(v: unknown): Record<string, unknown> {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

export function extractServiceItemsFromOrder(
  metadataRaw: unknown,
  items: { priceAtTimeOfOrder: number; quest: { name: string; region?: string | null } }[],
): TrackedServiceItem[] {
  const result: TrackedServiceItem[] = [];
  const m = asRecord(metadataRaw);

  if (m.type === 'MULTI_SERVICE_CART' && Array.isArray(m.items)) {
    for (const sub of m.items) {
      result.push(...extractServiceItemsFromOrder(sub, []));
    }
  } else if (m.type === 'CHARACTER_BUILD') {
    const r = asRecord(m.resonator);
    const c = asRecord(m.config);
    const b = asRecord(m.breakdown);
    const resName = typeof r.name === 'string' && r.name ? r.name : 'Resonator';

    const rankFrom = typeof c.rankFrom === 'number' ? c.rankFrom : 1;
    const rankTo = typeof c.rankTo === 'number' ? c.rankTo : 1;
    if (rankTo > rankFrom) {
      result.push({
        label: `Build ${resName} — Ascension`,
        detail: `Rank ${rankFrom} → ${rankTo} (Lv. ${rankLevel(rankFrom) ?? '?'} → ${rankLevel(rankTo) ?? '?'})`,
        price: typeof b.level === 'number' ? b.level : 0,
      });
    }

    const weaponFrom = typeof c.weaponFrom === 'number' ? c.weaponFrom : 1;
    const weaponTo = typeof c.weaponTo === 'number' ? c.weaponTo : 1;
    if (weaponTo > weaponFrom) {
      result.push({
        label: `Build ${resName} — Weapon Ascension`,
        detail: `Rank ${weaponFrom} → ${weaponTo}${c.weaponConverter === true ? ' (Converter ON)' : ''}`,
        price: typeof b.weapon === 'number' ? b.weapon : 0,
      });
    }

    const forteIds = Array.isArray(c.forte) ? c.forte.filter((f): f is string => typeof f === 'string') : [];
    const forteLabels = FORTE_SKILLS.filter((s) => forteIds.includes(s.id)).map((s) => s.label);
    if (forteLabels.length > 0) {
      result.push({
        label: `Build ${resName} — Forte Upgrade`,
        detail: forteLabels.join(', '),
        price: typeof b.forte === 'number' ? b.forte : 0,
      });
    }

    if (c.echoBuild === true) {
      result.push({
        label: `Build ${resName} — Echo Stats`,
        price: typeof b.echo === 'number' ? b.echo : 0,
      });
    }
  } else if (m.type === 'ENDGAME_PLANNER') {
    const modeRaw = typeof m.mode === 'string' ? m.mode : '';
    const modeLabel = isEndgameMode(modeRaw) ? ENDGAME_MODE_LABELS[modeRaw] : modeRaw;
    const b = asRecord(m.breakdown);
    const filledTeams = typeof b.filledTeams === 'number' ? b.filledTeams : 1;
    result.push({
      label: `End-Game: ${modeLabel}`,
      detail: `${filledTeams} Tim`,
      price: typeof b.teamCost === 'number' ? b.teamCost : 0,
    });
    const bosses = Array.isArray(m.bosses) ? m.bosses : [];
    if (bosses.length > 0) {
      const bossNames = bosses
        .map((x) => {
          const rec = asRecord(x);
          return typeof rec.name === 'string' ? rec.name : '';
        })
        .filter(Boolean);
      result.push({
        label: `Target Boss Hologram (${bosses.length})`,
        detail: bossNames.join(', '),
        price: typeof b.bossCost === 'number' ? b.bossCost : 0,
      });
    }
  } else if (m.type === 'MAINTENANCE') {
    const c = asRecord(m.config);
    const b = asRecord(m.breakdown);
    const pkgId = typeof c.packageId === 'string' ? c.packageId : '';
    const pkg = MAINTENANCE_PACKAGES.find((p) => p.id === pkgId);
    const pkgLabel = typeof m.packageLabel === 'string' && m.packageLabel ? m.packageLabel : pkg?.name ?? 'Maintenance Akun';
    const qty = typeof b.quantity === 'number' && b.quantity > 0 ? b.quantity : 1;
    const totalDays = pkg ? pkg.durationDays * qty : null;
    const note = typeof c.serverTimeNote === 'string' && c.serverTimeNote.trim() ? ` · ${c.serverTimeNote.trim()}` : '';

    result.push({
      label: `${pkgLabel}${qty > 1 ? ` (×${qty})` : ''}`,
      detail: `${totalDays ? `${totalDays} hari` : `×${qty}`}${note}`,
      price: typeof b.packageSubtotal === 'number' ? b.packageSubtotal : 0,
    });

    const addonIds = Array.isArray(c.addonIds) ? c.addonIds.filter((a): a is string => typeof a === 'string') : [];
    const matchedAddons = MAINTENANCE_ADDONS.filter((a) => addonIds.includes(a.id));
    if (matchedAddons.length > 0) {
      result.push({
        label: `Add-on Maintenance (${matchedAddons.length})`,
        detail: matchedAddons.map((a) => a.name).join(', '),
        price: typeof b.addonsTotal === 'number' ? b.addonsTotal : 0,
      });
    }
  }

  for (const it of items) {
    result.push({
      label: it.quest.name,
      detail: it.quest.region || undefined,
      price: it.priceAtTimeOfOrder,
    });
  }

  return result;
}
