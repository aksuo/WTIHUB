import { Smp } from '../entities/smp';

export interface ISmpRepository {
  findAll(): Promise<Smp[]>;
  findBySlug(slug: string): Promise<Smp | null>;
  findOpenOnly(): Promise<Smp[]>;
  updateStatus(id: string, status: 'open' | 'locked' | 'coming_soon'): Promise<void>;
}
