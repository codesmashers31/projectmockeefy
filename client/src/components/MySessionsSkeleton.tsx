import React from "react";

export function SessionCardSkeleton() {
  return (
    <article className="relative bg-white rounded-2xl border border-slate-300 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.08)] p-4 sm:p-5 flex flex-col justify-between h-full w-full text-left box-border">
      <div className="space-y-3.5 flex-1 flex flex-col">
        {/* 1. Header: Avatar + Expert Name & Role + Status Badge */}
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            {/* Avatar skeleton */}
            <div className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl bg-slate-200/80 animate-pulse shrink-0" />

            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-center gap-1.5">
                <div className="h-4 w-36 sm:w-44 rounded bg-slate-200/80 animate-pulse" />
                <div className="w-4 h-4 rounded-full bg-slate-200 animate-pulse shrink-0" />
              </div>
              <div className="h-3 w-28 sm:w-32 rounded bg-slate-100 animate-pulse" />
            </div>
          </div>

          {/* Status Badge placeholder */}
          <div className="h-6 w-24 sm:w-28 rounded-full bg-slate-100 border border-slate-200/70 animate-pulse shrink-0" />
        </div>

        {/* 2. Integrated Schedule & Details Box */}
        <div className="bg-slate-50/70 border border-slate-200/70 rounded-xl p-3 sm:p-3.5 space-y-2.5 mt-1">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="h-3.5 w-24 rounded bg-slate-200/80 animate-pulse" />
              <span className="text-slate-300">•</span>
              <div className="h-3.5 w-16 rounded bg-slate-100 animate-pulse" />
            </div>
            <div className="h-5 w-12 rounded-lg bg-slate-100 border border-slate-200/70 animate-pulse shrink-0" />
          </div>

          {/* Topic Row */}
          <div className="pt-2 border-t border-slate-200/60 flex items-center gap-2">
            <div className="h-4 w-11 rounded bg-slate-200 animate-pulse shrink-0" />
            <div className="h-3.5 w-4/5 rounded bg-slate-200/70 animate-pulse" />
          </div>
        </div>
      </div>

      {/* 3. Action Row (Divided by crisp border-t) */}
      <div className="w-full pt-3 mt-3.5 border-t border-slate-100 flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <div className="w-2 h-2 rounded-full bg-slate-300 animate-pulse shrink-0" />
          <div className="h-3 w-40 rounded bg-slate-100 animate-pulse" />
        </div>
        <div className="h-8 w-24 rounded-xl bg-slate-100 border border-slate-200/70 animate-pulse shrink-0" />
      </div>
    </article>
  );
}

export function MySessionsSkeleton() {
  return (
    <div className="sidebar-main-card relative w-full rounded-2xl border border-slate-300 bg-white p-4 sm:p-6 md:p-8 overflow-hidden pb-12 font-sans text-left shadow-[0_2px_8px_-2px_rgba(15,23,42,0.08)] animate-in fade-in duration-200">
      <div className="w-full space-y-5 sm:space-y-6 relative z-10">
        {/* Header Skeleton */}
        <div className="flex items-center justify-between flex-wrap gap-3 border-b border-slate-200/80 pb-4">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-slate-100 border border-slate-200/80 animate-pulse shrink-0" />
            <div className="min-w-0 space-y-1.5">
              <div className="h-5 sm:h-6 w-36 sm:w-44 rounded-lg bg-slate-200/80 animate-pulse" />
              <div className="h-3 sm:h-3.5 w-60 sm:w-72 rounded bg-slate-100 animate-pulse" />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="h-6 w-20 rounded-full bg-slate-100 border border-slate-200/70 animate-pulse" />
            <div className="h-6 w-20 rounded-xl bg-slate-100 animate-pulse" />
          </div>
        </div>

        {/* Status Filter Tabs Skeleton */}
        <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto py-1 px-0.5 no-scrollbar">
          <div className="h-8 w-20 rounded-xl bg-slate-200/90 border border-slate-200 animate-pulse shrink-0" />
          <div className="h-8 w-28 rounded-xl bg-slate-100 border border-slate-200/80 animate-pulse shrink-0" />
          <div className="h-8 w-28 rounded-xl bg-slate-100 border border-slate-200/80 animate-pulse shrink-0" />
          <div className="h-8 w-28 rounded-xl bg-slate-100 border border-slate-200/80 animate-pulse shrink-0" />
        </div>

        {/* Session Cards Grid Skeleton (2 columns) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4.5">
          {Array.from({ length: 4 }).map((_, index) => (
            <SessionCardSkeleton key={`session-skel-${index}`} />
          ))}
        </div>
      </div>
    </div>
  );
}

export default MySessionsSkeleton;
