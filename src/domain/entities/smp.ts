export type SmpStatus = 'open' | 'locked' | 'coming_soon';

export interface SmpMetadata {
  version?: string;
  fabric?: string;
  modpackUrl?: string;
  serverIp?: string;
  estimatedRelease?: string;
  [key: string]: unknown;
}

export interface SmpProps {
  id: string;
  slug: string;
  name: string;
  description: string;
  status: SmpStatus;
  isFeatured: boolean;
  coverImage?: string | null;
  displayOrder: number;
  metadata?: SmpMetadata;
  createdAt: Date;
  updatedAt: Date;
}

export class Smp {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly description: string;
  readonly status: SmpStatus;
  readonly isFeatured: boolean;
  readonly coverImage: string | null;
  readonly displayOrder: number;
  readonly metadata: SmpMetadata;
  readonly createdAt: Date;
  readonly updatedAt: Date;

  constructor(props: SmpProps) {
    this.id = props.id;
    this.slug = props.slug;
    this.name = props.name;
    this.description = props.description;
    this.status = props.status;
    this.isFeatured = props.isFeatured;
    this.coverImage = props.coverImage ?? null;
    this.displayOrder = props.displayOrder;
    this.metadata = props.metadata ?? {};
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  get isOpen(): boolean {
    return this.status === 'open';
  }

  get isLocked(): boolean {
    return this.status === 'locked';
  }

  get isComingSoon(): boolean {
    return this.status === 'coming_soon';
  }

  get route(): string {
    return `/${this.slug}`;
  }
}
