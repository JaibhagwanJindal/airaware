import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedSupabaseContext } from '@/lib/supabase/server';
import { upsertAlertRequestSchema } from '@/lib/validation/phase3.schemas';
import {
  deleteUserAlert,
  listUserAlerts,
  upsertUserAlert,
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

  const alerts = await listUserAlerts(supabase, user.id);
  return NextResponse.json({ alerts }, { status: 200 });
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

  const parsed = upsertAlertRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Invalid alert configuration.',
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  try {
    const alerts = await upsertUserAlert(supabase, user, parsed.data);
    return NextResponse.json({ alerts }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : 'Unable to save alert rule.',
      },
      { status: 500 },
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
      { error: 'Valid alert id query param is required.' },
      { status: 400 },
    );
  }

  try {
    const alerts = await deleteUserAlert(supabase, user.id, idParsed.data);
    return NextResponse.json({ alerts }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: 'Unable to delete alert rule.' },
      { status: 500 },
    );
  }
}
