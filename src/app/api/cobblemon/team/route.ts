import { NextResponse } from 'next/server';
import type { PokemonTeamMember } from '@/domain/entities/cobblemon';
import { createSupabaseServiceClient } from '@/infrastructure/supabase/server-client';
import { getCurrentUser } from '@/lib/auth';
import type { Json } from '@/types/database.types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function parseTeamMember(value: unknown): PokemonTeamMember | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const member = value as Record<string, unknown>;
  if (
    typeof member.species !== 'string'
    || !member.species.trim()
    || member.species.length > 64
    || !Number.isInteger(member.level)
    || Number(member.level) < 1
    || Number(member.level) > 100
    || !Array.isArray(member.moves)
    || member.moves.length > 4
    || !member.moves.every((move) => typeof move === 'string' && move.length <= 64)
    || (member.nickname !== undefined && (typeof member.nickname !== 'string' || member.nickname.length > 64))
    || (member.item !== undefined && (typeof member.item !== 'string' || member.item.length > 64))
    || (member.ability !== undefined && (typeof member.ability !== 'string' || member.ability.length > 64))
    || (member.gender !== undefined && !['M', 'F', 'N'].includes(String(member.gender)))
    || (member.isShiny !== undefined && typeof member.isShiny !== 'boolean')
    || (member.spriteUrl !== undefined && (typeof member.spriteUrl !== 'string' || member.spriteUrl.length > 512))
  ) {
    return null;
  }

  return {
    species: member.species.trim(),
    level: Number(member.level),
    moves: member.moves.map((move) => String(move)),
    ...(typeof member.nickname === 'string' ? { nickname: member.nickname } : {}),
    ...(typeof member.item === 'string' ? { item: member.item } : {}),
    ...(typeof member.ability === 'string' ? { ability: member.ability } : {}),
    ...(member.gender === 'M' || member.gender === 'F' || member.gender === 'N'
      ? { gender: member.gender }
      : {}),
    ...(typeof member.isShiny === 'boolean' ? { isShiny: member.isShiny } : {}),
    ...(typeof member.spriteUrl === 'string' ? { spriteUrl: member.spriteUrl } : {}),
  };
}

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
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json({ error: 'invalid_team' }, { status: 400 });
  }

  const bodyRecord = body as Record<string, unknown>;
  const weekNumber = bodyRecord.weekNumber;
  const team = bodyRecord.team;
  if (!Number.isInteger(weekNumber) || Number(weekNumber) < 1 || Number(weekNumber) > 4) {
    return NextResponse.json({ error: 'invalid_week_number' }, { status: 400 });
  }
  if (!Array.isArray(team) || team.length > 6) {
    return NextResponse.json({ error: 'invalid_team' }, { status: 400 });
  }
  const parsedTeam = team.map(parseTeamMember);
  if (parsedTeam.some((member) => member === null)) {
    return NextResponse.json({ error: 'invalid_team' }, { status: 400 });
  }
  const normalizedTeam = parsedTeam.filter((member): member is PokemonTeamMember => member !== null);
  const teamJson: Json[] = normalizedTeam.map((member) => ({
    species: member.species,
    level: member.level,
    moves: member.moves,
    ...(member.nickname !== undefined ? { nickname: member.nickname } : {}),
    ...(member.item !== undefined ? { item: member.item } : {}),
    ...(member.ability !== undefined ? { ability: member.ability } : {}),
    ...(member.gender !== undefined ? { gender: member.gender } : {}),
    ...(member.isShiny !== undefined ? { isShiny: member.isShiny } : {}),
    ...(member.spriteUrl !== undefined ? { spriteUrl: member.spriteUrl } : {}),
  }));

  const { data: week, error: weekError } = await supabase
    .from('cobblemon_weeks')
    .select('id')
    .eq('week_number', Number(weekNumber))
    .eq('status', 'active')
    .maybeSingle();
  if (weekError) {
    console.error('Failed to find active league for team snapshot:', weekError);
    return NextResponse.json({ error: 'team_save_failed' }, { status: 500 });
  }
  if (!week) {
    return NextResponse.json(
      { error: 'league_not_active', message: 'O time só pode ser salvo para a liga ativa.' },
      { status: 409 }
    );
  }

  const { error } = await supabase.rpc('save_cobblemon_team', {
    p_profile_id: user.id,
    p_week_id: week.id,
    p_team: teamJson,
  });
  if (error) {
    console.error('Failed to save Cobblemon team:', error);
    return NextResponse.json({ error: 'team_save_failed' }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
