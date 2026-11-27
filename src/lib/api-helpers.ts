import { NextResponse } from 'next/server';
import { checkRateLimit, getClientRateLimitKey } from '@/lib/rate-limit';

/**
 * Applies per-IP rate limiting to a public route handler and returns a 429
 * NextResponse if the quota is exceeded, or null when the request is allowed.
 */
export function enforceRateLimit(
  request: Request,
  bucket: string,
  limit = 60,
  windowMs = 60_000,
): NextResponse | null {
  const rate = checkRateLimit(
    getClientRateLimitKey(request, bucket),
    limit,
    windowMs,
  );
  if (rate.allowed) return null;

  return NextResponse.json(
    { error: 'Rate limit exceeded. Please try again shortly.' },
    {
      status: 429,
      headers: { 'Retry-After': String(rate.retryAfterSeconds) },
    },
  );
}
