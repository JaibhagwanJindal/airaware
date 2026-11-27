import { NextResponse } from 'next/server';
import { getAuthenticatedSupabaseContext } from '@/lib/supabase/server';
import { notificationMarkReadSchema } from '@/lib/validation/phase3.schemas';
import {
  listNotifications,
  markNotificationsRead,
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

  const notifications = await listNotifications(supabase, user.id);
  return NextResponse.json({ notifications }, { status: 200 });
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

  const parsed = notificationMarkReadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid mark-read payload.' },
      { status: 400 },
    );
  }

  const notifications = await markNotificationsRead(
    supabase,
    user.id,
    parsed.data,
  );
  return NextResponse.json({ notifications }, { status: 200 });
}
