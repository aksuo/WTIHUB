import { NextResponse } from 'next/server';
import { createSupabaseServiceClient } from '@/infrastructure/supabase/server-client';
import { requireAdminUser } from '@/lib/auth';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const access = await requireAdminUser();
  if (!access.ok) return access.response;

  const supabase = createSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ error: 'supabase_not_configured' }, { status: 503 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  const action = String(body.action ?? '');

  if (action === 'toggle_smp') {
    const smpId = String(body.smpId ?? '');
    const status = body.status === 'open' ? 'open' : 'locked';
    if (!smpId) {
      return NextResponse.json({ error: 'missing_smp_id' }, { status: 400 });
    }

    const { error } = await supabase.from('smps').update({ status }).eq('id', smpId);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true, status });
  }

  if (action === 'set_active_week') {
    const weekNumber = Number(body.weekNumber);
    if (!Number.isInteger(weekNumber) || weekNumber < 1 || weekNumber > 4) {
      return NextResponse.json({ error: 'invalid_week_number' }, { status: 400 });
    }

    const { data: activeCap, error } = await supabase.rpc('set_active_cobblemon_week', {
      p_week_number: weekNumber,
      p_admin_id: access.user.id,
    });
    if (error || activeCap === null) {
      console.error('Failed to set active Cobblemon week:', error);
      const conflict = error?.message.includes('active championship');
      return NextResponse.json(
        {
          error: conflict ? 'championship_active' : 'active_week_update_failed',
          message: conflict
            ? 'Finalize o campeonato ativo antes de trocar de liga.'
            : 'Não foi possível ativar a liga. Verifique o banco e tente novamente.',
        },
        { status: conflict ? 409 : 500 }
      );
    }

    return NextResponse.json({ ok: true, activeWeek: weekNumber, levelCap: activeCap });
  }

  if (action === 'start_week_timer') {
    const { data, error } = await supabase.rpc('start_active_cobblemon_week_timer', {
      p_admin_id: access.user.id,
    });
    if (error) {
      console.error('Failed to start active Cobblemon week timer:', error);
      const noActiveWeek = error.message.includes('no_active_week');
      return NextResponse.json(
        {
          error: noActiveWeek ? 'no_active_week' : 'week_timer_start_failed',
          message: noActiveWeek
            ? 'Defina uma semana ativa antes de iniciar o timer.'
            : 'Não foi possível iniciar o timer da semana.',
        },
        { status: noActiveWeek ? 409 : 500 }
      );
    }

    const timer = data?.[0];
    if (!timer) {
      return NextResponse.json({ error: 'week_timer_start_failed' }, { status: 500 });
    }
    return NextResponse.json({ ok: true, timer, alreadyStarted: timer.already_started });
  }

  if (action === 'set_week_timer_end') {
    const endAtValue = body.endAt;
    if (typeof endAtValue !== 'string' || !endAtValue.endsWith('Z')) {
      return NextResponse.json({ error: 'invalid_end_date' }, { status: 400 });
    }
    const endAt = new Date(endAtValue);
    if (!Number.isFinite(endAt.getTime())) {
      return NextResponse.json({ error: 'invalid_end_date' }, { status: 400 });
    }

    const { data: activeWeeks, error: activeWeekError } = await supabase
      .from('cobblemon_weeks')
      .select('id, week_number, timer_started_at')
      .eq('status', 'active')
      .order('week_number', { ascending: true })
      .limit(2);
    if (activeWeekError) {
      console.error('Failed to find active week for timer update:', activeWeekError);
      return NextResponse.json({ error: 'week_timer_update_failed' }, { status: 500 });
    }
    if (!activeWeeks || activeWeeks.length !== 1) {
      return NextResponse.json(
        {
          error: 'active_week_unavailable',
          message: activeWeeks?.length
            ? 'Há mais de uma semana ativa; corrija o estado antes de editar o prazo.'
            : 'Defina uma semana ativa antes de editar o prazo.',
        },
        { status: 409 }
      );
    }

    const activeWeek = activeWeeks[0];
    const now = new Date().toISOString();
    const { data: updatedWeek, error: updateError } = await supabase
      .from('cobblemon_weeks')
      .update({
        timer_started_at: activeWeek.timer_started_at ?? now,
        timer_ends_at: endAt.toISOString(),
        updated_at: now,
      })
      .eq('id', activeWeek.id)
      .select('week_number, timer_started_at, timer_ends_at')
      .single();
    if (updateError) {
      console.error('Failed to update active week timer end:', updateError);
      return NextResponse.json({ error: 'week_timer_update_failed' }, { status: 500 });
    }

    return NextResponse.json({ ok: true, timer: updatedWeek });
  }

  return NextResponse.json({ error: 'unknown_action' }, { status: 400 });
}
