import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedSupabaseContext } from '@/lib/supabase/server';
import {
  getConversationMessages,
  listUserConversations,
} from '@/services/user/user-data.service';

export async function GET(request: Request) {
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
  const conversationId = searchParams.get('id');

  if (conversationId) {
    const idParsed = z.string().uuid().safeParse(conversationId);
    if (!idParsed.success) {
      return NextResponse.json(
        { error: 'Invalid conversation ID.' },
        { status: 400 },
      );
    }
    const messages = await getConversationMessages(
      supabase,
      user.id,
      idParsed.data,
    );
    return NextResponse.json({ messages }, { status: 200 });
  }

  const conversations = await listUserConversations(supabase, user.id);
  return NextResponse.json({ conversations }, { status: 200 });
}
