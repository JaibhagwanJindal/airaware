import { NextResponse } from 'next/server';
import { checkRateLimit, getClientRateLimitKey } from '@/lib/rate-limit';
import { coordinatesQuerySchema } from '@/lib/validation/api.schemas';
import { getCurrentAirQuality } from '@/services/air-quality/air-quality.service';

export async function GET(request: Request) {
  const rate = checkRateLimit(
    getClientRateLimitKey(request, 'aq-current'),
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
  const parsed = coordinatesQuerySchema.safeParse({
    lat: searchParams.get('lat'),
    lon: searchParams.get('lon'),
    name: searchParams.get('name') ?? undefined,
    refresh: searchParams.get('refresh') ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Invalid coordinates query parameters.',
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  try {
    const result = await getCurrentAirQuality({
      latitude: parsed.data.lat,
      longitude: parsed.data.lon,
      locationName: parsed.data.name,
      forceRefresh: parsed.data.refresh,
    });
    return NextResponse.json(result, { status: 200 });
  } catch {
    return NextResponse.json(
      {
        error:
          'Unable to retrieve live air-quality data from the upstream provider right now.',
      },
      { status: 502 },
    );
  }
}
