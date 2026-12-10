import crypto from "node:crypto";

function getSigningSecret(): string | null {
  const secret = process.env.NEXTAUTH_SECRET?.trim() || process.env.MIDTRANS_SERVER_KEY?.trim();
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") return null;
  // shortcut: dev-only fallback when local .env lacks secrets, fail-closed in production
  return "apiao-dev-review-secret";
}

/**
 * Menghasilkan HMAC-SHA256 token deterministik untuk otorisasi pengisian ulasan satu-kali
 * pada halaman `/invoice/[id]` bagi pesanan lama (`userId === null`).
 * Fail-closed pada produksi apabila secret tidak terkonfigurasi.
 */
export function createReviewToken(orderId: string): string {
  const secret = getSigningSecret();
  if (!secret) {
    throw new Error("NEXTAUTH_SECRET atau MIDTRANS_SERVER_KEY wajib diset di produksi.");
  }
  return crypto
    .createHmac("sha256", secret)
    .update(`apiao-review:${orderId}`)
    .digest("hex");
}

/**
 * Verifikasi HMAC-SHA256 reviewToken secara constant-time.
 */
export function verifyReviewToken(orderId: string, token: unknown): boolean {
  if (typeof token !== "string" || !/^[0-9a-f]{64}$/i.test(token)) {
    return false;
  }
  const secret = getSigningSecret();
  if (!secret) {
    return false;
  }
  const expected = crypto
    .createHmac("sha256", secret)
    .update(`apiao-review:${orderId}`)
    .digest("hex");
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(token.toLowerCase(), "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
