import { randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import { createSupabaseServiceClient } from '@/infrastructure/supabase/server-client';
import { SESSION_COOKIE, hashSessionToken, sessionTtlSeconds } from '@/lib/auth';
import { verifyPassword } from '@/lib/password';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ATTEMPT_LIMIT = 5;
const ATTEMPT_WINDOW_MS = 15 * 60 * 1000;
const attempts = new Map<string, { count: number; resetAt: number }>();

export async function POST(request: Request) {
  const supabase = createSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ error: 'supabase_not_configured' }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'invalid_credentials' }, { status: 400 });
  }

  const username = 'username' in body && typeof body.username === 'string'
    ? body.username.trim().toLowerCase()
    : '';
  const password = 'password' in body && typeof body.password === 'string' ? body.password : '';
  if (!username || !password || username.length > 64 || password.length > 256) {
    return NextResponse.json({ error: 'invalid_credentials' }, { status: 400 });
  }

  const address = request.headers.get('x-real-ip')
    ?? request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
    ?? 'unknown';
  const now = Date.now();
  const currentAttempt = attempts.get(address);
  if (currentAttempt && currentAttempt.resetAt > now && currentAttempt.count >= ATTEMPT_LIMIT) {
    return NextResponse.json({ error: 'too_many_attempts' }, { status: 429 });
  }
  if (!currentAttempt || currentAttempt.resetAt <= now) {
    attempts.set(address, { count: 1, resetAt: now + ATTEMPT_WINDOW_MS });
  } else {
    currentAttempt.count += 1;
  }

  const { data: user, error: userError } = await supabase
    .from('users')
    .select('id, username, display_name, role, password_hash')
    .eq('username', username)
    .maybeSingle();
  if (userError) {
    console.error('Failed to read WTI account for login:', userError);
    return NextResponse.json({ error: 'login_unavailable' }, { status: 503 });
  }

  let validPassword = false;
  if (user?.password_hash) {
    validPassword = await verifyPassword(password, user.password_hash);
  }
  if (!user || !validPassword) {
    return NextResponse.json({ error: 'invalid_credentials' }, { status: 401 });
  }

  attempts.delete(address);
  const token = randomBytes(32).toString('base64url');
  const { error: sessionError } = await supabase.from('user_sessions').insert({
    token_hash: hashSessionToken(token),
    user_id: user.id,
    expires_at: new Date(now + sessionTtlSeconds * 1000).toISOString(),
  });
  if (sessionError) {
    console.error('Failed to create WTI session:', sessionError);
    return NextResponse.json({ error: 'login_unavailable' }, { status: 503 });
  }

  const response = NextResponse.json({
    user: {
      id: user.id,
      username: user.username,
      display_name: user.display_name,
      role: user.role,
    },
  });
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: sessionTtlSeconds,
  });
  return response;
}
