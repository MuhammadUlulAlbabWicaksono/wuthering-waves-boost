/**
 * Rate Limiter utilitas untuk Apiao Boost (server-only helper di `lib/`, bukan `'use server'`).
 *
 * - Default: sliding-window in-memory berbasis Map dengan pembersihan entry kedaluwarsa (bounded memory).
 * - Opsional multi-instance (Vercel Production): otomatis memakai Upstash Redis REST API
 *   apabila `UPSTASH_REDIS_REST_URL` dan `UPSTASH_REDIS_REST_TOKEN` tersedia di environment.
 */

export interface RateLimitOptions {
  limit: number;
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

const MAX_BUCKETS = 5_000;
const buckets = new Map<string, number[]>();
let lastPruneAt = 0;

function pruneBuckets(now: number, maxAgeMs: number): void {
  if (now - lastPruneAt < 30_000 && buckets.size < MAX_BUCKETS) return;
  lastPruneAt = now;
  const cutoff = now - maxAgeMs;
  for (const [key, timestamps] of buckets) {
    const fresh = timestamps.filter((ts) => ts > cutoff);
    if (fresh.length === 0) {
      buckets.delete(key);
    } else if (fresh.length !== timestamps.length) {
      buckets.set(key, fresh);
    }
  }
  // Hard cap fallback jika terjadi flood dengan key unik masif
  if (buckets.size > MAX_BUCKETS) {
    const excess = buckets.size - MAX_BUCKETS;
    let removed = 0;
    for (const key of buckets.keys()) {
      buckets.delete(key);
      removed++;
      if (removed >= excess) break;
    }
  }
}

function checkInMemoryRateLimit(key: string, options: RateLimitOptions): RateLimitResult {
  const now = Date.now();
  const { limit, windowMs } = options;
  pruneBuckets(now, Math.max(windowMs, 60_000));

  const windowStart = now - windowMs;
  const existing = buckets.get(key) ?? [];
  const fresh = existing.filter((ts) => ts > windowStart);

  if (fresh.length >= limit) {
    const oldest = fresh[0] ?? now;
    buckets.set(key, fresh);
    return {
      allowed: false,
      remaining: 0,
      resetAt: oldest + windowMs,
    };
  }

  fresh.push(now);
  buckets.set(key, fresh);
  return {
    allowed: true,
    remaining: Math.max(0, limit - fresh.length),
    resetAt: fresh[0] + windowMs,
  };
}

async function checkUpstashRateLimit(
  url: string,
  token: string,
  key: string,
  options: RateLimitOptions,
): Promise<RateLimitResult> {
  const now = Date.now();
  const { limit, windowMs } = options;
  const redisKey = `rl:apiao:${key}`;
  const windowSec = Math.max(1, Math.ceil(windowMs / 1000));

  // Pipeline: INCR key, PTTL key; jika baru dibuat (count === 1), EXPIRE key windowSec
  const baseUrl = url.replace(/\/$/, "");
  const res = await fetch(`${baseUrl}/pipeline`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify([
      ["INCR", redisKey],
      ["PTTL", redisKey],
    ]),
    signal: AbortSignal.timeout(2500),
  });

  if (!res.ok) {
    throw new Error(`Upstash REST status ${res.status}`);
  }

  const results = (await res.json()) as Array<{ result?: number }>;
  const count = Number(results?.[0]?.result ?? 1);
  let pttl = Number(results?.[1]?.result ?? -1);

  if (count === 1 || pttl < 0) {
    await fetch(`${baseUrl}/expire/${encodeURIComponent(redisKey)}/${windowSec}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(2000),
    }).catch(() => undefined);
    pttl = windowMs;
  }

  return {
    allowed: count <= limit,
    remaining: Math.max(0, limit - count),
    resetAt: now + Math.max(0, pttl),
  };
}

/**
 * Mengekstrak alamat IP klien dari Web Headers (`next/headers` atau `req.headers`).
 * Memprioritaskan header yang disuntikkan reverse proxy terpercaya (Vercel/Cloudflare/Nginx)
 * sebelum jatuh ke `x-forwarded-for` agar tidak mudah di-spoof.
 */
export function getClientIpFromHeaders(headerList: Headers): string {
  const vercelIp = headerList.get("x-vercel-forwarded-for")?.split(",")[0]?.trim();
  if (vercelIp) return vercelIp;

  const cfIp = headerList.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;

  const realIp = headerList.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const xff = headerList.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }

  return "unknown";
}

/**
 * Memeriksa batas request per key dalam jendela waktu `windowMs`.
 * Secara otomatis memakai Upstash Redis REST bila env tersedia, dan fallback aman ke in-memory Map.
 */
export async function checkRateLimit(
  key: string,
  options: RateLimitOptions,
): Promise<RateLimitResult> {
  const upstashUrl = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();

  if (upstashUrl && upstashToken) {
    try {
      return await checkUpstashRateLimit(upstashUrl, upstashToken, key, options);
    } catch (err) {
      console.warn("[rate-limit] Upstash gagal, fallback ke in-memory:", err);
    }
  }

  return checkInMemoryRateLimit(key, options);
}
