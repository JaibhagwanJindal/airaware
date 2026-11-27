import { NextResponse } from 'next/server';
import { enforceRateLimit } from '@/lib/api-helpers';
import { coordinatesQuerySchema } from '@/lib/validation/api.schemas';
import { getNearbyMonitoringStations } from '@/services/air-quality/air-quality.service';

export async function GET(request: Request) {
  const limited = enforceRateLimit(request, 'loc-stations');
  if (limited) return limited;
  const { searchParams } = new URL(request.url);
  const parsed = coordinatesQuerySchema.safeParse({
    lat: searchParams.get('lat'),
    lon: searchParams.get('lon'),
    refresh: searchParams.get('refresh') ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Invalid coordinates for nearby station lookup.',
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  try {
    const result = await getNearbyMonitoringStations({
      latitude: parsed.data.lat,
      longitude: parsed.data.lon,
      forceRefresh: parsed.data.refresh,
    });
    return NextResponse.json(result, { status: 200 });
  } catch {
    return NextResponse.json(
      {
        error: 'Unable to query nearby monitoring stations right now.',
      },
      { status: 502 },
    );
  }
}
