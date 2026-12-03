import 'server-only';

import { createHash } from 'node:crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { createSupabaseServiceClient } from '@/infrastructure/supabase/server-client';

export const SESSION_COOKIE = 'wti_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 14;

export interface AuthenticatedUser {
  id: string;
  username: string;
  display_name: string;
  role: 'user' | 'admin';
}

export type AdminUserResult =
  | { ok: true; user: AuthenticatedUser }
  | { ok: false; response: NextResponse };

export function hashSessionToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const supabase = createSupabaseServiceClient();
  if (!supabase) return null;

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const { data: session, error: sessionError } = await supabase
    .from('user_sessions')
    .select('user_id')
    .eq('token_hash', hashSessionToken(token))
    .gt('expires_at', new Date().toISOString())
    .maybeSingle();

  if (sessionError) {
    console.error('Failed to validate WTI session:', sessionError);
    return null;
  }
  if (!session) return null;

  const { data: user, error: userError } = await supabase
    .from('users')
    .select('id, username, display_name, role')
    .eq('id', session.user_id)
    .maybeSingle();

  if (userError) {
    console.error('Failed to load WTI account:', userError);
    return null;
  }
  return user;
}

export async function requireAdminUser(): Promise<AdminUserResult> {
  if (!createSupabaseServiceClient()) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'supabase_not_configured' }, { status: 503 }),
    };
  }

  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, response: NextResponse.json({ error: 'unauthorized' }, { status: 401 }) };
  }
  if (user.role !== 'admin') {
    return { ok: false, response: NextResponse.json({ error: 'forbidden' }, { status: 403 }) };
  }
  return { ok: true, user };
}

export const sessionTtlSeconds = SESSION_TTL_SECONDS;
