import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import axios from '../lib/axios';
import { Bell, Clock, CheckCheck, Calendar, Award, ArrowRight, Wallet } from "lucide-react";
import { toast } from "sonner";

interface Notification {
    _id: string;
    type: string;
    title: string;
    message: string;
    isRead: boolean;
    createdAt: string;
    metadata?: {
        link?: string;
        sessionId?: string;
    };
}

const Notifications = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const isExpert = user?.userType?.toLowerCase() === "expert";
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeFilter, setActiveFilter] = useState<'all' | 'unread'>('all');

    useEffect(() => {
        window.dispatchEvent(new CustomEvent("page-loading-state", { detail: { loading: loading } }));
    }, [loading]);

    const fetchNotifications = async () => {
        try {
            // Fetch ALL notifications (no unreadOnly filter)
            const { data } = await axios.get('/api/notifications');
            setNotifications(data.notifications || []);
        } catch (error) {
            console.error("Failed to fetch notifications", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (user) {
            fetchNotifications();
        } else {
            setLoading(false);
        }
    }, [user]);

    const markAsRead = async (id: string) => {
        try {
            await axios.put('/api/notifications/read', { notificationIds: [id] });
            setNotifications(prev => prev.map(n => n._id === id ? { ...n, isRead: true } : n));
        } catch (error) {
            console.error("Failed to mark read", error);
            toast.error("Failed to update notification");
        }
    };

    const handleNotificationClick = (notification: Notification) => {
        if (!notification.isRead) {
            markAsRead(notification._id);
        }
        if (notification.metadata?.link) {
            const link = notification.metadata.link;
            if (link.startsWith("http://") || link.startsWith("https://")) {
                window.location.href = link;
            } else {
                navigate(link);
            }
        } else if (
            isExpert &&
            (notification.title?.toLowerCase().includes("payout") ||
                notification.message?.toLowerCase().includes("credited"))
        ) {
            navigate("/dashboard/withdraw");
        } else if (isExpert && notification.metadata?.sessionId) {
            navigate(`/dashboard/sessions?sessionId=${notification.metadata.sessionId}&action=feedback`);
        } else if (
            notification.title?.toLowerCase().includes("session") ||
            notification.title?.toLowerCase().includes("meeting") ||
            notification.title?.toLowerCase().includes("booking") ||
            notification.message?.toLowerCase().includes("session")
        ) {
            navigate(isExpert ? "/dashboard/sessions" : "/my-sessions");
        }
    };

    const markAllRead = async () => {
        try {
            await axios.put('/api/notifications/read', { notificationIds: 'all' });
            setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
            toast.success("All notifications marked as read");
        } catch (error) {
            console.error("Failed to mark all read", error);
            toast.error("Failed to mark all read");
        }
    };

    if (loading) {
        return (
            <div className="sidebar-main-card relative w-full rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-6 md:p-8 overflow-hidden pb-12 font-sans text-left shadow-[0_1px_3px_rgba(0,0,0,0.03)] animate-in fade-in duration-150">
                <div className="w-full relative z-10 space-y-6">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                        <div className="space-y-1.5">
                            <div className="h-6 w-40 rounded-lg bg-slate-200 animate-pulse" />
                            <div className="h-3.5 w-60 rounded bg-slate-100 animate-pulse" />
                        </div>
                    </div>
                    <div className="space-y-3">
                        {[1, 2, 3, 4].map(i => (
                            <div key={i} className="h-20 bg-slate-50/70 rounded-2xl border border-slate-100 animate-pulse p-4 flex items-center gap-3">
                                <div className="w-9 h-9 rounded-xl bg-slate-200 animate-pulse shrink-0" />
                                <div className="space-y-1.5 w-full">
                                    <div className="h-4 w-48 bg-slate-200 rounded animate-pulse" />
                                    <div className="h-3 w-72 bg-slate-100 rounded animate-pulse" />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        );
    }

    const unreadCount = notifications.filter(n => !n.isRead).length;
    const filteredNotifications = activeFilter === 'unread'
        ? notifications.filter(n => !n.isRead)
        : notifications;

    const getCardIcon = (notification: Notification) => {
        const lower = (notification.title || '').toLowerCase();
        if (lower.includes('payout') || lower.includes('wallet') || lower.includes('credited')) {
            return <Wallet className="w-4 h-4 sm:w-4.5 sm:h-4.5" />;
        }
        if (lower.includes('meeting') || lower.includes('session') || lower.includes('booking')) {
            return <Calendar className="w-4 h-4 sm:w-4.5 sm:h-4.5" />;
        }
        if (lower.includes('feedback') || lower.includes('review') || lower.includes('certificate')) {
            return <Award className="w-4 h-4 sm:w-4.5 sm:h-4.5" />;
        }
        return <Bell className="w-4 h-4 sm:w-4.5 sm:h-4.5" />;
    };

    return (
        <div className="w-full space-y-3.5 sm:space-y-5 font-sans text-left pb-4 sm:pb-6">
            {/* Executive Notifications Header Card */}
            <div className="relative overflow-hidden bg-gradient-to-br from-white via-[#F8FAFF] to-[#EAF2FF]/80 rounded-2xl border border-blue-200/70 p-3.5 sm:p-5.5 shadow-[0_4px_20px_-6px_rgba(7,85,232,0.12)] animate-saved-card">
                <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#0755E8]/40 to-transparent pointer-events-none" />
                <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
                    <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
                        <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br from-[#0755E8] to-[#032C82] text-white flex items-center justify-center shadow-[0_4px_12px_rgba(7,85,232,0.28)] shrink-0">
                            <Bell className="w-4.5 h-4.5 sm:w-5 sm:h-5 text-white" />
                        </div>
                        <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                                <h1 className="font-display text-[17px] sm:text-xl font-bold text-slate-900 tracking-tight leading-tight m-0">
                                    Notifications
                                </h1>
                                {unreadCount > 0 && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#EAF2FF] border border-blue-200 text-[#0755E8] font-bold text-[10.5px] sm:text-[11px] whitespace-nowrap">
                                        <span className="w-1.5 h-1.5 rounded-full bg-[#0755E8] animate-pulse shrink-0" />
                                        {unreadCount} New
                                    </span>
                                )}
                            </div>
                            <p className="text-[11.5px] sm:text-[13px] font-medium text-slate-500 mt-0.5 leading-snug">
                                {isExpert
                                    ? 'Stay updated with candidate bookings, payouts & mentor alerts'
                                    : 'Stay updated with your sessions & expert feedback'}
                            </p>
                        </div>
                    </div>

                    {unreadCount > 0 && (
                        <button
                            type="button"
                            onClick={markAllRead}
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-blue-50 text-[#0755E8] border border-blue-200/90 text-xs font-bold shadow-2xs transition-all cursor-pointer active:scale-95 whitespace-nowrap shrink-0"
                        >
                            <CheckCheck className="w-3.5 h-3.5 shrink-0" />
                            <span>Mark all read</span>
                        </button>
                    )}
                </div>
            </div>

            {/* Filter Pills */}
            {notifications.length > 0 && (
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => setActiveFilter('all')}
                        className={`inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer active:scale-95 whitespace-nowrap ${
                            activeFilter === 'all'
                                ? 'bg-gradient-to-r from-[#0755E8] to-[#0A47B8] text-white shadow-[0_3px_10px_rgba(7,85,232,0.25)]'
                                : 'bg-white border border-slate-300 text-slate-700 hover:border-blue-300 hover:text-[#0755E8]'
                        }`}
                    >
                        <span>All</span>
                        <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold tabular-nums ${
                            activeFilter === 'all' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                        }`}>
                            {notifications.length}
                        </span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveFilter('unread')}
                        className={`inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer active:scale-95 whitespace-nowrap ${
                            activeFilter === 'unread'
                                ? 'bg-gradient-to-r from-[#0755E8] to-[#0A47B8] text-white shadow-[0_3px_10px_rgba(7,85,232,0.25)]'
                                : 'bg-white border border-slate-300 text-slate-700 hover:border-blue-300 hover:text-[#0755E8]'
                        }`}
                    >
                        <span>Unread</span>
                        <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold tabular-nums ${
                            activeFilter === 'unread' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                        }`}>
                            {unreadCount}
                        </span>
                    </button>
                </div>
            )}

            {/* Notifications List */}
            {filteredNotifications.length === 0 ? (
                <div className="text-center py-12 sm:py-16 bg-white border border-slate-200/90 rounded-2xl p-6 shadow-2xs">
                    <div className="w-12 h-12 bg-[#EAF2FF] text-[#0755E8] rounded-2xl border border-blue-200/80 flex items-center justify-center mx-auto mb-3 shadow-2xs">
                        <Bell className="w-5.5 h-5.5" />
                    </div>
                    <h3 className="font-display text-sm sm:text-base font-bold text-slate-900">
                        {activeFilter === 'unread' ? 'No unread notifications' : 'All caught up!'}
                    </h3>
                    <p className="text-xs font-medium text-slate-500 mt-1 max-w-xs mx-auto">
                        {activeFilter === 'unread'
                            ? 'You have read all recent updates.'
                            : isExpert
                                ? 'Booking alerts, payouts, and mentor updates will appear here.'
                                : 'Session alerts, reminders, and expert feedback will appear here.'}
                    </p>
                </div>
            ) : (
                <div className="space-y-3">
                    {filteredNotifications.map((notification, idx) => (
                        <article
                            key={notification._id}
                            style={{ animationDelay: `${Math.min(idx, 8) * 50}ms` }}
                            onClick={() => handleNotificationClick(notification)}
                            className={`relative overflow-hidden group p-3.5 sm:p-5 rounded-2xl border transition-all duration-200 cursor-pointer active:scale-[0.99] animate-saved-card ${
                                notification.isRead
                                    ? 'bg-white border-slate-200/90 hover:border-slate-300 shadow-2xs'
                                    : 'bg-gradient-to-br from-[#F4F8FF] via-white to-white border-blue-200/90 hover:border-[#0755E8]/50 shadow-[0_3px_14px_-4px_rgba(7,85,232,0.14)]'
                            }`}
                        >
                            {/* Clean Left Unread Vertical Accent */}
                            {!notification.isRead && (
                                <div className="absolute left-0 top-3 bottom-3 w-1 rounded-r-full bg-gradient-to-b from-[#0755E8] to-blue-400" />
                            )}

                            <div className="flex items-start gap-3 sm:gap-3.5">
                                <div
                                    className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 border shadow-2xs ${
                                        notification.isRead
                                            ? 'bg-slate-50 border-slate-200/80 text-slate-400'
                                            : 'bg-[#EAF2FF] border-blue-200/80 text-[#0755E8]'
                                    }`}
                                >
                                    {getCardIcon(notification)}
                                </div>

                                <div className="flex-1 min-w-0">
                                    {/* Top Row: Clean Full-Width Title + Unread Dot / Desktop Timestamp */}
                                    <div className="flex items-start justify-between gap-2">
                                        <p className={`font-display text-[13.5px] sm:text-[15px] font-bold leading-snug min-w-0 break-words ${
                                            notification.isRead ? 'text-slate-700' : 'text-slate-900'
                                        }`}>
                                            {notification.title}
                                        </p>

                                        <div className="flex items-center gap-2 shrink-0 pt-0.5">
                                            <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-slate-400 font-semibold whitespace-nowrap">
                                                <Clock className="w-3 h-3" />
                                                {new Date(notification.createdAt).toLocaleDateString('en-IN', {
                                                    timeZone: 'Asia/Kolkata',
                                                    day: 'numeric',
                                                    month: 'short',
                                                    year: 'numeric',
                                                })}
                                            </span>
                                            {!notification.isRead && (
                                                <span className="w-2 h-2 rounded-full bg-[#0755E8] ring-4 ring-[#0755E8]/15 shrink-0" />
                                            )}
                                        </div>
                                    </div>

                                    <p className="text-xs sm:text-[13px] text-slate-600 font-medium mt-1 leading-relaxed break-words">
                                        {notification.message}
                                    </p>

                                    {/* Bottom Row: Mobile Timestamp + View Details */}
                                    <div className="flex items-center justify-between sm:justify-end gap-2 pt-2.5 mt-2.5 border-t border-slate-100">
                                        <span className="inline-flex sm:hidden items-center gap-1 text-[11px] text-slate-400 font-semibold whitespace-nowrap">
                                            <Clock className="w-3 h-3 shrink-0" />
                                            {new Date(notification.createdAt).toLocaleDateString('en-IN', {
                                                timeZone: 'Asia/Kolkata',
                                                day: 'numeric',
                                                month: 'short',
                                                year: 'numeric',
                                            })}
                                        </span>

                                        {(notification.metadata?.link ||
                                            notification.title?.toLowerCase().includes("session") ||
                                            notification.title?.toLowerCase().includes("meeting") ||
                                            notification.title?.toLowerCase().includes("booking") ||
                                            (isExpert && notification.title?.toLowerCase().includes("payout"))) && (
                                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EAF2FF] group-hover:bg-[#0755E8] text-[#0755E8] group-hover:text-white text-[11px] font-bold transition-colors whitespace-nowrap shrink-0">
                                                <span>View Details</span>
                                                <ArrowRight className="w-3 h-3" />
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </article>
                    ))}
                </div>
            )}
        </div>
    );
};

export default Notifications;
