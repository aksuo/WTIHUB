import { NextResponse } from 'next/server';
import { createSupabaseServiceClient } from '@/infrastructure/supabase/server-client';
import { requireAdminUser } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function readBody(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await request.json();
    return body && typeof body === 'object' && !Array.isArray(body)
      ? body as Record<string, unknown>
      : null;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  const access = await requireAdminUser();
  if (!access.ok) return access.response;

  const supabase = createSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ error: 'supabase_not_configured' }, { status: 503 });
  }

  const body = await readBody(request);
  if (!body) return NextResponse.json({ error: 'invalid_json' }, { status: 400 });

  if (body.action === 'open_registration') {
    const weekNumber = Number(body.weekNumber);
    const seasonNumber = Number(body.seasonNumber ?? 1);
    if (!Number.isInteger(weekNumber) || weekNumber < 1 || weekNumber > 4) {
      return NextResponse.json({ error: 'invalid_week_number' }, { status: 400 });
    }
    if (!Number.isInteger(seasonNumber) || seasonNumber < 1 || seasonNumber > 32767) {
      return NextResponse.json({ error: 'invalid_season_number' }, { status: 400 });
    }

    const title = typeof body.title === 'string' && body.title.trim()
      ? body.title.trim().slice(0, 120)
      : `Copa Cobblemon · Semana 0${weekNumber} · Temporada ${seasonNumber}`;
    const { data: eventId, error: startError } = await supabase.rpc('open_championship_registration', {
      p_week_number: weekNumber,
      p_season_number: seasonNumber,
      p_title: title,
      p_admin_id: access.user.id,
    });
    if (startError || !eventId) {
      console.error('Failed to open championship registration:', startError);
      const conflict = startError?.message.includes('already active')
        || startError?.message.includes('duplicate key')
        || startError?.message.includes('not active');
      return NextResponse.json(
        {
          error: conflict ? 'championship_conflict' : 'championship_start_failed',
          message: conflict
            ? 'Já existe um campeonato ativo, esta liga não está ativa ou esta temporada/semana já foi usada.'
            : 'Não foi possível abrir as inscrições. Verifique a configuração e tente novamente.',
        },
        { status: conflict ? 409 : 500 }
      );
    }

    return NextResponse.json({ ok: true, eventId });
  }

  if (body.action === 'draw_bracket') {
    const eventId = typeof body.eventId === 'string' ? body.eventId : '';
    if (!eventId) return NextResponse.json({ error: 'invalid_event_id' }, { status: 400 });

    const { error } = await supabase.rpc('draw_championship_bracket', {
      p_event_id: eventId,
      p_admin_id: access.user.id,
    });
    if (error) {
      console.error('Failed to draw championship bracket:', error);
      const conflict = error.message.includes('Exactly six')
        || error.message.includes('not accepting registrations');
      return NextResponse.json(
        {
          error: conflict ? 'bracket_not_ready' : 'bracket_draw_failed',
          message: conflict
            ? 'A chave só pode ser sorteada com seis inscrições e antes do encerramento das inscrições.'
            : 'Não foi possível sortear a chave. Tente novamente.',
        },
        { status: conflict ? 409 : 500 }
      );
    }

    return NextResponse.json({ ok: true });
  }

  if (body.action === 'record_match') {
    const matchId = typeof body.matchId === 'string' ? body.matchId : '';
    const winnerProfileId = typeof body.winnerProfileId === 'string' ? body.winnerProfileId : '';
    const resultMethod = typeof body.resultMethod === 'string' ? body.resultMethod : 'battle';
    if (!matchId || !winnerProfileId) {
      return NextResponse.json({ error: 'invalid_match_update' }, { status: 400 });
    }
    if (!['battle', 'forfeit', 'admin_decision'].includes(resultMethod)) {
      return NextResponse.json({ error: 'invalid_result_method' }, { status: 400 });
    }

    const { error } = await supabase.rpc('record_championship_result', {
      p_match_id: matchId,
      p_winner_profile_id: winnerProfileId,
      p_result_method: resultMethod,
      p_admin_id: access.user.id,
    });
    if (error) {
      console.error('Failed to record championship result:', error);
      const conflict = error.message.includes('already decided');
      return NextResponse.json(
        {
          error: conflict ? 'match_already_decided' : 'match_result_failed',
          message: conflict ? 'Este combate já foi confirmado.' : 'Não foi possível registrar o resultado.',
        },
        { status: conflict ? 409 : 500 }
      );
    }

    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: 'unknown_action' }, { status: 400 });
}
