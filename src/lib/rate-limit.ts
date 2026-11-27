interface RateLimitBucket {
  timestamps: number[];
  expiresAt: number;
}

const buckets = new Map<string, RateLimitBucket>();
const MAX_BUCKETS = 1000;

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

function pruneExpiredBuckets(now: number): void {
  if (buckets.size <= MAX_BUCKETS) return;
  for (const [key, bucket] of buckets.entries()) {
    if (bucket.expiresAt <= now) {
      buckets.delete(key);
    }
  }
}

/**
 * Sliding-window in-memory rate limiter.
 * Note: On serverless platforms (e.g. Vercel), this protects individual warm
 * function instances against burst abuse without requiring external Redis.
 */
export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number,
  now = Date.now(),
): RateLimitResult {
  pruneExpiredBuckets(now);
  const cutoff = now - windowMs;
  const existing = buckets.get(key);
  const recent = existing
    ? existing.timestamps.filter((ts) => ts > cutoff)
    : [];

  if (recent.length >= maxRequests) {
    const oldest = recent[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + windowMs - now) / 1000),
    );
    buckets.set(key, { timestamps: recent, expiresAt: now + windowMs });
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  recent.push(now);
  buckets.set(key, { timestamps: recent, expiresAt: now + windowMs });

  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - recent.length),
    retryAfterSeconds: 0,
  };
}

/**
 * Extracts client IP preferring platform-verified edge headers (x-vercel-forwarded-for,
 * x-real-ip) before falling back to x-forwarded-for.
 */
export function getClientRateLimitKey(request: Request, scope: string): string {
  const vercelIp = request.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim();
  const realIp = request.headers.get('x-real-ip')?.trim();
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const ip = vercelIp || realIp || forwarded || 'local-client';
  return `${scope}:${ip}`;
}
