// src/components/TopNav.tsx
import { useState, useRef, useEffect, useCallback } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import MockeefyLogo from "./MockeefyLogo";
import axios from '../lib/axios';
import { useAuth } from "../context/AuthContext";
import { getProfileImageUrl } from "../lib/imageUtils";
import { formatDisplayName } from "../lib/utils";
import { toast } from "sonner";
import { notify } from "../lib/notify";
import {
  Bell,
  Menu,
  User,
  Settings,
  LogOut,
  CreditCard,
  Calendar,
  HelpCircle,
  ChevronDown,
  CheckCheck,
  CheckCircle2,
  ChevronRight,
  X,
  Clock,
  Video,
  ShieldCheck,
  Mail,
  Copy,
  Check,
  ExternalLink,
  BookOpen,
  LifeBuoy,
  Wallet
} from "lucide-react";
import { useSocketEvent, useDataSync } from "../context/SocketContext";

function formatRelativeTime(dateString?: string) {
  if (!dateString) return "";
  try {
    const date = new Date(dateString);
    const now = new Date();
    const diffSecs = Math.floor((now.getTime() - date.getTime()) / 1000);
    if (diffSecs < 60) return "Just now";
    const diffMins = Math.floor(diffSecs / 60);
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  } catch {
    return "";
  }
}

function getNotificationIcon(type?: string, title?: string) {
  const t = (type || "").toLowerCase();
  const text = (title || "").toLowerCase();
  if (text.includes("payout") || text.includes("wallet") || text.includes("credited") || text.includes("earnings")) {
    return <Wallet size={15} className="text-emerald-600" />;
  }
  if (t === "session" || text.includes("meeting") || text.includes("session") || text.includes("booking") || text.includes("booked")) {
    return <Calendar size={15} className="text-[#0755E8]" />;
  }
  if (t === "success" || text.includes("completed") || text.includes("confirmed") || text.includes("approved")) {
    return <CheckCircle2 size={15} className="text-emerald-500" />;
  }
  if (t === "warning" || text.includes("starting soon") || text.includes("urgent") || text.includes("reminder")) {
    return <Clock size={15} className="text-amber-500" />;
  }
  return <Bell size={15} className="text-[#0755E8]" />;
}

interface Notification {
  id: string;
  _id?: string;
  title: string;
  message: string;
  time?: string;
  createdAt?: string;
  read?: boolean;
  isRead?: boolean;
  type: "info" | "success" | "warning" | "error" | "feedback_request";
  metadata?: any;
}

interface TopNavProps {
  onOpenSidebar?: () => void;
  showLogo?: boolean;
  hideLogoOnDesktop?: boolean;
}

export default function TopNav({ onOpenSidebar, showLogo = true, hideLogoOnDesktop = false }: TopNavProps) {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [helpTab, setHelpTab] = useState<"all" | "interviews" | "availability" | "payouts" | "support">("all");
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const [expertStats, setExpertStats] = useState({
    totalSessions: 0,
    walletBalance: 0,
    isVerified: false,
    verificationRequested: false,
    status: "pending",
  });
  const notificationsRef = useRef<HTMLDivElement | null>(null);
  const profileRef = useRef<HTMLDivElement | null>(null);
  const helpRef = useRef<HTMLDivElement | null>(null);

  const unreadCount = notifications.filter((n) => !n.isRead && !n.read).length;

  const fetchNotifications = useCallback(async () => {
    if (!user) return;
    try {
      setLoadingNotifications(true);
      const res = await axios.get(`/api/notifications`);
      const raw = res.data.notifications || [];
      const formatted = raw.map((n: any) => ({
        ...n,
        id: n._id || n.id,
        isRead: Boolean(n.isRead ?? n.read),
        read: Boolean(n.isRead ?? n.read),
        createdAt: n.createdAt || n.time || new Date().toISOString(),
      }));
      setNotifications(formatted);
    } catch (err) {
      console.error("Failed to fetch notifications", err);
    } finally {
      setLoadingNotifications(false);
    }
  }, [user]);

  const fetchExpertStats = useCallback(async () => {
    if (!user || user.userType !== 'expert') return;
    try {
      const res = await axios.get("/api/expert/stats");
      if (res.data?.success && res.data.data) {
        const d = res.data.data;
        setExpertStats({
          totalSessions: d.totalSessions ?? 0,
          walletBalance: d.walletBalance ?? 0,
          isVerified: Boolean(d.isVerified),
          verificationRequested: Boolean(d.verificationRequested),
          status: d.status || "pending",
        });
      }
    } catch {
      // Non-blocking
    }
  }, [user]);

  useEffect(() => {
    if (user?.userType === 'expert') {
      fetchExpertStats();
    }
  }, [user, fetchExpertStats, location.pathname]);

  useDataSync(["WALLET_UPDATED", "SESSION_CREATED", "SESSION_UPDATED", "STATUS_UPDATED", "EXPERT_STATUS_UPDATED", "RECONNECTED"], () => {
    if (user?.userType === 'expert') {
      fetchExpertStats();
    }
  });

  useEffect(() => {
    if (user) fetchNotifications();
    else setNotifications([]);
  }, [user, fetchNotifications]);

  // Real-time notification arrival
  useSocketEvent("new_notification", (notification: any) => {
    if (!notification) return;
    const notifId = notification._id || notification.id;
    const formatted = { ...notification, id: notifId, read: false };
    setNotifications((prev) => {
      if (prev.some(n => (n.id || n._id) === notifId)) return prev;
      return [formatted, ...prev];
    });
    const toastKey = notifId ? `notif_${notifId}` : `notif_${notification.title}_${notification.createdAt || Date.now()}`;
    notify.info(notification.title || "New Notification", notification.message, String(toastKey));
  });

  useSocketEvent("feedback_requested", (data: any) => {
    if (!data) return;
    const toastKey = `feedback_req_${data.sessionId || data._id || Date.now()}`;
    notify.info(
      "Feedback Requested",
      data.message || `${data.candidateName || 'Candidate'} has requested feedback for your session.`,
      toastKey
    );
  });

  // Real-time synchronization when notifications are marked read in another session
  useDataSync("NOTIFICATION_SYNC", (payload) => {
    const ids = payload.data?.notificationIds;
    if (ids === "all") {
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true, isRead: true })));
    } else if (Array.isArray(ids)) {
      setNotifications((prev) =>
        prev.map((n) => (ids.includes(n.id || n._id) ? { ...n, read: true, isRead: true } : n))
      );
    }
  });

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (notificationsRef.current && !notificationsRef.current.contains(target)) {
        setIsNotificationsOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setIsProfileOpen(false);
      }
      if (helpRef.current && !helpRef.current.contains(target)) {
        setIsHelpOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setIsNotificationsOpen(false);
        setIsProfileOpen(false);
        setIsHelpOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // Lock background scroll on mobile viewports when TopNav popovers are active
  useEffect(() => {
    if ((!isHelpOpen && !isNotificationsOpen) || window.innerWidth >= 640) return;
    const prevBody = document.body.style.overflow;
    const prevHtml = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevBody;
      document.documentElement.style.overflow = prevHtml;
    };
  }, [isHelpOpen, isNotificationsOpen]);

  const markAsRead = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      setNotifications((prev) =>
        prev.map((n) => (n.id === id || n._id === id ? { ...n, read: true, isRead: true } : n))
      );
      await axios.put('/api/notifications/read', { notificationIds: [id] });
    } catch (err) {
      console.error("Failed to mark notification read", err);
    }
  };

  const markAllAsRead = async () => {
    try {
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true, isRead: true })));
      await axios.put('/api/notifications/read', { notificationIds: 'all' });
    } catch (err) {
      console.error("Failed to mark all read", err);
      fetchNotifications();
    }
  };

  const handleSignOut = () => {
    closeAllDropdowns();
    logout();
    navigate("/signin", { replace: true });
  };

  const closeAllDropdowns = () => {
    setIsNotificationsOpen(false);
    setIsProfileOpen(false);
    setIsHelpOpen(false);
  };

  const handleCopyEmail = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText("support@mockeefy.com");
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  const formatBadgeBalance = (balance: number) => {
    if (!balance || balance <= 0) return undefined;
    const num = Number(balance);
    if (isNaN(num)) return undefined;
    const rounded = Math.round((num + Number.EPSILON) * 100) / 100;
    return `₹${rounded.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
  };

  const isExpertApproved = Boolean(
    user?.isExpertVerified || 
    user?.expertStatus?.toLowerCase() === "active" ||
    user?.expertStatus?.toLowerCase() === "approved" ||
    expertStats.isVerified || 
    expertStats.status?.toLowerCase() === "active" || 
    expertStats.status?.toLowerCase() === "approved"
  );

  const isUnderReview = !isExpertApproved && Boolean(
    user?.verificationRequested ||
    expertStats.verificationRequested
  );

  const expertMentorStatusLabel = isExpertApproved
    ? "Approved Mentor"
    : isUnderReview
    ? "Waiting for Admin Approval"
    : "Mentor In Setup";

  const avatarSrc = getProfileImageUrl(user?.profileImage || (user as any)?.photoUrl);

  return (
    <header className="h-16 w-full bg-white/95 backdrop-blur-md border-b border-slate-200/80 sticky top-0 z-50 shadow-[0_1px_3px_rgba(15,23,42,0.05)] font-sans">
      <div className="w-full max-w-[1440px] mx-auto px-2.5 sm:px-6 lg:px-8 h-full flex items-center justify-between gap-1.5 sm:gap-4">
        {/* ========================================================= */}
        {/* LEFT: Mockeefy Logo aligned with the 240px Side Nav       */}
        {/* ========================================================= */}
        <div className={`flex items-center justify-start ${hideLogoOnDesktop ? "lg:hidden" : "lg:justify-center lg:w-[240px]"} shrink-0 h-full`}>
          {(user?.userType === 'expert' || user?.userType === 'admin') && onOpenSidebar && (
            <button
              onClick={() => {
                onOpenSidebar();
              }}
              className="lg:hidden p-1.5 sm:p-2 text-slate-500 hover:text-slate-900 rounded-xl hover:bg-slate-100 transition-all active:scale-95 cursor-pointer mr-1"
              aria-label="Open Navigation Menu"
            >
              <Menu size={20} />
            </button>
          )}

          {showLogo && (
            <Link
              to={user?.userType === 'admin' ? "/admin" : "/dashboard"}
              className={`flex items-center gap-2 sm:gap-2.5 group active:scale-95 transition-transform ${hideLogoOnDesktop ? "lg:hidden" : ""}`}
            >
              <MockeefyLogo className="h-8 w-8 sm:h-9 sm:w-9" variant="brand" />
              <span className="text-[18px] sm:text-[20px] font-logo font-extrabold tracking-tight text-[#0755E8] group-hover:text-[#0645C7] transition-colors">
                Mockeefy
              </span>
            </Link>
          )}
        </div>

        {/* Right Zone: Notifications + Help + Profile */}
        <div className="flex items-center space-x-1 sm:space-x-3 shrink-0 ml-auto">
          {/* Notifications */}
          <div className="relative flex items-center" ref={notificationsRef}>
          <button
            onClick={() => {
              setIsNotificationsOpen((s) => !s);
              setIsProfileOpen(false);
              setIsHelpOpen(false);
              if (!isNotificationsOpen && user) fetchNotifications();
            }}
            className="p-2 sm:p-2.5 text-slate-400 hover:text-slate-900 rounded-xl hover:bg-slate-50 transition-all active:scale-95 relative flex items-center justify-center"
            aria-label="Notifications"
          >
            <Bell size={18} />
            {unreadCount > 0 && (
               <span className="absolute top-2 right-2 bg-rose-500 text-white text-[8px] rounded-full h-3.5 w-3.5 flex items-center justify-center font-black border-2 border-white">
                 {unreadCount}
               </span>
            )}
          </button>
          
          {/* Backdrop for mobile */}
          {isNotificationsOpen && (
            <div
              className="fixed inset-0 bg-slate-900/30 backdrop-blur-[2px] z-40 sm:hidden animate-in fade-in duration-150"
              onClick={() => setIsNotificationsOpen(false)}
              aria-hidden="true"
            />
          )}

          {isNotificationsOpen && (
             <div className="fixed inset-x-3 sm:inset-x-auto sm:absolute top-[68px] sm:top-full sm:right-0 sm:-translate-x-3 sm:mt-2.5 w-auto sm:w-[380px] max-w-sm mx-auto sm:max-w-none bg-white border border-slate-200/90 rounded-2xl shadow-[0_16px_40px_-8px_rgba(0,0,0,0.18)] z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/80 flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <h3 className="font-display font-bold text-slate-900 text-xs sm:text-sm tracking-tight">Notifications</h3>
                    {unreadCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#EAF2FF] text-[#0755E8]">
                        {unreadCount} new
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {unreadCount > 0 && (
                      <button 
                        onClick={markAllAsRead} 
                        className="text-[11px] text-[#0755E8] hover:text-[#0645C7] font-semibold cursor-pointer hover:underline flex items-center gap-1 active:scale-95 transition-transform"
                      >
                        <CheckCheck size={13} />
                        <span>Mark all read</span>
                      </button>
                    )}
                    <button
                      onClick={() => setIsNotificationsOpen(false)}
                      className="sm:hidden p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/50 cursor-pointer"
                      aria-label="Close notifications"
                    >
                      <X size={15} />
                    </button>
                  </div>
                </div>
                <div className="max-h-[min(65vh,380px)] overflow-y-auto divide-y divide-slate-100 overscroll-contain thin-scrollbar">
                    {loadingNotifications ? (
                      <div className="p-8 text-center text-xs text-slate-400">Loading notifications...</div>
                    ) : notifications.length === 0 ? (
                      <div className="p-8 text-center">
                        <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center mx-auto mb-2 text-slate-300">
                          <Bell size={18} />
                        </div>
                        <p className="text-slate-700 text-xs font-semibold">All caught up!</p>
                        <p className="text-slate-400 text-[11px] mt-0.5">No new notifications right now</p>
                      </div>
                    ) : (
                      notifications.map(n => {
                         const isItemUnread = !n.isRead && !n.read;
                         const notifId = n.id || n._id || '';
                         return (
                           <div
                             key={notifId}
                             onClick={() => {
                               if (isItemUnread) markAsRead(notifId);
                               setIsNotificationsOpen(false);
                               if (n.metadata?.link) {
                                 navigate(n.metadata.link);
                               } else if (n.metadata?.sessionId) {
                                 navigate(`/dashboard/sessions?sessionId=${n.metadata.sessionId}&action=feedback`);
                               } else if (n.title?.toLowerCase().includes("payout") || n.message?.toLowerCase().includes("credited")) {
                                 navigate(`/dashboard/withdraw`);
                               } else if (n.title?.toLowerCase().includes("booking") || n.title?.toLowerCase().includes("session")) {
                                 navigate(`/dashboard/sessions`);
                               }
                             }}
                             className={`px-4 py-3 hover:bg-slate-50/90 active:bg-slate-100/80 cursor-pointer transition-colors flex items-start gap-3 relative group ${isItemUnread ? "bg-[#F5F8FF]/80" : ""}`}
                           >
                              <div className="w-8 h-8 rounded-full bg-white border border-slate-200/80 shadow-2xs flex items-center justify-center shrink-0 mt-0.5">
                                 {getNotificationIcon(n.type, n.title)}
                              </div>
                              <div className="flex-1 min-w-0">
                                 <div className="flex items-center justify-between gap-2">
                                   <p className={`text-xs truncate ${isItemUnread ? "font-bold text-slate-900" : "font-medium text-slate-700"}`}>
                                     {n.title}
                                   </p>
                                   {n.createdAt && (
                                     <span className="text-[10px] text-slate-400 shrink-0 font-normal">
                                       {formatRelativeTime(n.createdAt)}
                                     </span>
                                   )}
                                 </div>
                                 <p className="text-slate-500 text-[11px] mt-0.5 line-clamp-2 leading-relaxed">
                                   {n.message}
                                 </p>
                              </div>
                              {isItemUnread && (
                                 <div className="flex items-center gap-1.5 shrink-0 mt-1 self-start">
                                   <button
                                     type="button"
                                     title="Mark as read"
                                     onClick={(e) => {
                                       e.stopPropagation();
                                       markAsRead(notifId, e);
                                     }}
                                     className="p-1 rounded-full text-slate-400 hover:text-[#0755E8] hover:bg-blue-50 transition-colors cursor-pointer"
                                   >
                                     <CheckCheck size={13} />
                                   </button>
                                   <span className="w-2 h-2 rounded-full bg-[#0755E8] ring-4 ring-[#0755E8]/10" />
                                 </div>
                              )}
                           </div>
                         );
                      })
                    )}
                </div>

                <div className="p-2 border-t border-slate-100 bg-slate-50/50">
                  <Link
                    to={user?.userType?.toLowerCase() === 'expert' ? "/dashboard/notifications" : "/notifications"}
                    onClick={() => setIsNotificationsOpen(false)}
                    className="w-full py-1.5 px-3 text-center text-xs font-semibold text-[#0755E8] hover:text-[#0645C7] hover:bg-[#EAF2FF]/60 rounded-xl transition-colors flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <span>See all notifications</span>
                    <ChevronRight size={13} />
                  </Link>
                </div>
             </div>
          )}
        </div>

        {/* Help & Knowledge Guide */}
        <div className="relative flex items-center" ref={helpRef}>
          <button
            onClick={() => {
              setIsHelpOpen((s) => !s);
              setIsNotificationsOpen(false);
              setIsProfileOpen(false);
            }}
            className={`p-2.5 rounded-xl transition-all active:scale-95 relative flex items-center justify-center cursor-pointer ${
              isHelpOpen
                ? "bg-[#EAF2FF] text-[#0755E8] ring-2 ring-[#0755E8]/20 shadow-xs"
                : "text-slate-400 hover:text-slate-900 hover:bg-slate-50"
            }`}
            aria-label="Expert Help & Guidelines"
            title="Help & Platform Guidelines"
          >
            <HelpCircle size={18} />
          </button>

          {/* Backdrop for mobile */}
          {isHelpOpen && (
            <div
              className="fixed inset-0 bg-slate-900/30 backdrop-blur-[2px] z-40 sm:hidden animate-in fade-in duration-150"
              onClick={() => setIsHelpOpen(false)}
              aria-hidden="true"
            />
          )}

          {isHelpOpen && (
            <div className="fixed inset-x-2.5 sm:inset-x-auto sm:absolute top-[70px] sm:top-full sm:right-0 sm:mt-2.5 w-auto sm:w-[480px] max-w-[calc(100vw-20px)] max-h-[calc(100dvh-84px)] sm:max-h-[min(80vh,640px)] flex flex-col bg-white border border-slate-200/90 rounded-2xl shadow-[0_20px_50px_-10px_rgba(15,23,42,0.18)] z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
              <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-[#0755E8]/45 to-transparent shrink-0" />
              {/* Header */}
              <div className="px-3.5 sm:px-5 py-2.5 sm:py-3 border-b border-slate-100 bg-gradient-to-r from-blue-50/70 via-indigo-50/30 to-white flex items-start sm:items-center justify-between gap-2 shrink-0">
                <div className="flex items-start sm:items-center gap-2.5 sm:gap-3 min-w-0">
                  <div className="w-8.5 h-8.5 sm:w-9 sm:h-9 rounded-full bg-[#0755E8] text-white flex items-center justify-center shrink-0 shadow-sm shadow-blue-500/25">
                    <BookOpen size={15} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                      <h3 className="font-display font-bold text-slate-900 text-xs sm:text-sm tracking-tight">
                        Expert Help &amp; Knowledge
                      </h3>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#EAF2FF] text-[#0755E8] border border-blue-200/50 whitespace-nowrap shrink-0">
                        Guide
                      </span>
                    </div>
                    <p className="text-slate-500 text-[11px] mt-0.5 leading-snug">
                      Sessions, availability, payouts &amp; live help
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsHelpOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
                  aria-label="Close help"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Category Filter Pills */}
              <div className="px-3.5 sm:px-4 py-2 border-b border-slate-100 bg-slate-50/50 flex flex-wrap items-center gap-1.5 shrink-0">
                {[
                  { id: "all", label: "All Topics" },
                  { id: "interviews", label: "Interviews" },
                  { id: "availability", label: "Availability" },
                  { id: "payouts", label: "Payouts" },
                  { id: "support", label: "Support Desk" }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setHelpTab(tab.id as any)}
                    className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                      helpTab === tab.id
                        ? "bg-[#0755E8] text-white shadow-sm shadow-blue-500/20 active:scale-95"
                        : "text-slate-600 hover:text-slate-900 hover:bg-white border border-slate-200/70 bg-white/70"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Scrollable Content Body */}
              <div className="flex-1 min-h-0 p-3.5 sm:p-4 overflow-y-auto space-y-3 sm:space-y-3.5 text-slate-700 text-xs overscroll-contain thin-scrollbar">
                {/* 1. Mock Interviews Card */}
                {(helpTab === "all" || helpTab === "interviews") && (
                  <div className="rounded-xl bg-white border border-slate-200/80 shadow-[0_1px_4px_rgba(15,23,42,0.04)] hover:shadow-sm hover:border-blue-200/80 transition-all overflow-hidden group">
                    <div className="px-3.5 py-2.5 bg-gradient-to-r from-blue-50/80 via-blue-50/30 to-white border-b border-blue-100/60 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-6 h-6 rounded-lg bg-white border border-blue-200/80 shadow-2xs flex items-center justify-center text-[#0755E8] shrink-0">
                          <Video size={13} />
                        </div>
                        <span className="font-display text-xs font-bold text-slate-900 tracking-tight leading-snug">Mock Interview Guidelines & Lifecycle</span>
                      </div>
                      <span className="text-[10px] font-bold text-[#0755E8] bg-blue-100/60 px-2 py-0.5 rounded-full whitespace-nowrap shrink-0">
                        Conduct
                      </span>
                    </div>
                    <div className="p-3.5 space-y-2.5">
                      <div className="flex items-start gap-2.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#0755E8] mt-1.5 shrink-0 ring-4 ring-blue-50" />
                        <p className="text-[11.5px] leading-relaxed text-slate-600">
                          <strong className="font-semibold text-slate-900">Join 2–3 mins early:</strong> Test your camera, microphone, and internet connection before the candidate arrives.
                        </p>
                      </div>
                      <div className="flex items-start gap-2.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#0755E8] mt-1.5 shrink-0 ring-4 ring-blue-50" />
                        <p className="text-[11.5px] leading-relaxed text-slate-600">
                          <strong className="font-semibold text-slate-900">In-Meeting Tools:</strong> Candidate resume and collaborative live coding runner are directly available inside the room.
                        </p>
                      </div>
                      <div className="flex items-start gap-2.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#0755E8] mt-1.5 shrink-0 ring-4 ring-blue-50" />
                        <p className="text-[11.5px] leading-relaxed text-slate-600">
                          <strong className="font-semibold text-slate-900">Submit Scorecard within 2 hrs:</strong> Fill out the detailed evaluation & scores promptly so candidate receives feedback and your payout is unlocked.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. Availability & 11:30 PM Cutoff Card */}
                {(helpTab === "all" || helpTab === "availability") && (
                  <div className="rounded-xl bg-white border border-slate-200/80 shadow-[0_1px_4px_rgba(15,23,42,0.04)] hover:shadow-sm hover:border-amber-200/80 transition-all overflow-hidden group">
                    <div className="px-3.5 py-2.5 bg-gradient-to-r from-amber-50/80 via-amber-50/30 to-white border-b border-amber-100/60 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-6 h-6 rounded-lg bg-white border border-amber-200/80 shadow-2xs flex items-center justify-center text-amber-700 shrink-0">
                          <Clock size={13} />
                        </div>
                        <span className="font-display text-xs font-bold text-slate-900 tracking-tight leading-snug">Availability & 11:30 PM Daily Cutoff</span>
                      </div>
                      <span className="text-[10px] font-bold text-amber-700 bg-amber-100/60 px-2 py-0.5 rounded-full whitespace-nowrap shrink-0">
                        Schedule
                      </span>
                    </div>
                    <div className="p-3.5 space-y-2.5">
                      <div className="flex items-start gap-2.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0 ring-4 ring-amber-50" />
                        <p className="text-[11.5px] leading-relaxed text-slate-600">
                          <strong className="font-semibold text-slate-900">Slot Durations:</strong> Configure 30-min or 60-min sessions with automatic break buffers.
                        </p>
                      </div>
                      <div className="flex items-start gap-2.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0 ring-4 ring-amber-50" />
                        <p className="text-[11.5px] leading-relaxed text-slate-600">
                          <strong className="font-semibold text-slate-900">Strict 11:30 PM Cutoff:</strong> No interview slots may begin past 11:30 PM (or 11:00 PM for 60m slots) to adhere to platform hours.
                        </p>
                      </div>
                      <div className="flex items-start gap-2.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0 ring-4 ring-amber-50" />
                        <p className="text-[11.5px] leading-relaxed text-slate-600">
                          <strong className="font-semibold text-slate-900">Dynamic Slot Rollover:</strong> Active weekly slots automatically rollover daily without manual re-entry.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* 3. Weekly Wednesday Payout Policy Card */}
                {(helpTab === "all" || helpTab === "payouts") && (
                  <div className="rounded-xl bg-white border border-slate-200/80 shadow-[0_1px_4px_rgba(15,23,42,0.04)] hover:shadow-sm hover:border-emerald-200/80 transition-all overflow-hidden group">
                    <div className="px-3.5 py-2.5 bg-gradient-to-r from-emerald-50/80 via-emerald-50/30 to-white border-b border-emerald-100/60 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-6 h-6 rounded-lg bg-white border border-emerald-200/80 shadow-2xs flex items-center justify-center text-emerald-700 shrink-0">
                          <CreditCard size={13} />
                        </div>
                        <span className="font-display text-xs font-bold text-slate-900 tracking-tight leading-snug">Weekly Wednesday Payout Policy</span>
                      </div>
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100/60 px-2 py-0.5 rounded-full whitespace-nowrap shrink-0">
                        Earnings
                      </span>
                    </div>
                    <div className="p-3.5 space-y-2.5">
                      <div className="flex items-start gap-2.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0 ring-4 ring-emerald-50" />
                        <p className="text-[11.5px] leading-relaxed text-slate-600">
                          <strong className="font-semibold text-slate-900">Wednesday 10:00 AM IST:</strong> Payout requests are verified, audited, and processed every week on Wednesday.
                        </p>
                      </div>
                      <div className="flex items-start gap-2.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0 ring-4 ring-emerald-50" />
                        <p className="text-[11.5px] leading-relaxed text-slate-600">
                          <strong className="font-semibold text-slate-900">Submission Cutoff:</strong> To receive your payout in the current week, request your withdrawal before Wednesday 10:00 AM IST.
                        </p>
                      </div>
                      <div className="flex items-start gap-2.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0 ring-4 ring-emerald-50" />
                        <p className="text-[11.5px] leading-relaxed text-slate-600">
                          <strong className="font-semibold text-slate-900">Minimum Balance:</strong> Withdrawals can only be initiated when available balance meets or exceeds the admin-set minimum.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* 4. Attendance & Rescheduling Card */}
                {(helpTab === "all" || helpTab === "interviews") && (
                  <div className="rounded-xl bg-white border border-slate-200/80 shadow-[0_1px_4px_rgba(15,23,42,0.04)] hover:shadow-sm hover:border-purple-200/80 transition-all overflow-hidden group">
                    <div className="px-3.5 py-2.5 bg-gradient-to-r from-purple-50/80 via-purple-50/30 to-white border-b border-purple-100/60 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-6 h-6 rounded-lg bg-white border border-purple-200/80 shadow-2xs flex items-center justify-center text-purple-700 shrink-0">
                          <ShieldCheck size={13} />
                        </div>
                        <span className="font-display text-xs font-bold text-slate-900 tracking-tight leading-snug">Attendance & Quality Standards</span>
                      </div>
                      <span className="text-[10px] font-bold text-purple-700 bg-purple-100/60 px-2 py-0.5 rounded-full whitespace-nowrap shrink-0">
                        Policy
                      </span>
                    </div>
                    <div className="p-3.5 space-y-2.5">
                      <div className="flex items-start gap-2.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-purple-500 mt-1.5 shrink-0 ring-4 ring-purple-50" />
                        <p className="text-[11.5px] leading-relaxed text-slate-600">
                          <strong className="font-semibold text-slate-900">Zero No-Shows:</strong> Punctuality directly influences your mentor badge, ranking, and booking requests.
                        </p>
                      </div>
                      <div className="flex items-start gap-2.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-purple-500 mt-1.5 shrink-0 ring-4 ring-purple-50" />
                        <p className="text-[11.5px] leading-relaxed text-slate-600">
                          <strong className="font-semibold text-slate-900">6-Hour Notice:</strong> Reschedule at least 6 hours in advance for emergencies so candidates can plan accordingly.
                        </p>
                      </div>
                      <div className="flex items-start gap-2.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-purple-500 mt-1.5 shrink-0 ring-4 ring-purple-50" />
                        <p className="text-[11.5px] leading-relaxed text-slate-600">
                          <strong className="font-semibold text-slate-900">10-Min Candidate Window:</strong> Please wait at least 10 minutes in the call room if a candidate runs late.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* 5. Direct Help Desk & Support */}
                {(helpTab === "all" || helpTab === "support") && (
                  <div className="p-3.5 sm:p-4 rounded-xl bg-slate-50/80 border border-slate-200/90 shadow-2xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2 text-slate-900 font-bold text-xs min-w-0">
                        <div className="w-6 h-6 rounded-lg bg-blue-100 text-[#0755E8] flex items-center justify-center shrink-0">
                          <LifeBuoy size={14} />
                        </div>
                        <span className="font-display">Need Help or Live Assistance?</span>
                      </div>
                      <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200/60 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0"></span>
                        Active Support
                      </span>
                    </div>
                    <p className="text-slate-500 text-[11.5px] leading-relaxed mb-3">
                      Encountered an ongoing session issue, technical glitch, dispute, or payout question? Our expert support team is here to assist.
                    </p>
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 bg-white p-2 rounded-xl border border-slate-200/90 shadow-2xs">
                      <div className="flex items-center gap-2 flex-1 min-w-0 px-2 py-1">
                        <Mail size={14} className="text-[#0755E8] shrink-0" />
                        <span className="text-xs font-semibold text-slate-800 truncate select-all">
                          support@mockeefy.com
                        </span>
                      </div>
                      <div className="grid grid-cols-2 sm:flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={handleCopyEmail}
                          className="px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200/70 rounded-lg transition-colors flex items-center justify-center gap-1 cursor-pointer active:scale-95 whitespace-nowrap"
                        >
                          {copiedEmail ? (
                            <>
                              <Check size={12} className="text-emerald-600 shrink-0" />
                              <span className="text-emerald-600">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy size={12} className="shrink-0" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                        <a
                          href="mailto:support@mockeefy.com?subject=Expert%20Assistance%20Request"
                          className="px-3 py-1.5 text-[11px] font-semibold text-white bg-[#0755E8] hover:bg-[#0645C7] rounded-lg transition-all flex items-center justify-center gap-1 shadow-xs active:scale-95 whitespace-nowrap"
                        >
                          <span>Email Desk</span>
                          <ExternalLink size={11} className="shrink-0" />
                        </a>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Quick Navigation Footer */}
              <div className="px-3.5 sm:px-4 py-2.5 bg-slate-50/80 border-t border-slate-100 flex flex-wrap items-center justify-between gap-1.5 shrink-0">
                <span className="text-[10.5px] font-bold text-slate-400 uppercase tracking-wider">Quick Links:</span>
                <div className="flex flex-wrap items-center gap-1 text-[11px] font-semibold">
                  {user?.userType === 'admin' ? (
                    <>
                      <Link
                        to="/admin"
                        onClick={closeAllDropdowns}
                        className="px-2 py-1 rounded-lg text-slate-600 hover:text-[#0755E8] hover:bg-blue-50 transition-colors whitespace-nowrap"
                      >
                        Dashboard
                      </Link>
                      <Link
                        to="/admin/sessions"
                        onClick={closeAllDropdowns}
                        className="px-2 py-1 rounded-lg text-slate-600 hover:text-[#0755E8] hover:bg-blue-50 transition-colors whitespace-nowrap"
                      >
                        Sessions
                      </Link>
                      <Link
                        to="/admin/payouts"
                        onClick={closeAllDropdowns}
                        className="px-2 py-1 rounded-lg text-slate-600 hover:text-[#0755E8] hover:bg-blue-50 transition-colors whitespace-nowrap"
                      >
                        Payouts
                      </Link>
                      <Link
                        to="/admin/support"
                        onClick={closeAllDropdowns}
                        className="px-2.5 py-1 rounded-lg bg-[#EAF2FF] text-[#0755E8] hover:bg-blue-100 font-semibold transition-colors whitespace-nowrap"
                      >
                        Support Desk
                      </Link>
                    </>
                  ) : (
                    <>
                      <Link
                        to="/dashboard/sessions"
                        onClick={closeAllDropdowns}
                        className="px-2 py-1 rounded-lg text-slate-600 hover:text-[#0755E8] hover:bg-blue-50 transition-colors whitespace-nowrap"
                      >
                        Sessions
                      </Link>
                      <Link
                        to="/dashboard/availability"
                        onClick={closeAllDropdowns}
                        className="px-2 py-1 rounded-lg text-slate-600 hover:text-[#0755E8] hover:bg-blue-50 transition-colors whitespace-nowrap"
                      >
                        Availability
                      </Link>
                      <Link
                        to="/dashboard/withdraw"
                        onClick={closeAllDropdowns}
                        className="px-2 py-1 rounded-lg text-slate-600 hover:text-[#0755E8] hover:bg-blue-50 transition-colors whitespace-nowrap"
                      >
                        Payouts
                      </Link>
                      <Link
                        to="/dashboard/help"
                        onClick={closeAllDropdowns}
                        className="px-2.5 py-1 rounded-lg bg-[#EAF2FF] text-[#0755E8] hover:bg-blue-100 font-semibold transition-colors whitespace-nowrap"
                      >
                        Help Center
                      </Link>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Separator */}
        <div className="hidden sm:block h-6 w-px bg-slate-200 mx-2 self-center"></div>

        {/* Profile */}
        <div className="relative flex items-center" ref={profileRef}>
          <button
            onClick={() => {
              setIsProfileOpen((s) => !s);
              setIsNotificationsOpen(false);
              setIsHelpOpen(false);
            }}
            className="flex items-center space-x-1.5 sm:space-x-2.5 pl-1 pr-0.5 sm:pl-2 sm:pr-1.5 py-1.5 rounded-2xl hover:bg-slate-50 transition-all border border-transparent hover:border-slate-200 group"
          >
            <div className="hidden md:flex flex-col items-end">
              <p className="text-sm font-semibold text-slate-900 leading-none tracking-tight capitalize max-w-[180px] truncate">
                {formatDisplayName(user?.name || (user?.email ? user.email.split('@')[0] : "User"))}
              </p>
              <p className={`text-[11px] font-bold mt-1 flex items-center gap-0.5 ${
                user?.userType === 'expert'
                  ? (isExpertApproved ? "text-emerald-600" : isUnderReview ? "text-blue-600" : "text-amber-600")
                  : "text-[#0755E8]"
              }`}>
                <ShieldCheck size={11} className={
                  user?.userType === 'expert'
                    ? (isExpertApproved ? "text-emerald-600" : isUnderReview ? "text-blue-600" : "text-amber-500")
                    : "text-[#0755E8]"
                } />
                {user?.userType === 'expert'
                  ? expertMentorStatusLabel
                  : user?.userType === 'admin' ? "Admin" : "Member"}
              </p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden ring-2 ring-transparent group-hover:ring-blue-100/50 transition-all flex items-center justify-center">
               {user?.profileImage || (user as any)?.photoUrl ? (
                  <img src={avatarSrc} alt="profile" className="w-full h-full object-cover" />
               ) : (
                  <User size={16} strokeWidth={2} className="text-slate-400" />
               )}
            </div>
            <ChevronDown size={14} className={`text-slate-400 transition-transform duration-300 ${isProfileOpen ? "rotate-180" : ""}`} />
          </button>

          {/* Backdrop for profile menu on mobile */}
          {isProfileOpen && (
            <div
              className="fixed inset-0 bg-slate-900/30 backdrop-blur-[2px] z-40 sm:hidden animate-in fade-in duration-150"
              onClick={() => setIsProfileOpen(false)}
              aria-hidden="true"
            />
          )}

          {isProfileOpen && (
            <div className="fixed right-3 sm:absolute sm:right-0 top-[76px] sm:top-full mt-0 sm:mt-2 w-[calc(100vw-24px)] sm:w-64 max-w-[280px] bg-white border border-slate-200 rounded-2xl shadow-[0_16px_40px_-8px_rgba(0,0,0,0.18)] py-2 z-50 animate-in fade-in zoom-in-95 duration-200">
              <div className="px-4 py-4 border-b border-slate-100 bg-slate-50/30 flex items-center gap-3">
                 <div className="w-10 h-10 rounded-xl bg-slate-100 overflow-hidden border border-slate-200 shadow-sm flex justify-center items-center shrink-0">
                    {user?.profileImage ? <img src={avatarSrc} className="w-full h-full object-cover" /> : <User size={18} className="text-slate-400" />}
                 </div>
                 <div className="overflow-hidden min-w-0">
                   <p className="font-display font-bold text-slate-900 text-sm truncate tracking-tight capitalize">{formatDisplayName(user?.name)}</p>
                   <p className="text-[10px] text-slate-400 truncate mt-0.5 tracking-tighter">{user?.email}</p>
                 </div>
              </div>
              
              <div className="p-1.5 space-y-0.5">
                {user?.userType === 'admin' ? (
                  <>
                    <Link to="/admin" onClick={closeAllDropdowns} className="flex items-center px-3.5 py-2.5 rounded-xl hover:bg-slate-50 text-slate-600 hover:text-slate-900 text-sm font-medium transition-all">
                      <Settings size={16} className="mr-3 text-slate-400" /> Admin Dashboard
                    </Link>
                    <Link to="/admin/sessions" onClick={closeAllDropdowns} className="flex items-center px-3.5 py-2.5 rounded-xl hover:bg-slate-50 text-slate-600 hover:text-slate-900 text-sm font-medium transition-all">
                      <Calendar size={16} className="mr-3 text-slate-400" /> Sessions
                    </Link>
                    <Link to="/admin/payouts" onClick={closeAllDropdowns} className="flex items-center px-3.5 py-2.5 rounded-xl hover:bg-slate-50 text-slate-600 hover:text-slate-900 text-sm font-medium transition-all">
                      <Wallet size={16} className="mr-3 text-slate-400" /> Payout Ledger
                    </Link>
                  </>
                ) : (
                  <>
                    <Link to="/dashboard" onClick={closeAllDropdowns} className="flex items-center px-3.5 py-2.5 rounded-xl hover:bg-slate-50 text-slate-600 hover:text-slate-900 text-sm font-medium transition-all">
                      <Settings size={16} className="mr-3 text-slate-400" /> Expert Panel
                    </Link>
                    <Link to="/dashboard/profile" onClick={closeAllDropdowns} className="flex items-center px-3.5 py-2.5 rounded-xl hover:bg-slate-50 text-slate-600 hover:text-slate-900 text-sm font-medium transition-all">
                      <User size={16} className="mr-3 text-slate-400" /> Profile &amp; Hub
                    </Link>
                    <Link to="/dashboard/sessions" onClick={closeAllDropdowns} className="flex items-center px-3.5 py-2.5 rounded-xl hover:bg-slate-50 text-slate-600 hover:text-slate-900 text-sm font-medium transition-all">
                      <Calendar size={16} className="mr-3 text-slate-400" /> Interview Sessions
                    </Link>
                  </>
                )}
              </div>

              <div className="border-t border-slate-100 mt-1.5 px-1.5 py-1.5">
                <button onClick={handleSignOut} className="flex w-full items-center px-3.5 py-2.5 text-rose-600 hover:bg-rose-50 rounded-xl text-sm font-medium transition-all cursor-pointer">
                  <LogOut size={16} className="mr-3" /> Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      </div>
    </header>
  );
}
