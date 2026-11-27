import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedSupabaseContext } from '@/lib/supabase/server';
import {
  saveLocationRequestSchema,
  setDefaultSavedLocationSchema,
} from '@/lib/validation/phase3.schemas';
import {
  deleteSavedLocation,
  listSavedLocations,
  saveUserLocation,
  setDefaultSavedLocation,
} from '@/services/user/user-data.service';

export async function GET() {
  const { supabase, user } = await getAuthenticatedSupabaseContext();
  if (!supabase) {
    return NextResponse.json(
      { error: 'Supabase is not configured.' },
      { status: 503 },
    );
  }
  if (!user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  const locations = await listSavedLocations(supabase, user.id);
  return NextResponse.json({ locations }, { status: 200 });
}

export async function POST(request: Request) {
  const { supabase, user } = await getAuthenticatedSupabaseContext();
  if (!supabase) {
    return NextResponse.json(
      { error: 'Supabase is not configured.' },
      { status: 503 },
    );
  }
  if (!user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = saveLocationRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Invalid location payload.',
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  try {
    const locations = await saveUserLocation(supabase, user, parsed.data);
    return NextResponse.json({ locations }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : 'Unable to save location.',
      },
      { status: 400 },
    );
  }
}

export async function PATCH(request: Request) {
  const { supabase, user } = await getAuthenticatedSupabaseContext();
  if (!supabase) {
    return NextResponse.json(
      { error: 'Supabase is not configured.' },
      { status: 503 },
    );
  }
  if (!user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = setDefaultSavedLocationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid saved location ID.' },
      { status: 400 },
    );
  }

  try {
    const locations = await setDefaultSavedLocation(
      supabase,
      user.id,
      parsed.data.savedLocationId,
    );
    return NextResponse.json({ locations }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: 'Unable to update preferred location.' },
      { status: 404 },
    );
  }
}

export async function DELETE(request: Request) {
  const { supabase, user } = await getAuthenticatedSupabaseContext();
  if (!supabase) {
    return NextResponse.json(
      { error: 'Supabase is not configured.' },
      { status: 503 },
    );
  }
  if (!user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const idParsed = z.string().uuid().safeParse(searchParams.get('id'));
  if (!idParsed.success) {
    return NextResponse.json(
      { error: 'Valid saved location id query param is required.' },
      { status: 400 },
    );
  }

  try {
    const locations = await deleteSavedLocation(
      supabase,
      user.id,
      idParsed.data,
    );
    return NextResponse.json({ locations }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: 'Unable to remove saved location.' },
      { status: 500 },
    );
  }
}
