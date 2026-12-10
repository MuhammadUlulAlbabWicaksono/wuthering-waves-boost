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
 * Validasi URL bukti pengerjaan: hanya menerima protokol `https://` yang sah
 * (menolak `javascript:`, `data:`, `http://`, atau URL tanpa hostname).
 */
export function isValidHttpsProofUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}
