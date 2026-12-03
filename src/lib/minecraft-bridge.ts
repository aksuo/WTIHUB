import { timingSafeEqual } from 'node:crypto';
import { PokemonTeamMember } from '@/domain/entities/cobblemon';

interface BridgeTeamMember extends Omit<PokemonTeamMember, 'spriteUrl'> {}

export interface PartySyncPayload {
  minecraftUuid: string;
  minecraftUsername: string;
  team: BridgeTeamMember[];
}

export interface MatchResultPayload {
  playerAUuid: string;
  playerBUuid: string;
  winnerUuid: string | null;
  isDraw: boolean;
  battleId: string;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasOnlyKeys(record: Record<string, unknown>, allowedKeys: string[]): boolean {
  return Object.keys(record).every((key) => allowedKeys.includes(key));
}

function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_PATTERN.test(value);
}

function parseTeamMember(value: unknown): BridgeTeamMember | null {
  const allowedKeys = [
    'species',
    'nickname',
    'level',
    'item',
    'ability',
    'gender',
    'isShiny',
    'moves',
  ];
  if (!isRecord(value) || !hasOnlyKeys(value, allowedKeys)) return null;
  if (typeof value.species !== 'string' || value.species.trim().length === 0 || value.species.length > 80) {
    return null;
  }
  if (typeof value.level !== 'number' || !Number.isInteger(value.level) || value.level < 1 || value.level > 100) {
    return null;
  }
  if (!Array.isArray(value.moves) || value.moves.length > 4) return null;

  const moves: string[] = [];
  for (const move of value.moves) {
    if (typeof move !== 'string' || move.trim().length === 0 || move.length > 80) return null;
    moves.push(move.trim());
  }

  const optionalStringKeys = ['nickname', 'item', 'ability'] as const;
  for (const key of optionalStringKeys) {
    const field = value[key];
    if (field !== undefined && (typeof field !== 'string' || field.length > 80)) return null;
  }
  if (value.gender !== undefined && !['M', 'F', 'N'].includes(String(value.gender))) return null;
  if (value.isShiny !== undefined && typeof value.isShiny !== 'boolean') return null;

  const species = value.species
    .toLowerCase()
    .trim()
    .split(':')
    .pop()
    ?.replace(/_/g, '-');
  if (!species) return null;

  const member: BridgeTeamMember = { species, level: value.level, moves };
  if (typeof value.nickname === 'string') member.nickname = value.nickname.trim();
  if (typeof value.item === 'string') member.item = value.item.trim();
  if (typeof value.ability === 'string') member.ability = value.ability.trim();
  if (value.gender === 'M' || value.gender === 'F' || value.gender === 'N') member.gender = value.gender;
  if (typeof value.isShiny === 'boolean') member.isShiny = value.isShiny;
  return member;
}

export function parsePartySyncPayload(value: unknown): PartySyncPayload | null {
  if (
    !isRecord(value)
    || !hasOnlyKeys(value, ['minecraftUuid', 'minecraftUsername', 'team'])
    || !isUuid(value.minecraftUuid)
    || typeof value.minecraftUsername !== 'string'
    || !/^[a-z0-9_]{1,16}$/i.test(value.minecraftUsername)
    || !Array.isArray(value.team)
    || value.team.length > 6
  ) {
    return null;
  }

  const team: BridgeTeamMember[] = [];
  for (const valueMember of value.team) {
    const member = parseTeamMember(valueMember);
    if (!member) return null;
    team.push(member);
  }

  return {
    minecraftUuid: value.minecraftUuid,
    minecraftUsername: value.minecraftUsername.toLowerCase(),
    team,
  };
}

export function parseMatchResultPayload(value: unknown): MatchResultPayload | null {
  if (!isRecord(value) || !hasOnlyKeys(value, [
    'playerAUuid',
    'playerBUuid',
    'winnerUuid',
    'isDraw',
    'battleId',
  ])) {
    return null;
  }

  if (
    !isUuid(value.playerAUuid) ||
    !isUuid(value.playerBUuid) ||
    typeof value.isDraw !== 'boolean' ||
    typeof value.battleId !== 'string' ||
    value.battleId.trim().length === 0 ||
    value.battleId.length > 128
  ) {
    return null;
  }

  const winnerUuid = value.winnerUuid;
  if (value.isDraw) {
    if (winnerUuid !== undefined && winnerUuid !== null) return null;
    return {
      playerAUuid: value.playerAUuid,
      playerBUuid: value.playerBUuid,
      winnerUuid: null,
      isDraw: true,
      battleId: value.battleId.trim(),
    };
  }
  if (!isUuid(winnerUuid)) return null;

  return {
    playerAUuid: value.playerAUuid,
    playerBUuid: value.playerBUuid,
    winnerUuid,
    isDraw: false,
    battleId: value.battleId.trim(),
  };
}

export const MAX_BRIDGE_BODY_BYTES = 16 * 1024;

export function getBridgeAuthorizationError(request: Request): Response | null {
  const expectedToken = process.env.MINECRAFT_SYNC_TOKEN;
  if (!expectedToken || Buffer.byteLength(expectedToken, 'utf8') < 32) {
    return Response.json({ error: 'minecraft_bridge_not_configured' }, { status: 503 });
  }

  const authorization = request.headers.get('authorization');
  const providedToken = authorization?.match(/^Bearer (.+)$/i)?.[1];
  if (!providedToken) {
    return Response.json({ error: 'unauthorized' }, { status: 401 });
  }

  const expected = Buffer.from(expectedToken, 'utf8');
  const provided = Buffer.from(providedToken, 'utf8');
  if (expected.length !== provided.length || !timingSafeEqual(expected, provided)) {
    return Response.json({ error: 'unauthorized' }, { status: 401 });
  }

  return null;
}

export async function readBridgeJson(request: Request): Promise<
  | { ok: true; value: unknown }
  | { ok: false; response: Response }
> {
  const declaredLength = Number(request.headers.get('content-length') ?? 0);
  if (declaredLength > MAX_BRIDGE_BODY_BYTES) {
    return {
      ok: false,
      response: Response.json({ error: 'request_too_large' }, { status: 413 }),
    };
  }

  const text = await request.text();
  if (Buffer.byteLength(text, 'utf8') > MAX_BRIDGE_BODY_BYTES) {
    return {
      ok: false,
      response: Response.json({ error: 'request_too_large' }, { status: 413 }),
    };
  }

  try {
    return { ok: true, value: JSON.parse(text) as unknown };
  } catch {
    return {
      ok: false,
      response: Response.json({ error: 'invalid_json' }, { status: 400 }),
    };
  }
}
