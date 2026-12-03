'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Shield, Sparkles, User, ExternalLink, Flame } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Header() {
  const pathname = usePathname();

  const links = [
    { href: '/', label: 'SMP Hub' },
    { href: '/cobblemon', label: 'Cobblemon WTI' },
    { href: '/admin', label: 'Painel Admin' },
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b-2 border-white/20 bg-[#050505]/95 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        {/* Brand Logo with Persona 5 skew & contrast */}
        <Link href="/" className="flex items-center gap-3 group">
          <div className="w-10 h-10 bg-[#E60012] border-2 border-white flex items-center justify-center text-white font-black text-xl italic -skew-x-12 shadow-[3px_3px_0px_0px_#ffffff] group-hover:scale-105 transition-transform">
            W
          </div>
          <div className="flex flex-col">
            <span className="font-black text-2xl uppercase tracking-tighter italic text-white group-hover:text-[#E60012] transition-colors leading-none">
              WTI <span className="text-[#E60012]">SMP</span>
            </span>
            <span className="text-[10px] font-mono tracking-widest text-neutral-400 uppercase">
              Central Network
            </span>
          </div>
        </Link>

        {/* Navigation items */}
        <nav className="hidden md:flex items-center gap-1">
          {links.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "relative px-4 py-2 text-xs font-mono font-bold uppercase tracking-wider transition-all -skew-x-6",
                  isActive
                    ? "bg-white text-black font-black shadow-[2px_2px_0px_0px_#E60012]"
                    : "text-neutral-400 hover:text-white hover:bg-neutral-900"
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Action & Profile Button */}
        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-2 px-3 py-1 border border-neutral-800 bg-neutral-950 font-mono text-[11px] text-neutral-300">
            <span className="w-2 h-2 rounded-full bg-[#00FF66] animate-ping" />
            <span>Cobblemon S1 Ativo</span>
          </div>

          <Link
            href="/admin"
            className="flex items-center gap-2 bg-[#121212] border border-neutral-700 hover:border-[#E60012] hover:bg-[#E60012] px-3.5 py-1.5 text-xs font-mono font-bold uppercase text-white transition-all -skew-x-6"
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Admin</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
