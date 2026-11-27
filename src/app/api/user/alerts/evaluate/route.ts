import { NextResponse } from 'next/server';
import { getAuthenticatedSupabaseContext } from '@/lib/supabase/server';
import { evaluateAlertsForClient } from '@/services/user/user-data.service';

export async function POST() {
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

  try {
    const summary = await evaluateAlertsForClient(
      supabase,
      user.id,
      user.email ?? null,
    );
    return NextResponse.json(summary, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: 'Unable to evaluate alerts right now.' },
      { status: 500 },
    );
  }
}
