import { NextResponse } from 'next/server';
import { getAuthenticatedSupabaseContext } from '@/lib/supabase/server';
import { userPreferencesSchema } from '@/lib/validation/phase3.schemas';
import {
  getOrCreateProfile,
  updateUserProfile,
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

  try {
    const profile = await getOrCreateProfile(supabase, user);
    return NextResponse.json({ profile }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: 'Unable to load user profile.' },
      { status: 500 },
    );
  }
}

export async function PUT(request: Request) {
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

  const parsed = userPreferencesSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Invalid profile preferences.',
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  try {
    const profile = await updateUserProfile(supabase, user, parsed.data);
    return NextResponse.json({ profile }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: 'Unable to save user preferences.' },
      { status: 500 },
    );
  }
}
