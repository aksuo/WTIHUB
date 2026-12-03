'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ArrowRight, Server, Shield, Download, Copy, Check } from 'lucide-react';
import { Smp } from '@/domain/entities/smp';
import { cn } from '@/lib/utils';

interface SmpDrawerProps {
  smp: Smp | null;
  isOpen: boolean;
  onClose: () => void;
}

export function SmpDrawer({ smp, isOpen, onClose }: SmpDrawerProps) {
  const [copiedIp, setCopiedIp] = React.useState(false);

  if (!smp) return null;

  const serverIp = (smp.metadata?.serverIp as string) || 'enx-ext-10.enx.host:10139';

  const copyIp = () => {
    navigator.clipboard.writeText(serverIp);
    setCopiedIp(true);
    setTimeout(() => setCopiedIp(false), 2000);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/85 backdrop-blur-sm z-50"
          />

          {/* Drawer Panel */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 350, damping: 30 }}
            className="fixed top-0 right-0 bottom-0 w-full max-w-xl bg-[#0A0A0A] border-l-4 border-[#E60012] z-50 p-6 md:p-8 flex flex-col justify-between overflow-y-auto shadow-2xl"
          >
            {/* Header */}
            <div>
              <div className="flex items-center justify-between pb-6 border-b border-neutral-800">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 bg-[#E60012] -skew-x-12" />
                  <span className="text-xs font-mono font-bold uppercase text-neutral-400">
                    Ficha Técnica do Servidor
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-10 h-10 border border-neutral-800 bg-neutral-900 hover:bg-[#E60012] hover:border-[#E60012] text-white flex items-center justify-center transition-colors -skew-x-6"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Cover Banner */}
              {smp.coverImage && (
                <div className="relative w-full h-52 my-6 overflow-hidden border-2 border-white">
                  <Image
                    src={smp.coverImage}
                    alt={smp.name}
                    fill
                    className="object-cover grayscale contrast-125 hover:grayscale-0 transition-all duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent" />
                  <div className="absolute bottom-3 left-3 bg-[#E60012] text-white text-xs font-mono font-black uppercase px-2.5 py-1 -skew-x-6">
                    {smp.status.toUpperCase()}
                  </div>
                </div>
              )}

              {/* Title & Description */}
              <div className="space-y-4">
                <h2 className="text-3xl font-black uppercase italic tracking-tight text-white">
                  {smp.name}
                </h2>
                <p className="text-sm text-neutral-300 font-normal leading-relaxed">
                  {smp.description}
                </p>
              </div>

              {/* Technical Spec Box */}
              <div className="mt-8 space-y-4 bg-[#111111] border border-neutral-800 p-5">
                <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-400 flex items-center gap-2">
                  <Server className="w-4 h-4 text-[#E60012]" /> Conexão & Modpack
                </h4>

                <div className="flex items-center justify-between bg-black p-3 border border-neutral-800">
                  <span className="text-xs font-mono text-neutral-400">IP DO SERVIDOR:</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold text-white">{serverIp}</span>
                    <button
                      onClick={copyIp}
                      className="p-1.5 bg-neutral-800 hover:bg-[#E60012] text-white transition-colors"
                      title="Copiar IP"
                    >
                      {copiedIp ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                {smp.metadata?.version && (
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-neutral-500">VERSÃO MINECRAFT:</span>
                    <span className="text-white font-bold">{smp.metadata.version as string}</span>
                  </div>
                )}

                {smp.metadata?.fabric && (
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-neutral-500">LOADER / LOADER VER:</span>
                    <span className="text-white font-bold">Fabric {smp.metadata.fabric as string}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="pt-6 border-t border-neutral-800 space-y-3">
              <Link
                href={smp.route}
                onClick={onClose}
                className="w-full bg-[#E60012] hover:bg-[#FF1A2B] text-white font-black uppercase tracking-wider py-4 text-center flex items-center justify-center gap-2 border-2 border-white -skew-x-2 transition-transform hover:scale-[1.01]"
              >
                <span>Acessar Painel do SMP</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
