import React from "react";
import { MentorCardSkeleton } from "./MentorJobCard";

export function FindMentorSkeleton() {
  return (
    <div className="w-full font-sans text-left animate-in fade-in duration-150">
      <div className="flex items-start gap-5 lg:gap-6 w-full">
        {/* CENTER COLUMN: Pure Neutral Wireframe Skeleton */}
        <div className="flex-1 min-w-0 space-y-3.5">
          {/* 1. Hero Banner Wireframe Card (Clean White Surface & Slate Borders - 0 Overflow) */}
          <div className="relative rounded-2xl border border-slate-200/80 bg-white p-4 sm:py-4 sm:px-5 shadow-xs overflow-hidden">
            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
              {/* Left Content */}
              <div className="space-y-2 flex-1 min-w-0 max-w-xl">
                {/* Status Pill Placeholder */}
                <div className="h-5 w-36 max-w-full rounded-full bg-slate-100 border border-slate-200 animate-pulse" />

                {/* Headline Placeholder */}
                <div className="h-6 sm:h-7 w-full max-w-[340px] rounded-lg bg-slate-200/90 animate-pulse" />

                {/* Subtitle Description Placeholders */}
                <div className="space-y-1.5 pt-0.5">
                  <div className="h-3.5 w-full max-w-md rounded bg-slate-100 animate-pulse" />
                  <div className="h-3.5 w-3/4 max-w-sm rounded bg-slate-100 animate-pulse" />
                </div>

                {/* Action Buttons Placeholders */}
                <div className="flex items-center gap-2 pt-1.5 flex-wrap">
                  <div className="h-8.5 w-32 rounded-full bg-slate-200/90 border border-slate-200 animate-pulse" />
                  <div className="h-8.5 w-28 rounded-full bg-slate-100 border border-slate-200 animate-pulse" />
                </div>
              </div>

              {/* Right Illustration / Metrics Placeholder (bounded cleanly inside card) */}
              <div className="relative shrink-0 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 space-y-2.5 w-full md:w-[216px]">
                {/* Top Row: Avatars Cluster + Badge */}
                <div className="flex items-center justify-between w-full gap-2">
                  <div className="flex -space-x-2">
                    {[1, 2, 3, 4].map((i) => (
                      <div
                        key={i}
                        className="h-7 w-7 rounded-full ring-2 ring-white bg-slate-200/90 animate-pulse shrink-0"
                      />
                    ))}
                  </div>
                  <div className="h-5 w-9 rounded-full bg-slate-200 border border-slate-200 animate-pulse shrink-0" />
                </div>

                {/* Bottom Row: 3 Metrics */}
                <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-slate-200">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="bg-white rounded-lg py-1.5 px-1 border border-slate-200/70 text-center space-y-1 animate-pulse"
                    >
                      <div className="h-3 w-7 bg-slate-200/80 rounded mx-auto" />
                      <div className="h-2 w-9 bg-slate-100 rounded mx-auto" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* 2. Header Controls Row Skeleton */}
          <div className="space-y-2 px-1 sm:px-1.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4">
              {/* Left: Title & Badge */}
              <div className="flex items-center gap-2.5 flex-wrap">
                <div className="h-6 w-48 sm:w-56 rounded-lg bg-slate-200/80 animate-pulse" />
                <div className="h-5 w-24 rounded-full bg-slate-100 border border-slate-200 animate-pulse" />
              </div>

              {/* Right: Sort Pill */}
              <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto">
                <div className="h-7 w-20 rounded-xl bg-slate-100 animate-pulse xl:hidden" />
                <div className="h-7 w-32 rounded-full bg-white border border-slate-200/90 animate-pulse shrink-0 ml-auto sm:ml-0 shadow-2xs" />
              </div>
            </div>
          </div>

          {/* 3. Category Container (All Experts Categories Card) */}
          <div className="sidebar-main-card relative rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 md:p-6 overflow-hidden space-y-6 shadow-[0_1px_3px_rgba(0,0,0,0.03)] font-sans">
            <div className="relative z-10 space-y-6">
              {[
                { titleW: "w-52", subW: "w-80" },
                { titleW: "w-48", subW: "w-72" },
              ].map((category, idx) => (
                <div key={idx} className="space-y-3">
                  {/* Category Header Row */}
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      {/* Category Icon */}
                      <div className="w-8 h-8 rounded-xl bg-slate-100 border border-slate-200 animate-pulse shrink-0" />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <div className={`h-4.5 ${category.titleW} rounded bg-slate-200/80 animate-pulse`} />
                          <div className="h-4 w-6 rounded-full bg-slate-100 border border-slate-200 animate-pulse" />
                          <div className="hidden sm:block h-4 w-24 rounded-full bg-slate-100 border border-slate-200 animate-pulse" />
                        </div>
                        <div className={`h-3 ${category.subW} max-w-full rounded bg-slate-100 animate-pulse`} />
                      </div>
                    </div>

                    {/* Navigation Arrow Controls */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <div className="w-8 h-8 rounded-full border border-slate-200/90 bg-white animate-pulse shadow-2xs" />
                      <div className="w-8 h-8 rounded-full border border-slate-200/90 bg-white animate-pulse shadow-2xs" />
                    </div>
                  </div>

                  {/* Mentor Cards: 2 Side-by-Side Cards */}
                  <div className="flex items-stretch gap-3 sm:gap-3.5 overflow-hidden py-1 px-0.5">
                    {[1, 2].map((cardIdx) => (
                      <div
                        key={cardIdx}
                        className="w-full sm:w-[calc(50%-7px)] shrink-0 flex flex-col h-auto"
                      >
                        <MentorCardSkeleton />
                      </div>
                    ))}
                  </div>

                  {/* Section Divider Line (Dividing category rows) */}
                  {idx === 0 && (
                    <div className="h-[1px] bg-slate-200 pt-3" />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Sticky Filter Sidebar Skeleton */}
        <aside
          aria-label="Filters Panel Loading"
          className="hidden xl:block w-[250px] shrink-0 sticky top-[76px] self-start space-y-4 pb-8"
        >
          {/* Main Filters Card */}
          <div className="sidebar-main-card relative rounded-2xl border border-slate-200/80 bg-white p-4 space-y-4 text-left shadow-[0_1px_3px_rgba(0,0,0,0.04)] font-sans">
            <div className="relative z-10 space-y-4">
              {/* Header: Filters + Badge */}
              <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-slate-100 animate-pulse" />
                  <div className="h-4 w-14 rounded bg-slate-200/80 animate-pulse" />
                </div>
                <div className="h-5 w-22 rounded-full bg-slate-100 border border-slate-200 animate-pulse" />
              </div>

              {/* 1. Track Filter Section */}
              <div className="space-y-2">
                <div className="flex items-center justify-between py-1">
                  <div className="h-3.5 w-24 rounded bg-slate-200/70 animate-pulse" />
                  <div className="w-3.5 h-3.5 rounded bg-slate-100 animate-pulse" />
                </div>
                {/* Active All Tracks Pill */}
                <div className="h-7 w-full rounded-xl bg-slate-200/80 border border-slate-300 animate-pulse flex items-center justify-between px-2.5">
                  <div className="h-3 w-16 bg-slate-300/80 rounded" />
                  <div className="h-3.5 w-6 bg-slate-300/70 rounded-md" />
                </div>
                {/* Track Items */}
                {[
                  { w: "w-28", countW: "w-5" },
                  { w: "w-16", countW: "w-5" },
                  { w: "w-20", countW: "w-5" },
                ].map((item, i) => (
                  <div
                    key={i}
                    className="h-6 w-full rounded-xl bg-slate-50 flex items-center justify-between px-2.5 animate-pulse"
                  >
                    <div className={`h-3 ${item.w} bg-slate-100 rounded`} />
                    <div className={`h-3.5 ${item.countW} bg-slate-100 rounded-md`} />
                  </div>
                ))}
                {/* View More Pill */}
                <div className="h-5 w-20 mx-auto rounded-lg bg-slate-100 animate-pulse mt-1" />
              </div>

              {/* 2. Experience Section */}
              <div className="space-y-2 pt-3 border-t border-slate-100">
                <div className="flex items-center justify-between py-1">
                  <div className="h-3.5 w-20 rounded bg-slate-200/70 animate-pulse" />
                  <div className="w-3.5 h-3.5 rounded bg-slate-100 animate-pulse" />
                </div>
                {["0-2 Yrs", "3-5 Yrs", "6-10 Yrs", "10+ Yrs"].map((label, idx) => (
                  <div key={idx} className="flex items-center gap-2 py-0.5">
                    <div className="w-3.5 h-3.5 rounded-md bg-slate-100 border border-slate-300 animate-pulse shrink-0" />
                    <div className="h-3 w-16 rounded bg-slate-100 animate-pulse flex-1" />
                    <div className="h-2.5 w-6 rounded bg-slate-100 animate-pulse shrink-0" />
                  </div>
                ))}
              </div>

              {/* 3. Session Price Section */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between py-1">
                <div className="h-3.5 w-24 rounded bg-slate-200/70 animate-pulse" />
                <div className="w-3.5 h-3.5 rounded bg-slate-100 animate-pulse" />
              </div>

              {/* 4. Availability Section */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between py-1">
                <div className="h-3.5 w-20 rounded bg-slate-200/70 animate-pulse" />
                <div className="w-3.5 h-3.5 rounded bg-slate-100 animate-pulse" />
              </div>
            </div>
          </div>

          {/* Tips Card Skeleton (Finding the right expert) */}
          <div className="sidebar-main-card relative rounded-2xl border border-slate-200/80 bg-white p-4 space-y-2.5 text-left shadow-[0_1px_3px_rgba(0,0,0,0.03)] font-sans">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-slate-100 animate-pulse shrink-0" />
              <div className="h-3.5 w-36 rounded bg-slate-200/80 animate-pulse" />
            </div>
            <div className="space-y-2">
              {[1, 2, 3].map((step) => (
                <div key={step} className="flex items-start gap-2">
                  <div className="w-4 h-4 rounded-full bg-slate-100 animate-pulse shrink-0 mt-0.5" />
                  <div className="h-3 w-40 rounded bg-slate-100 animate-pulse mt-0.5" />
                </div>
              ))}
            </div>
          </div>

          {/* Promotional Card Skeleton */}
          <div className="relative rounded-2xl border border-slate-200/80 bg-white p-4 space-y-2.5 font-sans shadow-xs">
            <div className="h-3.5 w-48 rounded bg-slate-200 animate-pulse" />
            <div className="h-3 w-40 rounded bg-slate-100 animate-pulse" />
            <div className="h-7 w-full rounded-xl bg-slate-100 border border-slate-200 animate-pulse mt-1" />
          </div>
        </aside>
      </div>
    </div>
  );
}

export default FindMentorSkeleton;
