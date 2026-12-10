import { ENDGAME_MODE_LABELS, isEndgameMode } from "@/lib/pricing";

export interface DiscordOrderPayload {
  id: string;
  totalAmount: number;
  paymentMethod: string;
  loginMethod: string;
  gameEmail: string;
  gameServer: string;
  contactWhatsapp: string;
  customerNote: string | null;
  metadata: unknown;
  items: { priceAtTimeOfOrder: number; quest: { name: string } }[];
}

function formatRupiah(value: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(value);
}

/** Mengubah nomor WA (mis. 0812xxx / +62812xxx) menjadi format tautan wa.me/62812xxx */
export function toWhatsAppLink(phone: string): string | null {
  const digits = phone.replace(/\D/g, "");
  if (!digits) return null;
  const normalized = digits.startsWith("0")
    ? `62${digits.slice(1)}`
    : digits.startsWith("8")
      ? `62${digits}`
      : digits;
  return `https://wa.me/${normalized}`;
}

function summarizeMetadataEntry(m: Record<string, unknown>): string[] {
  const lines: string[] = [];
  if (m.type === "MULTI_SERVICE_CART" && Array.isArray(m.items)) {
    lines.push(`• **Multi-Service Cart (${m.items.length} layanan non-quest)**`);
    for (const sub of m.items) {
      if (sub && typeof sub === "object" && !Array.isArray(sub)) {
        lines.push(...summarizeMetadataEntry(sub as Record<string, unknown>));
      }
    }
  } else if (m.type === "CHARACTER_BUILD") {
    const r = (m.resonator && typeof m.resonator === "object" ? m.resonator : {}) as Record<string, unknown>;
    const c = (m.config && typeof m.config === "object" ? m.config : {}) as Record<string, unknown>;
    const resName = typeof r.name === "string" ? r.name : "Resonator";
    lines.push(`• **Build Karakter:** ${resName}`);
    if (typeof c.rankFrom === "number" && typeof c.rankTo === "number" && c.rankTo > c.rankFrom) {
      lines.push(`  - Ascension: Rank ${c.rankFrom} → ${c.rankTo}`);
    }
    if (typeof c.weaponFrom === "number" && typeof c.weaponTo === "number" && c.weaponTo > c.weaponFrom) {
      lines.push(`  - Weapon: Rank ${c.weaponFrom} → ${c.weaponTo}${c.weaponConverter ? " (Converter ON)" : ""}`);
    }
    if (Array.isArray(c.forte) && c.forte.length > 0) {
      lines.push(`  - Forte (${c.forte.length} skill): ${c.forte.join(", ")}`);
    }
    if (c.echoBuild === true) {
      lines.push(`  - Build Echo Stats`);
    }
  } else if (m.type === "ENDGAME_PLANNER") {
    const modeRaw = typeof m.mode === "string" ? m.mode : "";
    const modeLabel = isEndgameMode(modeRaw) ? ENDGAME_MODE_LABELS[modeRaw] : modeRaw;
    const teams = Array.isArray(m.teams) ? m.teams : [];
    const bosses = Array.isArray(m.bosses) ? m.bosses : [];
    lines.push(`• **End-Game (${modeLabel}):** ${teams.length} Tim${bosses.length > 0 ? ` · ${bosses.length} Boss` : ""}`);
  } else if (m.type === "MAINTENANCE") {
    const pkgLabel = typeof m.packageLabel === "string" && m.packageLabel ? m.packageLabel : "Maintenance Akun";
    const c = (m.config && typeof m.config === "object" ? m.config : {}) as Record<string, unknown>;
    const qty = typeof c.quantity === "number" && c.quantity > 1 ? ` ×${c.quantity}` : "";
    const addons = Array.isArray(m.addonLabels)
      ? m.addonLabels.filter((x): x is string => typeof x === "string")
      : [];
    lines.push(`• **Maintenance Akun:** ${pkgLabel}${qty}`);
    if (addons.length > 0) {
      lines.push(`  - Add-on: ${addons.join(", ")}`);
    }
    if (typeof c.serverTimeNote === "string" && c.serverTimeNote.trim()) {
      lines.push(`  - Catatan: ${c.serverTimeNote.trim()}`);
    }
  }
  return lines;
}

function summarizeServices(order: DiscordOrderPayload): string {
  const lines: string[] = [];

  if (order.metadata && typeof order.metadata === "object" && !Array.isArray(order.metadata)) {
    lines.push(...summarizeMetadataEntry(order.metadata as Record<string, unknown>));
  }

  if (order.items.length > 0) {
    const preview = order.items.slice(0, 8).map((it) => `• ${it.quest.name} (${formatRupiah(it.priceAtTimeOfOrder)})`);
    lines.push(...preview);
    if (order.items.length > 8) {
      lines.push(`*...dan ${order.items.length - 8} quest lainnya*`);
    }
  }

  return lines.length > 0 ? lines.join("\n") : "Rincian layanan lihat di panel Admin.";
}

/**
 * Mengirim notifikasi pesanan PAID ke channel Discord tim booster.
 * Non-blocking: kegagalan jaringan/konfigurasi hanya dicatat di server log agar webhook Midtrans tetap 200 OK.
 */
export async function notifyOrderPaidToDiscord(order: DiscordOrderPayload): Promise<void> {
  const webhookUrl = process.env.DISCORD_WEBHOOK_URL?.trim();
  if (!webhookUrl) {
    console.warn("[Discord] DISCORD_WEBHOOK_URL belum diset — melewati pengiriman notifikasi untuk order:", order.id);
    return;
  }

  const baseUrl = (process.env.NEXTAUTH_URL || "").replace(/\/$/, "");
  const waLink = toWhatsAppLink(order.contactWhatsapp);
  const waDisplay = order.contactWhatsapp
    ? waLink
      ? `${order.contactWhatsapp} ([Chat WA](${waLink}))`
      : order.contactWhatsapp
    : "-";

  const adminUrl = baseUrl ? `${baseUrl}/admin/orders` : undefined;
  const invoiceUrl = baseUrl ? `${baseUrl}/invoice/${order.id}` : undefined;

  const embed = {
    title: "✅ Pembayaran Masuk — Pesanan Siap Dikerjakan!",
    color: 0x10b981,
    fields: [
      { name: "No Invoice", value: `\`${order.id}\``, inline: false },
      { name: "Total Dibayar", value: `**${formatRupiah(order.totalAmount)}**`, inline: true },
      { name: "Metode Bayar", value: order.paymentMethod || "-", inline: true },
      { name: "Server Game", value: order.gameServer || "-", inline: true },
      { name: "Akun Game", value: `${order.loginMethod} · \`${order.gameEmail}\``, inline: false },
      { name: "WhatsApp Pelanggan", value: waDisplay, inline: true },
      { name: "Catatan / Discord", value: order.customerNote?.trim() || "-", inline: true },
      { name: "Rincian Layanan", value: summarizeServices(order).slice(0, 1000), inline: false },
      ...(adminUrl || invoiceUrl
        ? [
            {
              name: "Tautan Cepat",
              value: [adminUrl ? `[Buka Panel Admin](${adminUrl})` : "", invoiceUrl ? `[Lihat Invoice](${invoiceUrl})` : ""]
                .filter(Boolean)
                .join(" · "),
              inline: false,
            },
          ]
        : []),
    ],
    footer: { text: "Apiao Boost Operational Alert" },
    timestamp: new Date().toISOString(),
  };

  try {
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: "Apiao Boost Bot",
        embeds: [embed],
      }),
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) {
      console.error("[Discord] Gagal mengirim webhook:", res.status, await res.text().catch(() => ""));
    }
  } catch (err) {
    console.error("[Discord] Error saat menghubungi Discord webhook:", err);
  }
}
