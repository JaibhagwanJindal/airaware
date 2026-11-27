import { NextResponse } from 'next/server';
import { checkRateLimit, getClientRateLimitKey } from '@/lib/rate-limit';
import { historyQuerySchema } from '@/lib/validation/api.schemas';
import { getHistoricalAirQuality } from '@/services/air-quality/air-quality.service';

export async function GET(request: Request) {
  const rate = checkRateLimit(
    getClientRateLimitKey(request, 'aq-history'),
    60,
    60_000,
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded. Please try again shortly.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } },
    );
  }
  const { searchParams } = new URL(request.url);
  const parsed = historyQuerySchema.safeParse({
    lat: searchParams.get('lat'),
    lon: searchParams.get('lon'),
    days: searchParams.get('days') ?? undefined,
    refresh: searchParams.get('refresh') ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Invalid historical query parameters.',
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  try {
    const result = await getHistoricalAirQuality({
      latitude: parsed.data.lat,
      longitude: parsed.data.lon,
      days: parsed.data.days,
      forceRefresh: parsed.data.refresh,
    });
    return NextResponse.json(result, { status: 200 });
  } catch {
    return NextResponse.json(
      {
        error:
          'Unable to retrieve historical air-quality records right now.',
      },
      { status: 502 },
    );
  }
}
