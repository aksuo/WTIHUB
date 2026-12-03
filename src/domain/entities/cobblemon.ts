import { Profile } from './profile';

export type WeekStatus = 'active' | 'locked' | 'finished';

export interface WeekRule {
  title: string;
  description: string;
  category: string;
}

export interface AllowedCategory {
  category: string;
  items: string[];
}

export interface PokemonMove {
  name: string;
  type?: string;
}

export interface PokemonTeamMember {
  species: string;
  nickname?: string;
  level: number;
  item?: string;
  ability?: string;
  gender?: 'M' | 'F' | 'N';
  isShiny?: boolean;
  moves: string[];
  spriteUrl?: string;
}

export interface CobblemonWeekProps {
  id: string;
  weekNumber: number;
  title: string;
  levelCap: number;
  status: WeekStatus;
  artUrl?: string | null;
  rules: WeekRule[];
  allowedThings: AllowedCategory[];
  startDate?: Date | null;
  endDate?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export class CobblemonWeek {
  readonly id: string;
  readonly weekNumber: number;
  readonly title: string;
  readonly levelCap: number;
  readonly status: WeekStatus;
  readonly artUrl: string | null;
  readonly rules: WeekRule[];
  readonly allowedThings: AllowedCategory[];
  readonly startDate: Date | null;
  readonly endDate: Date | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;

  constructor(props: CobblemonWeekProps) {
    this.id = props.id;
    this.weekNumber = props.weekNumber;
    this.title = props.title;
    this.levelCap = props.levelCap;
    this.status = props.status;
    this.artUrl = props.artUrl ?? null;
    this.rules = props.rules;
    this.allowedThings = props.allowedThings;
    this.startDate = props.startDate ?? null;
    this.endDate = props.endDate ?? null;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  get isActive(): boolean {
    return this.status === 'active';
  }

  get isLocked(): boolean {
    return this.status === 'locked';
  }

  get isFinished(): boolean {
    return this.status === 'finished';
  }

  get isAccessible(): boolean {
    return this.isActive || this.isFinished;
  }
}

export interface CobblemonPlayerProps {
  id: string;
  profileId: string;
  weekId: string;
  points: number;
  badges: string[];
  team: PokemonTeamMember[];
  placement?: number | null;
  profile?: Profile;
  createdAt: Date;
  updatedAt: Date;
}

export class CobblemonPlayer {
  readonly id: string;
  readonly profileId: string;
  readonly weekId: string;
  readonly points: number;
  readonly badges: string[];
  readonly team: PokemonTeamMember[];
  readonly placement: number | null;
  readonly profile?: Profile;
  readonly createdAt: Date;
  readonly updatedAt: Date;

  constructor(props: CobblemonPlayerProps) {
    this.id = props.id;
    this.profileId = props.profileId;
    this.weekId = props.weekId;
    this.points = props.points;
    this.badges = props.badges;
    this.team = props.team;
    this.placement = props.placement ?? null;
    this.profile = props.profile;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  get teamCount(): number {
    return this.team.length;
  }

  get isFullTeam(): boolean {
    return this.team.length >= 6;
  }
}

export interface CobblemonResultProps {
  id: string;
  weekId: string;
  playerId: string;
  position: number;
  pointsEarned: number;
  notes?: string | null;
  player?: CobblemonPlayer;
  createdAt: Date;
}

export class CobblemonResult {
  readonly id: string;
  readonly weekId: string;
  readonly playerId: string;
  readonly position: number;
  readonly pointsEarned: number;
  readonly notes: string | null;
  readonly player?: CobblemonPlayer;
  readonly createdAt: Date;

  constructor(props: CobblemonResultProps) {
    this.id = props.id;
    this.weekId = props.weekId;
    this.playerId = props.playerId;
    this.position = props.position;
    this.pointsEarned = props.pointsEarned;
    this.notes = props.notes ?? null;
    this.player = props.player;
    this.createdAt = props.createdAt;
  }

  get isPodium(): boolean {
    return this.position <= 3;
  }
}
