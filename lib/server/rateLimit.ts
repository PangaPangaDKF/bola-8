import "server-only";

// Zero-dependency, in-memory sliding-window rate limiter (per server instance).

export type RateLimitResult = { ok: boolean; remaining: number; retryAfterSec: number };

const MAX_KEYS = 2000;
const hits = new Map<string, number[]>();

/** First x-forwarded-for hop, then x-real-ip, else "unknown". */
export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  const first = fwd?.split(",")[0]?.trim();
  if (first) return first;
  const real = req.headers.get("x-real-ip")?.trim();
  return real || "unknown";
}

function touch(key: string, stamps: number[]): void {
  // Re-insert so Map order = least recently used first.
  hits.delete(key);
  hits.set(key, stamps);
  while (hits.size > MAX_KEYS) {
    const oldest = hits.keys().next();
    if (oldest.done) break;
    hits.delete(oldest.value);
  }
}

export function rateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  const stamps = (hits.get(key) ?? []).filter((t) => t > now - windowMs);
  if (stamps.length >= limit) {
    touch(key, stamps);
    const retryAfterSec = Math.max(1, Math.ceil((stamps[0] + windowMs - now) / 1000));
    return { ok: false, remaining: 0, retryAfterSec };
  }
  stamps.push(now);
  touch(key, stamps);
  return { ok: true, remaining: limit - stamps.length, retryAfterSec: 0 };
}
