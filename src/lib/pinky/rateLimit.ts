interface RateBucket {
  tokens: number;
  lastRefillMs: number;
  windowStartMs: number;
  windowCount: number;
}

const buckets = new Map<string, RateBucket>();

const MAX_BURST_TOKENS = 12;
const REFILL_PER_SEC = 0.35; // ~21 requests/minute sustained per IP
const WINDOW_MS = 60_000;
const WINDOW_MAX = 25;

/**
 * Lightweight in-memory token bucket + per-minute ceiling protecting Gemini quota.
 */
export function checkPinkyRateLimit(clientKey: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  let bucket = buckets.get(clientKey);
  if (!bucket) {
    bucket = {
      tokens: MAX_BURST_TOKENS,
      lastRefillMs: now,
      windowStartMs: now,
      windowCount: 0,
    };
    buckets.set(clientKey, bucket);
  }

  const elapsedSec = Math.max(0, (now - bucket.lastRefillMs) / 1000);
  bucket.tokens = Math.min(MAX_BURST_TOKENS, bucket.tokens + elapsedSec * REFILL_PER_SEC);
  bucket.lastRefillMs = now;

  if (now - bucket.windowStartMs > WINDOW_MS) {
    bucket.windowStartMs = now;
    bucket.windowCount = 0;
  }

  if (bucket.windowCount >= WINDOW_MAX) {
    const retryAfterSec = Math.max(1, Math.ceil((bucket.windowStartMs + WINDOW_MS - now) / 1000));
    return { allowed: false, retryAfterSec };
  }

  if (bucket.tokens < 1) {
    const retryAfterSec = Math.max(1, Math.ceil((1 - bucket.tokens) / REFILL_PER_SEC));
    return { allowed: false, retryAfterSec };
  }

  bucket.tokens -= 1;
  bucket.windowCount += 1;

  // Periodic map bound cleanup to avoid unbounded memory growth on long-lived servers
  if (buckets.size > 2000) {
    for (const [k, b] of buckets.entries()) {
      if (now - b.lastRefillMs > WINDOW_MS * 5) {
        buckets.delete(k);
      }
    }
  }

  return { allowed: true, retryAfterSec: 0 };
}
