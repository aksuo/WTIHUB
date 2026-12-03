import { NextResponse } from 'next/server';
import type { PokemonTeamMember } from '@/domain/entities/cobblemon';
import { createSupabaseServiceClient } from '@/infrastructure/supabase/server-client';
import { getCurrentUser } from '@/lib/auth';
import { trainerSpriteById, trainerSpriteFor } from '@/lib/trainer-sprites';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function parsePokemonTeamMember(value: unknown): PokemonTeamMember | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
  const member = value as Record<string, unknown>;
  if (typeof member.species !== 'string' || typeof member.level !== 'number') return null;
  const moves = Array.isArray(member.moves)
    ? member.moves.filter((move): move is string => typeof move === 'string')
    : [];
  return {
    species: member.species,
    level: member.level,
    moves,
    ...(typeof member.nickname === 'string' ? { nickname: member.nickname } : {}),
    ...(typeof member.item === 'string' ? { item: member.item } : {}),
    ...(typeof member.ability === 'string' ? { ability: member.ability } : {}),
    ...(member.gender === 'M' || member.gender === 'F' || member.gender === 'N'
      ? { gender: member.gender }
      : {}),
    ...(typeof member.isShiny === 'boolean' ? { isShiny: member.isShiny } : {}),
  };
}

function parseTeam(value: unknown): PokemonTeamMember[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry) => {
    const member = parsePokemonTeamMember(entry);
    return member ? [member] : [];
  });
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const supabase = createSupabaseServiceClient();
  if (!supabase) return NextResponse.json({ error: 'supabase_not_configured' }, { status: 503 });

  const [profileResult, teamResult] = await Promise.all([
    supabase.from('profiles').select('avatar_url').eq('id', user.id).maybeSingle(),
    supabase.from('minecraft_live_teams').select('team').eq('profile_id', user.id).maybeSingle(),
  ]);
  if (profileResult.error || teamResult.error) {
    console.error('Failed to load trainer profile:', profileResult.error ?? teamResult.error);
    return NextResponse.json({ error: 'profile_unavailable' }, { status: 502 });
  }

  let teamValue: unknown = teamResult.data?.team;
  if (!teamResult.data) {
    const activeWeekResult = await supabase
      .from('cobblemon_weeks')
      .select('id')
      .eq('status', 'active')
      .maybeSingle();
    if (activeWeekResult.error) {
      console.error('Failed to find the active week for trainer profile:', activeWeekResult.error);
      return NextResponse.json({ error: 'profile_unavailable' }, { status: 502 });
    }
    if (activeWeekResult.data) {
      const savedTeamResult = await supabase
        .from('cobblemon_players')
        .select('team')
        .eq('profile_id', user.id)
        .eq('week_id', activeWeekResult.data.id)
        .maybeSingle();
      if (savedTeamResult.error) {
        console.error('Failed to load saved team for trainer profile:', savedTeamResult.error);
        return NextResponse.json({ error: 'profile_unavailable' }, { status: 502 });
      }
      teamValue = savedTeamResult.data?.team;
    }
  }

  const avatarUrl = profileResult.data?.avatar_url
    ?? trainerSpriteFor(user.username)?.src
    ?? null;

  return NextResponse.json({
    avatarUrl,
    team: parseTeam(teamValue),
  }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const supabase = createSupabaseServiceClient();
  if (!supabase) return NextResponse.json({ error: 'supabase_not_configured' }, { status: 503 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }
  const spriteId = body && typeof body === 'object' && 'spriteId' in body
    && typeof body.spriteId === 'string'
    ? body.spriteId
    : '';
  const sprite = trainerSpriteById(spriteId);
  if (!sprite) return NextResponse.json({ error: 'invalid_sprite' }, { status: 400 });

  const { data, error } = await supabase
    .from('profiles')
    .update({ avatar_url: sprite.src })
    .eq('id', user.id)
    .select('avatar_url')
    .maybeSingle();
  if (error) {
    console.error('Failed to save trainer sprite:', error);
    return NextResponse.json({ error: 'sprite_update_failed' }, { status: 502 });
  }
  if (!data) return NextResponse.json({ error: 'profile_not_found' }, { status: 404 });

  return NextResponse.json({ avatarUrl: data.avatar_url });
}
