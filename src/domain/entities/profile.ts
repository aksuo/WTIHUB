export type UserRole = 'user' | 'admin';

export interface ProfileProps {
  id: string;
  username: string;
  displayName: string;
  avatarUrl?: string | null;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}

export class Profile {
  readonly id: string;
  readonly username: string;
  readonly displayName: string;
  readonly avatarUrl: string | null;
  readonly role: UserRole;
  readonly createdAt: Date;
  readonly updatedAt: Date;

  constructor(props: ProfileProps) {
    this.id = props.id;
    this.username = props.username;
    this.displayName = props.displayName;
    this.avatarUrl = props.avatarUrl ?? null;
    this.role = props.role;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  get isAdmin(): boolean {
    return this.role === 'admin';
  }

  get initials(): string {
    return this.displayName
      .split(' ')
      .map((part) => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  }
}
