'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Compass,
  Trophy,
  Menu,
  X,
  Copy,
  Check,
  Server,
  UserRound,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const SERVER_IP = 'enx-ext-10.enx.host:10139';

interface NavItem {
  label: string;
  href: string;
  icon: typeof Compass;
}

interface SiteNavUser {
  username: string;
  display_name: string;
  role: 'user' | 'admin';
}

export function SiteNav({ user }: { user: SiteNavUser | null }) {
  const pathname = usePathname();
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [copiedIp, setCopiedIp] = useState(false);
  const navItems: NavItem[] = user
    ? [
        { label: 'WTI Hub', href: '/', icon: Compass },
        { label: 'Copa WTI', href: '/cobblemon', icon: Trophy },
        { label: 'Perfil', href: '/profile', icon: UserRound },
      ]
    : [{ label: 'Perfil', href: '/profile', icon: UserRound }];

  const handleCopyIp = async () => {
    try {
      await navigator.clipboard.writeText(SERVER_IP);
      setCopiedIp(true);
      window.setTimeout(() => setCopiedIp(false), 1800);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#070911]/88 backdrop-blur-xl">
      {/* Subtle Champions-inspired multi-accent top hairline */}
      <div
        className="h-[3px] w-full"
        style={{
          background:
            'linear-gradient(90deg, #2bb8ff 0%, #4ade80 35%, #ff6b2b 70%, #a855f7 100%)',
        }}
      />

      <div className="mx-auto flex h-16 w-full max-w-[1380px] items-center justify-between gap-4 px-4 sm:px-8">
        {/* Official Game Hub Brand */}
        <Link
          href={user ? '/' : '/profile'}
          className="group flex items-center gap-3"
          onClick={() => setIsMobileOpen(false)}
        >
          {/* Voxel-Pokeball Emblem */}
          <span className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border-2 border-white/25 bg-[#0e1322] shadow-[0_0_16px_rgba(43,184,255,0.22)] transition-transform duration-200 group-hover:scale-105 group-hover:border-[#2bb8ff]/70">
            <span className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-[#ef4444] to-[#dc2626]" />
            <span className="absolute inset-x-0 bottom-0 h-1/2 bg-[#f1f5f9]" />
            <span className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 bg-[#0b0e18]" />
            <span className="relative z-10 h-3 w-3 rounded-full border-2 border-[#0b0e18] bg-white shadow-inner" />
          </span>

          <div className="flex flex-col leading-none">
            <span className="font-pixel text-lg font-bold tracking-wide text-white sm:text-xl">
              WTI <span className="text-[#2bb8ff]">HUB</span>
            </span>
            <span className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-slate-400">
              Cobblemon League
            </span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Navegação principal">
          {navItems.map((item) => {
            const isActive =
              item.href === '/'
                ? pathname === item.href
                : pathname.startsWith(item.href)
                  || (item.href === '/profile' && pathname.startsWith('/login'));
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'relative inline-flex items-center gap-2 rounded-lg px-4 py-2 font-display text-xs font-bold uppercase tracking-[0.12em] transition-all duration-150',
                  isActive
                    ? 'bg-white/10 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
                    : 'text-slate-400 hover:bg-white/5 hover:text-white'
                )}
              >
                <Icon
                  className={cn(
                    'h-4 w-4 transition-colors',
                    isActive ? 'text-[#2bb8ff]' : 'text-slate-500'
                  )}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
                {isActive && (
                  <span className="absolute inset-x-3 -bottom-[11px] h-[2px] rounded-full bg-gradient-to-r from-[#2bb8ff] to-[#4ade80] shadow-[0_0_10px_#2bb8ff]" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Server IP Pill + Mobile Toggle */}
        <div className="flex items-center gap-2.5">
          {user && <button
            type="button"
            onClick={handleCopyIp}
            title="Copiar IP do servidor"
            className="hidden items-center gap-2 rounded-lg border border-white/10 bg-[#0d1220] px-3 py-1.5 text-xs font-mono text-slate-300 transition-all hover:border-[#2bb8ff]/50 hover:bg-[#131a2e] hover:text-white sm:inline-flex"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#4ade80] opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#4ade80]" />
            </span>
            <Server className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            <span className="font-bold tracking-tight">{SERVER_IP}</span>
            {copiedIp ? (
              <Check className="h-3.5 w-3.5 text-[#4ade80]" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            )}
          </button>}

          <button
            type="button"
            onClick={() => setIsMobileOpen(!isMobileOpen)}
            aria-label={isMobileOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={isMobileOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-200 transition hover:border-white/25 hover:bg-white/10 md:hidden"
          >
            {isMobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav Drawer */}
      {isMobileOpen && (
        <nav
          className="border-t border-white/10 bg-[#0a0e1a] px-4 py-3 md:hidden"
          aria-label="Navegação principal mobile"
        >
          <div className="flex flex-col gap-1.5">
            {navItems.map((item) => {
              const isActive =
                item.href === '/'
                  ? pathname === item.href
                  : pathname.startsWith(item.href)
                    || (item.href === '/profile' && pathname.startsWith('/login'));
              const Icon = item.icon;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setIsMobileOpen(false)}
                  className={cn(
                    'flex items-center gap-3 rounded-lg px-3.5 py-2.5 font-display text-sm font-bold uppercase tracking-wider transition',
                    isActive
                      ? 'bg-[#2bb8ff]/15 text-white ring-1 ring-[#2bb8ff]/40'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  )}
                >
                  <Icon
                    className={cn('h-4 w-4', isActive ? 'text-[#2bb8ff]' : 'text-slate-400')}
                    aria-hidden="true"
                  />
                  {item.label}
                </Link>
              );
            })}

            {user && <button
              type="button"
              onClick={handleCopyIp}
              className="mt-1 flex items-center justify-between rounded-lg border border-white/10 bg-[#070911] px-3.5 py-2.5 font-mono text-xs text-slate-300"
            >
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#4ade80]" />
                {SERVER_IP}
              </span>
              <span className="text-[11px] font-bold text-[#2bb8ff]">
                {copiedIp ? 'COPIADO!' : 'COPIAR IP'}
              </span>
            </button>}
          </div>
        </nav>
      )}
    </header>
  );
}
