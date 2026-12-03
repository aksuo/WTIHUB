'use client';

import React, { useState } from 'react';
import { ArrowUpRight, Lock, Server } from 'lucide-react';
import { Smp } from '@/domain/entities/smp';
import { cn } from '@/lib/utils';

interface VerticalSmpCardProps {
  smp: Smp;
  onOpenDrawer?: (smp: Smp) => void;
}

export function VerticalSmpCard({ smp, onOpenDrawer }: VerticalSmpCardProps) {
  const [showLockedNotice, setShowLockedNotice] = useState(false);

  const handleClick = (e: React.MouseEvent) => {
    if (smp.isLocked || smp.isComingSoon) {
      e.preventDefault();
      setShowLockedNotice(true);
      setTimeout(() => setShowLockedNotice(false), 2000);
      return;
    }

    if (onOpenDrawer) {
      e.preventDefault();
      onOpenDrawer(smp);
    }
  };

  return (
    <div className="relative group w-full">
      <button
        type="button"
        onClick={handleClick}
        className={cn(
          "grid w-full overflow-hidden rounded-[1.75rem] border text-left transition duration-300 md:grid-cols-[minmax(0,1fr)_280px]",
          smp.isOpen
            ? "border-[var(--border)] bg-[var(--surface)] soft-shadow hover:-translate-y-1 hover:border-[#9fc8b2]"
            : "border-[var(--border)] bg-[#f7f8f1] opacity-75"
        )}
        aria-label={`${smp.name} — ${smp.isOpen ? 'abrir servidor' : 'ver disponibilidade'}`}
      >
        <div className="flex flex-col justify-between gap-6 p-6 sm:p-8">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className={cn(
                "rounded-full px-3 py-1 text-xs font-bold",
                smp.isOpen ? "bg-[#dff0e6] text-[#276f68]" : "bg-[#eceee7] text-[#687c73]"
              )}>
                {smp.isOpen ? 'Disponível' : smp.isComingSoon ? 'Em breve' : 'Fechado'}
              </span>
              {smp.isFeatured && (
                <span className="text-xs font-medium text-[var(--muted)]">Destaque</span>
              )}
            </div>
            <h3 className="mt-4 text-2xl font-extrabold tracking-tight text-[var(--foreground)] sm:text-3xl">
              {smp.name}
            </h3>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--muted)]">
              {smp.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[var(--border)] pt-4 text-sm text-[var(--muted)]">
            {smp.metadata?.serverIp && (
              <span className="inline-flex items-center gap-2">
                <Server className="h-4 w-4 text-[var(--accent)]" />
                {smp.metadata.serverIp as string}
              </span>
            )}
            {smp.metadata?.version && <span>Minecraft {smp.metadata.version as string}</span>}
            <span className="ml-auto inline-flex items-center gap-1 font-semibold text-[#276f68]">
              {smp.isOpen ? 'Explorar' : 'Detalhes'}
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </div>
        </div>

        <div className="world-scene relative min-h-[170px] md:min-h-full" aria-hidden="true">
          <div className="world-scene__island" />
          <span className="world-scene__block world-scene__block--one" />
          <span className="world-scene__block world-scene__block--two" />
          {!smp.isOpen && (
            <span className="absolute right-4 top-4 rounded-full bg-white/75 p-2 text-[#58736b]">
              <Lock className="h-4 w-4" />
            </span>
          )}
        </div>
      </button>

      {showLockedNotice && (
        <div className="absolute bottom-2 right-4 rounded-xl border border-[var(--border)] bg-white px-3 py-2 text-sm text-[var(--foreground)] shadow-xl">
          Esse mundo ainda não está disponível.
        </div>
      )}
    </div>
  );
}
