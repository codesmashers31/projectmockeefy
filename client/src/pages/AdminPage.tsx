import { useRef, useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import TopNav from "../components/TopNav";
import AdminSidebar from "../components/AdminSidebar";

export default function AdminPage() {
  const mainRef = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  const isFullHeightPage = pathname.startsWith('/admin/sessions');

  useEffect(() => {
    if (mainRef.current) {
      mainRef.current.scrollTo(0, 0);
    }
    setIsMobileSidebarOpen(false);
  }, [pathname]);

  return (
    <div className="flex bg-slate-50 h-screen overflow-hidden">
      {/* SIDEBAR - Fixed width on desktop, slide-over drawer on mobile/tablet */}
      <AdminSidebar
        isOpen={isMobileSidebarOpen}
        onClose={() => setIsMobileSidebarOpen(false)}
      />

      {/* MAIN CONTENT - Takes remaining width */}
      <div className="flex-1 flex flex-col min-w-0 h-full">
        {/* TopNav stays at top */}
        <div className="flex-shrink-0">
          <TopNav
            hideLogoOnDesktop
            onOpenSidebar={() => setIsMobileSidebarOpen(true)}
          />
        </div>

        {/* Scrollable Content Area */}
        <main
          ref={mainRef}
          className={`flex-1 min-w-0 ${isFullHeightPage ? 'overflow-hidden p-0' : 'overflow-y-auto overflow-x-hidden p-3 sm:p-5 lg:p-8'} scroll-smooth`}
        >
          <div className={`${isFullHeightPage ? 'h-full' : 'max-w-7xl mx-auto pb-10'}`}>
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
