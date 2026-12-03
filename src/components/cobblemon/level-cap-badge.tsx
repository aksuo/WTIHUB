'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Flame, ShieldAlert, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';

interface LevelCapBadgeProps {
  cap: number;
  className?: string;
  isHero?: boolean;
}

export function LevelCapBadge({ cap, className, isHero = false }: LevelCapBadgeProps) {
  return (
    <motion.div
      whileHover={{ scale: 1.05, rotate: -2 }}
      transition={{ type: 'spring', stiffness: 400, damping: 20 }}
      className={cn("relative inline-block select-none", className)}
    >
      {/* Background shadow layer offset */}
      <div className="absolute inset-0 bg-[#E60012] translate-x-3 translate-y-3 -skew-x-12 border-2 border-black" />

      {/* Main Angular Body */}
      <div className="relative bg-black text-white border-4 border-white p-4 md:p-6 -skew-x-12 p5-shadow-black">
        {/* Top Hazard Tape Ribbon */}
        <div className="p5-hazard-tape h-2 -mx-4 -mt-4 mb-3 border-b-2 border-white" />

        <div className="flex items-center justify-between gap-3 mb-1">
          <span className="bg-[#E60012] text-white font-mono text-[10px] font-black uppercase px-2 py-0.5 tracking-widest">
            OFFICIAL LIMIT
          </span>
          <span className="flex items-center gap-1 text-[10px] font-mono font-bold text-neutral-400 uppercase">
            <ShieldAlert className="w-3 h-3 text-[#E60012]" />
            RIGID CAP
          </span>
        </div>

        {/* Big Stylized Typography */}
        <div className="flex items-baseline gap-2">
          <span className="text-xs font-mono font-black text-neutral-400 uppercase tracking-tighter">
            LVL
          </span>
          <span
            className={cn(
              "font-black italic tracking-tighter text-white leading-none",
              isHero ? "text-6xl md:text-8xl text-transparent bg-clip-text bg-gradient-to-r from-white via-neutral-100 to-[#E60012]" : "text-4xl md:text-5xl"
            )}
          >
            {cap}
          </span>
          <span className="text-xl md:text-2xl font-black italic text-[#E60012]">
            MAX
          </span>
        </div>

        {/* Warning Footer */}
        <div className="mt-2 pt-2 border-t border-neutral-800 text-[10px] font-mono text-neutral-400 uppercase tracking-wider flex items-center justify-between">
          <span>DESQUALIFICAÇÃO &gt; {cap}</span>
          <Zap className="w-3.5 h-3.5 text-[#E60012]" />
        </div>
      </div>

      {/* Rotated Stamp Banner hanging off the edge */}
      <div className="absolute -top-3 -right-4 bg-white text-black font-black font-mono text-[9px] uppercase px-2 py-1 rotate-6 border-2 border-black shadow-md">
        ACTIVE RULE
      </div>
    </motion.div>
  );
}
