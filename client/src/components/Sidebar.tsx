import { useState, useEffect, useCallback } from "react";
import {
  Users,
  Bookmark,
  Calendar,
  User,
  LogOut,
  Video,
  ArrowRight,
  Sparkles,
  Award,
  Heart,
  Lock,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import axios from "../lib/axios";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getProfileImageUrl } from "../lib/imageUtils";
import { formatDisplayName } from "../lib/utils";
import { useUserProfile } from "../hooks/useUserProfile";
import { useQuery } from "@tanstack/react-query";
import { useDataSync } from "../context/SocketContext";
import applyingJobsSvg from "../assets/illustrations/Applying for jobs online.svg";

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { data: userProfile } = useUserProfile();

  const [upcomingSessions, setUpcomingSessions] = useState<any[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [savedCount, setSavedCount] = useState<number>(0);
  const [currentTime, setCurrentTime] = useState<number>(() => Date.now());

  // Real-time ticker to auto-unlock session button exactly 15 minutes before meeting start
  useEffect(() => {
    const ticker = setInterval(() => {
      setCurrentTime(Date.now());
    }, 10000);
    return () => clearInterval(ticker);
  }, []);

  // Fetch verified active experts for expert count badge
  const { data: expertsData = [] } = useQuery({
    queryKey: ["allMentorsList"],
    queryFn: async () => {
      const response = await axios.get("/api/expert/verified");
      return Array.isArray(response.data) ? response.data : response.data.data || [];
    },
    staleTime: 5 * 60 * 1000,
  });

  // Sync saved mentors count with local storage and backend wishlist
  useEffect(() => {
    let isSubscribed = true;

    const updateSavedCount = async () => {
      let count = 0;
      try {
        const saved = localStorage.getItem("savedExperts");
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            count = parsed.length;
          }
        }
      } catch (e) {
        count = 0;
      }

      // If local storage is empty and candidate is logged in, sync with backend
      const userId = user?.id || user?._id || (userProfile as any)?._id;
      if (count === 0 && userId) {
        try {
          const res = await axios.get("/api/user/saved-experts");
          if (isSubscribed && res.data?.success && Array.isArray(res.data?.data) && res.data.data.length > 0) {
            count = res.data.data.length;
          }
        } catch {
          // ignore
        }
      }

      if (isSubscribed) {
        setSavedCount(count);
      }
    };

    updateSavedCount();
    window.addEventListener("storage", updateSavedCount);
    window.addEventListener("saved-experts-updated", updateSavedCount);
    window.addEventListener("focus", updateSavedCount);
    return () => {
      isSubscribed = false;
      window.removeEventListener("storage", updateSavedCount);
      window.removeEventListener("saved-experts-updated", updateSavedCount);
      window.removeEventListener("focus", updateSavedCount);
    };
  }, [user?.id, user?._id, (userProfile as any)?._id, location.pathname, location.search]);

  // Fetch upcoming sessions for logged-in user with live event synchronization
  const fetchUpcoming = useCallback(async () => {
    const userId = user?.id || user?._id || (userProfile as any)?._id;
    if (!userId) {
      setUpcomingSessions([]);
      return;
    }
    try {
      const res = await axios.get(`/api/sessions/candidate/${userId}`);
      if (Array.isArray(res.data)) {
        const now = new Date();
        const upcoming = res.data
          .filter((s: any) => {
            const status = (s.status || "").toLowerCase();
            if (status === "cancelled" || status === "completed") {
              return false;
            }
            const endTime = s.endTime
              ? new Date(s.endTime)
              : new Date(new Date(s.startTime).getTime() + 60 * 60 * 1000);
            return (
              endTime.getTime() > now.getTime() ||
              new Date(s.startTime).getTime() > now.getTime() - 45 * 60 * 1000
            );
          })
          .sort(
            (a: any, b: any) =>
              new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
          );

        setUpcomingSessions(upcoming);
      }
    } catch (err) {
      console.error("Error fetching upcoming sessions:", err);
    }
  }, [user?.id, user?._id, (userProfile as any)?._id]);

  useEffect(() => {
    fetchUpcoming();

    // Live sync when any session is booked across modals or pages
    const handleSessionBooked = () => {
      fetchUpcoming();
    };

    window.addEventListener("session-booked", handleSessionBooked);
    window.addEventListener("focus", handleSessionBooked);

    // Periodic sync every 15s to keep active schedule fresh
    const interval = setInterval(fetchUpcoming, 15000);

    return () => {
      window.removeEventListener("session-booked", handleSessionBooked);
      window.removeEventListener("focus", handleSessionBooked);
      clearInterval(interval);
    };
  }, [fetchUpcoming]);

  // Real-time synchronization for candidate bookings across devices & sockets
  useDataSync(['SESSION_CREATED', 'SESSION_UPDATED', 'RECONNECTED'], () => {
    fetchUpcoming();
  });

  // Auto-cycle through upcoming sessions every 2 seconds
  useEffect(() => {
    if (upcomingSessions.length <= 1 || isHovered) return;

    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % upcomingSessions.length);
    }, 2000);

    return () => clearInterval(timer);
  }, [upcomingSessions.length, isHovered]);

  const activeIndex =
    upcomingSessions.length > 0
      ? currentIndex % upcomingSessions.length
      : 0;
  const currentSession = upcomingSessions[activeIndex];

  const formatSessionTime = (startTime: string | Date) => {
    if (!startTime) return "";
    const date = new Date(startTime);
    if (isNaN(date.getTime())) return "";
    return date.toLocaleTimeString("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatSessionDate = (startTime: string | Date) => {
    if (!startTime) return "";
    const date = new Date(startTime);
    if (isNaN(date.getTime())) return "";
    return date.toLocaleDateString("en-IN", {
      timeZone: "Asia/Kolkata",
      month: "short",
      day: "numeric",
    });
  };

  const isSessionToday = (startTime: string | Date) => {
    if (!startTime) return false;
    const d = new Date(startTime);
    const now = new Date();
    return (
      d.getDate() === now.getDate() &&
      d.getMonth() === now.getMonth() &&
      d.getFullYear() === now.getFullYear()
    );
  };

  const isSessionJoinable = (session: any, nowMs: number) => {
    if (!session || !session.startTime) return false;
    const st = (session.status || "").toLowerCase();
    if (["completed", "cancelled", "no-show", "candidate_no_show", "no_show", "candidate_absent"].includes(st)) {
      return false;
    }
    const startMs = new Date(session.startTime).getTime();
    if (isNaN(startMs)) return false;

    const endMs = session.endTime
      ? new Date(session.endTime).getTime()
      : startMs + (session.duration || 60) * 60 * 1000;

    // Opens 15 minutes before meeting startTime and remains active until session endTime
    const openFromMs = startMs - 15 * 60 * 1000;
    return nowMs >= openFromMs && nowMs <= endMs;
  };

  const getSessionOpenTimeLabel = (session: any) => {
    if (!session?.startTime) return "";
    const startMs = new Date(session.startTime).getTime();
    if (isNaN(startMs)) return "";
    const openDate = new Date(startMs - 15 * 60 * 1000);
    const timeStr = openDate.toLocaleTimeString("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
    });
    if (isSessionToday(session.startTime)) {
      return timeStr;
    }
    const dateStr = openDate.toLocaleDateString("en-IN", {
      timeZone: "Asia/Kolkata",
      month: "short",
      day: "numeric",
    });
    return `${dateStr}, ${timeStr}`;
  };

  const navItems = [
    {
      label: "Interview Experts",
      icon: Users,
      path: "/",
      isActive:
        location.pathname === "/" ||
        location.pathname === "/mentors" ||
        location.pathname === "/find-mentor" ||
        location.pathname === "/book-session",
      count: Array.isArray(expertsData) && expertsData.length > 0 ? `${expertsData.length}+` : "50+",
    },
    {
      label: "Saved Interview Experts",
      icon: Bookmark,
      path: "/saved-experts",
      isActive:
        location.pathname === "/saved-experts" ||
        location.pathname === "/liked-mentors" ||
        (location.pathname === "/my-sessions" && location.search.includes("view=saved")),
      count: savedCount,
    },
    {
      label: "My Sessions",
      icon: Calendar,
      path: user?.userType?.toLowerCase() === "expert" ? "/dashboard/sessions" : "/my-sessions",
      isActive:
        location.pathname === (user?.userType?.toLowerCase() === "expert" ? "/dashboard/sessions" : "/my-sessions") && !location.search.includes("view=saved"),
    },
    {
      label: "Certificates",
      icon: Award,
      path: "/certificates",
      isActive: location.pathname === "/certificates",
    },
    {
      label: user?.userType?.toLowerCase() === "expert" ? "Expert Profile" : "Profile & Settings",
      icon: User,
      path: user?.userType?.toLowerCase() === "expert" ? "/dashboard/profile" : "/profile",
      isActive: location.pathname === (user?.userType?.toLowerCase() === "expert" ? "/dashboard/profile" : "/profile"),
    },
  ];

  const profileImg = user?.profileImage || userProfile?.profileImage;
  const userName = user?.name || userProfile?.name || userProfile?.personalInfo?.name || (user?.email ? user.email.split('@')[0] : "Candidate");
  const userEmail = user?.email || "";
  const initials = userName
    .split(" ")
    .map((n: string) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <aside
      aria-label="Sidebar Navigation"
      className="w-full space-y-3.5 font-sans text-left"
    >
      {/* Card 1: Primary Navigation + User Row */}
      <div className="sidebar-main-card relative w-full rounded-2xl border border-[#DCE2EE] bg-white p-3 space-y-2.5 shadow-[0_8px_20px_-8px_rgba(18,18,36,0.08),0_2px_0_0_#E2E8F0]">
        {/* Primary Navigation */}
        <div className="space-y-1">
        <div className="px-2.5 pb-1">
          <p className="text-[10.5px] font-extrabold text-slate-400 uppercase tracking-wider">
            Navigation
          </p>
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                onMouseEnter={() => {
                  try {
                    if (item.path === "/profile") {
                      import("../pages/UserProfile");
                    } else if (item.path === "/certificates") {
                      import("../pages/CertificatesPage");
                    } else if (item.path === "/my-sessions" || item.path === "/saved-experts") {
                      import("./MySessions");
                    }
                  } catch {
                    // ignore
                  }
                }}
                onClick={() => {
                  if (location.pathname === item.path && !location.search) {
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  } else {
                    navigate(item.path);
                  }
                }}
                className={`w-full group flex items-center justify-between px-3 py-2 rounded-xl text-[13.5px] transition-all duration-150 cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93B8FF] ${
                  item.isActive
                    ? "bg-[#0755E8]/[0.08] text-[#0755E8] font-semibold border border-[#0755E8]/20 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-50 border border-transparent font-medium"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    size={16.5}
                    className={`shrink-0 transition-colors ${
                      item.isActive ? "text-[#0755E8]" : "text-slate-400 group-hover:text-slate-600"
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {typeof item.count === "number" && item.count > 0 && (
                    <span className={`text-[10.5px] font-bold px-2 py-0.5 rounded-full transition-colors ${
                      item.isActive
                        ? "bg-[#0755E8]/15 text-[#0755E8]"
                        : "bg-slate-100 text-slate-600 group-hover:bg-slate-200/80"
                    }`}>
                      {item.count}
                    </span>
                  )}
                  {typeof item.count === "string" && (
                    <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-[#0755E8]/10 text-[#0755E8]">
                      {item.count}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </nav>
        </div>

        {/* Authenticated User Compact Section with Subtle Divider */}
        {user && (
          <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8.5 h-8.5 min-w-[34px] min-h-[34px] rounded-lg bg-gradient-to-tr from-[#0755E8] to-[#0440B3] border border-[#93B8FF]/60 overflow-hidden flex items-center justify-center shrink-0 text-white font-bold text-xs shadow-2xs">
                {profileImg ? (
                  <img
                    src={getProfileImageUrl(profileImg)}
                    alt={userName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span>{initials}</span>
                )}
              </div>
              <div className="min-w-0">
                <p className="text-[12.5px] font-bold text-slate-800 truncate capitalize leading-tight">
                  {formatDisplayName(userName)}
                </p>
                <p className="text-[10.5px] text-slate-400 truncate leading-tight mt-0.5">
                  {userEmail || "Candidate"}
                </p>
              </div>
            </div>

            <button
              onClick={() => { logout(); navigate("/signin", { replace: true }); }}
              title="Log out"
              aria-label="Log out"
              className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300"
            >
              <LogOut size={15} />
            </button>
          </div>
        )}
      </div>

      {/* Card 2 (Below Navigation Card, standalone): Upcoming Session Carousel or Practice Reminder Card */}
      {currentSession ? (
        <div
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          className="relative bg-gradient-to-br from-emerald-50/70 via-white to-emerald-50/30 rounded-2xl p-3 border border-emerald-200/90 shadow-xs space-y-2.5 transition-all duration-300"
        >
          {/* Top Row: Upcoming Session Pill + Scheduled Time */}
          <div className="flex items-center justify-between gap-1.5">
            <span className="inline-flex items-center gap-1.5 text-[9px] font-extrabold uppercase tracking-wider text-emerald-800 bg-emerald-100/90 px-2 py-0.5 rounded-full border border-emerald-200/80 shadow-2xs whitespace-nowrap shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 shrink-0 animate-pulse" />
              <span>UPCOMING SESSION</span>
            </span>
            <span className="text-[11.5px] font-bold text-slate-800 shrink-0 whitespace-nowrap">
              {formatSessionTime(currentSession.startTime)}
            </span>
          </div>

          {/* Expert Info with Category & Date Subtitle */}
          {(() => {
            const sessionCategory =
              currentSession.category ||
              (Array.isArray(currentSession.topics) && currentSession.topics[0]) ||
              "Mock Interview";
            const sessionDate = formatSessionDate(currentSession.startTime);
            const subtitle = sessionDate
              ? `${sessionCategory} • ${sessionDate}`
              : sessionCategory;
            const expertName =
              currentSession.expertDetails?.name ||
              currentSession.expertName ||
              "Verified Expert";
            const expertInitials = expertName
              .trim()
              .split(" ")
              .map((n: string) => n[0])
              .join("")
              .slice(0, 2)
              .toUpperCase();
            const rawAvatar =
              currentSession.expertDetails?.profileImage || currentSession.profileImage;
            const avatarUrl = getProfileImageUrl(rawAvatar, expertName);

            return (
              <div
                key={currentSession.sessionId || currentSession._id || activeIndex}
                className="flex items-center gap-2.5 animate-session-fade"
              >
                {/* Standardized Rounded-Square Avatar Container Matching Available Expert Page */}
                <div className="w-9 h-9 min-w-[36px] min-h-[36px] rounded-xl bg-slate-100 border border-slate-200/80 overflow-hidden shrink-0 flex items-center justify-center shadow-2xs">
                  <img
                    src={avatarUrl}
                    alt={expertName}
                    className="w-full h-full object-cover object-top rounded-xl"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = getProfileImageUrl(null, expertName);
                    }}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-bold text-slate-900 truncate leading-tight">
                    {expertName}
                  </p>
                  <p className="text-[11px] font-medium text-slate-500 truncate leading-tight mt-0.5">
                    {subtitle}
                  </p>
                </div>
              </div>
            );
          })()}

          {/* Action Button: Join Session (Unlocked 15 mins before start time) */}
          {(() => {
            const isJoinable = isSessionJoinable(currentSession, currentTime);
            const openTimeStr = getSessionOpenTimeLabel(currentSession);

            return (
              <div className="space-y-1 pt-0.5">
                <button
                  type="button"
                  disabled={!isJoinable}
                  onClick={() => {
                    if (isJoinable) {
                      navigate(`/live-meeting/${currentSession.sessionId || currentSession._id}`);
                    }
                  }}
                  className={`w-full py-2 rounded-xl text-xs font-bold transition-all shadow-2xs flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 ${
                    isJoinable
                      ? "bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white cursor-pointer focus-visible:ring-emerald-300"
                      : "bg-slate-100 text-slate-400 border border-slate-200/80 cursor-not-allowed select-none"
                  }`}
                  title={
                    isJoinable
                      ? "Click to join live meeting"
                      : `Session opens 15 mins before meeting (${openTimeStr})`
                  }
                >
                  {isJoinable ? (
                    <Video size={14} />
                  ) : (
                    <Lock size={12} className="text-slate-400" />
                  )}
                  <span>Join Session</span>
                </button>

                {!isJoinable && (
                  <p className="text-[10px] text-slate-500 text-center font-medium leading-tight pt-0.5">
                    Opens 15 mins before session ({openTimeStr})
                  </p>
                )}
              </div>
            );
          })()}

          {/* Multi-Session Compact Pagination / Indicators */}
          {upcomingSessions.length > 1 &&
            (upcomingSessions.length <= 5 ? (
              <div className="flex items-center justify-center gap-1 pt-0.5">
                {upcomingSessions.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    className={`h-1 rounded-full transition-all duration-300 cursor-pointer ${
                      idx === activeIndex
                        ? "w-3.5 bg-[#00875A]"
                        : "w-1 bg-[#7FE3C3] hover:bg-[#059669]/60"
                    }`}
                    aria-label={`Switch to session ${idx + 1}`}
                  />
                ))}
              </div>
            ) : (
              <div className="flex items-center justify-between text-[10px] font-semibold text-[#065F46] pt-0.5 px-0.5">
                <button
                  type="button"
                  onClick={() =>
                    setCurrentIndex(
                      (prev) => (prev - 1 + upcomingSessions.length) % upcomingSessions.length
                    )
                  }
                  className="p-0.5 rounded hover:bg-emerald-100/60 transition-colors cursor-pointer text-emerald-800"
                  aria-label="Previous session"
                >
                  <ChevronLeft size={13} />
                </button>
                <span className="text-[10px] font-bold text-emerald-800 tracking-tight">
                  {activeIndex + 1} of {upcomingSessions.length} Upcoming
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setCurrentIndex((prev) => (prev + 1) % upcomingSessions.length)
                  }
                  className="p-0.5 rounded hover:bg-emerald-100/60 transition-colors cursor-pointer text-emerald-800"
                  aria-label="Next session"
                >
                  <ChevronRight size={13} />
                </button>
              </div>
            ))}
        </div>
      ) : (
        <div className="relative overflow-hidden bg-white rounded-2xl p-3 border border-[#DCE2EE] shadow-[0_6px_16px_-6px_rgba(18,18,36,0.08),0_2px_0_0_#E2E8F0] space-y-2">
          <div className="w-full h-20 flex items-center justify-center overflow-hidden">
            <img
              src={applyingJobsSvg}
              alt="Applying for jobs online"
              className="w-full h-full object-contain select-none"
            />
          </div>
          <div className="flex items-center gap-1.5 text-[#275DF5]">
            <Sparkles size={13} className="text-[#275DF5]" />
            <p className="font-display text-[13px] font-bold text-[#121224]">
              Need Interview Practice?
            </p>
          </div>
          <p className="text-[11.5px] font-normal text-[#474D6A] leading-snug">
            1-on-1 mock interviews with engineers &amp; managers from top tech companies.
          </p>
          <button
            onClick={() => {
              if (location.pathname === "/" && !location.search) {
                window.scrollTo({ top: 0, behavior: "smooth" });
              } else {
                navigate("/");
              }
            }}
            className="w-full py-2 bg-gradient-to-r from-[#0755E8] to-[#0A47B8] hover:from-[#0645C7] hover:to-[#083CA3] active:scale-[0.98] text-white rounded-xl text-xs font-bold transition-all shadow-[0_3px_12px_rgba(7,85,232,0.25)] flex items-center justify-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93B8FF]"
          >
            <span>Explore Interview Experts</span>
            <ArrowRight size={13} />
          </button>
        </div>
      )}
    </aside>
  );
}

export const SkeletonSidebar = () => (
  <aside
    aria-label="Sidebar Navigation Loading"
    className="sidebar-main-card relative w-full rounded-2xl border border-slate-300 bg-white p-3.5 space-y-3.5 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.08),0_1px_3px_rgba(15,23,42,0.06)] font-sans text-left"
  >
    <div className="relative z-10 space-y-3.5">
      {/* Primary Navigation Skeleton */}
      <div className="space-y-1">
        <div className="px-2.5 pb-1">
          <div className="h-3 w-20 rounded bg-slate-200/70 animate-pulse" />
        </div>

        <div className="space-y-1">
          {[
            { w: "w-28", badge: "w-7", hasDot: true },
            { w: "w-36", badge: "w-5", hasDot: false },
            { w: "w-24", badge: "", hasDot: false },
            { w: "w-20", badge: "", hasDot: false },
            { w: "w-28", badge: "", hasDot: false },
          ].map((item, idx) => (
            <div
              key={idx}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl border transition-all ${
                idx === 0
                  ? "bg-slate-100/70 border-slate-200/80"
                  : "bg-slate-50/50 border-slate-100/70"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-4 h-4 rounded-md animate-pulse shrink-0 ${
                    idx === 0 ? "bg-slate-300" : "bg-slate-200/70"
                  }`}
                />
                <div
                  className={`h-3.5 ${item.w} rounded animate-pulse ${
                    idx === 0 ? "bg-slate-300" : "bg-slate-200/60"
                  }`}
                />
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {item.badge && (
                  <div
                    className="h-4 w-6 rounded-full bg-slate-200/80 animate-pulse"
                  />
                )}
                {item.hasDot && (
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-pulse" />
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Upcoming Session Card Skeleton (1:1 pure neutral wireframe) */}
      <div className="bg-slate-50/60 rounded-xl p-3 border border-slate-200/80 shadow-xs space-y-2.5 font-sans">
        {/* Header row: Badge + Time */}
        <div className="flex items-center justify-between">
          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-slate-200/70 border border-slate-200">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-pulse" />
            <div className="h-2 w-20 rounded bg-slate-300 animate-pulse" />
          </div>
          <div className="h-2.5 w-12 rounded bg-slate-200 animate-pulse" />
        </div>

        {/* Mentor row: Avatar + Name/Role */}
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full bg-slate-200/80 animate-pulse shrink-0" />
          <div className="space-y-1 min-w-0 flex-1">
            <div className="h-3 w-20 rounded bg-slate-300 animate-pulse" />
            <div className="h-2.5 w-28 rounded bg-slate-200 animate-pulse" />
          </div>
        </div>

        {/* Join Button */}
        <div className="h-7 w-full rounded-lg bg-slate-200/80 border border-slate-200 animate-pulse flex items-center justify-center">
          <div className="h-2.5 w-20 rounded bg-slate-300" />
        </div>

        {/* Footer text */}
        <div className="h-2 w-36 mx-auto rounded bg-slate-200 animate-pulse" />
      </div>

      {/* Authenticated User Compact Placeholder */}
      <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <div className="w-8.5 h-8.5 min-w-[34px] min-h-[34px] rounded-full bg-slate-200 border border-slate-200/80 animate-pulse shrink-0" />
          <div className="space-y-1 min-w-0 flex-1">
            <div className="h-3.5 w-20 rounded bg-slate-300 animate-pulse" />
            <div className="h-2.5 w-28 rounded bg-slate-200 animate-pulse" />
          </div>
        </div>
        <div className="w-6 h-6 rounded-lg bg-slate-100 animate-pulse shrink-0" />
      </div>
    </div>
  </aside>
);