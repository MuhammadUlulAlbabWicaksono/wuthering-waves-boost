/**
 * Validator input batas kepercayaan (trust boundaries) bersama untuk Server Actions & Route Handlers.
 * Diletakkan di `lib/` (bukan file `'use server'`) agar patuh aturan Next.js 16 Turbopack.
 */

export const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_REGEX.test(value.trim());
}

export function isValidEmail(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const clean = value.trim();
  return clean.length > 0 && clean.length <= 150 && EMAIL_REGEX.test(clean);
}

/**
 * Domain gambar bukti penyelesaian yang diizinkan — disinkronkan ketat dengan `images.remotePatterns` di `next.config.ts`.
 */
const ALLOWED_PROOF_EXACT_HOSTS = new Set([
  "i.imgur.com",
  "cdn.discordapp.com",
  "media.discordapp.net",
  "res.cloudinary.com",
]);

const ALLOWED_PROOF_SUFFIX_HOSTS = [
  ".public.blob.vercel-storage.com",
  ".blob.vercel-storage.com",
];

function isAllowedProofHostname(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (ALLOWED_PROOF_EXACT_HOSTS.has(host)) return true;
  return ALLOWED_PROOF_SUFFIX_HOSTS.some((suffix) => host.endsWith(suffix) && host.length > suffix.length);
}

/**
 * Validasi URL bukti pengerjaan: hanya menerima `https://` tanpa kredensial URL
 * dan hostname yang terdaftar di allowlist `next.config.ts`.
 */
export function isValidHttpsProofUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:") return false;
    if (!parsed.hostname || parsed.username || parsed.password) return false;
    return isAllowedProofHostname(parsed.hostname);
  } catch {
    return false;
  }
}
