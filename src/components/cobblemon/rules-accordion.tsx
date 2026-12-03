'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldAlert,
  CheckCircle2,
  ChevronDown,
  Sword,
  Sparkles,
  Zap,
  Layers,
} from 'lucide-react';
import { WeekRule, AllowedCategory } from '@/domain/entities/cobblemon';
import { cn } from '@/lib/utils';

interface RulesAccordionProps {
  rules: WeekRule[];
  allowedThings: AllowedCategory[];
  weekNumber: number;
}

export function RulesAccordion({ rules, allowedThings, weekNumber }: RulesAccordionProps) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const toggle = (idx: number) => {
    setOpenIdx(openIdx === idx ? null : idx);
  };

  return (
    <div className="relative w-full my-12 space-y-8 select-none">
      {/* Header Accent */}
      <div className="flex items-center justify-between pb-3 border-b-2 border-[#E60012]">
        <div className="flex items-center gap-3">
          <Sword className="w-6 h-6 text-[#E60012] -rotate-45" />
          <h3 className="text-2xl font-black italic uppercase tracking-tight text-white">
            REGRAS DE COMBATE // SEMANA {weekNumber.toString().padStart(2, '0')}
          </h3>
        </div>
        <span className="text-xs font-mono text-neutral-400 uppercase">
          CAMPEONATO SINGLES WTI
        </span>
      </div>

      {/* Two Column Asymmetric Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Stylized Accordion (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="text-xs font-mono font-black uppercase tracking-wider text-neutral-400 mb-2 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[#E60012]" />
            <span>CLÁUSULAS & RESTRIÇÕES ATIVAS</span>
          </div>

          <div className="space-y-3">
            {rules.map((rule, idx) => {
              const isOpen = openIdx === idx;
              const angle = idx % 2 === 0 ? '-rotate-1' : 'rotate-1';

              return (
                <div
                  key={idx}
                  className={cn(
                    "relative border-2 transition-all overflow-hidden",
                    angle,
                    isOpen
                      ? "border-white bg-[#0e0e0e] p5-shadow-red"
                      : "border-neutral-800 bg-[#080808] hover:border-neutral-500"
                  )}
                >
                  {/* Accordion Trigger */}
                  <button
                    type="button"
                    onClick={() => toggle(idx)}
                    className="w-full p-4 flex items-center justify-between text-left font-black uppercase text-sm sm:text-base tracking-tight transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      {/* Comic Number Badge */}
                      <span
                        className={cn(
                          "w-8 h-8 flex items-center justify-center font-mono font-black text-sm -skew-x-12 border",
                          isOpen
                            ? "bg-[#E60012] text-white border-white"
                            : "bg-neutral-900 text-neutral-400 border-neutral-700"
                        )}
                      >
                        0{idx + 1}
                      </span>
                      <span className={isOpen ? "text-white" : "text-neutral-300"}>
                        {rule.title}
                      </span>
                    </div>

                    <ChevronDown
                      className={cn(
                        "w-5 h-5 transition-transform duration-200",
                        isOpen ? "rotate-180 text-[#E60012]" : "text-neutral-500"
                      )}
                    />
                  </button>

                  {/* Accordion Content Panel */}
                  <AnimatePresence>
                    {isOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ type: 'spring', stiffness: 350, damping: 25 }}
                        className="px-5 pb-5 pt-2 text-sm text-neutral-300 font-normal leading-relaxed border-t border-neutral-800 bg-black/60"
                      >
                        <p className="mb-3">{rule.description}</p>
                        <span className="inline-block text-[10px] font-mono uppercase bg-[#E60012]/20 text-[#E60012] border border-[#E60012]/40 px-2 py-0.5">
                          ESPECIFICAÇÃO: {rule.category}
                        </span>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Tactical Inventory & Allowed Items (5 cols) */}
        <div className="lg:col-span-5 relative">
          {/* Background Shadow Offset */}
          <div className="absolute inset-0 bg-[#000] translate-x-2 translate-y-2 -skew-x-2 border-2 border-[#00FF66]" />

          <div className="relative bg-[#0A0A0A] border-2 border-white p-6 -skew-x-2 p5-shadow-black space-y-6">
            <div className="flex items-center justify-between pb-3 border-b-2 border-white">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-[#00FF66]" />
                <h4 className="font-black italic uppercase text-lg text-white">
                  ITENS & CRIAÇÃO LIBERADOS
                </h4>
              </div>
              <span className="bg-[#00FF66] text-black font-mono text-[9px] font-black uppercase px-1.5 py-0.5">
                VÁLIDO
              </span>
            </div>

            <div className="space-y-4">
              {allowedThings.map((cat, idx) => (
                <div key={idx} className="space-y-2">
                  <span className="text-[11px] font-mono font-bold uppercase text-[#00FF66] tracking-wider block">
                    ► {cat.category}
                  </span>
                  <div className="space-y-1.5">
                    {cat.items.map((item, itemIdx) => (
                      <div
                        key={itemIdx}
                        className="p-2.5 bg-black border border-neutral-800 text-xs font-mono text-neutral-200 flex items-start gap-2 hover:border-neutral-500 transition-colors"
                      >
                        <span className="text-[#00FF66] font-bold">✓</span>
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-neutral-800 text-[10px] font-mono text-neutral-500 uppercase">
              // REGRAS SUJEITAS A AUDITORIA DOS JUIZES DA WTI
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
