import React from 'react';

export default function RegulationLoading() {
  return (
    <div className="mx-auto max-w-6xl space-y-8 animate-pulse">
      <div className="flex items-center justify-between pb-3">
        <div className="h-9 w-36 rounded-xl bg-[#0d111d]" />
        <div className="h-9 w-40 rounded-xl bg-[#0d111d]" />
      </div>

      <div className="relative h-[400px] w-full rounded-2xl border border-white/10 bg-[#0d111d] sm:h-[450px]">
        <div className="absolute inset-0 flex flex-col justify-end gap-3 p-8">
          <div className="h-3 w-32 rounded bg-white/10" />
          <div className="h-12 w-72 rounded bg-white/10" />
          <div className="flex gap-3">
            <div className="h-16 w-28 rounded-xl bg-white/10" />
            <div className="h-16 w-32 rounded-xl bg-white/10" />
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-0 h-1.5 bg-gradient-to-r from-[#0ea5e9] via-[#2bb8ff] to-[#4ade80]" />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-32 rounded-xl border border-white/10 bg-[#0d111d]" />
        ))}
      </div>
    </div>
  );
}
