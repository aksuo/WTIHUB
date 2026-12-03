import { NextResponse } from 'next/server';
import { createSupabaseServiceClient } from '@/infrastructure/supabase/server-client';
import { getCurrentUser } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const supabase = createSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ error: 'supabase_not_configured' }, { status: 503 });
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }
  const eventId = body && typeof body === 'object' && 'eventId' in body
    && typeof body.eventId === 'string'
    ? body.eventId
    : '';
  if (!eventId) {
    return NextResponse.json({ error: 'invalid_event_id' }, { status: 400 });
  }

  const { data: registered, error } = await supabase.rpc('register_championship_participant', {
    p_event_id: eventId,
    p_profile_id: user.id,
  });
  if (error) {
    console.error('Failed to register championship participant:', error);
    const conflict = error.message.includes('full')
      || error.message.includes('closed')
      || error.message.includes('not found');
    return NextResponse.json(
      {
        error: conflict ? 'registration_unavailable' : 'registration_failed',
        message: conflict
          ? 'As inscrições estão encerradas ou as seis vagas já foram preenchidas.'
          : 'Não foi possível concluir a inscrição. Tente novamente.',
      },
      { status: conflict ? 409 : 500 }
    );
  }

  return NextResponse.json({ ok: true, alreadyRegistered: registered === false });
}
