import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useDataSync } from "../../context/SocketContext";
import axios from "../../lib/axios";
import { toast } from "sonner";
import ExpertPageSkeleton from "../../components/ExpertPageSkeleton";
import { getProfileImageUrl } from "../../lib/imageUtils";
import { formatDisplayName } from "../../lib/utils";
import {
  CalendarDays,
  CalendarPlus,
  IndianRupee,
  Video,
  Clock,
  User,
  Award,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Sparkles,
  Wallet,
  AlertCircle,
  AlertTriangle,
  Link2,
  X,
  FileText,
  ExternalLink,
  ShieldCheck,
  Building2,
  BarChart3,
  Box,
  CheckCircle2,
  Star,
  TrendingUp,
  Check,
  Zap,
} from "lucide-react";
import CardFloatingWave from "../../components/CardFloatingWave";


// --- Quick Action Item Component ---
interface QuickActionCardProps {
  title: string;
  description: string;
  icon: React.ReactNode;
  badge?: string;
  badgeColorClass?: string;
  gradientClass?: string;
  borderHoverClass?: string;
  onClick?: () => void;
}

function QuickActionCard({
  title,
  description,
  icon,
  badge,
  badgeColorClass = "bg-blue-50 text-[#0755E8] border-blue-200",
  gradientClass = "from-blue-600 to-indigo-600 text-white shadow-blue-500/25",
  borderHoverClass = "hover:border-blue-400 hover:ring-blue-100",
  onClick,
}: QuickActionCardProps) {
  return (
    <button
      onClick={onClick}
      className={`w-full group flex items-center justify-between gap-2.5 p-2.5 sm:p-3 bg-white hover:bg-slate-50/70 border border-slate-200/90 rounded-xl ${borderHoverClass} hover:shadow-xs hover:ring-2 transition-all duration-200 text-left cursor-pointer`}
    >
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
        <div className={`w-9 h-9 rounded-xl bg-gradient-to-tr ${gradientClass} flex items-center justify-center shrink-0 shadow-sm transition-transform duration-200 group-hover:scale-105`}>
          {icon}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <h4 className="font-display text-[13px] font-bold text-slate-900 group-hover:text-[#0755E8] transition-colors leading-tight">
              {title}
            </h4>
            {badge && (
              <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full border shrink-0 whitespace-nowrap ${badgeColorClass}`}>
                {badge}
              </span>
            )}
          </div>
          <p className="text-[11.5px] text-slate-500 leading-snug mt-0.5">{description}</p>
        </div>
      </div>
      <div className="w-6 h-6 rounded-lg bg-slate-50 group-hover:bg-blue-50 border border-slate-200/60 group-hover:border-blue-200 flex items-center justify-center shrink-0 transition-all">
        <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#0755E8] group-hover:translate-x-0.5 transition-all" />
      </div>
    </button>
  );
}

// Helper for session timing countdown
const getSessionTimingInfo = (startTime: string, endTime?: string) => {
  const start = new Date(startTime).getTime();
  const end = endTime ? new Date(endTime).getTime() : start + 60 * 60000;
  const now = Date.now();

  if (now >= start && now <= end) {
    return { isLive: true, isPast: false, text: "Live Now" };
  }
  if (now > end) {
    return { isLive: false, isPast: true, text: "Completed" };
  }
  const diffMs = start - now;
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 60) {
    return { isLive: false, isPast: false, text: `Starts in ${Math.max(1, diffMins)}m` };
  }
  const diffHours = Math.floor(diffMins / 60);
  const remMins = diffMins % 60;
  if (diffHours < 24) {
    return { isLive: false, isPast: false, text: `Starts in ${diffHours}h ${remMins}m` };
  }
  const diffDays = Math.floor(diffHours / 24);
  const remHours = diffHours % 24;
  return { isLive: false, isPast: false, text: `Starts in ${diffDays}d ${remHours}h` };
};

// --- Main Expert Dashboard Index ---
export default function DashboardIndex() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [profileCompletion, setProfileCompletion] = useState<number | null>(null);
  const [missingSections, setMissingSections] = useState<string[]>([]);
  const [profileStatus, setProfileStatus] = useState<string>("");
  const [isProfileComplete, setIsProfileComplete] = useState<boolean | null>(null);
  const [expertProfile, setExpertProfile] = useState<any>(null);
  const [sessionFilter, setSessionFilter] = useState<"all" | "upcoming" | "completed">("all");
  const [stats, setStats] = useState({
    totalSessions: 0,
    upcomingSessions: 0,
    reportsPending: 0,
    walletBalance: 0,
    revenue: 0,
    rating: 0,
    completionRate: 100,
    status: "",
    verificationRequested: false,
    isVerified: false,
  });
  const [allSessions, setAllSessions] = useState<any[]>([]);
  const SESSIONS_PER_PAGE = 4;
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Google Meet Modal state & handlers
  const [meetModalSession, setMeetModalSession] = useState<any | null>(null);
  const [meetLinkInput, setMeetLinkInput] = useState<string>("");
  const [saveAsDefaultMeet, setSaveAsDefaultMeet] = useState<boolean>(true);
  const [isSavingMeetLink, setIsSavingMeetLink] = useState<boolean>(false);

  const isValidGoogleMeetUrl = (url: string) => {
    return /^https?:\/\/meet\.google\.com\/[a-z0-9-]+/i.test((url || "").trim());
  };

  const openMeetModal = (session: any) => {
    setMeetModalSession(session);
    setMeetLinkInput(session.meetingLink || expertProfile?.availability?.defaultMeetingLink || "");
    setSaveAsDefaultMeet(true);
  };

  const handleSaveMeetLink = async () => {
    if (!meetModalSession) return;
    const raw = meetLinkInput.trim();
    if (!isValidGoogleMeetUrl(raw)) {
      toast.error("Please enter a valid Google Meet link (e.g. https://meet.google.com/xxx-xxxx-xxx)");
      return;
    }
    setIsSavingMeetLink(true);
    try {
      const sId = meetModalSession.sessionId || meetModalSession._id;
      const res = await axios.patch(`/api/sessions/${sId}/meeting-link`, { meetingLink: raw });
      if (res.data?.success || res.status === 200) {
        toast.success("Google Meet link attached successfully! Candidate can now join.");
        if (saveAsDefaultMeet) {
          try {
            await axios.put("/api/expert/availability/schedule", {
              defaultMeetingLink: raw
            });
          } catch {
            // Non-blocking fallback
          }
        }
        setAllSessions((prev) =>
          prev.map((s) =>
            (s.sessionId === sId || s._id === sId) ? { ...s, meetingLink: raw } : s
          )
        );
        setMeetModalSession(null);
        setMeetLinkInput("");
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to update Google Meet link");
    } finally {
      setIsSavingMeetLink(false);
    }
  };

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [statsRes, sessionsRes, profileRes] = await Promise.allSettled([
        axios.get("/api/expert/stats"),
        axios.get(`/api/sessions/expert/${user?.id || "me"}`),
        axios.get("/api/expert/profile"),
      ]);

      if (statsRes.status === "fulfilled" && statsRes.value.data.success) {
        const s = statsRes.value.data.data;
        setStats((prev) => ({
          ...prev,
          totalSessions: s.totalSessions ?? 0,
          upcomingSessions: s.upcomingSessions ?? 0,
          reportsPending: s.todaysBookings ?? 0,
          walletBalance: s.walletBalance ?? 0,
          revenue: s.revenue ?? 0,
          rating: s.rating ?? 0,
          completionRate: s.completionRate ?? 100,
          status: s.status || "pending",
          verificationRequested: Boolean(s.verificationRequested),
          isVerified: Boolean(s.isVerified),
        }));
      }

      if (profileRes.status === "fulfilled" && profileRes.value.data?.success) {
        const p = profileRes.value.data.profile || {};
        setExpertProfile(p);
        const comp = profileRes.value.data.completion ?? null;
        const missing = profileRes.value.data.missingSections || [];
        setProfileCompletion(comp);
        setMissingSections(missing);
        const currentStatus = p.status || "pending";
        setProfileStatus(currentStatus);
        setIsProfileComplete(
          comp !== null
            ? comp >= 80 && missing.filter((m: string) => m !== "Availability").length === 0
            : false
        );
      }

      if (sessionsRes.status === "fulfilled" && Array.isArray(sessionsRes.value.data)) {
        const rawSessions = sessionsRes.value.data;
        setAllSessions(rawSessions);
      }
    } catch (error) {
      console.error("Dashboard data fetch error", error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) fetchData();
  }, [user, fetchData]);

  // Real-time synchronization & booking alerts
  useDataSync(["WALLET_UPDATED", "SESSION_UPDATED", "SESSION_CREATED", "STATUS_UPDATED", "EXPERT_STATUS_UPDATED", "RECONNECTED"], (payload: any) => {
    if (user) {
      fetchData();
      if (payload?.type === "SESSION_CREATED") {
        const sess = payload?.data;
        const hasMeet = sess?.meetingLink && isValidGoogleMeetUrl(sess.meetingLink);
        toast.info("New Interview Booking! 🎯", {
          description: hasMeet
            ? `New mock interview booked for ${sess?.startTime ? new Date(sess.startTime).toLocaleDateString() : 'upcoming schedule'}.`
            : `New booking received! Action required: Please attach your Google Meet link so the candidate can join.`,
          duration: 9000,
          action: !hasMeet && sess ? {
            label: "Add Meet Link",
            onClick: () => openMeetModal(sess)
          } : undefined
        });
      }
    }
  });

  const formatCurrency = (amount: number) => {
    const rounded = Math.round((Number(amount || 0) + Number.EPSILON) * 100) / 100;
    return rounded.toLocaleString('en-IN', { maximumFractionDigits: 2 });
  };

  const formattedRevenue = `₹${formatCurrency(stats.revenue)}`;

  // Session filtering
  const now = new Date();
  const upcomingSessions = allSessions
    .filter((s) => new Date(s.startTime) > now && s.status !== "cancelled")
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

  const upcomingMissingMeet = upcomingSessions.filter(
    (s) => !s.meetingLink || !isValidGoogleMeetUrl(s.meetingLink)
  );

  const completedSessions = allSessions
    .filter((s) => s.status === "completed" || new Date(s.endTime) < now || s.status === "confirmed")
    .sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());

  const displayedSessions =
    sessionFilter === "upcoming"
      ? upcomingSessions
      : sessionFilter === "completed"
      ? completedSessions
      : allSessions.sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());

  // Session pagination calculations
  const totalPages = Math.max(1, Math.ceil(displayedSessions.length / SESSIONS_PER_PAGE));
  const startIndex = (currentPage - 1) * SESSIONS_PER_PAGE;
  const currentSessions = displayedSessions.slice(startIndex, startIndex + SESSIONS_PER_PAGE);

  // Check if profile page is done (excluding availability which is on a separate dashboard tab)
  const profilePageMissing = missingSections.filter(
    (s) => s !== "Availability" && s !== "Profile Photo"
  );

  const isExpertApproved = Boolean(
    user?.isExpertVerified ||
    user?.expertStatus?.toLowerCase() === "active" ||
    user?.expertStatus?.toLowerCase() === "approved" ||
    profileStatus?.toLowerCase() === "approved" ||
    profileStatus?.toLowerCase() === "active" ||
    profileStatus?.toLowerCase() === "verified" ||
    stats.isVerified ||
    stats.status?.toLowerCase() === "active" ||
    stats.status?.toLowerCase() === "approved" ||
    expertProfile?.status?.toLowerCase() === "active" ||
    expertProfile?.status?.toLowerCase() === "approved" ||
    expertProfile?.isVerified
  );

  const isUnderReview = !isExpertApproved && Boolean(
    user?.verificationRequested ||
    expertProfile?.verificationRequested ||
    stats.verificationRequested
  );

  const isProfileFullyComplete = Boolean(
    isExpertApproved ||
    (profileCompletion !== null && profileCompletion >= 100 && profilePageMissing.length === 0) ||
    stats.totalSessions > 0 ||
    stats.upcomingSessions > 0
  );

  if (isAuthLoading || loading) return <ExpertPageSkeleton variant="dashboard" />;

  const completedCount = allSessions.filter((s) => s.status?.toLowerCase() === "completed").length;

  const kpiCards = [
    {
      title: "Total Sessions",
      value: stats.totalSessions,
      subtitle: stats.totalSessions === 0 ? "No sessions yet" : `${completedCount} completed`,
      onClick: () => navigate("/dashboard/sessions"),
      icon: <Box className="w-3.5 h-3.5 stroke-[2.2]" />,
      cardBg: "from-[#EFF6FF] via-[#F8FAFF] to-[#DBEAFE]/40 border-blue-200/80 hover:border-blue-300",
      iconBg: "from-blue-600 to-indigo-600 shadow-blue-500/25",
      arrowClass: "border-blue-100 text-blue-600",
      titleColor: "text-blue-800",
      waveColor: "text-blue-500/70",
    },
    {
      title: "Upcoming",
      value: stats.upcomingSessions,
      subtitle: "Next 7 days",
      onClick: () => navigate("/dashboard/sessions"),
      icon: <CheckCircle2 className="w-3.5 h-3.5 stroke-[2.2]" />,
      cardBg: "from-[#ECFDF5] via-[#F7FCF9] to-[#D1FAE5]/40 border-emerald-200/80 hover:border-emerald-300",
      iconBg: "from-emerald-600 to-teal-500 shadow-emerald-500/25",
      arrowClass: "border-emerald-100 text-emerald-600",
      titleColor: "text-emerald-800",
      waveColor: "text-emerald-500/70",
    },
    {
      title: "Wallet Balance",
      value: `₹${formatCurrency(stats.walletBalance)}`,
      subtitle: "Withdrawable",
      onClick: () => navigate("/dashboard/withdraw"),
      icon: <Wallet className="w-3.5 h-3.5 stroke-[2.2]" />,
      cardBg: "from-[#FFFBEB] via-[#FFFEFA] to-[#FEF3C7]/40 border-amber-200/80 hover:border-amber-300",
      iconBg: "from-amber-500 to-amber-600 shadow-amber-500/25",
      arrowClass: "border-amber-200 text-amber-600",
      titleColor: "text-amber-800",
      waveColor: "text-amber-500/70",
    },
    {
      title: "Total Earnings",
      value: formattedRevenue,
      subtitle: "Current month",
      onClick: () => navigate("/dashboard/reports"),
      icon: <IndianRupee className="w-3.5 h-3.5 stroke-[2.2]" />,
      cardBg: "from-[#FFF1F2] via-[#FFF8F8] to-[#FFE4E6]/40 border-rose-200/80 hover:border-rose-300",
      iconBg: "from-rose-500 to-rose-600 shadow-rose-500/25",
      arrowClass: "border-rose-100 text-rose-600",
      titleColor: "text-rose-800",
      waveColor: "text-rose-500/70",
    },
  ];

  const guidanceSteps = [
    {
      num: 1,
      title: "Join 2 Mins Prior",
      desc: "Google Meet initializes automatically at slot start. Check audio, camera & coding setup.",
      tag: "Punctuality Protocol",
      tagIcon: <Clock className="w-3 h-3" />,
      numBadgeClass: "bg-blue-50 text-[#0755E8] border-blue-200/70",
      tagClass: "text-[#0755E8]",
    },
    {
      num: 2,
      title: "Structured Debrief",
      desc: "Reserve 5–8 mins at the end for actionable verbal guidance and rubric score breakdown.",
      tag: "Actionable Feedback",
      tagIcon: <Sparkles className="w-3 h-3" />,
      numBadgeClass: "bg-purple-50 text-purple-700 border-purple-200/70",
      tagClass: "text-purple-700",
    },
    {
      num: 3,
      title: "Submit Review",
      desc: "Submit candidate review within 24h to unlock instant wallet credits & candidate alerts.",
      tag: "Instant Payout",
      tagIcon: <CheckCircle2 className="w-3 h-3" />,
      numBadgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200/70",
      tagClass: "text-emerald-700",
    },
  ];

  const mentorshipTiers = [
    {
      title: "1:1 Live Mock Interview",
      badge: "Popular",
      duration: "45 mins",
      topic: "Coding & System Design",
      price: "₹999",
      cardClass: "from-blue-50/70 via-indigo-50/20 to-white border-blue-200/80 border-l-[#0755E8] hover:border-blue-400",
      badgeClass: "bg-blue-100 text-[#0755E8] border-blue-200/70",
      hoverText: "group-hover:text-[#0755E8]",
    },
    {
      title: "System Architecture Deep Dive",
      badge: "Advanced",
      duration: "60 mins",
      topic: "Scalability & DB Review",
      price: "₹1,499",
      cardClass: "from-purple-50/60 via-fuchsia-50/20 to-white border-purple-200/80 border-l-purple-600 hover:border-purple-400",
      badgeClass: "bg-purple-100 text-purple-700 border-purple-200/70",
      hoverText: "group-hover:text-purple-700",
    },
    {
      title: "Resume & Portfolio Audit",
      badge: "Fast Track",
      duration: "30 mins",
      topic: "ATS & Project Feedback",
      price: "₹499",
      cardClass: "from-amber-50/60 via-orange-50/20 to-white border-amber-200/80 border-l-amber-500 hover:border-amber-400",
      badgeClass: "bg-amber-100 text-amber-800 border-amber-200/70",
      hoverText: "group-hover:text-amber-800",
    },
  ];

  return (
    <div className="sidebar-main-card relative w-full rounded-2xl border border-blue-200/80 bg-gradient-to-b from-[#E5F0FF]/80 via-[#F6F9FF] to-white shadow-[0_8px_32px_-12px_rgba(7,85,232,0.08)] overflow-hidden font-sans text-left animate-in fade-in duration-200">
      {/* Feathered sapphire top accent hairline matching Candidate cards */}
      <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-[#0755E8]/45 to-transparent" />

      {/* Subtle ambient background glows */}
      <div className="absolute -top-16 -right-16 w-80 h-80 rounded-full bg-gradient-to-br from-blue-400/25 via-indigo-300/20 to-transparent blur-3xl pointer-events-none" />
      <div className="absolute -top-12 -left-12 w-64 h-64 rounded-full bg-gradient-to-br from-sky-400/20 via-blue-200/15 to-transparent blur-2xl pointer-events-none" />

      {/* Content Layer */}
      <div className="relative z-10 p-2.5 sm:p-5 md:p-6 space-y-3 sm:space-y-4.5">
        {/* 1. Executive Mentor Header Banner */}
        <div className="relative rounded-2xl border border-blue-200/85 bg-gradient-to-r from-[#DCEBFF] via-[#EFF6FF] to-white p-3 sm:p-5 shadow-xs overflow-hidden">
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3.5">
            {/* Identity Row */}
            <div className="space-y-2.5 min-w-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative shrink-0">
                  <img
                    src={getProfileImageUrl(expertProfile?.photoUrl || user?.profilePhoto, user?.name)}
                    alt={user?.name || "Expert"}
                    className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl object-cover border-2 border-white shadow-sm ring-2 ring-blue-500/20 bg-slate-100"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || 'Expert')}&background=0755E8&color=fff&bold=true`;
                    }}
                  />
                  <span
                    className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white shadow-xs"
                    title="Online & Accepting Bookings"
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="font-display text-lg sm:text-xl font-bold text-slate-900 tracking-tight capitalize truncate leading-snug">
                      {formatDisplayName(user?.name || expertProfile?.name || "Expert Mentor")}
                    </h1>
                    <span className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 bg-emerald-50 border border-emerald-200/90 rounded-full text-[10.5px] font-semibold text-emerald-700 shrink-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Accepting Bookings
                    </span>
                    <span className={`hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold shrink-0 border ${
                      isExpertApproved
                        ? "bg-emerald-50 border-emerald-200/90 text-emerald-700"
                        : isUnderReview
                        ? "bg-blue-50 border-blue-200/90 text-[#0755E8]"
                        : "bg-amber-50 border-amber-200/90 text-amber-700"
                    }`}>
                      <ShieldCheck className={`w-3 h-3 ${isExpertApproved ? "text-emerald-600" : isUnderReview ? "text-[#0755E8]" : "text-amber-600"}`} />
                      {isExpertApproved ? "Approved Mentor" : isUnderReview ? "Under Review" : "In Setup"}
                    </span>
                  </div>

                  <div className="text-[12.5px] text-slate-600 font-medium flex items-center gap-1.5 flex-wrap mt-0.5">
                    <span className="text-slate-800 font-semibold capitalize">
                      {expertProfile?.title || (user?.title ? user.title : "") || "Mentor Profile"}
                    </span>
                    {expertProfile?.company && (
                      <>
                        <span className="text-slate-300">•</span>
                        <span className="font-medium text-slate-700 inline-flex items-center gap-1 capitalize">
                          <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          {expertProfile.company}
                        </span>
                      </>
                    )}
                    {expertProfile?.category && (
                      <>
                        <span className="text-slate-300">•</span>
                        <span className="text-[#0755E8] font-semibold bg-blue-50/90 px-2 py-0.5 rounded-md border border-blue-100 text-[11px]">
                          {expertProfile.category}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Clean Mobile Status Badges Row */}
              <div className="flex sm:hidden items-center gap-1.5 flex-wrap">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-50 border border-emerald-200/90 rounded-full text-[10px] font-semibold text-emerald-700 whitespace-nowrap">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Accepting Bookings
                </span>
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border whitespace-nowrap ${
                  isExpertApproved
                    ? "bg-emerald-50 border-emerald-200/90 text-emerald-700"
                    : isUnderReview
                    ? "bg-blue-50 border-blue-200/90 text-[#0755E8]"
                    : "bg-amber-50 border-amber-200/90 text-amber-700"
                }`}>
                  <ShieldCheck className={`w-3 h-3 ${isExpertApproved ? "text-emerald-600" : isUnderReview ? "text-[#0755E8]" : "text-amber-600"}`} />
                  {isExpertApproved ? "Approved Mentor" : isUnderReview ? "Under Review" : "In Setup"}
                </span>
              </div>
            </div>

            {/* Responsive Action Buttons: 2-column grid + full-width CTA on mobile, crisp row on tablet/desktop */}
            <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 shrink-0">
              <button
                onClick={() => navigate("/dashboard/reports")}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-white border border-slate-200/90 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-50 hover:border-slate-300 transition-all shadow-2xs cursor-pointer whitespace-nowrap active:scale-95"
              >
                <FileText className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <span>Reports</span>
              </button>

              {user?.id && (
                <button
                  onClick={() => window.open(`/expert-profile/${user.id}`, "_blank")}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-white border border-blue-200 text-[#0755E8] text-xs font-semibold rounded-xl hover:bg-blue-50/80 transition-all shadow-2xs cursor-pointer whitespace-nowrap active:scale-95"
                  title="Public View"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-[#0755E8] shrink-0" />
                  <span>Public View</span>
                </button>
              )}

              <button
                onClick={() => navigate("/dashboard/availability")}
                className={`${user?.id ? "col-span-2 sm:col-span-1" : ""} inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-[#0755E8] hover:bg-[#0645C7] text-white text-xs font-semibold rounded-xl transition-all shadow-sm shadow-[#0755E8]/25 hover:shadow-md cursor-pointer whitespace-nowrap active:scale-95`}
              >
                <CalendarPlus className="w-3.5 h-3.5 shrink-0" />
                <span>Set Availability</span>
              </button>
            </div>
          </div>
        </div>

        {/* Under Review or Incomplete Profile Alert */}
        {isUnderReview ? (
          <div className="bg-gradient-to-r from-blue-50/95 via-indigo-50/50 to-blue-50/40 border border-blue-200/90 rounded-2xl p-3.5 sm:px-5 sm:py-4 flex flex-col md:flex-row md:items-center justify-between gap-3.5 shadow-2xs">
            <div className="flex items-start sm:items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-blue-500/25">
                <Clock className="w-5 h-5" />
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-display text-[13px] sm:text-sm font-bold text-blue-950">
                    Profile Submitted • Under Review
                  </span>
                  <span className="text-[10.5px] font-semibold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200">
                    Pending Approval
                  </span>
                </div>
                <p className="text-xs sm:text-[13px] text-blue-800/80 leading-snug">
                  Your profile is undergoing admin verification. We will notify you once approved.
                </p>
              </div>
            </div>

            <button
              onClick={() => navigate("/dashboard/profile")}
              className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-white hover:bg-blue-50/80 text-[#0755E8] border border-blue-200 text-xs font-semibold rounded-xl transition-all shadow-2xs cursor-pointer whitespace-nowrap self-start md:self-center group"
            >
              View Profile Status
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
        ) : !isProfileFullyComplete ? (
          <div className="bg-gradient-to-r from-amber-50/90 via-rose-50/40 to-white border border-amber-200/90 rounded-2xl p-3.5 sm:px-5 sm:py-4 flex flex-col md:flex-row md:items-center justify-between gap-3.5 shadow-2xs">
            <div className="flex items-start sm:items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-amber-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-amber-500/25">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-display text-[13px] sm:text-sm font-bold text-slate-900">
                    Profile Setup Incomplete
                  </span>
                  <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                    {profileCompletion !== null ? `${profileCompletion}% Done` : "Pending"}
                  </span>
                </div>
                <p className="text-xs sm:text-[13px] text-slate-600 leading-snug">
                  Complete your mentor details and verification to publish slots and accept bookings.
                </p>
              </div>
            </div>

            <button
              onClick={() => navigate("/dashboard/profile")}
              className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#0755E8] hover:bg-[#0645C7] text-white text-xs font-semibold rounded-xl transition-all shadow-2xs cursor-pointer whitespace-nowrap self-start md:self-center group"
            >
              Complete Profile
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
        ) : null}

        {/* Missing Google Meet Link Alert Banner */}
        {upcomingMissingMeet.length > 0 && (
          <div className="relative overflow-hidden bg-gradient-to-r from-amber-500/10 via-amber-50 to-orange-50/60 border border-amber-300 rounded-2xl p-3.5 sm:p-4.5 shadow-xs">
            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-3.5">
              <div className="flex items-start sm:items-center gap-3 min-w-0">
                <div className="relative w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-orange-500 text-white flex items-center justify-center shrink-0 shadow-sm shadow-amber-500/30">
                  <Video className="w-4.5 h-4.5 stroke-[2.2]" />
                </div>
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-display text-sm sm:text-[15px] font-bold text-amber-950">
                      Google Meet Link Missing
                    </h3>
                    <span className="px-2 py-0.5 rounded-full bg-amber-200/80 border border-amber-300 text-amber-900 text-[10.5px] font-semibold">
                      {upcomingMissingMeet.length} {upcomingMissingMeet.length === 1 ? "Session" : "Sessions"}
                    </span>
                  </div>
                  <p className="text-xs text-amber-900/85 leading-snug">
                    Attach a Google Meet link to upcoming sessions so candidates can join on time.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap shrink-0 self-start md:self-center">
                <button
                  onClick={() => openMeetModal(upcomingMissingMeet[0])}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white text-xs font-semibold rounded-xl transition-all shadow-sm cursor-pointer whitespace-nowrap"
                >
                  <Video className="w-3.5 h-3.5" />
                  <span>+ Add Meet Link</span>
                </button>
                <button
                  onClick={() => navigate("/dashboard/availability")}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-white hover:bg-amber-100/50 text-amber-900 border border-amber-300 text-xs font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap"
                >
                  <span>Set Default Link</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 2. KPI Metrics Section (2x2 grid on mobile/tablet, 4-up on desktop) */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-3 sm:p-4.5 shadow-xs space-y-3">
          <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="p-1.5 bg-blue-50 text-[#0755E8] rounded-lg border border-blue-100 shrink-0">
                <BarChart3 className="w-4 h-4 stroke-[2.2]" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-[14px] sm:text-[15px] font-bold text-slate-900 tracking-tight leading-snug">
                  Interview Lifecycle
                </h2>
                <p className="text-[11px] text-slate-500 font-normal">
                  Booking summary &amp; earnings
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-semibold border border-slate-200 whitespace-nowrap shrink-0">
              {stats.totalSessions} {stats.totalSessions === 1 ? "Round" : "Rounds"}
            </span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
            {kpiCards.map((kpi) => (
              <div
                key={kpi.title}
                role="button"
                tabIndex={0}
                onClick={kpi.onClick}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && kpi.onClick()}
                className={`relative bg-gradient-to-b ${kpi.cardBg} border rounded-xl p-2.5 sm:p-3.5 flex flex-col justify-between overflow-hidden shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-pointer min-h-[96px] sm:min-h-[112px] group text-left select-none`}
              >
                <div className="flex items-center justify-between relative z-10 mb-1.5">
                  <div className={`w-7 h-7 sm:w-7.5 sm:h-7.5 rounded-lg bg-gradient-to-tr ${kpi.iconBg} text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform`}>
                    {kpi.icon}
                  </div>
                  <div className={`w-5 h-5 rounded-full bg-white/90 shadow-xs border ${kpi.arrowClass} flex items-center justify-center group-hover:translate-x-0.5 transition-transform`}>
                    <ChevronRight size={11} className="stroke-[2.5]" />
                  </div>
                </div>

                <div className="relative z-10 min-w-0">
                  <h4 className={`text-[11.5px] font-semibold ${kpi.titleColor} truncate`}>
                    {kpi.title}
                  </h4>
                  <div className="font-display text-lg sm:text-2xl font-extrabold text-slate-900 tracking-tight my-0.5 leading-tight">
                    {kpi.value}
                  </div>
                  <p className="text-[10.5px] font-medium text-slate-500 truncate">
                    {kpi.subtitle}
                  </p>
                </div>

                <CardFloatingWave colorClass={kpi.waveColor} />
              </div>
            ))}
          </div>

          {/* Availability Action Tip Strip */}
          <div
            role="button"
            tabIndex={0}
            onClick={() => navigate("/dashboard/availability")}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && navigate("/dashboard/availability")}
            className="group cursor-pointer bg-gradient-to-r from-[#EAF2FF]/80 via-blue-50/50 to-indigo-50/40 border border-blue-200/80 rounded-xl p-2.5 sm:p-3 flex items-center justify-between gap-2.5 hover:border-blue-400 hover:shadow-xs transition-all select-none"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7.5 h-7.5 rounded-lg bg-[#0755E8] text-white flex items-center justify-center shrink-0 shadow-xs">
                <Clock className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <p className="text-[12px] font-semibold text-slate-900 group-hover:text-[#0755E8] transition-colors leading-snug">
                  Keep availability updated to get candidate bookings &amp; instant wallet credits
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#0755E8] group-hover:translate-x-0.5 transition-transform shrink-0" />
          </div>
        </div>

        {/* 3. Main Two-Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4.5 items-stretch">
          {/* Left Column (2 cols): Sessions Schedule + Excellence Guide */}
          <div className="lg:col-span-2 flex flex-col justify-between gap-3 sm:gap-4.5">
            {/* Interview Sessions & Schedule */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-3 sm:p-4.5 shadow-xs flex flex-col space-y-3">
              {/* Header + Filter Tabs */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-2.5 border-b border-slate-100 gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center text-[#0755E8] shrink-0">
                    <Clock className="w-4 h-4 stroke-[2.2]" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display text-[15px] sm:text-base font-bold text-slate-900 tracking-tight leading-snug">
                      Interview Sessions &amp; Schedule
                    </h2>
                    <p className="text-[11.5px] text-slate-500">
                      Live rooms, status &amp; scheduled bookings
                    </p>
                  </div>
                </div>

                <div className="flex flex-col xs:flex-row sm:flex-row sm:items-center gap-2 w-full sm:w-auto">
                  <div className="grid grid-cols-3 sm:inline-flex items-center gap-1 bg-slate-100 p-1 rounded-xl w-full sm:w-auto">
                    <button
                      onClick={() => { setSessionFilter("all"); setCurrentPage(1); }}
                      className={`px-2 sm:px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap text-center ${
                        sessionFilter === "all"
                          ? "bg-white text-slate-900 shadow-2xs"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      All ({allSessions.length})
                    </button>
                    <button
                      onClick={() => { setSessionFilter("upcoming"); setCurrentPage(1); }}
                      className={`px-2 sm:px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap text-center ${
                        sessionFilter === "upcoming"
                          ? "bg-white text-slate-900 shadow-2xs"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      Upcoming ({upcomingSessions.length})
                    </button>
                    <button
                      onClick={() => { setSessionFilter("completed"); setCurrentPage(1); }}
                      className={`px-2 sm:px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap text-center ${
                        sessionFilter === "completed"
                          ? "bg-white text-slate-900 shadow-2xs"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      Done ({completedSessions.length})
                    </button>
                  </div>
                </div>
              </div>

              {/* Sessions List */}
              {displayedSessions.length === 0 ? (
                <div className="flex flex-col items-center justify-center text-center max-w-md mx-auto py-7">
                  <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-200/80 flex items-center justify-center mb-2.5">
                    <CalendarDays className="w-6 h-6 text-[#0755E8]" />
                  </div>
                  <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 mb-1">
                    {sessionFilter === "upcoming" ? "No Upcoming Interviews" : "No Sessions Found"}
                  </h3>
                  <p className="text-xs text-slate-500 mb-3.5 leading-relaxed max-w-xs">
                    {sessionFilter === "upcoming"
                      ? "Open calendar slots in availability so candidates can book sessions."
                      : "No interview records match this filter."}
                  </p>
                  <div className="flex items-center gap-2 flex-wrap justify-center">
                    <button
                      onClick={() => navigate("/dashboard/availability")}
                      className="px-3.5 py-1.5 bg-[#0755E8] hover:bg-[#0645C7] text-white text-xs font-semibold rounded-xl transition-all cursor-pointer"
                    >
                      + Open Slots
                    </button>
                    <button
                      onClick={() => { setSessionFilter("all"); setCurrentPage(1); }}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-all cursor-pointer"
                    >
                      View All ({allSessions.length})
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {currentSessions.map((session: any) => {
                    const timing = getSessionTimingInfo(session.startTime, session.endTime);
                    const isCompleted = session.status === "completed" || timing.isPast;
                    const isMissingMeet = !isCompleted && (!session.meetingLink || !isValidGoogleMeetUrl(session.meetingLink));
                    const candidateName = session.candidateId?.name || "Candidate";
                    const candidatePhoto = session.candidateId?.profileImage || null;
                    const topic = session.topics?.[0] || session.domain || session.categoryNameSnapshot || "Mock Interview";
                    const sessionDateShort = new Date(session.startTime).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                    });
                    const sessionDateFull = new Date(session.startTime).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    });
                    const sessionTime = new Date(session.startTime).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    });

                    return (
                      <div
                        key={session._id || session.sessionId}
                        onClick={() => navigate(`/dashboard/sessions?sessionId=${session.sessionId || session._id}`)}
                        className={`group relative bg-white hover:bg-blue-50/20 border border-slate-200/90 hover:border-blue-400 rounded-xl p-2.5 sm:p-3.5 flex flex-col gap-2.5 transition-all duration-200 shadow-2xs hover:shadow-xs cursor-pointer select-none ${
                          isCompleted
                            ? "border-l-[3.5px] border-l-emerald-500"
                            : isMissingMeet
                            ? "border-l-[3.5px] border-l-amber-500 ring-1 ring-amber-400/30"
                            : timing.isLive
                            ? "border-l-[3.5px] border-l-emerald-400 ring-2 ring-emerald-500/20"
                            : "border-l-[3.5px] border-l-[#0755E8]"
                        }`}
                      >
                        {/* Top Row: Candidate Identity + Status Pill */}
                        <div className="flex items-start justify-between gap-2 min-w-0">
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <div className="relative shrink-0">
                              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center font-display font-bold text-sm shadow-xs overflow-hidden">
                                {candidatePhoto ? (
                                  <img
                                    src={candidatePhoto}
                                    alt={candidateName}
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                      (e.currentTarget as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(candidateName)}&background=0755E8&color=ffffff&bold=true`;
                                    }}
                                  />
                                ) : (
                                  <span>{candidateName.charAt(0).toUpperCase()}</span>
                                )}
                              </div>
                              {timing.isLive ? (
                                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white animate-pulse" />
                              ) : isCompleted ? (
                                <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-100 text-emerald-700 border border-white flex items-center justify-center text-[8.5px] font-bold">
                                  ✓
                                </span>
                              ) : null}
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <h4 className="font-display font-bold text-slate-900 text-[13.5px] group-hover:text-[#0755E8] transition-colors truncate capitalize leading-tight">
                                  {formatDisplayName(candidateName)}
                                </h4>
                                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-blue-50 text-[#0755E8] border border-blue-200/80 truncate max-w-[140px]">
                                  {topic}
                                </span>
                              </div>

                              <p className="text-[11px] font-normal text-slate-500 truncate mt-0.5">
                                {isMissingMeet ? (
                                  <span className="text-amber-700 font-semibold">
                                    Google Meet link needed
                                  </span>
                                ) : (
                                  <span>1:1 Live Mock • 45 mins Meet</span>
                                )}
                              </p>
                            </div>
                          </div>

                          {/* Status Badge */}
                          <div className="shrink-0">
                            {isCompleted ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                Completed
                              </span>
                            ) : isMissingMeet ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-amber-50 text-amber-800 border border-amber-300 whitespace-nowrap">
                                <AlertTriangle className="w-3 h-3 text-amber-600 shrink-0" />
                                No Meet Link
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-blue-50 text-[#0755E8] border border-blue-200 whitespace-nowrap">
                                <Clock className="w-3 h-3" />
                                {timing.text}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Bottom Meta + Single-Line CTA Bar */}
                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                          <div className="flex items-center gap-1.5 text-[11px] sm:text-[11.5px] text-slate-600 whitespace-nowrap min-w-0">
                            <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                              <CalendarDays className="w-3.5 h-3.5 text-[#0755E8] shrink-0" />
                              <span className="sm:hidden">{sessionDateShort}</span>
                              <span className="hidden sm:inline">{sessionDateFull}</span>
                            </span>
                            <span className="text-slate-300">•</span>
                            <span className="inline-flex items-center gap-1 font-semibold text-[#0755E8]">
                              <Clock className="w-3.5 h-3.5 shrink-0" />
                              {sessionTime}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {isCompleted ? (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  navigate(`/dashboard/sessions?sessionId=${session.sessionId || session._id}`);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-[#0755E8] text-white text-[11.5px] font-semibold transition-all cursor-pointer whitespace-nowrap"
                              >
                                <span>Details</span>
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            ) : isMissingMeet ? (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openMeetModal(session);
                                }}
                                className="bg-amber-600 hover:bg-amber-700 text-white px-2.5 py-1.5 rounded-lg font-semibold text-[11.5px] transition-all inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                              >
                                <Video className="w-3.5 h-3.5" />
                                <span>Add Link</span>
                              </button>
                            ) : (
                              <>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    navigate(`/live-meeting?meetingId=${session.sessionId || session._id}`);
                                  }}
                                  className={`${
                                    timing.isLive ? "bg-emerald-600 hover:bg-emerald-700" : "bg-[#0755E8] hover:bg-[#0645C7]"
                                  } text-white px-2.5 py-1.5 rounded-lg font-semibold text-[11.5px] transition-all inline-flex items-center gap-1 cursor-pointer whitespace-nowrap`}
                                >
                                  <Video className="w-3.5 h-3.5" />
                                  <span>{timing.isLive ? "Join Live" : "Join Call"}</span>
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openMeetModal(session);
                                  }}
                                  className="p-1.5 text-slate-400 hover:text-[#0755E8] hover:bg-blue-50 rounded-lg border border-transparent hover:border-blue-200 cursor-pointer"
                                  title="Edit Google Meet Link"
                                >
                                  <Link2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Pagination Footer */}
              {displayedSessions.length > 0 && (
                <div className="flex items-center justify-between pt-2.5 border-t border-slate-100 flex-wrap gap-2 text-xs">
                  <span className="text-slate-500 font-medium text-[11.5px]">
                    Showing {startIndex + 1}–{Math.min(startIndex + SESSIONS_PER_PAGE, displayedSessions.length)} of {displayedSessions.length}
                  </span>
                  <div className="flex items-center gap-2">
                    {totalPages > 1 && (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                          disabled={currentPage === 1}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-[11.5px] font-semibold cursor-pointer"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                          <span>Prev</span>
                        </button>
                        <span className="text-[11.5px] font-semibold text-slate-700 px-1.5">
                          {currentPage} / {totalPages}
                        </span>
                        <button
                          onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                          disabled={currentPage === totalPages}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-[11.5px] font-semibold cursor-pointer"
                        >
                          <span>Next</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    <button
                      onClick={() => navigate("/dashboard/sessions")}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#0755E8] hover:underline cursor-pointer whitespace-nowrap"
                    >
                      <span>Manage All</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Interview Excellence Guide Card */}
            <div className="bg-gradient-to-r from-blue-50/75 via-indigo-50/35 to-white border border-blue-200/85 rounded-2xl p-3 sm:p-4.5 shadow-xs space-y-3">
              <div className="flex items-center justify-between pb-2.5 border-b border-blue-100/90 gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-[#0755E8] text-white flex items-center justify-center shadow-xs shrink-0">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h3 className="font-display text-[14px] sm:text-[15px] font-bold text-slate-900 tracking-tight leading-snug">
                        Interview Excellence Guide
                      </h3>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-[#0755E8] whitespace-nowrap">
                        Protocols
                      </span>
                    </div>
                    <p className="text-[11.5px] text-slate-500">
                      Key standards for top-rated sessions
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => navigate("/dashboard/help")}
                  className="text-xs font-semibold text-[#0755E8] hover:text-[#0645C7] hover:underline inline-flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <span>Help</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 sm:gap-3">
                {guidanceSteps.map((step) => (
                  <div
                    key={step.num}
                    className="bg-white/95 border border-blue-100 rounded-xl p-3 flex flex-col justify-between shadow-2xs hover:border-blue-300 transition-colors"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold border shrink-0 ${step.numBadgeClass}`}>
                          {step.num}
                        </span>
                        <h4 className="font-display text-[13px] font-bold text-slate-900 leading-tight">
                          {step.title}
                        </h4>
                      </div>
                      <p className="text-[11.5px] text-slate-600 leading-relaxed">
                        {step.desc}
                      </p>
                    </div>
                    <span className={`text-[10.5px] font-semibold mt-2 inline-flex items-center gap-1 ${step.tagClass}`}>
                      {step.tagIcon}
                      <span>{step.tag}</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Quick Management & Active Mentorship Tiers */}
          <div className="lg:col-span-1 flex flex-col justify-between gap-3 sm:gap-4.5 h-full">
            {/* Panel 1: Quick Management */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-3 sm:p-4 shadow-xs flex flex-col space-y-3">
              <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-7.5 h-7.5 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center text-[#0755E8] shrink-0">
                    <Sparkles className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-[14px] font-bold text-slate-900 leading-tight truncate">
                      Quick Management
                    </h3>
                    <p className="text-[11px] text-slate-500">Fast shortcuts</p>
                  </div>
                </div>
                <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 whitespace-nowrap shrink-0">
                  Shortcuts
                </span>
              </div>

              <div className="flex flex-col gap-2">
                <QuickActionCard
                  title="Calendar Availability"
                  description="Manage recurring weekly open slots"
                  icon={<CalendarDays className="w-4 h-4" />}
                  badge="Slots Open"
                  badgeColorClass="bg-blue-50 text-[#0755E8] border-blue-200/80"
                  gradientClass="from-blue-600 to-indigo-600 text-white shadow-blue-500/25"
                  borderHoverClass="hover:border-blue-300 hover:ring-blue-100"
                  onClick={() => navigate("/dashboard/availability")}
                />
                <QuickActionCard
                  title="Profile & Credentials"
                  description="Bio, seniority & session pricing"
                  icon={<User className="w-4 h-4" />}
                  badge="Verified"
                  badgeColorClass="bg-purple-50 text-purple-700 border-purple-200/80"
                  gradientClass="from-purple-600 to-violet-600 text-white shadow-purple-500/25"
                  borderHoverClass="hover:border-purple-300 hover:ring-purple-100"
                  onClick={() => navigate("/dashboard/profile")}
                />
                <QuickActionCard
                  title="Interview Tracks"
                  description="DSA, AI & system design topics"
                  icon={<Award className="w-4 h-4" />}
                  badge="3 Tracks"
                  badgeColorClass="bg-amber-50 text-amber-800 border-amber-200/80"
                  gradientClass="from-amber-500 to-orange-500 text-white shadow-amber-500/25"
                  borderHoverClass="hover:border-amber-300 hover:ring-amber-100"
                  onClick={() => navigate("/dashboard/skills")}
                />
                <QuickActionCard
                  title="Payouts & Banking"
                  description="Wallet balance & instant payouts"
                  icon={<Wallet className="w-4 h-4" />}
                  badge="Instant"
                  badgeColorClass="bg-emerald-50 text-emerald-700 border-emerald-200/80"
                  gradientClass="from-emerald-600 to-teal-600 text-white shadow-emerald-500/25"
                  borderHoverClass="hover:border-emerald-300 hover:ring-emerald-100"
                  onClick={() => navigate("/dashboard/withdraw")}
                />
              </div>
            </div>

            {/* Panel 2: Active Mentorship Tiers Offered */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-3 sm:p-4 shadow-xs flex-1 flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 mb-3 gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-7.5 h-7.5 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center text-[#0755E8] shrink-0">
                      <Zap className="w-3.5 h-3.5 fill-[#0755E8]" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-display text-[14px] font-bold text-slate-900 tracking-tight leading-tight">
                        Mentorship Tiers
                      </h4>
                      <p className="text-[11px] text-slate-500 truncate">Active booking tiers</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[10.5px] font-semibold shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    Live
                  </span>
                </div>

                <div className="space-y-2.5">
                  {mentorshipTiers.map((tier) => (
                    <div
                      key={tier.title}
                      role="button"
                      tabIndex={0}
                      onClick={() => navigate("/dashboard/profile")}
                      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && navigate("/dashboard/profile")}
                      className={`group relative p-3 bg-gradient-to-r ${tier.cardClass} rounded-xl border border-l-[3.5px] hover:shadow-xs transition-all duration-200 cursor-pointer`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <h5 className={`font-display text-[13px] font-bold text-slate-900 ${tier.hoverText} transition-colors leading-snug`}>
                            {tier.title}
                          </h5>
                          <span className={`inline-block mt-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-md border ${tier.badgeClass}`}>
                            {tier.badge}
                          </span>
                        </div>
                        <div className="text-right shrink-0">
                          <span className={`font-display text-sm font-extrabold text-slate-900 ${tier.hoverText} transition-colors block whitespace-nowrap`}>
                            {tier.price}
                          </span>
                          <span className="text-[10px] font-medium text-slate-400 block whitespace-nowrap">
                            / session
                          </span>
                        </div>
                      </div>
                      <div className="text-[11.5px] text-slate-500 mt-1.5 flex items-center gap-1.5 flex-wrap">
                        <span className="font-semibold text-slate-700">{tier.duration}</span>
                        <span className="text-slate-300">•</span>
                        <span>{tier.topic}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Integrated Trust Strip & Edit Tiers */}
              <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600 flex-wrap">
                  <span className="text-amber-500 font-semibold">★ 5.0</span>
                  <span className="text-slate-300">•</span>
                  <span>100% Attendance</span>
                  <span className="text-slate-300">•</span>
                  <span className="text-emerald-600 font-semibold">Instant Payout</span>
                </div>
                <button
                  onClick={() => navigate("/dashboard/profile")}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0755E8] hover:text-[#0645C7] hover:underline cursor-pointer group shrink-0 whitespace-nowrap"
                >
                  <span>Edit Tiers</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Google Meet Attach / Edit Modal */}
      {meetModalSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200 text-left">
            {/* Header */}
            <div className="px-5 py-4 bg-gradient-to-r from-blue-600 via-indigo-600 to-[#0755E8] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-white/20 backdrop-blur-xs flex items-center justify-center">
                  <Video className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">
                    {meetModalSession.meetingLink ? "Update Google Meet Link" : "Attach Google Meet Link"}
                  </h3>
                  <p className="text-[11px] text-blue-100">
                    Session with {meetModalSession.candidateId?.name || "Candidate"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMeetModalSession(null)}
                className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 space-y-4">
              {/* Session Info Summary */}
              <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-slate-800 block">
                    {meetModalSession.topics?.[0] || meetModalSession.domain || "Mock Interview"}
                  </span>
                  <span className="text-slate-500 text-[11px]">
                    {new Date(meetModalSession.startTime).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric"
                    })} • {new Date(meetModalSession.startTime).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit"
                    })}
                  </span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-blue-100 text-[#0755E8] font-bold text-[10px]">
                  45 Mins
                </span>
              </div>

              {/* Input Field */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Google Meet Meeting URL <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="url"
                    value={meetLinkInput}
                    onChange={(e) => setMeetLinkInput(e.target.value)}
                    placeholder="https://meet.google.com/xxx-xxxx-xxx"
                    className="w-full pl-3.5 pr-10 py-2.5 text-xs bg-white border border-slate-300 rounded-xl focus:border-[#0755E8] focus:ring-2 focus:ring-blue-100 outline-hidden font-mono"
                  />
                  {isValidGoogleMeetUrl(meetLinkInput) && (
                    <span className="absolute right-3 top-2.5 text-emerald-500">
                      <Check className="w-4 h-4" />
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500">
                  Must be a valid Google Meet URL starting with <code className="bg-slate-100 px-1 py-0.5 rounded font-mono text-[#0755E8]">https://meet.google.com/</code>
                </p>
              </div>

              {/* Create room helper */}
              <div className="p-3 bg-blue-50/70 border border-blue-200/70 rounded-xl flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#0755E8] shrink-0" />
                  <span className="text-slate-700 font-medium text-[11.5px]">Need to create a new meeting room?</span>
                </div>
                <a
                  href="https://meet.google.com/new"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] font-bold text-[#0755E8] hover:text-[#0645C7] hover:underline flex items-center gap-1 shrink-0"
                >
                  <span>Create on Meet</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              {/* Save as default checkbox */}
              <label className="flex items-center gap-2.5 cursor-pointer pt-1 select-none">
                <input
                  type="checkbox"
                  checked={saveAsDefaultMeet}
                  onChange={(e) => setSaveAsDefaultMeet(e.target.checked)}
                  className="w-4 h-4 rounded text-[#0755E8] border-slate-300 focus:ring-blue-500 cursor-pointer"
                />
                <span className="text-xs text-slate-600 font-medium">
                  Save as my default Google Meet link for future candidate bookings
                </span>
              </label>
            </div>

            {/* Footer */}
            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setMeetModalSession(null)}
                className="px-3.5 py-2 text-xs font-bold text-slate-600 hover:text-slate-800 hover:bg-slate-200/60 rounded-xl transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveMeetLink}
                disabled={isSavingMeetLink || !isValidGoogleMeetUrl(meetLinkInput)}
                className="px-4 py-2 bg-[#0755E8] hover:bg-[#0645C7] disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl transition-all shadow-sm shadow-[#0755E8]/20 flex items-center gap-1.5 cursor-pointer active:scale-95"
              >
                {isSavingMeetLink ? (
                  <span>Saving...</span>
                ) : (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Save &amp; Notify Candidate</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
