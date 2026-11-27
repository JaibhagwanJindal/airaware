import { NextResponse } from 'next/server';
import { enforceRateLimit } from '@/lib/api-helpers';
import { locationSearchQuerySchema } from '@/lib/validation/api.schemas';
import { searchLocations } from '@/services/locations/location.service';

export async function GET(request: Request) {
  const limited = enforceRateLimit(request, 'loc-search');
  if (limited) return limited;
  const { searchParams } = new URL(request.url);
  const parsed = locationSearchQuerySchema.safeParse({
    q: searchParams.get('q') ?? '',
    count: searchParams.get('count') ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Invalid location search query.',
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  try {
    const result = await searchLocations(parsed.data.q, parsed.data.count);
    return NextResponse.json(result, { status: 200 });
  } catch {
    return NextResponse.json(
      {
        error: 'Unable to reach location geocoding service right now.',
      },
      { status: 502 },
    );
  }
}
