import { ISmpRepository } from '@/domain/repositories/i-smp-repository';
import { Smp, SmpMetadata } from '@/domain/entities/smp';
import { supabaseClient } from '../client';

export class SupabaseSmpRepository implements ISmpRepository {
  async findAll(): Promise<Smp[]> {
    const { data, error } = await supabaseClient
      .from('smps')
      .select('*')
      .order('display_order', { ascending: true });

    if (error) {
      console.error('Erro ao buscar SMPs:', error);
      return [];
    }

    return (data || []).map(this.mapToEntity);
  }

  async findBySlug(slug: string): Promise<Smp | null> {
    const { data, error } = await supabaseClient
      .from('smps')
      .select('*')
      .eq('slug', slug)
      .maybeSingle();

    if (error || !data) return null;
    return this.mapToEntity(data);
  }

  async findOpenOnly(): Promise<Smp[]> {
    const { data, error } = await supabaseClient
      .from('smps')
      .select('*')
      .eq('status', 'open')
      .order('display_order', { ascending: true });

    if (error) {
      console.error('Erro ao buscar SMPs abertos:', error);
      return [];
    }

    return (data || []).map(this.mapToEntity);
  }

  async updateStatus(id: string, status: 'open' | 'locked' | 'coming_soon'): Promise<void> {
    const { error } = await supabaseClient
      .from('smps')
      .update({ status })
      .eq('id', id);

    if (error) throw new Error(`Falha ao atualizar status do SMP: ${error.message}`);
  }

  private mapToEntity(row: any): Smp {
    return new Smp({
      id: row.id,
      slug: row.slug,
      name: row.name,
      description: row.description,
      status: row.status,
      isFeatured: row.is_featured,
      coverImage: row.cover_image,
      displayOrder: row.display_order,
      metadata: (row.metadata as SmpMetadata) || {},
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    });
  }
}
