import { Suspense, useEffect } from "react";
import { Outlet } from "react-router-dom";
import DashboardLayout from "./DashboardLayout";
import { SkeletonContext } from "../context/SkeletonContext";

// Proactively prefetch candidate page chunks so navigating between tabs is 100% instantaneous without unmounting shell
const prefetchTabs = () => {
  try {
    import("../pages/CertificatesPage");
    import("../pages/UserProfile");
    import("../components/MySessions");
  } catch {
    // ignore
  }
};

export default function UserShell() {
  useEffect(() => {
    prefetchTabs();
  }, []);

  return (
    <DashboardLayout>
      <SkeletonContext.Consumer>
        {({ showSkeletons }) => (
          <Suspense
            fallback={
              <div className="sidebar-main-card relative w-full rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-6 md:p-8 overflow-hidden pb-12 font-sans text-left shadow-[0_1px_3px_rgba(0,0,0,0.03)] animate-in fade-in duration-150">
                <div className="w-full space-y-6 relative z-10">
                  {/* Header Skeleton */}
                  <div className="flex items-center justify-between flex-wrap gap-3 border-b border-slate-200/80 pb-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200/80 animate-pulse shrink-0" />
                      <div className="space-y-1.5 min-w-0">
                        <div className="h-6 w-48 rounded-lg bg-slate-200/80 animate-pulse" />
                        <div className="h-3.5 w-64 rounded bg-slate-100 animate-pulse" />
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="h-8 w-24 rounded-xl bg-slate-100 border border-slate-200/70 animate-pulse" />
                      <div className="h-8 w-28 rounded-xl bg-slate-100 animate-pulse" />
                    </div>
                  </div>

                  {/* Filter Tabs Skeleton */}
                  <div className="flex items-center gap-2 overflow-x-auto py-1">
                    <div className="h-8 w-20 rounded-xl bg-slate-200 border border-slate-200 animate-pulse shrink-0" />
                    <div className="h-8 w-28 rounded-xl bg-slate-100 border border-slate-200/80 animate-pulse shrink-0" />
                    <div className="h-8 w-28 rounded-xl bg-slate-100 border border-slate-200/80 animate-pulse shrink-0" />
                  </div>

                  {/* Grid Cards Skeleton */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4.5">
                    {[1, 2, 3, 4].map((i) => (
                      <div
                        key={i}
                        className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 space-y-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div className="w-11 h-11 rounded-xl bg-slate-200/80 animate-pulse shrink-0" />
                            <div className="space-y-1.5">
                              <div className="h-4 w-36 rounded bg-slate-200/80 animate-pulse" />
                              <div className="h-3 w-28 rounded bg-slate-100 animate-pulse" />
                            </div>
                          </div>
                          <div className="h-6 w-24 rounded-full bg-slate-100 border border-slate-200/70 animate-pulse" />
                        </div>
                        <div className="p-3 bg-slate-50/70 border border-slate-200/70 rounded-xl space-y-2">
                          <div className="h-3.5 w-3/4 rounded bg-slate-200/70 animate-pulse" />
                          <div className="h-3 w-1/2 rounded bg-slate-100 animate-pulse" />
                        </div>
                        <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                          <div className="h-3 w-32 rounded bg-slate-100 animate-pulse" />
                          <div className="h-8 w-24 rounded-xl bg-slate-100 border border-slate-200/70 animate-pulse" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            }
          >
            <Outlet context={{ showSkeletons }} />
          </Suspense>
        )}
      </SkeletonContext.Consumer>
    </DashboardLayout>
  );
}

