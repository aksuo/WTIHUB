'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { Lock, ArrowUpRight, Flame, ShieldAlert, Sparkles, Zap } from 'lucide-react';
import { Smp } from '@/domain/entities/smp';
import { cn } from '@/lib/utils';

interface SmpCardProps {
  smp: Smp;
  onOpenDrawer?: (smp: Smp) => void;
  rotationClass?: string;
}

export function SmpCard({ smp, onOpenDrawer, rotationClass }: SmpCardProps) {
  const [showLockedFeedback, setShowLockedFeedback] = useState(false);

  const handleClick = (e: React.MouseEvent) => {
    if (smp.isLocked || smp.isComingSoon) {
      e.preventDefault();
      setShowLockedFeedback(true);
      setTimeout(() => setShowLockedFeedback(false), 2400);
      return;
    }

    if (onOpenDrawer) {
      e.preventDefault();
      onOpenDrawer(smp);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -8, scale: 1.02 }}
      transition={{ type: 'spring', stiffness: 350, damping: 25 }}
      className={cn("relative group w-full select-none", rotationClass)}
    >
      {/* Background Solid Angled Shadow Block */}
      <div 
        className={cn(
          "absolute inset-0 translate-x-3 translate-y-3 -skew-x-3 transition-transform duration-200 border-2 border-black",
          smp.isOpen
            ? "bg-[#E60012] group-hover:translate-x-4 group-hover:translate-y-4"
            : "bg-[#181818]"
        )} 
      />

      {/* Main Card Container */}
      <div
        onClick={handleClick}
        className={cn(
          "relative flex flex-col justify-between overflow-hidden border-4 p-6 transition-all cursor-pointer -skew-x-2",
          smp.isOpen
            ? "bg-black border-white text-white p5-shadow-black hover:border-[#E60012]"
            : "bg-[#080808] border-neutral-800 text-neutral-500 cursor-not-allowed opacity-85"
        )}
      >
        {/* Top Header & Badges */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex flex-wrap items-center gap-2">
            {smp.isFeatured && (
              <span className="bg-[#E60012] text-white text-xs font-black px-2.5 py-1 -skew-x-12 uppercase flex items-center gap-1 border border-white shadow-md">
                <Flame className="w-3.5 h-3.5" />
                DESTACADO
              </span>
            )}
            
            <span
              className={cn(
                "text-xs font-mono font-black px-2.5 py-1 uppercase border -skew-x-6",
                smp.isOpen
                  ? "bg-black border-[#00FF66] text-[#00FF66]"
                  : "bg-black border-neutral-800 text-neutral-600"
              )}
            >
              {smp.isOpen ? "● ONLINE" : "■ BLOQUEADO"}
            </span>
          </div>

          {/* Action / Lock Indicator */}
          <div
            className={cn(
              "w-10 h-10 flex items-center justify-center border-2 -skew-x-12 transition-all font-bold",
              smp.isOpen
                ? "border-white bg-black group-hover:bg-[#E60012] group-hover:border-white text-white"
                : "border-neutral-800 bg-neutral-950 text-neutral-600"
            )}
          >
            {smp.isOpen ? (
              <ArrowUpRight className="w-5 h-5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            ) : (
              <Lock className="w-4 h-4 text-[#E60012]" />
            )}
          </div>
        </div>

        {/* Thumbnail preview with comic contrast treatment */}
        {smp.coverImage && (
          <div className="relative w-full h-48 mb-5 overflow-hidden border-2 border-neutral-800 bg-black">
            <Image
              src={smp.coverImage}
              alt={smp.name}
              fill
              className={cn(
                "object-cover transition-transform duration-500",
                smp.isOpen
                  ? "grayscale contrast-125 group-hover:grayscale-0 group-hover:scale-105"
                  : "grayscale opacity-20"
              )}
            />
            {/* Persona Halftone Diagonal Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent" />
            
            {/* Caution Police Tape across locked cards */}
            {smp.isLocked && (
              <div className="absolute inset-0 flex items-center justify-center p-2">
                <div className="w-full py-1.5 p5-hazard-tape -rotate-6 border-y-2 border-black flex items-center justify-center shadow-lg">
                  <span className="bg-black text-[#E60012] font-mono text-[10px] font-black uppercase px-2 py-0.5 border border-[#E60012]">
                    RESTRICTED // EM BREVE
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Content Section */}
        <div className="space-y-3">
          <h3 className={cn(
            "text-2xl sm:text-3xl font-black uppercase italic tracking-tighter transition-colors",
            smp.isOpen ? "text-white group-hover:text-[#E60012]" : "text-neutral-500"
          )}>
            {smp.name}
          </h3>

          <p className="text-sm text-neutral-400 font-normal leading-relaxed line-clamp-3">
            {smp.description}
          </p>
        </div>

        {/* Card Footer */}
        <div className="mt-6 pt-4 border-t-2 border-neutral-800 flex items-center justify-between text-xs font-mono uppercase">
          <span className="text-neutral-500 font-bold">
            {smp.isOpen ? "PORTAL WTI COGNITIVE" : "ACESSO BLOQUEADO"}
          </span>

          {smp.isOpen ? (
            <span className="font-black text-white group-hover:text-[#E60012] flex items-center gap-1">
              CONECTAR <ArrowUpRight className="w-4 h-4" />
            </span>
          ) : (
            <span className="text-neutral-600 font-bold">TEMPORADA FUTURA</span>
          )}
        </div>
      </div>

      {/* Persona Feedback Banner On Locked Click */}
      <AnimatePresence>
        {showLockedFeedback && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            className="absolute -bottom-16 left-0 right-0 z-50 bg-[#E60012] text-white p-3 border-4 border-black p5-shadow-black flex items-center justify-between gap-3 -skew-x-3"
          >
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider">
              <ShieldAlert className="w-5 h-5 shrink-0 text-white" />
              <span>SERVIDOR BLOQUEADO PELA WTI. AGUARDE A TEMPORADA!</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
