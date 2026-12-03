import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { createSupabaseServiceClient } from '@/infrastructure/supabase/server-client';
import { SESSION_COOKIE, hashSessionToken } from '@/lib/auth';

export const runtime = 'nodejs';

export async function POST() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  const supabase = createSupabaseServiceClient();

  if (token && supabase) {
    const { error } = await supabase
      .from('user_sessions')
      .delete()
      .eq('token_hash', hashSessionToken(token));
    if (error) {
      console.error('Failed to revoke WTI session:', error);
      return NextResponse.json({ error: 'logout_failed' }, { status: 503 });
    }
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
  return response;
}
