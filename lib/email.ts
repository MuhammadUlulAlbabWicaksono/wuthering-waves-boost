import { extractServiceItemsFromOrder } from "@/lib/order-summary";

export interface EmailPaidOrderPayload {
  id: string;
  userEmail: string | null;
  totalAmount: number;
  discountAmount: number;
  paymentMethod: string;
  gameServer: string;
  metadata: unknown;
  items: { priceAtTimeOfOrder: number; quest: { name: string; region?: string | null } }[];
}

function formatRupiah(value: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(value);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Mengirim email invoice otomatis via Resend API ketika pembayaran berubah menjadi PAID.
 * - HANYA mengirim ke `order.userEmail` (jika pelanggan checkout dalam keadaan login Google).
 * - Non-blocking & fail-safe: bila `RESEND_API_KEY` belum diset atau Resend error, hanya mencatat log.
 */
export async function sendOrderPaidEmail(order: EmailPaidOrderPayload): Promise<void> {
  if (!order.userEmail) {
    return;
  }

  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    console.warn("[Email] RESEND_API_KEY belum diset — melewati pengiriman email invoice untuk order:", order.id);
    return;
  }

  const from = process.env.EMAIL_FROM?.trim() || "Apiao Boost <onboarding@resend.dev>";
  const baseUrl = (
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXTAUTH_URL ||
    "http://localhost:3000"
  ).replace(/\/+$/, "");

  const invoiceUrl = `${baseUrl}/invoice/${order.id}`;
  const trackUrl = `${baseUrl}/lacak-pesanan?id=${order.id}`;
  const services = extractServiceItemsFromOrder(order.metadata, order.items);

  const rowsHtml = services
    .map(
      (s) => `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #e2e8f0;color:#1e293b;font-size:14px;">
          <strong>${escapeHtml(s.label)}</strong>
          ${s.detail ? `<div style="color:#64748b;font-size:12px;margin-top:2px;">${escapeHtml(s.detail)}</div>` : ""}
        </td>
        <td style="padding:10px 0;border-bottom:1px solid #e2e8f0;text-align:right;color:#0f172a;font-size:14px;font-weight:600;white-space:nowrap;">
          ${formatRupiah(s.price)}
        </td>
      </tr>`,
    )
    .join("");

  const discountRowHtml =
    order.discountAmount > 0
      ? `<tr>
          <td style="padding:8px 0;color:#059669;font-size:14px;">Diskon Kode Promo</td>
          <td style="padding:8px 0;text-align:right;color:#059669;font-size:14px;font-weight:700;">-${formatRupiah(order.discountAmount)}</td>
        </tr>`
      : "";

  const html = `
  <div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#f8fafc;padding:24px;">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
      <div style="background:#0f172a;color:#ffffff;padding:24px;">
        <p style="margin:0;font-size:12px;letter-spacing:0.15em;text-transform:uppercase;color:#38bdf8;font-weight:700;">Apiao Boost</p>
        <h1 style="margin:8px 0 0;font-size:20px;">Pembayaran Berhasil Dikonfirmasi</h1>
      </div>
      <div style="padding:24px;">
        <p style="margin:0 0 16px;color:#334155;font-size:14px;line-height:1.6;">
          Terima kasih telah memesan di <strong>Apiao Boost</strong>. Pembayaran Anda telah kami terima dan pesanan kini masuk antrean pengerjaan. Tim booster kami akan segera menghubungi Nomor WhatsApp Anda untuk koordinasi login / OTP.
        </p>
        <div style="background:#f1f5f9;border-radius:12px;padding:14px 16px;margin-bottom:20px;font-size:13px;color:#334155;">
          <div><strong>No Invoice:</strong> <code style="font-family:monospace;">${escapeHtml(order.id)}</code></div>
          <div style="margin-top:4px;"><strong>Server:</strong> ${escapeHtml(order.gameServer || "-")} · <strong>Metode Bayar:</strong> ${escapeHtml(order.paymentMethod || "-")}</div>
        </div>
        <table style="width:100%;border-collapse:collapse;margin-bottom:16px;">
          ${rowsHtml}
          ${discountRowHtml}
          <tr>
            <td style="padding:14px 0 0;font-size:15px;font-weight:700;color:#0f172a;">Total Dibayar</td>
            <td style="padding:14px 0 0;text-align:right;font-size:18px;font-weight:800;color:#1d4ed8;">${formatRupiah(order.totalAmount)}</td>
          </tr>
        </table>
        <div style="margin-top:24px;text-align:center;">
          <a href="${trackUrl}" style="display:inline-block;background:#06b6d4;color:#020617;text-decoration:none;font-weight:700;font-size:14px;padding:12px 22px;border-radius:10px;margin-right:8px;">
            Lacak Progres Pesanan
          </a>
          <a href="${invoiceUrl}" style="display:inline-block;background:#e2e8f0;color:#0f172a;text-decoration:none;font-weight:600;font-size:14px;padding:12px 18px;border-radius:10px;">
            Lihat Invoice
          </a>
        </div>
      </div>
      <div style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:16px 24px;text-align:center;color:#64748b;font-size:12px;">
        © ${new Date().getFullYear()} Apiao Boost. Email ini dikirim otomatis, mohon tidak membalas langsung.
      </div>
    </div>
  </div>`;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [order.userEmail],
        subject: `[Apiao Boost] Pembayaran Berhasil — Invoice ${order.id.slice(0, 8).toUpperCase()}`,
        html,
      }),
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) {
      console.error("[Email] Resend gagal:", res.status, await res.text().catch(() => ""));
    }
  } catch (err) {
    console.error("[Email] Error saat mengirim email Resend:", err);
  }
}
