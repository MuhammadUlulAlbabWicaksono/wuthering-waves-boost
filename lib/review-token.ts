import crypto from "node:crypto";

function getSigningSecret(): string {
  return process.env.NEXTAUTH_SECRET?.trim() || process.env.MIDTRANS_SERVER_KEY?.trim() || "apiao-review-fallback";
}

/**
 * Menghasilkan HMAC-SHA256 token deterministik untuk otorisasi pengisian ulasan satu-kali
 * pada halaman `/invoice/[id]` bagi pelanggan guest maupun login.
 */
export function createReviewToken(orderId: string): string {
  return crypto
    .createHmac("sha256", getSigningSecret())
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
  const expected = createReviewToken(orderId);
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(token.toLowerCase(), "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
