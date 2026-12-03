import Link from 'next/link';
import Image from 'next/image';
import { redirect } from 'next/navigation';
import { ArrowUpRight, LockKeyhole, Map, Trophy, Cpu } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';

const LOCKS = Array.from({ length: 7 }, (_, index) => index);

export default async function HubHomePage() {
  if (!await getCurrentUser()) redirect('/login');

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <header className="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#2bb8ff]">
            ECOSISTEMA DE SERVIDORES WTI
          </p>
          <h1 className="pixel-heading mt-1 text-5xl uppercase tracking-tight text-white sm:text-7xl">
            WTI <span className="text-[#2bb8ff]">HUB</span>
          </h1>
        </div>
        <p className="max-w-sm font-mono text-xs text-slate-400">
          Selecione um mundo abaixo para acompanhar regras, progressão semanal e torneios oficiais.
        </p>
      </header>

      <section
        className="grid gap-5 md:grid-cols-2 xl:grid-cols-12"
        aria-label="Mundos WTI"
      >
        {/* Mundo 01: Mapa do Sano */}
        <article className="hub-project hub-project--sano relative flex min-h-[340px] flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-[#0d111d] p-6 text-white transition duration-300 hover:-translate-y-1 hover:border-white/25 md:col-span-1 xl:col-span-3">
          <div className="flex items-start justify-between">
            <span className="font-mono text-xs font-bold tracking-widest text-slate-400">
              01 / RESTRITO
            </span>
            <Map className="h-5 w-5 text-slate-400" />
          </div>

          <div className="my-6">
            <h2 className="font-display text-2xl font-bold uppercase tracking-tight">
              Mapa do Sano
            </h2>
            <p className="mt-2 font-mono text-xs text-slate-400">
              Fechado a sete chaves...
            </p>
          </div>

          <div
            className="grid grid-cols-7 gap-1 border-y border-white/10 py-4"
            aria-label="Sete cadeados"
          >
            {LOCKS.map((lock) => (
              <LockKeyhole
                key={lock}
                aria-hidden="true"
                className="mx-auto h-6 w-6 text-[#facc15]/75"
              />
            ))}
          </div>
        </article>

        {/* Mundo 02: Modpack do Fritz */}
        <article className="hub-project hub-project--fritz relative flex min-h-[340px] flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-[#0d111d] p-6 text-white transition duration-300 hover:-translate-y-1 hover:border-white/25 md:col-span-1 xl:col-span-3">
          <div className="flex items-start justify-between">
            <span className="font-mono text-xs font-bold tracking-widest text-slate-400">
              02 / EM BREVE
            </span>
            <Cpu className="h-5 w-5 text-slate-400" />
          </div>

          <div className="my-auto">
            <h2 className="font-display text-2xl font-bold uppercase tracking-tight">
              Modpack do Fritz
            </h2>
            <p className="mt-3 font-mono text-xs text-slate-400">
              Esperando decidirem os mods...
            </p>
          </div>

          <div className="border-t border-white/10 pt-3 font-mono text-[11px] text-slate-500">
            HARDCORE TECH &amp; AUTOMATION
          </div>
        </article>

        {/* Mundo 03: Copa Cobblemon (Featured Official Card) */}
        <Link
          href="/cobblemon"
          className="hub-project hub-project--copa group relative flex min-h-[340px] flex-col justify-between overflow-hidden rounded-2xl border-2 border-[#2bb8ff]/40 bg-[#090e1c] p-6 text-white shadow-[0_18px_48px_rgba(0,0,0,0.5)] transition duration-300 hover:-translate-y-1 hover:border-[#2bb8ff] hover:shadow-[0_20px_56px_rgba(43,184,255,0.22)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2bb8ff] md:col-span-2 xl:col-span-6"
        >
          {/* Voxel Arena Subtle Background */}
          <Image
            src="/images/cobblemon-arena-bg.jpg"
            alt=""
            fill
            className="object-cover object-center opacity-25 transition duration-500 group-hover:scale-105 group-hover:opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#070b16] via-[#091022]/85 to-transparent" />

          {/* Floating Blocky Cobblemon Squad */}
          <div className="pointer-events-none absolute -bottom-2 right-0 z-10 w-[56%] max-w-[330px] opacity-95 transition-transform duration-300 group-hover:scale-105 sm:right-4">
            <Image
              src="/images/cobblemon-squad.png"
              alt="Cobblemon 3D blocky Pokémon"
              width={640}
              height={420}
              className="h-auto w-full object-contain drop-shadow-[0_14px_24px_rgba(0,0,0,0.8)]"
            />
          </div>

          {/* Top Row */}
          <div className="relative z-20 flex items-start justify-between">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#4ade80]/40 bg-[#4ade80]/15 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-[#4ade80]">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#4ade80]" />
              03 / COPA COBBLEMON
            </span>
            <ArrowUpRight className="h-5 w-5 text-[#2bb8ff] transition-transform group-hover:-translate-y-1 group-hover:translate-x-1" />
          </div>

          {/* Center Title */}
          <div className="relative z-20 my-8 max-w-[340px]">
            <Trophy className="mb-3 h-7 w-7 text-[#facc15]" />
            <h2 className="pixel-heading text-3xl uppercase leading-tight text-white drop-shadow-[0_3px_0_rgba(14,165,233,0.45)] sm:text-5xl">
              COPA COBBLEMON
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              Liga semanal em Kanto com Level Cap progressivo e Team Builder integrado.
            </p>
          </div>

          {/* Bottom Action Bar */}
          <div className="relative z-20 flex items-center justify-between border-t border-white/15 pt-3.5">
            <span className="font-display text-xs font-bold uppercase tracking-wider text-[#7dd3fc]">
              Explorar Semanas da Liga
            </span>
            <span className="h-2.5 w-2.5 rounded-xs bg-[#2bb8ff] shadow-[0_0_10px_#2bb8ff] transition-transform group-hover:scale-125" />
          </div>
        </Link>
      </section>
    </div>
  );
}
