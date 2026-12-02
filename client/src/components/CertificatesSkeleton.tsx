import React from "react";

export function CertificatesSkeleton() {
  return (
    <div className="w-full font-sans text-left animate-in fade-in duration-200">
      <div className="w-full space-y-6 sm:space-y-8">
        {/* 1. HEADER SKELETON */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/80">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200/80 animate-pulse shrink-0" />
            <div className="space-y-2 min-w-0">
              <div className="h-6 w-48 sm:w-64 rounded-lg bg-slate-200 animate-pulse" />
              <div className="h-3.5 w-64 sm:w-80 rounded bg-slate-100 animate-pulse" />
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-36 rounded-full bg-white border border-slate-200/80 animate-pulse" />
            <div className="h-8 w-20 rounded-full bg-white border border-slate-200/80 animate-pulse" />
          </div>
        </div>

        {/* 2. MASTER CREDENTIAL MILESTONE SKELETON */}
        <div className="bg-white rounded-2xl border border-slate-300 p-5 sm:p-6 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.08)]">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-start gap-4 min-w-0 flex-1">
              <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200/80 animate-pulse shrink-0" />
              <div className="space-y-2 min-w-0 flex-1">
                <div className="h-4 w-36 rounded bg-slate-200 animate-pulse" />
                <div className="h-5 w-72 max-w-full rounded bg-slate-200 animate-pulse" />
                <div className="h-3.5 w-96 max-w-full rounded bg-slate-100 animate-pulse" />
              </div>
            </div>
            <div className="w-full sm:w-48 space-y-2">
              <div className="h-3.5 w-full rounded bg-slate-100 animate-pulse" />
              <div className="h-2 w-full rounded-full bg-slate-100 animate-pulse" />
            </div>
          </div>
        </div>

        {/* 3. TABS SKELETON */}
        <div className="flex items-center gap-2">
          <div className="h-9 w-32 rounded-xl bg-slate-200 border border-slate-300 animate-pulse" />
          <div className="h-9 w-24 rounded-xl bg-white border border-slate-300 animate-pulse" />
          <div className="h-9 w-24 rounded-xl bg-white border border-slate-300 animate-pulse" />
        </div>

        {/* 4. CARDS GRID SKELETON */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="bg-white rounded-2xl border border-slate-300 p-4 sm:p-5 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.08)] space-y-4"
            >
              <div className="w-full aspect-[1000/707] rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-center">
                <div className="w-3/4 h-3/4 rounded-lg bg-slate-200/60 animate-pulse" />
              </div>
              <div className="space-y-2">
                <div className="h-4 w-48 rounded bg-slate-200 animate-pulse" />
                <div className="h-3 w-32 rounded bg-slate-100 animate-pulse" />
              </div>
              <div className="h-16 rounded-xl bg-slate-50 border border-slate-200/70 animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default CertificatesSkeleton;
