import { useState, useEffect, useRef } from "react";
import { Button } from "./ui/button";
import { Link, useLocation, useNavigate } from "react-router-dom";
import axios from "../lib/axios";
import {
  Bell,
  Search,
  X,
  Menu,
  LogOut,
  User,
  BookOpen,
  HelpCircle,
  ChevronDown,
  Bookmark,
  Award,
  Crown,
  Sparkles,
  CreditCard,
  Compass,
  Heart,
  CheckCheck,
  Calendar,
  Clock,
  CheckCircle2,
  ChevronRight,
  Wallet,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useUserProfile } from "../hooks/useUserProfile";
import { notify } from "../lib/notify";
import { useSocketEvent, useDataSync } from "../context/SocketContext";
import MockeefyLogo from "./MockeefyLogo";
import Avatar from "./ui/avatar";
import { formatDisplayName } from "../lib/utils";

interface Notification {
  _id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  metadata?: {
    link?: string;
  };
}

interface NavigationProps {
  showSkeletons?: boolean;
}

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
  if (t === "session" || text.includes("meeting") || text.includes("session")) {
    return <Calendar size={15} className="text-[#0755E8]" />;
  }
  if (t === "success" || text.includes("completed") || text.includes("booked") || text.includes("confirmed")) {
    return <CheckCircle2 size={15} className="text-emerald-500" />;
  }
  if (t === "warning" || text.includes("starting soon") || text.includes("urgent")) {
    return <Clock size={15} className="text-amber-500" />;
  }
  return <Bell size={15} className="text-[#0755E8]" />;
}

export default function Navigation({ showSkeletons = false }: NavigationProps = {}) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [walletBalance, setWalletBalance] = useState<number | null>(null);

  const menuRef = useRef<HTMLDivElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const notificationRef = useRef<HTMLDivElement>(null);
  const moreMenuRef = useRef<HTMLDivElement>(null);

  const location = useLocation();
  const navigate = useNavigate();

  const { user, token, logout } = useAuth();
  const { data: userProfile } = useUserProfile();
  const profileImage = user?.profileImage || userProfile?.profileImage;

  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isTypingRef = useRef(false);

  // Sync search input with URL params across all pages
  useEffect(() => {
    if (isTypingRef.current) return;
    const params = new URLSearchParams(location.search);
    const q = params.get("q") || params.get("search") || "";
    setSearchQuery(q);
  }, [location.pathname, location.search]);

  // Fetch Notifications
  const fetchNotifications = async () => {
    if (!user) return;
    try {
      const res = await axios.get("/api/notifications");
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch (error) {
      console.error("Failed to fetch notifications", error);
    }
  };

  const fetchWalletBalance = async () => {
    if (!user) return;
    try {
      const res = await axios.get("/api/wallet/balance");
      if (res.data?.success && res.data.data) {
        setWalletBalance(res.data.data.availableBalance ?? 0);
      }
    } catch (_) {}
  };

  useEffect(() => {
    fetchNotifications();
    fetchWalletBalance();
    const interval = setInterval(() => {
      fetchNotifications();
      fetchWalletBalance();
    }, 60000);
    return () => clearInterval(interval);
  }, [user]);

  // Real-time notification arrival
  useSocketEvent("new_notification", (notification: any) => {
    if (!notification) return;
    const notifId = notification._id || notification.id;
    const formatted: Notification = {
      _id: notifId,
      type: notification.type || "info",
      title: notification.title,
      message: notification.message,
      isRead: false,
      createdAt: notification.createdAt || new Date().toISOString(),
      metadata: notification.metadata,
    };
    setNotifications((prev) => {
      if (prev.some(n => (n._id || (n as any).id) === notifId)) return prev;
      return [formatted, ...prev];
    });
    setUnreadCount((prev) => prev + 1);

    // Real-time toast alert with centralized queue and deduplication
    const toastId = notifId ? `notif_${notifId}` : undefined;
    notify.info(notification.title || "New Notification", notification.message, toastId);
  });

  // Real-time synchronization when notifications are marked read in another session or window
  useSocketEvent("notification_read", (payload: any) => {
    const ids = payload?.notificationIds;
    if (ids === "all") {
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } else if (Array.isArray(ids)) {
      setNotifications((prev) =>
        prev.map((n) => (ids.includes(n._id) ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - ids.length));
    }
  });

  useDataSync("NOTIFICATION_SYNC", (payload) => {
    const ids = payload.data?.notificationIds;
    if (ids === "all") {
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } else if (Array.isArray(ids)) {
      setNotifications((prev) =>
        prev.map((n) => (ids.includes(n._id) ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - ids.length));
    }
  });

  const markAsRead = async (id: string) => {
    try {
      await axios.put("/api/notifications/read", { notificationIds: [id] });
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (error) {
      console.error("Failed to mark read", error);
    }
  };

  const handleNotificationClick = async (notification: Notification) => {
    if (!notification.isRead) {
      markAsRead(notification._id);
    }
    closeAllDropdowns();
    if (notification.metadata?.link) {
      const link = notification.metadata.link;
      if (link.startsWith("http://") || link.startsWith("https://")) {
        window.location.href = link;
      } else {
        navigate(link);
      }
    } else if (
      notification.title?.toLowerCase().includes("session") ||
      notification.title?.toLowerCase().includes("meeting") ||
      notification.message?.toLowerCase().includes("session")
    ) {
      navigate(user?.userType?.toLowerCase() === "expert" ? "/dashboard/sessions" : "/my-sessions");
    }
  };

  const markAllRead = async () => {
    try {
      await axios.put("/api/notifications/read", { notificationIds: "all" });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error("Failed to mark all read", error);
    }
  };

  const closeAllDropdowns = () => {
    setIsNotificationOpen(false);
    setIsProfileMenuOpen(false);
    setIsMenuOpen(false);
    setIsMoreOpen(false);
  };

  useEffect(() => {
    closeAllDropdowns();
  }, [location.pathname]);

  // Close dropdowns on outside click or escape
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (profileMenuRef.current && !profileMenuRef.current.contains(target)) {
        setIsProfileMenuOpen(false);
      }
      if (notificationRef.current && !notificationRef.current.contains(target)) {
        setIsNotificationOpen(false);
      }
      if (moreMenuRef.current && !moreMenuRef.current.contains(target)) {
        setIsMoreOpen(false);
      }
      if (menuRef.current && !menuRef.current.contains(target) && isMenuOpen) {
        setIsMenuOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeAllDropdowns();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMenuOpen]);

  const isExpert = user?.userType?.toLowerCase() === "expert";

  // Contextual search identification
  const isSavedExpertsPage =
    location.pathname === "/saved-experts" ||
    location.pathname === "/liked-mentors" ||
    (location.pathname === "/my-sessions" && location.search.includes("view=saved"));

  const isCertificatesPage = location.pathname === "/certificates";

  const isSessionsPage =
    location.pathname === "/my-sessions" && !location.search.includes("view=saved");

  const searchPlaceholder = isSavedExpertsPage
    ? "Search saved interview experts..."
    : isCertificatesPage
    ? "Search certificates..."
    : isSessionsPage
    ? "Search your sessions..."
    : "Search interview experts...";

  const getSearchUrlForPage = (query: string) => {
    const trimmed = query.trim();
    if (isSavedExpertsPage) {
      if (location.pathname === "/my-sessions") {
        return trimmed
          ? `/my-sessions?view=saved&q=${encodeURIComponent(trimmed)}`
          : "/my-sessions?view=saved";
      }
      return trimmed
        ? `${location.pathname}?q=${encodeURIComponent(trimmed)}`
        : location.pathname;
    }

    if (isCertificatesPage) {
      return trimmed
        ? `/certificates?q=${encodeURIComponent(trimmed)}`
        : "/certificates";
    }

    if (isSessionsPage) {
      return trimmed
        ? `/my-sessions?q=${encodeURIComponent(trimmed)}`
        : "/my-sessions";
    }

    const isDiscoveryPage =
      location.pathname === "/" ||
      location.pathname === "/mentors" ||
      location.pathname === "/find-mentor";

    if (isDiscoveryPage) {
      return trimmed ? `/?q=${encodeURIComponent(trimmed)}` : "/";
    }

    return null;
  };

  const handleSearchChange = (val: string) => {
    isTypingRef.current = true;
    setSearchQuery(val);

    // 1. Dispatch custom event immediately for 0ms instant live filtering as user types
    window.dispatchEvent(new CustomEvent("nav-search-change", { detail: { query: val } }));

    // 2. Debounce updating the URL query params so history doesn't flood and typing stays smooth
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    const targetUrl = getSearchUrlForPage(val);
    if (targetUrl !== null) {
      debounceTimerRef.current = setTimeout(() => {
        const currentFull = `${location.pathname}${location.search}`;
        if (targetUrl !== currentFull) {
          navigate(targetUrl, { replace: true });
        }
        isTypingRef.current = false;
      }, 200);
    }
  };

  const handleClearSearch = () => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    isTypingRef.current = false;
    setSearchQuery("");
    window.dispatchEvent(new CustomEvent("nav-search-change", { detail: { query: "" } }));

    const targetUrl = getSearchUrlForPage("");
    if (targetUrl) {
      navigate(targetUrl, { replace: true });
    } else {
      const p = new URLSearchParams(location.search);
      if (p.has("q") || p.has("search")) {
        p.delete("q");
        p.delete("search");
        const qs = p.toString();
        navigate(qs ? `${location.pathname}?${qs}` : location.pathname, { replace: true });
      }
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    isTypingRef.current = false;
    const query = searchQuery.trim();

    const targetUrl =
      getSearchUrlForPage(query) || (query ? `/?q=${encodeURIComponent(query)}` : "/");
    navigate(targetUrl);
  };

  // Primary navigation links: Role-aware
  const navItems = isExpert
    ? [
        { name: "Dashboard", href: "/dashboard" },
        { name: "Sessions", href: "/dashboard/sessions" },
        { name: "Availability", href: "/dashboard/availability" },
        { name: "Earnings", href: "/dashboard/withdraw" },
      ]
    : [
        { name: "Wallet", href: "/wallet" },
        { name: "Subscription Plans", href: "/plans" },
        { name: "Help & Support", href: "/help" },
      ];

  const moreItems = [
    { name: "Saved Interview Experts", href: "/saved-experts", icon: <Bookmark size={15} /> },
  ];

  const profileMenuItems = isExpert
    ? [
        { name: "Expert Dashboard", href: "/dashboard", icon: <Compass size={16} /> },
        { name: "Expert Profile", href: "/dashboard/profile", icon: <User size={16} /> },
        { name: "My Sessions", href: "/dashboard/sessions", icon: <Compass size={16} /> },
        { name: "Availability", href: "/dashboard/availability", icon: <Calendar size={16} /> },
        { name: "Earnings & Wallet", href: "/dashboard/withdraw", icon: <Wallet size={16} /> },
        { name: "Expert Settings", href: "/dashboard/settings", icon: <HelpCircle size={16} /> },
      ]
    : [
        { name: "Profile Settings", href: "/profile", icon: <User size={16} /> },
        { name: "Candidate Wallet", href: "/wallet", icon: <Wallet size={16} /> },
        { name: "My Sessions", href: "/my-sessions", icon: <Compass size={16} /> },
        { name: "Saved Interview Experts", href: "/saved-experts", icon: <Bookmark size={16} /> },
        { name: "Certificates", href: "/certificates", icon: <Award size={16} /> },
        { name: "Subscription Plans", href: "/plans", icon: <CreditCard size={16} /> },
        { name: "Help & Support", href: "/help", icon: <HelpCircle size={16} /> },
      ];

  const isLinkActive = (href: string) => {
    if (href === "/") return location.pathname === "/" || location.pathname === "/dashboard";
    return location.pathname === href || (location.pathname.startsWith(href) && href !== "/");
  };

  return (
    <>
      <nav
        ref={menuRef}
        aria-label="Main Navigation"
        className="bg-white/95 backdrop-blur-md border-b border-slate-200 sticky top-0 z-50 w-full h-16 shadow-[0_1px_3px_rgba(15,23,42,0.05)] font-sans"
      >
        <div className="max-w-7xl px-4 sm:px-6 lg:px-8 mx-auto h-full flex items-center justify-between gap-3 sm:gap-4 lg:gap-0">
          {/* ========================================================= */}
          {/* LEFT: Mockeefy Logo aligned with the 250px Side Nav       */}
          {/* ========================================================= */}
          <div className="flex items-center justify-start lg:justify-center lg:w-[250px] shrink-0 h-full">
            <Link
              to="/"
              className="flex items-center gap-2.5 group active:scale-95 transition-transform"
              onClick={closeAllDropdowns}
            >
              <MockeefyLogo className="h-8.5 w-8.5 sm:h-9 sm:w-9" variant="brand" />
              <span className="text-[19px] sm:text-[20px] font-logo font-extrabold tracking-tight text-[#0755E8] group-hover:text-[#0645C7] transition-colors">
                Mockeefy
              </span>
            </Link>
          </div>

          {/* ========================================================================= */}
          {/* CENTER EXPERTS ZONE: Nav Links start where the center experts section starts */}
          {/* ========================================================================= */}
          <div className="hidden lg:flex items-center justify-start gap-6 lg:gap-7 flex-1 h-full pl-3 lg:pl-7 xl:pl-8 pr-4">
            {navItems.map((item) => {
              const active = isLinkActive(item.href);
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`relative h-full flex items-center text-[14px] lg:text-[14.5px] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:text-[#0755E8] ${
                    active
                      ? "text-[#0755E8] font-bold"
                      : "text-slate-600 hover:text-[#0755E8] font-medium"
                  }`}
                  onClick={closeAllDropdowns}
                >
                  <span>{item.name}</span>
                  {item.href === "/wallet" && walletBalance !== null && walletBalance > 0 && (
                    <span className="ml-1.5 px-1.5 py-0.2 rounded-full text-[10.5px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                      ₹{walletBalance}
                    </span>
                  )}
                  {active && (
                    <span className="absolute bottom-0 inset-x-0 h-[2.5px] bg-[#0755E8] rounded-t-full" />
                  )}
                </Link>
              );
            })}
          </div>

          {/* ========================================================= */}
          {/* RIGHT GROUP: Small Search Bar + Notifications + Profile   */}
          {/* ========================================================= */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Small Compact Search Bar */}
            <div className="hidden lg:flex items-center">
              <form onSubmit={handleSearchSubmit} className="relative w-44 lg:w-60 focus-within:w-64 transition-all duration-200">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder={searchPlaceholder}
                  title={searchPlaceholder}
                  className="w-full h-8 pl-3 pr-14 text-[12px] bg-[#F8FAFC] hover:bg-white focus:bg-white text-slate-800 placeholder:text-slate-400 rounded-full border border-slate-200/90 focus:border-[#0755E8] focus:outline-none focus:ring-1 focus:ring-[#0755E8]/20 transition-all shadow-2xs"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    className="absolute right-7 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                    title="Clear search"
                  >
                    <X size={12} />
                  </button>
                )}
                <button
                  type="submit"
                  aria-label="Search"
                  title="Search"
                  className="absolute right-1 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#0755E8] hover:bg-[#0645C7] text-white flex items-center justify-center transition-all cursor-pointer shadow-xs active:scale-95"
                >
                  <Search size={11} className="stroke-[2.5]" />
                </button>
              </form>
            </div>
            {/* Authenticated User Controls */}
            {user ? (
              <div className="flex items-center gap-1.5 sm:gap-2">
                {/* Plan Highlight Badge */}
                {user.isPremium ? (
                  <Link
                    to="/plans"
                    className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold transition-all shadow-2xs hover:opacity-90 ${
                      user.premiumPlan === 'ultimate-419'
                        ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-white'
                        : 'bg-gradient-to-r from-[#0755E8] to-blue-600 text-white'
                    }`}
                    title="Active Membership - View Details"
                  >
                    <Crown size={12} className="fill-current shrink-0" />
                    <span>{user.premiumPlan === 'ultimate-419' ? 'Ultimate' : 'Pro'}</span>
                    <span className="bg-black/20 text-[10px] px-1.5 py-0.2 rounded-full font-extrabold">
                      {user.freeInterviewsCount ?? 0} mocks
                    </span>
                  </Link>
                ) : (
                  <Link
                    to="/plans"
                    className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-[#EAF2FF] text-[#0755E8] border border-[#93B8FF]/60 hover:bg-[#D5E5FF] transition-all"
                    title="View & Upgrade Plans"
                  >
                    <Sparkles size={12} className="shrink-0" />
                    <span>Plans</span>
                  </Link>
                )}

                {/* Notifications Bell */}
                <div className="relative" ref={notificationRef}>
                  <button
                    type="button"
                    aria-label="View notifications"
                    aria-expanded={isNotificationOpen}
                    onClick={() => {
                      setIsNotificationOpen(!isNotificationOpen);
                      setIsProfileMenuOpen(false);
                      setIsMoreOpen(false);
                      setIsMenuOpen(false);
                      if (!isNotificationOpen) fetchNotifications();
                    }}
                    className={`w-9 h-9 rounded-full flex items-center justify-center transition-all relative cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93B8FF] ${
                      isNotificationOpen
                        ? "bg-[#EAF2FF] text-[#0755E8]"
                        : "text-slate-600 hover:text-[#0755E8] hover:bg-slate-100"
                    }`}
                  >
                    <Bell size={18} />
                    {unreadCount > 0 && (
                      <span className="absolute top-1.5 right-1.5 bg-[#0755E8] text-white text-[8px] rounded-full min-w-[15px] h-3.5 px-0.5 flex items-center justify-center font-bold border-2 border-white shadow-xs">
                        {unreadCount > 9 ? "9+" : unreadCount}
                      </span>
                    )}
                  </button>

                  {/* Backdrop for mobile view */}
                  {isNotificationOpen && (
                    <div
                      className="fixed inset-0 bg-slate-900/30 backdrop-blur-[2px] z-40 sm:hidden animate-in fade-in duration-150"
                      onClick={() => setIsNotificationOpen(false)}
                      aria-hidden="true"
                    />
                  )}

                  {/* Notifications Popover */}
                  {isNotificationOpen && (
                    <div className="fixed inset-x-2.5 sm:inset-x-auto sm:absolute top-[64px] sm:top-full sm:right-0 sm:-translate-x-3 sm:mt-2.5 w-auto sm:w-[390px] max-w-md mx-auto sm:max-w-none bg-white border border-slate-200/90 rounded-2xl shadow-[0_20px_50px_-10px_rgba(15,23,42,0.28)] z-[9999] overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                      <div className="px-3.5 py-3 sm:px-4 border-b border-slate-100 bg-gradient-to-r from-white via-[#F8FAFF] to-[#EFF6FF] flex justify-between items-center gap-2">
                        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                          <h3 className="font-extrabold text-slate-900 text-xs sm:text-sm tracking-tight truncate">
                            Notifications
                          </h3>
                          {unreadCount > 0 && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#EAF2FF] text-[#0755E8] border border-blue-200/70 whitespace-nowrap shrink-0">
                              {unreadCount} new
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                          {unreadCount > 0 && (
                            <button
                              onClick={markAllRead}
                              className="text-[11px] text-[#0755E8] hover:text-[#0645C7] bg-white hover:bg-blue-50 px-2 py-1 rounded-lg border border-blue-200/70 font-bold cursor-pointer flex items-center gap-1 active:scale-95 transition-all whitespace-nowrap"
                            >
                              <CheckCheck size={12} />
                              <span className="sm:hidden">Mark read</span>
                              <span className="hidden sm:inline">Mark all read</span>
                            </button>
                          )}
                          <button
                            onClick={() => setIsNotificationOpen(false)}
                            className="sm:hidden w-7 h-7 flex items-center justify-center text-slate-500 hover:text-slate-800 bg-white border border-slate-200/90 rounded-lg cursor-pointer shadow-2xs"
                            aria-label="Close notifications"
                          >
                            <X size={14} className="stroke-[2.5]" />
                          </button>
                        </div>
                      </div>

                      <div className="max-h-[min(65vh,390px)] overflow-y-auto divide-y divide-slate-100 overscroll-contain thin-scrollbar">
                        {notifications.length === 0 ? (
                          <div className="p-8 text-center">
                            <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center mx-auto mb-2 text-slate-300">
                              <Bell size={18} />
                            </div>
                            <p className="text-slate-700 text-xs font-semibold">
                              All caught up!
                            </p>
                            <p className="text-slate-400 text-[11px] mt-0.5">
                              No new notifications right now
                            </p>
                          </div>
                        ) : (
                          notifications.map((notification) => (
                            <div
                              key={notification._id}
                              className={`px-3.5 py-2.5 sm:px-4 sm:py-3 hover:bg-slate-50/90 active:bg-slate-100/80 cursor-pointer transition-colors flex items-start gap-2.5 sm:gap-3 relative group ${
                                !notification.isRead ? "bg-[#F5F8FF]/85" : ""
                              }`}
                              onClick={() => handleNotificationClick(notification)}
                            >
                              <div className="w-8 h-8 rounded-xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-center shrink-0 mt-0.5">
                                {getNotificationIcon(notification.type, notification.title)}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between gap-2">
                                  <p
                                    className={`text-[12px] sm:text-xs leading-snug line-clamp-1 ${
                                      !notification.isRead
                                        ? "font-bold text-slate-900"
                                        : "font-medium text-slate-700"
                                    }`}
                                  >
                                    {notification.title}
                                  </p>
                                  <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                                    {notification.createdAt && (
                                      <span className="text-[10px] text-slate-400 font-semibold whitespace-nowrap">
                                        {formatRelativeTime(notification.createdAt)}
                                      </span>
                                    )}
                                    {!notification.isRead && (
                                      <span className="w-2 h-2 rounded-full bg-[#0755E8] ring-2 ring-[#0755E8]/15 shrink-0" />
                                    )}
                                  </div>
                                </div>
                                <p className="text-slate-500 text-[11px] mt-0.5 line-clamp-2 leading-relaxed">
                                  {notification.message}
                                </p>
                              </div>
                            </div>
                          ))
                        )}
                      </div>

                      <div className="p-2 border-t border-slate-100 bg-slate-50/70">
                        <Link
                          to="/notifications"
                          onClick={closeAllDropdowns}
                          className="w-full py-2 px-3 text-center text-xs font-bold text-[#0755E8] hover:text-[#0645C7] bg-white hover:bg-[#EAF2FF]/70 border border-blue-200/70 rounded-xl transition-colors flex items-center justify-center gap-1 cursor-pointer shadow-2xs"
                        >
                          <span>See all notifications</span>
                          <ChevronRight size={13} />
                        </Link>
                      </div>
                    </div>
                  )}
                </div>

                <div className="h-5 w-px bg-slate-200 mx-0.5 hidden sm:block" />

                {/* Profile Pill Button */}
                <div className="relative" ref={profileMenuRef}>
                  <button
                    onClick={() => {
                      setIsProfileMenuOpen(!isProfileMenuOpen);
                      setIsNotificationOpen(false);
                      setIsMoreOpen(false);
                      setIsMenuOpen(false);
                    }}
                    className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-full hover:bg-slate-100/80 transition-colors border border-transparent hover:border-slate-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93B8FF]"
                  >
                    <div className="w-8 h-8 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center shadow-2xs">
                      <Avatar name={user?.name} src={profileImage} className="w-full h-full" />
                    </div>
                    <div className="text-left hidden lg:block leading-tight">
                      <p className="text-[13px] font-semibold text-slate-900 leading-tight truncate max-w-[160px] capitalize">
                        {formatDisplayName(user.name || (user as any).userName || (user?.email ? user.email.split('@')[0] : "User"))}
                      </p>
                      <p className="text-[10.5px] font-bold leading-none mt-0.5">
                        {isExpert ? (
                          <span className={user?.isExpertVerified ? "text-emerald-600 font-bold" : "text-amber-600 font-bold"}>
                            {user?.isExpertVerified ? "Verified Expert" : "Mentor In Setup"}
                          </span>
                        ) : user.isPremium ? (
                          <span className={`inline-flex items-center gap-1 ${
                            user.premiumPlan === 'ultimate-419' ? 'text-amber-600' : 'text-[#0755E8]'
                          }`}>
                            <Crown size={10} className="fill-current inline" />
                            {user.premiumPlan === 'ultimate-419' ? 'Ultimate' : 'Pro'}
                          </span>
                        ) : (
                          <span className="text-slate-400">Free Tier</span>
                        )}
                      </p>
                    </div>
                    <ChevronDown
                      size={13}
                      className={`text-slate-400 transition-transform duration-200 ${
                        isProfileMenuOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {/* Backdrop for profile menu on mobile */}
                  {isProfileMenuOpen && (
                    <div
                      className="fixed inset-0 bg-slate-900/30 backdrop-blur-[2px] z-40 sm:hidden animate-in fade-in duration-150"
                      onClick={() => setIsProfileMenuOpen(false)}
                      aria-hidden="true"
                    />
                  )}

                  {/* Profile Dropdown */}
                  {isProfileMenuOpen && (
                    <div className="fixed right-3 sm:absolute sm:right-0 top-[68px] sm:top-full mt-0 sm:mt-2 w-[calc(100vw-24px)] sm:w-64 max-w-[280px] bg-white border border-slate-200/80 rounded-2xl shadow-[0_16px_40px_-8px_rgba(0,0,0,0.18)] py-1.5 z-50 animate-in fade-in zoom-in-95 duration-150">
                      <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/50 flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-slate-100 overflow-hidden border border-slate-200 shrink-0 shadow-2xs">
                          <Avatar name={user?.name} src={profileImage} className="w-full h-full" />
                        </div>
                        <div className="overflow-hidden">
                          <div className="flex items-center gap-1.5">
                            <p className="font-semibold text-slate-900 text-xs truncate capitalize">
                              {formatDisplayName(user.name)}
                            </p>
                            {user.isPremium && (
                              <Crown size={11} className="text-[#0755E8] shrink-0 fill-current" />
                            )}
                          </div>
                          <p className="text-[10.5px] text-slate-400 truncate mt-0.5">
                            {user.email}
                          </p>
                        </div>
                      </div>

                      {/* Role-aware Summary Card inside dropdown */}
                      {isExpert ? (
                        <div className="mx-2 my-1.5 p-2.5 rounded-xl bg-blue-50/60 border border-blue-100 flex items-center justify-between">
                          <div>
                            <p className="text-[9px] uppercase font-bold text-blue-500 tracking-wider">Account Role</p>
                            <div className="flex items-center gap-1 mt-0.5">
                              <Compass size={12} className="text-[#0755E8]" />
                              <p className="text-xs font-bold text-slate-800">
                                {user?.isExpertVerified ? "Verified Expert Mentor" : "Expert Mentor (In Setup)"}
                              </p>
                            </div>
                          </div>
                          <Link
                            to="/dashboard"
                            onClick={closeAllDropdowns}
                            className="text-[11px] font-bold text-[#0755E8] hover:underline"
                          >
                            Dashboard →
                          </Link>
                        </div>
                      ) : (
                        <div className="mx-2 my-1.5 p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                          <div>
                            <p className="text-[9px] uppercase font-bold text-slate-400 tracking-wider">Current Plan</p>
                            <div className="flex items-center gap-1 mt-0.5">
                              <Crown size={12} className={user.isPremium ? (user.premiumPlan === 'ultimate-419' ? 'text-amber-500 fill-amber-500' : 'text-[#0755E8] fill-[#0755E8]') : 'text-slate-400'} />
                              <p className="text-xs font-bold text-slate-800">
                                {user.isPremium ? (user.premiumPlan === 'ultimate-419' ? 'Ultimate Career' : 'Pro Plan') : 'Free Plan'}
                              </p>
                            </div>
                          </div>
                          <Link
                            to="/plans"
                            onClick={closeAllDropdowns}
                            className="text-[11px] font-bold text-[#0755E8] hover:underline"
                          >
                            {user.isPremium ? `${user.freeInterviewsCount || 0} mocks` : 'Upgrade →'}
                          </Link>
                        </div>
                      )}

                      {/* Wallet Card inside dropdown */}
                      <Link
                        to={isExpert ? "/dashboard/withdraw" : "/wallet"}
                        onClick={closeAllDropdowns}
                        className="mx-2 my-1 p-2.5 rounded-xl bg-blue-50/50 border border-blue-100 flex items-center justify-between hover:bg-blue-100/60 transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          <div className="w-5 h-5 rounded-md bg-[#0755E8]/10 text-[#0755E8] flex items-center justify-center">
                            <Wallet size={12} />
                          </div>
                          <span className="text-[11px] font-semibold text-slate-700">{isExpert ? "Earnings & Wallet" : "Wallet Balance"}</span>
                        </div>
                        <span className="text-xs font-bold text-[#0755E8]">
                          ₹{walletBalance !== null ? walletBalance.toLocaleString("en-IN") : "0"}
                        </span>
                      </Link>

                      <div className="p-1 space-y-0.5">
                        {profileMenuItems.map((item) => (
                          <Link
                            key={item.name}
                            to={item.href}
                            className="flex items-center px-3.5 py-2 rounded-xl hover:bg-slate-50 text-slate-700 hover:text-slate-900 text-xs font-medium transition-colors"
                            onClick={closeAllDropdowns}
                          >
                            <span className="mr-3 text-slate-400">{item.icon}</span>
                            <span>{item.name}</span>
                          </Link>
                        ))}
                      </div>

                      <div className="border-t border-slate-100 mt-1 p-1">
                        <button
                          onClick={() => {
                            closeAllDropdowns();
                            logout();
                            navigate("/signin", { replace: true });
                          }}
                          className="flex w-full items-center px-3.5 py-2 text-rose-600 hover:bg-rose-50 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                        >
                          <LogOut size={15} className="mr-3" />
                          <span>Sign out</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* Guest Actions (Naukri Reference: Login, Register, For Mentors) */
              <div className="flex items-center gap-2.5">
                <Link
                  to="/signin"
                  className="px-4 sm:px-5 py-1.5 h-9 rounded-full text-[#0755E8] border border-[#0755E8] hover:bg-[#EAF2FF] text-[13px] sm:text-[13.5px] font-semibold transition-all inline-flex items-center justify-center whitespace-nowrap cursor-pointer"
                >
                  Log in
                </Link>

                <Link
                  to="/signup"
                  className="px-4 sm:px-5 py-1.5 h-9 rounded-full bg-[#0755E8] hover:bg-[#0645C7] text-white text-[13px] sm:text-[13.5px] font-semibold transition-all shadow-xs inline-flex items-center justify-center whitespace-nowrap cursor-pointer"
                >
                  Register
                </Link>

                <div className="hidden lg:flex items-center pl-1">
                  <Link
                    to="/signup?role=expert"
                    className="flex items-center gap-1 text-[13px] font-medium text-slate-600 hover:text-[#0755E8] transition-colors whitespace-nowrap"
                  >
                    <span>For Interview Experts</span>
                    <ChevronDown size={13} className="text-slate-400" />
                  </Link>
                </div>
              </div>
            )}

            {/* Mobile Menu Hamburger */}
            <div className="lg:hidden flex items-center">
              <button
                type="button"
                onClick={() => {
                  setIsMenuOpen(!isMenuOpen);
                  setIsNotificationOpen(false);
                  setIsProfileMenuOpen(false);
                  setIsMoreOpen(false);
                }}
                aria-label={isMenuOpen ? "Close menu" : "Open menu"}
                aria-expanded={isMenuOpen}
                className="p-2 text-slate-800 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93B8FF]"
              >
                {isMenuOpen ? <X size={22} /> : <Menu size={22} />}
              </button>
            </div>
          </div>
        </div>

        {/* ========================================================= */}
        {/* MOBILE DRAWER (For screen < lg)                            */}
        {/* ========================================================= */}
        {isMenuOpen && (
          <div className="lg:hidden absolute top-16 left-0 w-full bg-white rounded-b-3xl border-b border-slate-200/90 shadow-[0_24px_48px_-12px_rgba(15,23,42,0.18)] z-50 max-h-[calc(100dvh-76px)] overflow-y-auto thin-scrollbar animate-in slide-in-from-top-2 duration-200">
            <div className="px-3.5 py-3.5 sm:p-4 space-y-3">
              {/* Quick Explore Grid (2x2) */}
              <div className="space-y-1.5">
                <p className="px-1 text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                  {isExpert ? "Workspace" : "Explore"}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {(isExpert
                    ? [
                        { name: "Dashboard", href: "/dashboard", icon: Compass, color: "text-[#0755E8] bg-blue-50 border-blue-100" },
                        { name: "Sessions", href: "/dashboard/sessions", icon: Calendar, color: "text-emerald-600 bg-emerald-50 border-emerald-100" },
                        { name: "Availability", href: "/dashboard/availability", icon: Clock, color: "text-violet-600 bg-violet-50 border-violet-100" },
                        { name: "Payouts", href: "/dashboard/withdraw", icon: Wallet, color: "text-amber-600 bg-amber-50 border-amber-100" },
                      ]
                    : [
                        { name: "Find Experts", href: "/mentors", icon: Compass, color: "text-[#0755E8] bg-blue-50 border-blue-100" },
                        { name: "Saved Experts", href: "/saved-experts", icon: Bookmark, color: "text-indigo-600 bg-indigo-50 border-indigo-100" },
                        { name: "My Sessions", href: "/my-sessions", icon: Calendar, color: "text-emerald-600 bg-emerald-50 border-emerald-100" },
                        { name: "Certificates", href: "/certificates", icon: Award, color: "text-amber-600 bg-amber-50 border-amber-100" },
                      ]
                  ).map((item) => {
                    const active = isLinkActive(item.href);
                    const IconComp = item.icon;
                    return (
                      <Link
                        key={item.name}
                        to={item.href}
                        onClick={closeAllDropdowns}
                        className={`flex items-center gap-2 px-2.5 py-2.5 rounded-xl border transition-all active:scale-[0.98] min-w-0 ${
                          active
                            ? "bg-[#EAF2FF]/80 border-[#93B8FF] text-[#0755E8] shadow-2xs"
                            : "bg-slate-50/70 hover:bg-white border-slate-200/80 text-slate-800 hover:border-slate-300"
                        }`}
                      >
                        <span className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 ${item.color}`}>
                          <IconComp size={14} />
                        </span>
                        <span className="text-[11.5px] sm:text-xs font-bold leading-tight whitespace-nowrap truncate">{item.name}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>

              {/* Account & Support Grouped List */}
              <div className="space-y-1.5">
                <p className="px-1 text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                  Account & Support
                </p>
                <div className="bg-slate-50/60 border border-slate-200/80 rounded-2xl divide-y divide-slate-200/70 overflow-hidden">
                  {(isExpert
                    ? [
                        { name: "Expert Profile", href: "/dashboard/profile", icon: User },
                        { name: "Expert Settings", href: "/dashboard/settings", icon: Sparkles },
                        { name: "Help & Support", href: "/dashboard/help", icon: HelpCircle },
                      ]
                    : [
                        { name: "Candidate Wallet", href: "/wallet", icon: Wallet, badge: walletBalance !== null ? `₹${walletBalance}` : null },
                        { name: "Subscription Plans", href: "/plans", icon: CreditCard, badge: user?.isPremium ? "Active" : "Free" },
                        { name: "Profile & Settings", href: "/profile", icon: User },
                        { name: "Help & Support", href: "/help", icon: HelpCircle },
                      ]
                  ).map((item: any) => {
                    const active = isLinkActive(item.href);
                    const IconComp = item.icon;
                    return (
                      <Link
                        key={item.name}
                        to={item.href}
                        onClick={closeAllDropdowns}
                        className={`flex items-center justify-between px-3 py-2.5 transition-colors ${
                          active
                            ? "bg-[#EAF2FF]/70 text-[#0755E8]"
                            : "text-slate-700 hover:bg-white"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                            active ? "bg-white text-[#0755E8] shadow-2xs" : "bg-white border border-slate-200/80 text-slate-500"
                          }`}>
                            <IconComp size={14} />
                          </span>
                          <span className="text-[12.5px] sm:text-[13px] font-semibold truncate">{item.name}</span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {item.badge && (
                            <span className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold border ${
                              item.href === "/wallet"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200/80"
                                : "bg-white text-slate-600 border-slate-200"
                            }`}>
                              {item.badge}
                            </span>
                          )}
                          <ChevronRight size={14} className="text-slate-400" />
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>

              {/* Auth Controls / Plan Highlight in Mobile */}
              {user ? (
                <div className="space-y-2 pt-0.5">
                  {!isExpert && (
                    <Link
                      to="/plans"
                      onClick={closeAllDropdowns}
                      className="flex items-center justify-between gap-2 px-3 py-2.5 bg-gradient-to-r from-[#EAF2FF] to-blue-50/70 border border-[#93B8FF]/80 text-xs font-bold text-[#0755E8] rounded-xl shadow-2xs active:scale-[0.99] transition-all"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-6 h-6 rounded-lg bg-white border border-blue-200/70 flex items-center justify-center shrink-0 shadow-2xs">
                          <Crown size={13} className="fill-current text-[#0755E8]" />
                        </span>
                        <span className="truncate">{user.isPremium ? `${user.premiumPlan === 'ultimate-419' ? 'Ultimate' : 'Pro'} Member` : 'Upgrade to Pro'}</span>
                      </div>
                      <span className="shrink-0 whitespace-nowrap text-[10.5px] bg-[#0755E8] text-white px-2.5 py-1 rounded-full font-bold shadow-2xs">
                        {user.isPremium ? `${user.freeInterviewsCount || 0} left` : 'View Plans'}
                      </span>
                    </Link>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      closeAllDropdowns();
                      logout();
                      navigate("/signin", { replace: true });
                    }}
                    className="flex w-full items-center justify-center gap-2 h-10 bg-rose-50/80 hover:bg-rose-100/80 border border-rose-200/70 text-xs font-bold text-rose-600 rounded-xl transition-colors cursor-pointer active:scale-[0.99]"
                  >
                    <LogOut size={15} />
                    <span>Sign out</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <Link
                    to="/signin"
                    onClick={closeAllDropdowns}
                    className="h-10 border border-[#0755E8] text-[#0755E8] rounded-xl text-xs font-bold flex items-center justify-center hover:bg-[#EAF2FF] transition-colors"
                  >
                    Log in
                  </Link>
                  <Link
                    to="/signup"
                    onClick={closeAllDropdowns}
                    className="h-10 bg-[#0755E8] text-white rounded-xl text-xs font-bold flex items-center justify-center hover:bg-[#0645C7] shadow-sm shadow-blue-500/20 transition-colors"
                  >
                    Register
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </nav>

      {/* Backdrop overlay for mobile menu */}
      {isMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-40 lg:hidden animate-in fade-in duration-200"
          onClick={() => setIsMenuOpen(false)}
        />
      )}
    </>
  );
}