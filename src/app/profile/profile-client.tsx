'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Shield, Users, LogOut } from 'lucide-react';
import type { AuthenticatedUser } from '@/lib/auth';
import type { PokemonTeamMember } from '@/domain/entities/cobblemon';
import { TrainerAvatar } from '@/components/layout/trainer-avatar';
import { TRAINER_SPRITES } from '@/lib/trainer-sprites';

interface ProfileData {
  avatarUrl: string | null;
  team: PokemonTeamMember[];
}

export function ProfileClient({ user }: { user: AuthenticatedUser }) {
  const router = useRouter();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingSprite, setSavingSprite] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [logoutBusy, setLogoutBusy] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/profile', { cache: 'no-store' })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error ?? 'profile_unavailable');
        if (active) setProfile(result);
      })
      .catch(() => {
        if (active) setError('Não foi possível carregar seu perfil agora.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const selectSprite = async (spriteId: string) => {
    setSavingSprite(spriteId);
    setError('');
    try {
      const response = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ spriteId }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'sprite_update_failed');
      setProfile((current) => current ? { ...current, avatarUrl: result.avatarUrl } : current);
    } catch {
      setError('Não foi possível salvar o sprite. Tente novamente.');
    } finally {
      setSavingSprite(null);
    }
  };

  const logout = async () => {
    setLogoutBusy(true);
    setError('');
    try {
      const response = await fetch('/api/auth/logout', { method: 'POST' });
      if (!response.ok) throw new Error('logout_failed');
      router.replace('/login');
      router.refresh();
    } catch {
      setError('Não foi possível encerrar a sessão. Tente novamente.');
      setLogoutBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div className="flex items-center gap-4">
          <TrainerAvatar
            username={user.username}
            displayName={user.display_name}
            avatarUrl={profile?.avatarUrl}
            size={76}
          />
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#2bb8ff]">
              PERFIL DO TREINADOR
            </p>
            <h1 className="pixel-heading mt-1 text-3xl uppercase text-white">{user.display_name}</h1>
            <p className="font-mono text-xs text-slate-400">@{user.username}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={logout}
          disabled={logoutBusy}
          className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#0d111d] px-4 py-2 font-mono text-xs font-bold uppercase text-slate-200 hover:border-rose-400/60 disabled:opacity-50"
        >
          <LogOut className="h-4 w-4" />
          {logoutBusy ? 'Saindo...' : 'Sair'}
        </button>
      </header>

      {error && (
        <p role="alert" className="border border-rose-500/40 bg-rose-950/30 px-4 py-3 font-mono text-xs text-rose-200">
          {error}
        </p>
      )}

      {user.role === 'admin' && (
        <Link
          href="/admin"
          className="inline-flex items-center gap-2 rounded-xl border border-[#2bb8ff]/40 bg-[#2bb8ff]/10 px-4 py-3 font-mono text-xs font-bold uppercase text-[#7dd3fc] hover:bg-[#2bb8ff]/20"
        >
          <Shield className="h-4 w-4" />
          Abrir painel administrativo
        </Link>
      )}

      <section className="space-y-4 rounded-2xl border border-white/10 bg-[#0d111d] p-5 sm:p-6">
        <div>
          <h2 className="pixel-heading text-xl uppercase text-white">Seu sprite</h2>
          <p className="mt-1 font-mono text-xs text-slate-400">
            Escolha como seu treinador aparece nas telas da Copa.
          </p>
        </div>
        {loading ? (
          <p className="font-mono text-xs text-slate-400">Carregando opções...</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {TRAINER_SPRITES.map((sprite) => {
              const selected = profile?.avatarUrl === sprite.src;
              return (
                <button
                  key={sprite.id}
                  type="button"
                  aria-pressed={selected}
                  disabled={savingSprite !== null}
                  onClick={() => selectSprite(sprite.id)}
                  className={`flex flex-col items-center gap-2 rounded-xl border p-3 transition disabled:opacity-50 ${
                    selected
                      ? 'border-[#4ade80] bg-[#4ade80]/10'
                      : 'border-white/10 bg-[#070911] hover:border-[#2bb8ff]/60'
                  }`}
                >
                  <Image
                    src={sprite.src}
                    alt={`Sprite ${sprite.name}`}
                    width={88}
                    height={88}
                    className="h-20 w-20 object-contain [image-rendering:pixelated]"
                  />
                  <span className="font-mono text-xs font-bold text-white">{sprite.name}</span>
                  {savingSprite === sprite.id && (
                    <span className="font-mono text-[10px] text-[#7dd3fc]">Salvando...</span>
                  )}
                  {selected && savingSprite === null && (
                    <span className="font-mono text-[10px] uppercase text-[#4ade80]">Selecionado</span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </section>

      <section className="space-y-4 rounded-2xl border border-white/10 bg-[#0d111d] p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-[#4ade80]" />
          <div>
            <h2 className="pixel-heading text-xl uppercase text-white">Time atual</h2>
            <p className="mt-1 font-mono text-xs text-slate-400">
              Sincronizado do servidor Minecraft.
            </p>
          </div>
        </div>
        {loading ? (
          <p className="font-mono text-xs text-slate-400">Carregando time...</p>
        ) : profile?.team.length ? (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {profile.team.map((pokemon, index) => (
              <div
                key={`${pokemon.species}-${index}`}
                className="flex items-center justify-between rounded-lg border border-white/10 bg-[#070911] px-3 py-2"
              >
                <span className="font-mono text-xs font-bold text-white">
                  {pokemon.nickname?.trim() || pokemon.species}
                </span>
                <span className="font-mono text-[11px] text-slate-400">Nv. {pokemon.level}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="font-mono text-xs text-slate-400">
            Ainda não há um time sincronizado para sua conta do Minecraft.
          </p>
        )}
      </section>
    </div>
  );
}
