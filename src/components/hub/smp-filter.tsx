'use client';

import React from 'react';
import { ListFilter } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SmpFilterProps {
  onlyOpen: boolean;
  onToggleOnlyOpen: (value: boolean) => void;
  totalCount: number;
  openCount: number;
}

export function SmpFilter({
  onlyOpen,
  onToggleOnlyOpen,
  totalCount,
  openCount,
}: SmpFilterProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
      <div className="flex items-center gap-2">
        <ListFilter className="w-4 h-4 text-[var(--accent)]" />
        <span className="text-sm font-semibold text-[var(--foreground)]">
          Servidores
        </span>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onToggleOnlyOpen(false)}
          className={cn(
            "rounded-full px-4 py-2 text-sm transition-all border",
            !onlyOpen
              ? "bg-[#dff0e6] text-[#236c62] font-bold border-[#b8d8c8]"
              : "bg-white text-[var(--muted)] border-[var(--border)] hover:text-[var(--foreground)]"
          )}
        >
          Todos <span className="ml-1 opacity-70">{totalCount}</span>
        </button>

        <button
          type="button"
          onClick={() => onToggleOnlyOpen(true)}
          className={cn(
            "rounded-full px-4 py-2 text-sm transition-all border flex items-center gap-2",
            onlyOpen
              ? "bg-[#dff0e6] text-[#236c62] font-bold border-[#b8d8c8]"
              : "bg-white text-[var(--muted)] border-[var(--border)] hover:text-[var(--foreground)]"
          )}
        >
          <span className="w-2 h-2 rounded-full bg-[#55a879]" />
          Disponíveis <span className="opacity-70">{openCount}</span>
        </button>
      </div>
    </div>
  );
}
