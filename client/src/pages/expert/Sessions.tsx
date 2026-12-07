// src/pages/expert/Sessions.tsx - Verified build for Vercel deployment

import { useEffect, useState, useMemo, useCallback, useRef } from 'react';

import { useNavigate, useSearchParams, useParams } from 'react-router-dom';

import CardFloatingWave from '../../components/CardFloatingWave';

import {

    Video,

    Clock,

    AlertCircle,

    AlertTriangle,

    Search,

    ChevronLeft,

    ChevronRight,

    X,

    Star,

    Timer as TimerIcon,

    Loader2,

    LayoutDashboard,

    User as UserIcon,

    RefreshCw,

    Copy,

    Check,

    Calendar as CalendarIcon,

    CheckCircle2,

    Briefcase,

    GraduationCap,

    MapPin,

    Mail,

    Phone,

    Award,

    Download,

    ExternalLink,

    FileText,

    CalendarDays,

    Lock,

    Sparkles,

    CalendarCheck,

    SlidersHorizontal,

    ArrowUpRight,

    Wallet,

    PhoneOff,

    UserX

} from 'lucide-react';

import {

    format,

    isToday,

    isTomorrow,

    isYesterday,

    isSameDay,

    startOfWeek,

    endOfWeek,

    addDays,

    subDays,

    differenceInMinutes

} from 'date-fns';

import { useAuth } from "../../context/AuthContext";

import { useDataSync } from "../../context/SocketContext";

import axios from '../../lib/axios';

import { API_BASE_URL } from '../../config';

import { toast } from "sonner";

import { formatScoreDisplay, formatDisplayName } from '../../lib/utils';

import { PrimaryButton, SecondaryButton } from '../ExpertDashboard';

import ExpertPageSkeleton from "../../components/ExpertPageSkeleton";



interface CandidateDetails {

    email: string;

    phone?: string;

    location?: string;

    education: any[];

    experience: any[];

    skills: string[];

    profileImage?: string;

    resumeUrl?: string | null;

    resumeName?: string;

    resumeData?: any;

}



interface Session {

    _id: string;

    sessionId: string;

    startTime: string;

    endTime: string;

    status: string;

    topics: string[];

    candidateName: string;

    candidateId: string;

    expertId: string;

    meetingLink?: string;

    price?: number;

    payoutCredited?: boolean;

    payoutCreditedAt?: string | null;

    payoutAmount?: number;

    candidateDetails?: CandidateDetails;

    expertReview?: any;

    actualEndTime?: string | null;

    earlyEnded?: boolean;

    candidateJoinedAt?: string | null;

    attendanceStatus?: string;

}



type StatusFilterType = 'upcoming' | 'all' | 'completed' | 'cancelled';

type DateQuickFilterType = 'all' | 'today' | 'tomorrow' | 'this_week' | 'next_week';



export default function Sessions() {

    const navigate = useNavigate();

    const { user, isLoading: isAuthLoading } = useAuth();

    const [allSessions, setAllSessions] = useState<Session[]>([]);

    const [loading, setLoading] = useState(false);

    const [loadingSessions, setLoadingSessions] = useState(true);
    const [initialMountLoading, setInitialMountLoading] = useState(true);

    useEffect(() => {
        const timer = setTimeout(() => {
            setInitialMountLoading(false);
        }, 800);
        return () => clearTimeout(timer);
    }, []);

    const [currentTime, setCurrentTime] = useState(new Date());



    // --- FILTERS STATE ---

    const [statusFilter, setStatusFilter] = useState<StatusFilterType>('upcoming');

    const [dateQuickFilter, setDateQuickFilter] = useState<DateQuickFilterType>('all');

    const [customDateFilter, setCustomDateFilter] = useState<string>('');

    const [searchTerm, setSearchTerm] = useState("");



    // --- PAGINATION STATE ---

    const [currentPage, setCurrentPage] = useState(1);

    const [backendTotalPages, setBackendTotalPages] = useState(1);

    const [backendTotalItems, setBackendTotalItems] = useState(0);

    const pageSize = 10; // 10 date groups per page

    const abortControllerRef = useRef<AbortController | null>(null);

    const [searchParams] = useSearchParams();

    const params = useParams<{ sessionId?: string }>();

    const hasHandledActionRef = useRef<string | null>(null);



    // Reset pagination to page 1 whenever any filter changes

    useEffect(() => {

        setCurrentPage(1);

    }, [statusFilter, dateQuickFilter, customDateFilter, searchTerm]);



    // Auto-open modal when navigated with sessionId and/or action (e.g. from Dashboard Dossier or Scorecard)

    useEffect(() => {

        const action = searchParams.get('action');

        const sid = searchParams.get('sessionId') || params.sessionId;

        const actionKey = `${sid}-${action || 'view'}`;

        if (sid && allSessions.length > 0 && hasHandledActionRef.current !== actionKey) {

            const target = allSessions.find(s => s.sessionId === sid || s._id === sid);

            if (target) {

                hasHandledActionRef.current = actionKey;

                if (action === 'dossier' || action === 'profile' || action === 'candidate') {

                    setSelectedCandidateProfile(target);

                } else if (action === 'feedback' || action === 'scorecard' || action === 'review') {

                    if (isSessionEnded(target)) {

                        openReviewModal(target);

                    } else {

                        setSelectedSessionModal(target);

                    }

                } else {

                    setSelectedSessionModal(target);

                }

            }

        }

    }, [allSessions, searchParams, params.sessionId]);



    // --- ACTIVE & MODAL STATE ---

    const [selectedSessionModal, setSelectedSessionModal] = useState<Session | null>(null);

    const [selectedCandidateProfile, setSelectedCandidateProfile] = useState<Session | null>(null);

    const [reviewSession, setReviewSession] = useState<Session | null>(null);

    const handleCloseCandidateProfile = () => {
        setSelectedCandidateProfile(null);
        if (searchParams.get('sessionId') || searchParams.get('action') || params.sessionId) {
            navigate('/dashboard/sessions', { replace: true });
        }
    };

    const handleCloseSessionModal = () => {
        setSelectedSessionModal(null);
        if (searchParams.get('sessionId') || searchParams.get('action') || params.sessionId) {
            navigate('/dashboard/sessions', { replace: true });
        }
    };

    const handleCloseReviewModal = () => {
        setReviewSession(null);
        if (searchParams.get('sessionId') || searchParams.get('action') || params.sessionId) {
            navigate('/dashboard/sessions', { replace: true });
        }
    };

    const [noShowModalSession, setNoShowModalSession] = useState<Session | null>(null);

    const [noShowReason, setNoShowReason] = useState('');

    const [submittingNoShow, setSubmittingNoShow] = useState(false);

    const [endSessionModalSession, setEndSessionModalSession] = useState<Session | null>(null);

    const [endingSession, setEndingSession] = useState(false);

    const [submittingReview, setSubmittingReview] = useState(false);

    const [copiedSessionId, setCopiedSessionId] = useState(false);

    // Google Meet Modal state & handlers
    const [meetModalSession, setMeetModalSession] = useState<Session | null>(null);
    const [meetLinkInput, setMeetLinkInput] = useState<string>('');
    const [saveAsDefaultMeet, setSaveAsDefaultMeet] = useState<boolean>(true);
    const [isSavingMeetLink, setIsSavingMeetLink] = useState<boolean>(false);

    const isValidGoogleMeetUrl = useCallback((url: string) => {
        return /^https?:\/\/meet\.google\.com\/[a-z0-9-]+/i.test((url || '').trim());
    }, []);

    const openMeetModal = useCallback((session: Session) => {
        setMeetModalSession(session);
        setMeetLinkInput(session.meetingLink || '');
        setSaveAsDefaultMeet(true);
    }, []);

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
                        // Non-blocking
                    }
                }
                setAllSessions(prev => prev.map(s => (s.sessionId === sId || s._id === sId) ? { ...s, meetingLink: raw } : s));
                setMeetModalSession(null);
                setMeetLinkInput('');
            }
        } catch (err: any) {
            toast.error(err.response?.data?.message || "Failed to update Google Meet link");
        } finally {
            setIsSavingMeetLink(false);
        }
    };



    // Review Form State

    const [reviewForm, setReviewForm] = useState({

        overallRating: 5,

        technicalRating: 5,

        communicationRating: 5,

        problemSolvingRating: 5,

        designRating: 5,

        behavioralRating: 5,

        hiringDecision: 'Hire' as 'Strong Hire' | 'Hire' | 'Lean Hire' | 'No Hire',

        feedback: "",

        strengths: "",

        weaknesses: "",

        suggestions: ""

    });



    const currentUserId = user?.id || user?.userId || user?._id || "";



    // Expert's configured timezone (defaults to Asia/Kolkata)

    const expertTimezone = useMemo(() => {

        return (user as any)?.personalInfo?.timezone || (user as any)?.timezone || 'Asia/Kolkata';

    }, [user]);



    // Formatters bound to expert's configured timezone

    const getDateKeyInTz = useCallback((date: Date | string): string => {

        const d = typeof date === 'string' ? new Date(date) : date;

        try {

            return new Intl.DateTimeFormat('en-CA', {

                timeZone: expertTimezone,

                year: 'numeric',

                month: '2-digit',

                day: '2-digit'

            }).format(d);

        } catch {

            return format(d, 'yyyy-MM-dd');

        }

    }, [expertTimezone]);



    const formatTimeInTz = useCallback((date: Date | string): string => {

        const d = typeof date === 'string' ? new Date(date) : date;

        try {

            return new Intl.DateTimeFormat('en-US', {

                timeZone: expertTimezone,

                hour: '2-digit',

                minute: '2-digit',

                hour12: true

            }).format(d);

        } catch {

            return format(d, 'hh:mm a');

        }

    }, [expertTimezone]);



    const formatDateHeadingInTz = useCallback((date: Date | string): string => {

        const d = typeof date === 'string' ? new Date(date) : date;

        try {

            return new Intl.DateTimeFormat('en-US', {

                timeZone: expertTimezone,

                weekday: 'long',

                day: 'numeric',

                month: 'long',

                year: 'numeric'

            }).format(d);

        } catch {

            return format(d, 'EEEE, d MMMM yyyy');

        }

    }, [expertTimezone]);



    const todayKeyInTz = useMemo(() => getDateKeyInTz(currentTime), [getDateKeyInTz, currentTime]);

    const tomorrowKeyInTz = useMemo(() => getDateKeyInTz(addDays(currentTime, 1)), [getDateKeyInTz, currentTime]);

    const yesterdayKeyInTz = useMemo(() => getDateKeyInTz(subDays(currentTime, 1)), [getDateKeyInTz, currentTime]);



    // Timer Effect

    useEffect(() => {

        const timer = setInterval(() => setCurrentTime(new Date()), 1000);

        return () => clearInterval(timer);

    }, []);



    // Fetch Sessions Logic

    const fetchSessions = async (showLoading = true) => {

        // Abort any ongoing request to avoid race conditions

        if (abortControllerRef.current) {

            abortControllerRef.current.abort();

        }

        const controller = new AbortController();

        abortControllerRef.current = controller;

        const signal = controller.signal;



        if (isAuthLoading) return;

        if (!currentUserId) {

            if (showLoading) setLoadingSessions(false);

            return;

        }

        if (showLoading) setLoadingSessions(true);

        try {

            // Build query parameters based on filters and pagination

            const params = new URLSearchParams();

            params.append('page', String(currentPage));

            params.append('limit', String(pageSize));

            if (statusFilter && statusFilter !== 'all') params.append('status', statusFilter);

            if (dateQuickFilter && dateQuickFilter !== 'all') params.append('dateFilter', dateQuickFilter);

            if (customDateFilter) params.append('customDate', customDateFilter);

            if (searchTerm) params.append('search', searchTerm);



            const res = await axios.get(`/api/sessions/user/${currentUserId}/role/expert?${params.toString()}`, { signal });

            const data = res.data;

            // Expect server to return { sessions, totalPages, totalItems } or array fallback

            const sessionList: Session[] = Array.isArray(data.sessions) ? data.sessions : (Array.isArray(data) ? data : []);

            // Update pagination metadata if provided

            if (typeof data.totalPages === 'number') setBackendTotalPages(data.totalPages);

            if (typeof data.totalItems === 'number') setBackendTotalItems(data.totalItems);



            const seen = new Set<string>();

            const uniqueSessions: Session[] = [];

            for (const item of sessionList) {

                const idKey = String(item._id || item.sessionId || '');

                if (idKey && !seen.has(idKey)) {

                    seen.add(idKey);

                    uniqueSessions.push(item);

                } else if (!idKey) {

                    uniqueSessions.push(item);

                }

            }

            const sorted = uniqueSessions.sort((a: any, b: any) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

            setAllSessions(sorted);

            setSelectedSessionModal(prev => {

                if (!prev) return null;

                const matched = sorted.find((s: Session) => (prev.sessionId && s.sessionId === prev.sessionId) || (prev._id && s._id === prev._id));

                return matched ? { ...prev, ...matched } : prev;

            });

        } catch (err: any) {

            if (axios.isCancel(err) || err?.name === 'CanceledError' || err?.name === 'AbortError') {

                console.log('Fetch sessions request cancelled');

            } else {

                console.error('Failed to fetch sessions', err);

                toast.error('Could not load sessions');

            }

        } finally {

            if (showLoading) setLoadingSessions(false);

        }

    };



    useEffect(() => {

        fetchSessions();

    }, [currentUserId, isAuthLoading]);



    // Real-time synchronization across logins & booking notifications

    useDataSync(['SESSION_CREATED', 'SESSION_UPDATED', 'RECONNECTED'], (payload: any) => {

        console.log('[ExpertSessions] Real-time session sync event received');

        fetchSessions(false);

        if (payload?.type === 'SESSION_CREATED') {
            const sess = payload?.data;
            const hasMeet = sess?.meetingLink && isValidGoogleMeetUrl(sess.meetingLink);
            toast.info("New Interview Booking! 🎯", {
                description: hasMeet
                    ? `New mock interview booking received for ${sess?.startTime ? new Date(sess.startTime).toLocaleDateString() : 'upcoming schedule'}.`
                    : `New booking received! Action required: Please attach your Google Meet link so the candidate can join.`,
                duration: 9000,
                action: !hasMeet && sess ? {
                    label: "Add Meet Link",
                    onClick: () => openMeetModal(sess)
                } : undefined
            });
        }

    });



    // Helper: is session marked as no-show?

    const isSessionNoShow = (session: Session | null | undefined): boolean => {

        if (!session) return false;

        const st = (session.status || '').toLowerCase();

        return st === 'no-show' || st === 'candidate_no_show' || st === 'no_show';

    };



    const noShowGraceMinutes = 15;



    const canMarkNoShow = (session: Session | null | undefined): boolean => {

        if (!session) return false;

        const st = (session.status || '').toLowerCase();

        if (st !== 'confirmed' && st !== 'upcoming') return false;

        if ((session as any).candidateJoinedAt || (session as any).attendanceStatus === 'attended') return false;

        const startTime = new Date(session.startTime).getTime();

        const endTime = new Date(session.endTime).getTime();

        const graceEnd = startTime + noShowGraceMinutes * 60 * 1000;

        return currentTime.getTime() >= graceEnd && currentTime.getTime() < endTime;

    };



    const handleConfirmNoShow = async () => {

        if (!noShowModalSession) return;

        setSubmittingNoShow(true);

        try {

            const res = await axios.post(`/api/sessions/${noShowModalSession.sessionId}/no-show`, {

                reason: noShowReason.trim() || undefined

            });

            if (res.data?.success) {

                toast.success("Candidate marked as absent.");

                const updated = res.data.data;

                setAllSessions(prev => prev.map(s => (s.sessionId === updated.sessionId ? { ...s, ...updated } : s)));

                if (selectedSessionModal?.sessionId === updated.sessionId) {

                    setSelectedSessionModal(prev => prev ? { ...prev, ...updated } : prev);

                }

                setNoShowModalSession(null);

                setNoShowReason('');

            } else {

                toast.error(res.data?.message || "Failed to mark no-show");

            }

        } catch (err: any) {

            console.error("Mark no-show error:", err);

            toast.error(err.response?.data?.message || "Could not mark candidate as no-show");

        } finally {

            setSubmittingNoShow(false);

        }

    };



    const handleConfirmEndSession = async () => {

        if (!endSessionModalSession) return;

        setEndingSession(true);

        try {

            const res = await axios.post(`/api/sessions/${endSessionModalSession.sessionId}/end`);

            if (res.data?.success) {

                toast.success("Interview ended successfully. You can now write your candidate evaluation.");

                const updated = res.data.data;

                setAllSessions(prev => prev.map(s => (s.sessionId === updated.sessionId ? { ...s, ...updated } : s)));

                if (selectedSessionModal?.sessionId === updated.sessionId) {

                    setSelectedSessionModal(prev => prev ? { ...prev, ...updated } : prev);

                }

                const targetSession = { ...endSessionModalSession, ...updated };

                setEndSessionModalSession(null);

                // Immediately open the review modal so the expert can proceed with evaluation

                openReviewModal(targetSession);

            } else {

                toast.error(res.data?.message || "Failed to end session");

            }

        } catch (err: any) {

            console.error("End session error:", err);

            toast.error(err.response?.data?.message || "Could not end session");

        } finally {

            setEndingSession(false);

        }

    };



    // Helper: is session active right now? (terminal states cannot be active)

    const isSessionActive = (session: Session) => {

        if (!session) return false;

        const status = session.status?.toLowerCase();

        if (status === 'completed' || status === 'cancelled' || status === 'no-show' || status === 'candidate_no_show' || status === 'no_show') {

            return false;

        }

        const start = new Date(session.startTime);

        const end = new Date(session.endTime);

        return currentTime >= start && currentTime < end;

    };



    // Helper: is session ended?

    const isSessionEnded = (session: Session) => {

        if (!session) return false;

        const status = session.status?.toLowerCase();

        if (status === 'cancelled') return false;

        if (status === 'completed') return true;

        if (Boolean((session as any).expertReview || (session as any).review?.reviewerRole === 'expert')) return true;

        return currentTime >= new Date(session.endTime);

    };



    const isSessionReviewed = (session: Session | null | undefined): boolean => {

        if (!session) return false;

        return Boolean(

            (session as any).expertReview ||

            (session as any).review?.reviewerRole === 'expert' ||

            (session.status?.toLowerCase() === 'completed' && session.payoutCredited)

        );

    };



    const getSessionPayoutAmount = (session: Session | null | undefined): number => {
        if (!session) return 0;
        const directPayout = Number(session.payoutAmount || 0);
        if (directPayout > 0) return Math.round(directPayout * 100) / 100;
        const price = Number(session.price || 0);
        if (price > 0) {
            const totalPaise = Math.round(price * 100);
            return Math.min(totalPaise, Math.round(totalPaise * 0.80)) / 100;
        }
        return 0;
    };

    // --- REAL METRICS COUNTS ---
    const upcomingSessionsCount = useMemo(() => {

        return allSessions.filter(s => {

            const status = s.status?.toLowerCase();

            return status !== 'cancelled' && status !== 'completed' && currentTime < new Date(s.endTime);

        }).length;

    }, [allSessions, currentTime]);

    const upcomingMissingMeetSessions = useMemo(() => {
        return allSessions.filter(s => {
            const status = s.status?.toLowerCase();
            const isNotEnded = status !== 'cancelled' && status !== 'completed' && currentTime < new Date(s.endTime);
            const hasMeet = s.meetingLink && isValidGoogleMeetUrl(s.meetingLink);
            return isNotEnded && !hasMeet;
        });
    }, [allSessions, currentTime, isValidGoogleMeetUrl]);



    const completedSessionsCount = useMemo(() => {

        return allSessions.filter(s => s.status?.toLowerCase() === 'completed').length;

    }, [allSessions]);



    const todaySessionsCount = useMemo(() => {

        return allSessions.filter(s => getDateKeyInTz(s.startTime) === todayKeyInTz && s.status?.toLowerCase() !== 'cancelled').length;

    }, [allSessions]);



    const liveSessionsCount = useMemo(() => {

        return allSessions.filter(s => isSessionActive(s)).length;

    }, [allSessions, currentTime]);



    // --- FILTERED SESSIONS LIST ---

    const filteredSessions = useMemo(() => {

        return allSessions.filter(session => {

            const status = session.status?.toLowerCase() || '';

            const sessionStart = new Date(session.startTime);

            const sessionEnd = new Date(session.endTime);



            // 1. Status Filter

            if (statusFilter === 'upcoming') {

                if (status === 'cancelled' || status === 'completed' || currentTime >= sessionEnd) {

                    return false;

                }

            } else if (statusFilter === 'completed') {

                if (status !== 'completed' && !isSessionEnded(session)) return false;

            } else if (statusFilter === 'cancelled') {

                if (status !== 'cancelled') return false;

            }



            // 2. Search Term

            if (searchTerm.trim()) {

                const term = searchTerm.toLowerCase().trim();

                const matches =

                    session.candidateName?.toLowerCase().includes(term) ||

                    session.topics?.some(t => t.toLowerCase().includes(term)) ||

                    session.sessionId?.toLowerCase().includes(term) ||

                    session.candidateDetails?.email?.toLowerCase().includes(term);

                if (!matches) return false;

            }



            // 3. Custom Date Filter (if set)

            if (customDateFilter) {

                const dateKey = getDateKeyInTz(sessionStart);

                if (dateKey !== customDateFilter) return false;

            }



            // 4. Date Quick Filter

            if (dateQuickFilter === 'today') {

                if (getDateKeyInTz(sessionStart) !== todayKeyInTz) return false;

            } else if (dateQuickFilter === 'tomorrow') {

                if (getDateKeyInTz(sessionStart) !== tomorrowKeyInTz) return false;

            } else if (dateQuickFilter === 'this_week') {

                const now = new Date();

                const weekStart = startOfWeek(now, { weekStartsOn: 1 });

                const weekEnd = endOfWeek(now, { weekStartsOn: 1 });

                if (sessionStart < weekStart || sessionStart > weekEnd) return false;

            } else if (dateQuickFilter === 'next_week') {

                const now = new Date();

                const nextWeekStart = addDays(startOfWeek(now, { weekStartsOn: 1 }), 7);

                const nextWeekEnd = addDays(endOfWeek(now, { weekStartsOn: 1 }), 7);

                if (sessionStart < nextWeekStart || sessionStart > nextWeekEnd) return false;

            }



            return true;

        });

    }, [allSessions, statusFilter, searchTerm, customDateFilter, dateQuickFilter, currentTime]);



    // --- DATE-BASED GROUPING ---

    // Group filtered sessions chronologically by their calendar date (yyyy-MM-dd)

    const groupedDateSessions = useMemo(() => {

        const groups: { [key: string]: { dateKey: string; date: Date; sessions: Session[] } } = {};



        // Sort filtered sessions chronologically

        const sorted = [...filteredSessions].sort((a, b) => {

            const timeA = new Date(a.startTime).getTime();

            const timeB = new Date(b.startTime).getTime();

            // For completed/cancelled, show newest first; for upcoming, show soonest first

            if (statusFilter === 'completed' || statusFilter === 'cancelled') {

                return timeB - timeA;

            }

            return timeA - timeB;

        });



        sorted.forEach(session => {

            const startDate = new Date(session.startTime);

            const key = getDateKeyInTz(startDate);

            if (!groups[key]) {

                groups[key] = {

                    dateKey: key,

                    date: startDate,

                    sessions: []

                };

            }

            groups[key].sessions.push(session);

        });



        return Object.values(groups);

    }, [filteredSessions, statusFilter, getDateKeyInTz]);



    // Total date groups pages based on grouping

    const totalPages = Math.max(1, Math.ceil(groupedDateSessions.length / pageSize));

    const paginatedDateSessions = useMemo(() => {

        const startIdx = (currentPage - 1) * pageSize;

        return groupedDateSessions.slice(startIdx, startIdx + pageSize);

    }, [groupedDateSessions, currentPage, pageSize]);



    // --- RESUME UTILITIES ---

    const getSessionResumeUrl = (session: Session, mode: 'view' | 'download' = 'view') => {

        const id = session.sessionId || session._id;

        const token = localStorage.getItem('token') || '';

        const tokenParam = token ? `&token=${encodeURIComponent(token)}` : '';

        return `${API_BASE_URL}/api/sessions/${id}/resume?mode=${mode}${tokenParam}`;

    };



    const handleViewResume = (session: Session) => {

        const resumeUrl = getSessionResumeUrl(session, 'view');

        window.open(resumeUrl, '_blank', 'noopener,noreferrer');

    };



    const handleDownloadResume = async (session: Session) => {

        const candidate = session.candidateDetails;

        const candidateName = session.candidateName || 'Candidate';

        const fileName = candidate?.resumeName || `${candidateName.replace(/\s+/g, '_')}_Resume.pdf`;

        const resumeUrl = getSessionResumeUrl(session, 'download');



        try {

            toast.loading(`Preparing ${fileName}...`, { id: 'download-resume' });

            const token = localStorage.getItem('token');

            const res = await fetch(resumeUrl, {

                headers: token ? { Authorization: `Bearer ${token}` } : {}

            });

            if (!res.ok) throw new Error(`HTTP ${res.status}`);



            const contentType = res.headers.get('content-type') || '';

            if (contentType.includes('text/html')) {

                window.open(getSessionResumeUrl(session, 'view'), '_blank', 'noopener,noreferrer');

                toast.info("Opened printable resume. Click 'Print / Save as PDF' to save.", { id: 'download-resume' });

                return;

            }



            const blob = await res.blob();

            const blobUrl = URL.createObjectURL(blob);

            const a = document.createElement('a');

            a.href = blobUrl;

            a.download = fileName;

            document.body.appendChild(a);

            a.click();

            document.body.removeChild(a);

            URL.revokeObjectURL(blobUrl);

            toast.success(`Downloaded ${fileName}`, { id: 'download-resume' });

        } catch (err) {

            console.error("Direct download failed, falling back to direct browser navigation:", err);

            const a = document.createElement('a');

            a.href = resumeUrl;

            a.download = fileName;

            a.target = '_blank';

            document.body.appendChild(a);

            a.click();

            document.body.removeChild(a);

            toast.dismiss('download-resume');

        }

    };



    // --- CALENDAR INTEGRATIONS ---

    const generateGoogleCalendarUrl = (session: Session) => {

        try {

            const start = new Date(session.startTime);

            const end = new Date(session.endTime);

            const formatUTC = (d: Date) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

            const title = `Mockeefy: ${session.candidateName || 'Candidate'} Mock Interview`;

            const focus = session.topics?.length ? session.topics.join(', ') : 'Technical Mock Interview';

            const details = [

                `Mockeefy 1:1 Expert Mock Interview`,

                `Candidate: ${session.candidateName || 'Candidate'}`,

                `Track/Topics: ${focus}`,

                `Session ID: ${session.sessionId || session._id}`,

                `Mockeefy Dashboard: ${window.location.origin}/dashboard/sessions`

            ].join('\n');

            const location = 'Mockeefy Virtual Meeting Room';



            return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${formatUTC(start)}/${formatUTC(end)}&details=${encodeURIComponent(details)}&location=${encodeURIComponent(location)}`;

        } catch (e) {

            console.error("Google Calendar URL generation error:", e);

            return '#';

        }

    };



    const downloadIcsFile = (session: Session) => {

        try {

            const start = new Date(session.startTime);

            const end = new Date(session.endTime);

            const formatUTC = (d: Date) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

            const uid = `mockeefy-${session.sessionId || session._id}@mockeefy.com`;

            const now = formatUTC(new Date());

            const title = `Mockeefy: ${session.candidateName || 'Candidate'} Mock Interview`;

            const focus = session.topics?.length ? session.topics.join(', ') : 'Technical Mock Interview';

            const description = `Mockeefy 1:1 Expert Mock Interview with ${session.candidateName || 'Candidate'}\\nTrack/Topics: ${focus}\\nSession ID: ${session.sessionId || session._id}`;

            const location = 'Mockeefy Virtual Meeting Room';



            const icsContent = [

                'BEGIN:VCALENDAR',

                'VERSION:2.0',

                'PRODID:-//Mockeefy//Expert Session Calendar//EN',

                'CALSCALE:GREGORIAN',

                'METHOD:PUBLISH',

                'BEGIN:VEVENT',

                `UID:${uid}`,

                `DTSTAMP:${now}`,

                `DTSTART:${formatUTC(start)}`,

                `DTEND:${formatUTC(end)}`,

                `SUMMARY:${title}`,

                `DESCRIPTION:${description}`,

                `LOCATION:${location}`,

                'STATUS:CONFIRMED',

                'END:VEVENT',

                'END:VCALENDAR'

            ].join('\r\n');



            const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });

            const url = URL.createObjectURL(blob);

            const a = document.createElement('a');

            a.href = url;

            a.download = `Mockeefy_${(session.candidateName || 'Interview').replace(/\s+/g, '_')}_${format(start, 'yyyyMMdd')}.ics`;

            document.body.appendChild(a);

            a.click();

            document.body.removeChild(a);

            URL.revokeObjectURL(url);

            toast.success("Calendar invite (.ics) downloaded!");

        } catch (e) {

            console.error("ICS download error:", e);

            toast.error("Could not export calendar invite");

        }

    };



    const openReviewModal = (session: Session) => {

        if (!isSessionEnded(session)) {

            toast.info("Candidate evaluation unlocks after the meeting concludes.");

            return;

        }

        const rev = session.expertReview;

        setReviewForm({

            overallRating: rev?.overallRating || 5,

            technicalRating: rev?.technicalRating || 5,

            communicationRating: rev?.communicationRating || 5,

            problemSolvingRating: rev?.problemSolvingRating || 5,

            designRating: rev?.designRating || 5,

            behavioralRating: rev?.behavioralRating || 5,

            hiringDecision: rev?.hiringDecision || 'Hire',

            feedback: rev?.feedback || '',

            strengths: Array.isArray(rev?.strengths) ? rev.strengths.join(', ') : (rev?.strengths || ''),

            weaknesses: Array.isArray(rev?.weaknesses) ? rev.weaknesses.join(', ') : (rev?.weaknesses || ''),

            suggestions: rev?.suggestions || ''

        });

        setReviewSession(session);

    };



    const handleJoin = async (session: Session) => {

        const status = session.status?.toLowerCase();

        if (status === 'completed') {

            toast.error("This session has already ended and is marked completed.");

            return;

        }

        if (status === 'cancelled') {

            toast.error("This session has been cancelled.");

            return;

        }

        const start = new Date(session.startTime);

        const end = new Date(session.endTime);



        if (currentTime < start) {

            toast.error(`Session starts at ${formatTimeInTz(start)}. Access activates at scheduled start time.`);

            return;

        }

        if (currentTime >= end) {

            toast.error("This session has already ended.");

            return;

        }



        setLoading(true);

        try {

            const res = await axios.post(`/api/sessions/${session.sessionId}/join`, { userId: currentUserId });

            const data = res.data;



            if (res.status === 200 && data.permitted) {

                navigate(`/live-meeting?meetingId=${data.meetingId}`, {

                    state: {

                        role: 'expert',

                        meetingId: data.meetingId

                    }

                });

            } else {

                toast.error(data.message || "Cannot join session at this time.");

            }

        } catch (error: any) {

            console.error("Join Error:", error);

            toast.error(error.response?.data?.message || "Failed to join session.");

        } finally {

            setLoading(false);

        }

    };



    const handleSubmitReview = async () => {

        if (!reviewSession) return;

        setSubmittingReview(true);

        try {

            const computedOverall = Number((

                (reviewForm.technicalRating + reviewForm.communicationRating + reviewForm.problemSolvingRating + reviewForm.designRating + reviewForm.behavioralRating) / 5

            ).toFixed(1));



            const payload = {

                overallRating: computedOverall,

                technicalRating: reviewForm.technicalRating,

                communicationRating: reviewForm.communicationRating,

                problemSolvingRating: reviewForm.problemSolvingRating,

                designRating: reviewForm.designRating,

                behavioralRating: reviewForm.behavioralRating,

                hiringDecision: reviewForm.hiringDecision,

                recommendation: reviewForm.hiringDecision,

                feedback: reviewForm.feedback,

                suggestions: reviewForm.suggestions,

                strengths: reviewForm.strengths.split(',').map(s => s.trim()).filter(Boolean),

                weaknesses: reviewForm.weaknesses.split(',').map(s => s.trim()).filter(Boolean),

                expertId: currentUserId,

                candidateId: reviewSession.candidateId,

                reviewerRole: 'expert'

            };



            const res = await axios.post(`/api/sessions/${reviewSession.sessionId}/review`, payload);



            if (res.data.success) {

                toast.success("Interview Evaluation & Rubric submitted!");

                const walletCredit = res.data.walletCredit;

                if (walletCredit?.credited) {

                    toast.success(`₹${walletCredit.amount} credited to your wallet.`);

                }

                setReviewSession(null);
                if (searchParams.get('sessionId') || searchParams.get('action') || params.sessionId) {
                    navigate('/dashboard/sessions', { replace: true });
                }



                const targetSessionId = reviewSession.sessionId;

                const targetId = reviewSession._id;

                const serverSession = res.data.session;

                const isCredited = serverSession?.payoutCredited !== undefined

                    ? Boolean(serverSession.payoutCredited)

                    : Boolean(walletCredit?.credited || true);

                const creditedAmount = Number(

                    serverSession?.payoutAmount ??

                    walletCredit?.amount ??

                    reviewSession.payoutAmount ??

                    reviewSession.price ??

                    0

                );

                const reviewData = res.data.data || payload;



                setAllSessions(prev => prev.map(s => {

                    if ((targetSessionId && s.sessionId === targetSessionId) || (targetId && s._id === targetId)) {

                        return {

                            ...s,

                            status: 'completed',

                            payoutCredited: isCredited,

                            payoutAmount: creditedAmount,

                            payoutCreditedAt: serverSession?.payoutCreditedAt || new Date().toISOString(),

                            expertReview: reviewData

                        };

                    }

                    return s;

                }));



                setSelectedSessionModal(prev => {

                    if (!prev) return null;

                    if ((targetSessionId && prev.sessionId === targetSessionId) || (targetId && prev._id === targetId)) {

                        return {

                            ...prev,

                            status: 'completed',

                            payoutCredited: isCredited,

                            payoutAmount: creditedAmount,

                            payoutCreditedAt: serverSession?.payoutCreditedAt || new Date().toISOString(),

                            expertReview: reviewData

                        };

                    }

                    return prev;

                });



                fetchSessions(false);

            }

        } catch (error: any) {

            console.error("Review Error:", error);

            toast.error(error.response?.data?.message || "Failed to submit review");

        } finally {

            setSubmittingReview(false);

        }

    };



    const handleCopySessionId = (id: string) => {

        if (!id) return;

        navigator.clipboard.writeText(id);

        setCopiedSessionId(true);

        toast.success("Session ID copied to clipboard");

        setTimeout(() => setCopiedSessionId(false), 2000);

    };



    const getStatusBadge = (status: string) => {

        const lower = (status || '').toLowerCase();

        switch (lower) {

            case 'confirmed':

                return {

                    label: 'Confirmed',

                    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200/90'

                };

            case 'completed':

                return {

                    label: 'Completed',

                    classes: 'bg-slate-100 text-slate-700 border-slate-200/90'

                };

            case 'cancelled':

                return {

                    label: 'Cancelled',

                    classes: 'bg-rose-50 text-rose-700 border-rose-200/90'

                };

            default:

                return {

                    label: status || 'Scheduled',

                    classes: 'bg-blue-50 text-blue-700 border-blue-200/90'

                };

        }

    };



    const getCountdownLabel = (session: Session) => {

        const status = session.status?.toLowerCase();



        // 1. Cancelled status (highest terminal priority)

        if (status === 'cancelled') {

            return {

                text: 'Cancelled',

                badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',

                isLive: false

            };

        }



        // 2. Completed status (terminal priority over any time calculation)

        if (status === 'completed' || isSessionReviewed(session)) {

            const reviewed = isSessionReviewed(session);

            return {

                text: reviewed ? 'Evaluation Completed' : 'Completed • Awaiting Review',

                badgeClass: reviewed ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-purple-50 text-purple-700 border-purple-200 font-semibold',

                isLive: false

            };

        }



        const start = new Date(session.startTime);

        const end = new Date(session.endTime);



        // 4. Live / In Progress status (Only for confirmed/live sessions within window)

        if (currentTime >= start && currentTime < end) {

            const diffMs = end.getTime() - currentTime.getTime();

            const minsLeft = Math.max(1, Math.floor(diffMs / 60000));

            return {

                text: `Live Now • ${minsLeft}m left`,

                badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-300 font-bold',

                isLive: true

            };

        }



        // 5. Upcoming / Confirmed status (Before start)

        if (currentTime < start) {

            const diffMs = start.getTime() - currentTime.getTime();

            const totalMins = Math.floor(diffMs / 60000);

            const hours = Math.floor(totalMins / 60);

            const mins = totalMins % 60;



            if (totalMins < 60) {

                return {

                    text: `Starts in ${Math.max(1, totalMins)}m`,

                    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200 font-bold animate-pulse',

                    isLive: false

                };

            }

            if (hours < 24) {

                return {

                    text: `Starts in ${hours}h ${mins}m`,

                    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',

                    isLive: false

                };

            }

            const days = Math.floor(hours / 24);

            return {

                text: `In ${days} ${days === 1 ? 'day' : 'days'}`,

                badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',

                isLive: false

            };

        }



        return {

            text: 'Concluded',

            badgeClass: 'bg-slate-50 text-slate-500 border-slate-200',

            isLive: false

        };

    };



    if (isAuthLoading || loadingSessions || initialMountLoading) {

        return <ExpertPageSkeleton variant="calendar" />;

    }

    if (!user) return <div className="p-8 text-center text-slate-500 font-medium">Please log in to view sessions.</div>;



    const sessionKpiCards = [
        {
            title: 'Upcoming',
            value: upcomingSessionsCount,
            subtitle: 'Scheduled',
            active: statusFilter === 'upcoming',
            onClick: () => { setStatusFilter('upcoming'); setDateQuickFilter('all'); setCustomDateFilter(''); },
            activeCard: 'bg-blue-50/35 border-[#0755E8] shadow-md ring-2 ring-[#0755E8]/15',
            iconBg: 'bg-[#0755E8]',
            titleColor: 'text-blue-700',
            arrowClass: 'bg-blue-50 border-blue-200/80 text-[#0755E8]',
            waveColor: 'text-blue-500/70',
            icon: <CalendarCheck className="w-4 h-4 stroke-[2.2]" />,
        },
        {
            title: "Today's Agenda",
            value: todaySessionsCount,
            subtitle: 'Due today',
            active: dateQuickFilter === 'today',
            onClick: () => { setDateQuickFilter('today'); setCustomDateFilter(''); },
            activeCard: 'bg-emerald-50/35 border-emerald-500 shadow-md ring-2 ring-emerald-500/15',
            iconBg: 'bg-emerald-600',
            titleColor: 'text-emerald-700',
            arrowClass: 'bg-emerald-50 border-emerald-200/80 text-emerald-600',
            waveColor: 'text-emerald-500/70',
            icon: <Clock className="w-4 h-4 stroke-[2.2]" />,
        },
        {
            title: 'Completed',
            value: completedSessionsCount,
            subtitle: 'Finished',
            active: statusFilter === 'completed',
            onClick: () => { setStatusFilter('completed'); setDateQuickFilter('all'); setCustomDateFilter(''); },
            activeCard: 'bg-purple-50/35 border-purple-500 shadow-md ring-2 ring-purple-500/15',
            iconBg: 'bg-purple-600',
            titleColor: 'text-purple-700',
            arrowClass: 'bg-purple-50 border-purple-200/80 text-purple-600',
            waveColor: 'text-purple-500/70',
            icon: <CheckCircle2 className="w-4 h-4 stroke-[2.2]" />,
        },
        {
            title: 'All Sessions',
            value: allSessions.length,
            subtitle: 'Bookings',
            active: statusFilter === 'all' && dateQuickFilter === 'all',
            onClick: () => { setStatusFilter('all'); setDateQuickFilter('all'); setCustomDateFilter(''); },
            activeCard: 'bg-amber-50/35 border-amber-500 shadow-md ring-2 ring-amber-500/15',
            iconBg: 'bg-amber-500',
            titleColor: 'text-amber-800',
            arrowClass: 'bg-amber-50 border-amber-200/80 text-amber-600',
            waveColor: 'text-amber-500/70',
            icon: <Award className="w-4 h-4 stroke-[2.2]" />,
        },
    ];

    return (
        <div className="w-full space-y-4 sm:space-y-5 font-sans text-left animate-in fade-in duration-200">
            {/* 1. EXECUTIVE PAGE HEADER CARD */}
            <div className="relative bg-gradient-to-br from-[#EBF2FF]/70 via-white to-white border border-slate-200/90 rounded-2xl p-3.5 sm:p-5 md:p-6 shadow-xs overflow-hidden">
                <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#0755E8]/45 to-transparent pointer-events-none" />
                <header className="flex flex-col md:flex-row md:items-center justify-between gap-3.5 sm:gap-4">
                    <div className="space-y-1.5 min-w-0">
                        <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-blue-50 text-[#0755E8] flex items-center justify-center border border-blue-200/80 shadow-2xs shrink-0">
                                <CalendarDays className="w-5 h-5 stroke-[2.2]" />
                            </div>
                            <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                    <h1 className="font-display text-lg sm:text-xl md:text-2xl font-bold text-slate-900 tracking-tight leading-snug">
                                        Interview Sessions
                                    </h1>
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-blue-50 text-[#0755E8] border border-blue-200/80 whitespace-nowrap">
                                        Schedule
                                    </span>
                                    {liveSessionsCount > 0 && (
                                        <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-300 inline-flex items-center gap-1.5 animate-pulse">
                                            <span className="w-2 h-2 rounded-full bg-emerald-500" />
                                            <span>{liveSessionsCount} Live Now</span>
                                        </span>
                                    )}
                                </div>
                                <p className="hidden sm:block text-xs sm:text-[13px] text-slate-500 font-normal mt-0.5">
                                    Manage upcoming interviews, Google Meet links, payouts, and candidate scorecards.
                                </p>
                            </div>
                        </div>
                        <p className="sm:hidden text-[12px] text-slate-500 font-normal leading-relaxed">
                            Manage interviews, Meet links, payouts, and candidate scorecards.
                        </p>
                    </div>

                    <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0">
                        <button
                            onClick={() => navigate('/dashboard/availability')}
                            className="px-3.5 py-2 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-700 hover:text-[#0755E8] hover:border-blue-300 transition-all shadow-2xs text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                            <CalendarDays className="w-3.5 h-3.5 text-[#0755E8] shrink-0" />
                            <span>Set Availability</span>
                        </button>

                        <button
                            onClick={() => fetchSessions(true)}
                            disabled={loadingSessions}
                            className="px-3.5 py-2 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-700 hover:text-[#0755E8] hover:border-blue-300 transition-all shadow-2xs text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                            title="Sync with server"
                        >
                            <RefreshCw className={`w-3.5 h-3.5 text-slate-500 shrink-0 ${loadingSessions ? 'animate-spin' : ''}`} />
                            <span>Sync</span>
                        </button>
                    </div>
                </header>
            </div>

            {/* Action Required: Google Meet Link Missing Alert Banner */}
            {upcomingMissingMeetSessions.length > 0 && (
                <div className="relative overflow-hidden bg-gradient-to-r from-amber-500/10 via-amber-50 to-orange-50/60 border border-amber-300 rounded-2xl p-3.5 sm:p-5 shadow-xs">
                    <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-3.5">
                        <div className="flex items-start sm:items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-orange-500 text-white flex items-center justify-center shrink-0 shadow-sm shadow-amber-500/25">
                                <Video className="w-4.5 h-4.5 stroke-[2.2]" />
                            </div>
                            <div className="space-y-0.5 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                    <h3 className="font-display text-sm sm:text-[15px] font-bold text-amber-950">
                                        Google Meet Link Missing
                                    </h3>
                                    <span className="px-2 py-0.5 rounded-full bg-amber-200/80 border border-amber-300 text-amber-900 text-[10px] font-semibold">
                                        {upcomingMissingMeetSessions.length} {upcomingMissingMeetSessions.length === 1 ? "Session" : "Sessions"}
                                    </span>
                                </div>
                                <p className="text-xs text-amber-900/85 leading-snug">
                                    Attach a valid Google Meet link to your upcoming bookings so candidates can join cleanly.
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap shrink-0 self-start md:self-center">
                            <button
                                onClick={() => openMeetModal(upcomingMissingMeetSessions[0])}
                                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white text-xs font-semibold rounded-xl transition-all shadow-sm cursor-pointer whitespace-nowrap"
                            >
                                <Video className="w-3.5 h-3.5" />
                                <span>+ Add Meet Link</span>
                            </button>
                            <button
                                onClick={() => navigate('/dashboard/availability')}
                                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-white hover:bg-amber-100/50 text-amber-900 border border-amber-300 text-xs font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap"
                            >
                                <span>Set Default Link</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* 2. KPI SUMMARY CARDS (2x2 on mobile/tablet, 4-up on desktop) */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 w-full">
                {sessionKpiCards.map((kpi) => (
                    <div
                        key={kpi.title}
                        onClick={kpi.onClick}
                        className={`relative overflow-hidden px-3 pt-3 pb-5 sm:p-4.5 sm:pb-6 rounded-2xl border transition-all duration-200 cursor-pointer select-none group active:scale-[0.99] ${
                            kpi.active
                                ? kpi.activeCard
                                : 'bg-white border-slate-200/90 hover:border-slate-300 shadow-2xs hover:shadow-md'
                        }`}
                    >
                        <div className="flex items-center justify-between mb-2 relative z-10">
                            <div className={`w-7.5 h-7.5 sm:w-8 sm:h-8 rounded-xl ${kpi.iconBg} text-white flex items-center justify-center shadow-xs`}>
                                {kpi.icon}
                            </div>
                            <div className={`w-5 h-5 rounded-full border flex items-center justify-center group-hover:translate-x-0.5 transition-transform ${kpi.arrowClass}`}>
                                <ChevronRight className="w-3 h-3 stroke-[2.5]" />
                            </div>
                        </div>

                        <div className="relative z-10 space-y-0.5 min-w-0">
                            <span className={`text-[11px] font-bold uppercase tracking-[0.06em] block truncate ${kpi.titleColor}`}>
                                {kpi.title}
                            </span>
                            <div className="flex items-baseline gap-1.5 min-w-0">
                                <span className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                                    {kpi.value}
                                </span>
                                <span className="text-[11px] text-slate-500 font-medium truncate">
                                    {kpi.subtitle}
                                </span>
                            </div>
                        </div>

                        <CardFloatingWave colorClass={kpi.waveColor} />
                    </div>
                ))}
            </div>

            {/* 3. FILTER & SEARCH TOOLBAR */}
            <div className="relative bg-white border border-slate-200/90 rounded-2xl p-3 sm:p-4.5 space-y-3 shadow-xs overflow-hidden">
                <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#0755E8]/35 to-transparent pointer-events-none" />
                <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
                    {/* Status Tabs: 2x2 grid on < sm so all 4 tabs stay visible without scrolling offscreen */}
                    <div className="grid grid-cols-2 sm:inline-flex items-center gap-1.5">
                        {[
                            { id: 'upcoming', label: 'Upcoming', count: upcomingSessionsCount },
                            { id: 'all', label: 'All Sessions', count: allSessions.length },
                            { id: 'completed', label: 'Completed', count: completedSessionsCount },
                            { id: 'cancelled', label: 'Cancelled', count: allSessions.filter(s => s.status?.toLowerCase() === 'cancelled').length }
                        ].map(tab => {
                            const active = statusFilter === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    onClick={() => setStatusFilter(tab.id as StatusFilterType)}
                                    className={`px-2.5 sm:px-3 py-2 sm:py-1.5 rounded-xl text-[11.5px] sm:text-xs font-semibold transition-all flex items-center justify-between sm:justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                                        active
                                            ? 'bg-[#0755E8] text-white shadow-xs'
                                            : 'bg-slate-100/90 text-slate-700 hover:bg-slate-200/70 border border-slate-200/70'
                                    }`}
                                >
                                    <span className="truncate">{tab.label}</span>
                                    <span className={`text-[10px] font-bold px-1.5 py-[1px] rounded-full shrink-0 ${
                                        active ? 'bg-white/20 text-white' : 'bg-white text-slate-700 border border-slate-200'
                                    }`}>
                                        {tab.count}
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    {/* Search Input */}
                    <div className="relative lg:min-w-[240px] xl:min-w-[260px]">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Search candidate, topic, or ID..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full h-9.5 pl-9 pr-8 text-xs bg-slate-50/80 border border-slate-200 rounded-xl focus:outline-none focus:border-[#0755E8] focus:bg-white focus:ring-2 focus:ring-[#0755E8]/15 text-slate-900 placeholder:text-slate-400 transition-all"
                        />
                        {searchTerm && (
                            <button
                                onClick={() => setSearchTerm('')}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                        )}
                    </div>
                </div>

                {/* Date Filters Row */}
                <div className="pt-2.5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
                    <div className="flex flex-wrap items-center gap-1.5">
                        {[
                            { id: 'all', label: 'All Dates' },
                            { id: 'today', label: 'Today' },
                            { id: 'tomorrow', label: 'Tomorrow' },
                            { id: 'this_week', label: 'This Week' },
                            { id: 'next_week', label: 'Next Week' }
                        ].map(item => {
                            const active = dateQuickFilter === item.id && !customDateFilter;
                            return (
                                <button
                                    key={item.id}
                                    onClick={() => {
                                        setDateQuickFilter(item.id as DateQuickFilterType);
                                        setCustomDateFilter('');
                                    }}
                                    className={`px-2.5 py-1 rounded-lg text-[11.5px] sm:text-xs transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                                        active
                                            ? 'bg-[#EAF2FF] text-[#0755E8] font-semibold border border-blue-200'
                                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-medium border border-transparent'
                                    }`}
                                >
                                    {item.label}
                                </button>
                            );
                        })}
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                        <input
                            type="date"
                            value={customDateFilter}
                            onChange={(e) => {
                                setCustomDateFilter(e.target.value);
                                setDateQuickFilter('all');
                            }}
                            className="flex-1 sm:flex-none px-2.5 py-1.5 text-xs bg-slate-50/80 border border-slate-200 rounded-xl text-slate-700 font-medium focus:outline-none focus:border-[#0755E8] focus:bg-white"
                            title="Filter by exact date"
                        />
                        {(customDateFilter || dateQuickFilter !== 'all' || searchTerm) && (
                            <button
                                onClick={() => {
                                    setCustomDateFilter('');
                                    setDateQuickFilter('all');
                                    setSearchTerm('');
                                }}
                                className="px-2.5 py-1.5 text-xs text-[#0755E8] hover:bg-blue-50 rounded-lg font-semibold cursor-pointer whitespace-nowrap"
                            >
                                Reset
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* 4. DATE-BASED SESSION AGENDA STREAM */}
            <div className="space-y-4 sm:space-y-5">
                {groupedDateSessions.length === 0 ? (
                    <div className="relative bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-12 text-center space-y-3.5 shadow-xs overflow-hidden">
                        <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#0755E8]/40 to-transparent" />
                        <div className="w-12 h-12 mx-auto rounded-2xl bg-blue-50 border border-blue-200/80 text-[#0755E8] flex items-center justify-center">
                            <CalendarDays className="w-6 h-6 stroke-[2.2]" />
                        </div>
                        <div className="max-w-md mx-auto space-y-1">
                            <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                                {statusFilter === 'upcoming'
                                    ? 'No Upcoming Interviews Scheduled'
                                    : 'No Sessions Found'}
                            </h3>
                            <p className="text-xs sm:text-[13px] text-slate-500 leading-relaxed">
                                New candidate bookings matching your availability will appear here in chronological order.
                            </p>
                        </div>
                        <div className="pt-1 flex flex-wrap items-center justify-center gap-2">
                            <button
                                onClick={() => navigate('/dashboard/availability')}
                                className="px-4 py-2 rounded-xl bg-[#0755E8] hover:bg-[#0645C7] text-white font-semibold text-xs shadow-xs transition-all cursor-pointer"
                            >
                                Configure Availability Slots
                            </button>
                            {(statusFilter !== 'upcoming' || dateQuickFilter !== 'all' || searchTerm) && (
                                <button
                                    onClick={() => {
                                        setStatusFilter('upcoming');
                                        setDateQuickFilter('all');
                                        setCustomDateFilter('');
                                        setSearchTerm('');
                                    }}
                                    className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs transition-colors cursor-pointer"
                                >
                                    View All Upcoming
                                </button>
                            )}
                        </div>
                    </div>
                ) : (
                    paginatedDateSessions.map(({ dateKey, date, sessions }) => {
                        const isTodayDate = dateKey === todayKeyInTz;
                        const isTomorrowDate = dateKey === tomorrowKeyInTz;
                        const isYesterdayDate = dateKey === yesterdayKeyInTz;
                        const formattedDate = formatDateHeadingInTz(date);

                        return (
                            <section key={dateKey} className="space-y-3">
                                {/* Date Group Heading */}
                                <div className="flex items-center justify-between gap-2 px-0.5 flex-wrap">
                                    <div className="flex items-center gap-2 min-w-0">
                                        {isTodayDate ? (
                                            <span className="px-2 py-0.5 rounded-md text-[10.5px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-200 shrink-0">
                                                Today
                                            </span>
                                        ) : isTomorrowDate ? (
                                            <span className="px-2 py-0.5 rounded-md text-[10.5px] font-bold uppercase tracking-wider bg-blue-100 text-[#0755E8] border border-blue-200 shrink-0">
                                                Tomorrow
                                            </span>
                                        ) : isYesterdayDate ? (
                                            <span className="px-2 py-0.5 rounded-md text-[10.5px] font-bold uppercase tracking-wider bg-slate-200 text-slate-700 shrink-0">
                                                Yesterday
                                            </span>
                                        ) : null}

                                        <h2 className="font-display text-sm sm:text-base font-bold text-slate-900 tracking-tight">
                                            {formattedDate}
                                        </h2>
                                    </div>

                                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200/80 whitespace-nowrap shrink-0">
                                        {sessions.length} {sessions.length === 1 ? 'Interview' : 'Interviews'}
                                    </span>
                                </div>

                                {/* Detailed Session Cards */}
                                <div className="space-y-3">
                                    {sessions.map(session => {
                                        const start = new Date(session.startTime);
                                        const end = new Date(session.endTime);
                                        const durationMinutes = Math.max(1, differenceInMinutes(end, start));
                                        const statusBadge = getStatusBadge(session.status);
                                        const countdown = getCountdownLabel(session);
                                        const payout = getSessionPayoutAmount(session);
                                        const activeNow = isSessionActive(session);
                                        const ended = isSessionEnded(session);
                                        const reviewed = isSessionReviewed(session);
                                        const hasMeet = Boolean(session.meetingLink && isValidGoogleMeetUrl(session.meetingLink));
                                        const isCancelled = session.status?.toLowerCase() === 'cancelled';
                                        const fullSessionId = session.sessionId || session._id;
                                        const shortSessionId = fullSessionId.length > 10 ? `...${fullSessionId.slice(-6)}` : fullSessionId;
                                        const timeString = `${formatTimeInTz(start)} – ${formatTimeInTz(end)}`;
                                        const reviewObj = (session as any).expertReview || (session as any).review;
                                        const reviewScore = reviewObj?.overallRating;

                                        return (
                                            <div
                                                key={fullSessionId}
                                                className={`group relative bg-white rounded-2xl border transition-all duration-200 p-3 sm:p-4.5 shadow-2xs hover:shadow-md overflow-hidden space-y-3 ${
                                                    activeNow
                                                        ? 'border-emerald-400 ring-2 ring-emerald-500/15'
                                                        : !ended && !hasMeet && !isCancelled
                                                        ? 'border-amber-300 ring-1 ring-amber-300/40'
                                                        : 'border-slate-200/90 hover:border-blue-300'
                                                }`}
                                            >
                                                {/* Subtle role-colored top accent hairline */}
                                                <div
                                                    className={`absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent ${
                                                        isCancelled
                                                            ? 'via-rose-400/45'
                                                            : ended
                                                            ? 'via-emerald-500/45'
                                                            : !hasMeet
                                                            ? 'via-amber-500/50'
                                                            : 'via-[#0755E8]/45'
                                                    } to-transparent pointer-events-none`}
                                                />

                                                {/* Top Band: Schedule Time + Duration + Single Status Pill */}
                                                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100 flex-wrap">
                                                    <div className="flex items-center gap-2 min-w-0 flex-wrap">
                                                        <span className="inline-flex items-center gap-1.5 font-display text-[13.5px] sm:text-[15px] font-bold text-slate-900 tabular-nums">
                                                            <Clock className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${activeNow ? 'text-emerald-600 animate-pulse' : 'text-[#0755E8]'}`} />
                                                            <span>{timeString}</span>
                                                        </span>
                                                        <span className="text-[11px] font-semibold text-slate-600 px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200/80 whitespace-nowrap">
                                                            {durationMinutes} mins
                                                        </span>
                                                        {!ended && !isCancelled && (
                                                            <span className={`text-[10.5px] font-semibold px-2 py-0.5 rounded-md border whitespace-nowrap ${countdown.badgeClass}`}>
                                                                {countdown.text}
                                                            </span>
                                                        )}
                                                    </div>

                                                    <span className={`text-[10.5px] font-semibold px-2.5 py-0.5 rounded-full border shrink-0 whitespace-nowrap ${statusBadge.classes}`}>
                                                        {statusBadge.label}
                                                    </span>
                                                </div>

                                                {/* Candidate Header + Topics */}
                                                <div className="flex items-center justify-between gap-3">
                                                    <div className="flex items-center gap-3 min-w-0 flex-1">
                                                        <button
                                                            type="button"
                                                            onClick={() => setSelectedCandidateProfile(session)}
                                                            className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-tr from-[#0755E8] to-indigo-600 text-white font-display font-bold text-sm flex items-center justify-center shadow-xs shrink-0 cursor-pointer hover:opacity-90 transition-opacity"
                                                            title="View candidate profile & dossier"
                                                        >
                                                            {(session.candidateName || "CA").slice(0, 2).toUpperCase()}
                                                        </button>
                                                        <div className="min-w-0 flex-1">
                                                            <div className="flex items-center gap-2 flex-wrap">
                                                                <h4
                                                                    onClick={() => setSelectedCandidateProfile(session)}
                                                                    className="font-display font-bold text-slate-900 text-[14.5px] sm:text-base hover:text-[#0755E8] cursor-pointer truncate transition-colors capitalize"
                                                                >
                                                                    {formatDisplayName(session.candidateName || "Candidate")}
                                                                </h4>
                                                                {(session.topics?.length ? session.topics : ['Technical Mock']).slice(0, 2).map((t, idx) => (
                                                                    <span key={idx} className="text-[10.5px] font-semibold px-2 py-0.5 rounded-md bg-blue-50 text-[#0755E8] border border-blue-200/70">
                                                                        {t}
                                                                    </span>
                                                                ))}
                                                            </div>
                                                            <p className="text-[11.5px] text-slate-500 mt-0.5 flex items-center gap-1.5 truncate">
                                                                <UserIcon className="w-3 h-3 text-slate-400 shrink-0" />
                                                                <span>1:1 Live Mock Interview</span>
                                                                {session.candidateDetails?.experience?.length ? (
                                                                    <>
                                                                        <span className="text-slate-300">•</span>
                                                                        <span className="truncate">{session.candidateDetails.experience[0]?.role || "Experienced"}</span>
                                                                    </>
                                                                ) : null}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Detailed Metadata Breakdown Grid */}
                                                <div className="bg-slate-50/85 border border-slate-200/75 rounded-xl p-2.5 sm:p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[11.5px]">
                                                    {/* Email */}
                                                    <div className="flex items-center gap-1.5 min-w-0 text-slate-600">
                                                        <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                                        <span className="truncate font-medium">
                                                            {session.candidateDetails?.email || session.candidateId}
                                                        </span>
                                                    </div>

                                                    {/* Payout / Wallet Status */}
                                                    <div className="flex items-center gap-1.5 min-w-0">
                                                        <Wallet className={`w-3.5 h-3.5 shrink-0 ${session.payoutCredited ? 'text-emerald-600' : 'text-amber-600'}`} />
                                                        {payout > 0 ? (
                                                            <span className={`font-semibold truncate ${session.payoutCredited ? 'text-emerald-700' : 'text-amber-800'}`}>
                                                                ₹{payout} {session.payoutCredited ? 'Credited' : 'Pending Review'}
                                                            </span>
                                                        ) : (
                                                            <span className="text-slate-500 font-medium truncate">Standard Session</span>
                                                        )}
                                                    </div>

                                                    {/* Scorecard or Meet Room Status */}
                                                    <div className="flex items-center gap-1.5 min-w-0">
                                                        {ended ? (
                                                            reviewed ? (
                                                                <>
                                                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                                                    <span className="font-semibold text-emerald-700 truncate">
                                                                        Scorecard Submitted{reviewScore ? ` (${reviewScore}/5)` : ''}
                                                                    </span>
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <Star className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                                                                    <span className="font-semibold text-rose-700 truncate">Evaluation Pending</span>
                                                                </>
                                                            )
                                                        ) : hasMeet ? (
                                                            <>
                                                                <Video className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                                                <span className="font-semibold text-emerald-700 truncate">Google Meet Ready</span>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                                                <span className="font-semibold text-amber-800 truncate">Meet Link Needed</span>
                                                            </>
                                                        )}
                                                    </div>

                                                    {/* Copyable Short Reference ID */}
                                                    <div className="flex items-center justify-between sm:justify-start gap-1.5 min-w-0">
                                                        <span className="font-mono text-[11px] text-slate-500 truncate">
                                                            Ref: {shortSessionId}
                                                        </span>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleCopySessionId(fullSessionId)}
                                                            className="text-[10.5px] font-semibold text-[#0755E8] hover:underline inline-flex items-center gap-1 cursor-pointer shrink-0"
                                                            title={`Copy full ID: ${fullSessionId}`}
                                                        >
                                                            <Copy className="w-3 h-3" />
                                                            <span>Copy</span>
                                                        </button>
                                                    </div>
                                                </div>

                                                {/* Action Footer */}
                                                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 flex-wrap">
                                                    {/* Primary Left Context CTA */}
                                                    <div className="flex items-center gap-1.5 flex-wrap">
                                                        {isCancelled ? (
                                                            <span className="text-xs text-rose-600 font-semibold px-2.5 py-1 rounded-lg bg-rose-50 border border-rose-200">
                                                                Session Cancelled
                                                            </span>
                                                        ) : session.status?.toLowerCase() === 'completed' || ended ? (
                                                            reviewed ? (
                                                                <button
                                                                    onClick={() => setSelectedSessionModal(session)}
                                                                    className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 font-semibold text-xs inline-flex items-center gap-1.5 cursor-pointer transition-all whitespace-nowrap"
                                                                >
                                                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                                                    <span>View Evaluation</span>
                                                                </button>
                                                            ) : (
                                                                <button
                                                                    onClick={() => openReviewModal(session)}
                                                                    className="px-3.5 py-1.5 rounded-xl bg-[#0755E8] hover:bg-[#0645C7] text-white font-semibold text-xs inline-flex items-center gap-1.5 shadow-sm cursor-pointer transition-all whitespace-nowrap"
                                                                >
                                                                    <Star className="w-3.5 h-3.5 fill-current" />
                                                                    <span>Review Candidate</span>
                                                                </button>
                                                            )
                                                        ) : activeNow ? (
                                                            (() => {
                                                                const cardStartMs = start.getTime();
                                                                const cardGraceEndMs = cardStartMs + noShowGraceMinutes * 60 * 1000;
                                                                const cardNowMs = currentTime.getTime();
                                                                const cardGraceRemMs = Math.max(0, cardGraceEndMs - cardNowMs);
                                                                const cardGraceRemMin = Math.floor(cardGraceRemMs / 60000);
                                                                const cardGraceRemSec = Math.floor((cardGraceRemMs % 60000) / 1000);
                                                                const hasCandidateJoinedCard = Boolean((session as any).candidateJoinedAt || (session as any).attendanceStatus === 'attended');
                                                                const canMarkAbsentCard = canMarkNoShow(session);

                                                                return (
                                                                    <>
                                                                        {!hasMeet ? (
                                                                            <button
                                                                                onClick={() => openMeetModal(session)}
                                                                                className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs inline-flex items-center gap-1.5 shadow-sm cursor-pointer whitespace-nowrap"
                                                                            >
                                                                                <Video className="w-3.5 h-3.5" />
                                                                                <span>+ Add Meet Link</span>
                                                                            </button>
                                                                        ) : (
                                                                            <button
                                                                                onClick={() => handleJoin(session)}
                                                                                disabled={loading}
                                                                                className="px-3.5 py-1.5 rounded-xl bg-[#0755E8] hover:bg-blue-700 text-white font-semibold text-xs inline-flex items-center gap-1.5 shadow-sm cursor-pointer whitespace-nowrap"
                                                                            >
                                                                                <Video className="w-3.5 h-3.5" />
                                                                                <span>Join Live</span>
                                                                            </button>
                                                                        )}
                                                                        {hasCandidateJoinedCard ? (
                                                                            <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold text-[11px] inline-flex items-center gap-1">
                                                                                <CheckCircle2 className="w-3 h-3" />
                                                                                <span>Joined</span>
                                                                            </span>
                                                                        ) : canMarkAbsentCard ? (
                                                                            <button
                                                                                onClick={() => setNoShowModalSession(session)}
                                                                                className="px-2.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                                                                            >
                                                                                <UserX className="w-3.5 h-3.5" />
                                                                                <span>Mark Absent</span>
                                                                            </button>
                                                                        ) : (
                                                                            <span
                                                                                title="Candidate has 15 minutes from scheduled start time to join"
                                                                                className="px-2.5 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-500 font-medium text-[11px] inline-flex items-center gap-1 whitespace-nowrap"
                                                                            >
                                                                                <Lock className="w-3 h-3" />
                                                                                <span>Grace {cardGraceRemMin}m {cardGraceRemSec.toString().padStart(2, '0')}s</span>
                                                                            </span>
                                                                        )}
                                                                    </>
                                                                );
                                                            })()
                                                        ) : !ended ? (
                                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                                {!hasMeet ? (
                                                                    <button
                                                                        onClick={() => openMeetModal(session)}
                                                                        className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs inline-flex items-center gap-1.5 shadow-sm cursor-pointer whitespace-nowrap"
                                                                    >
                                                                        <Video className="w-3.5 h-3.5" />
                                                                        <span>+ Add Meet Link</span>
                                                                    </button>
                                                                ) : (
                                                                    <button
                                                                        onClick={() => handleJoin(session)}
                                                                        className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-[#0755E8] font-semibold text-xs inline-flex items-center gap-1.5 cursor-pointer border border-slate-200 whitespace-nowrap"
                                                                    >
                                                                        <Video className="w-3.5 h-3.5 text-[#0755E8]" />
                                                                        <span>Join ({formatTimeInTz(start)})</span>
                                                                    </button>
                                                                )}
                                                                <a
                                                                    href={generateGoogleCalendarUrl(session)}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="p-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 hover:text-[#0755E8]"
                                                                    title="Add to Google Calendar"
                                                                >
                                                                    <CalendarIcon className="w-3.5 h-3.5" />
                                                                </a>
                                                                <button
                                                                    onClick={() => downloadIcsFile(session)}
                                                                    className="p-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 hover:text-slate-900 cursor-pointer"
                                                                    title="Download .ics Calendar Invite"
                                                                >
                                                                    <Download className="w-3.5 h-3.5" />
                                                                </button>
                                                            </div>
                                                        ) : null}
                                                    </div>

                                                    {/* Right Actions: Resume & Details aligned consistently */}
                                                    <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                                                        <button
                                                            onClick={() => handleViewResume(session)}
                                                            className="px-2.5 sm:px-3 py-1.5 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs inline-flex items-center gap-1.5 shadow-2xs cursor-pointer transition-all whitespace-nowrap"
                                                            title="Open candidate resume"
                                                        >
                                                            <FileText className="w-3.5 h-3.5 text-[#0755E8]" />
                                                            <span>Resume</span>
                                                        </button>

                                                        <button
                                                            onClick={() => setSelectedSessionModal(session)}
                                                            className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-[#0755E8] text-white font-semibold text-xs inline-flex items-center gap-1 shadow-2xs cursor-pointer transition-all whitespace-nowrap"
                                                        >
                                                            <span>Details</span>
                                                            <ChevronRight className="w-3.5 h-3.5" />
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </section>
                        );
                    })
                )}

                {/* Agenda Pagination Controls */}
                {totalPages > 1 && (
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-200/90 pt-4 px-1">
                        <p className="text-xs text-slate-500 font-medium">
                            Page <span className="font-bold text-slate-800">{currentPage}</span> of <span className="font-bold text-slate-800">{totalPages}</span> ({groupedDateSessions.length} {groupedDateSessions.length === 1 ? 'date' : 'dates'})
                        </p>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                disabled={currentPage === 1}
                                className="px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                            >
                                Previous
                            </button>
                            <span className="font-display text-xs font-bold text-slate-700 px-2">
                                {currentPage} / {totalPages}
                            </span>
                            <button
                                type="button"
                                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                disabled={currentPage === totalPages}
                                className="px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                            >
                                Next
                            </button>
                        </div>
                    </div>
                )}
            </div>



            {/* ======================================================== */}

            {/* --- 5. SESSION DETAILS MODAL --- */}

            {/* ======================================================== */}

            {selectedSessionModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-6">
                    <div
                        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
                        onClick={handleCloseSessionModal}
                    ></div>
                    <div className="relative bg-white rounded-2xl sm:rounded-3xl shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150 border border-slate-200/90">
                        {/* Modal Header */}
                        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 flex items-center justify-between gap-3 sticky top-0 bg-white z-10">
                            <div className="min-w-0">
                                <h3 className="font-display font-bold text-slate-900 text-sm sm:text-base flex items-center gap-2 tracking-tight">
                                    <Clock className="w-4.5 h-4.5 sm:w-5 sm:h-5 text-[#0755E8] shrink-0" />
                                    <span className="truncate">Session Briefing & Details</span>
                                </h3>
                                <p className="text-[11px] sm:text-xs text-slate-500 truncate mt-0.5">Comprehensive session timeline and briefing</p>
                            </div>
                            <button
                                onClick={handleCloseSessionModal}
                                aria-label="Close session details"
                                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer shrink-0"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="p-4 sm:p-6 space-y-4 sm:space-y-5 overflow-y-auto thin-scrollbar">
                            {/* Session Quick Status Row */}
                            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 sm:p-5 rounded-2xl bg-gradient-to-r from-blue-50/45 via-slate-50 to-white border border-blue-100/90 shadow-2xs">
                                <div className="space-y-0.5 min-w-0">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Scheduled Time</span>
                                    <p className="font-display text-sm sm:text-[15px] font-bold text-slate-900 tracking-tight">
                                        {formatDateHeadingInTz(new Date(selectedSessionModal.startTime))}
                                    </p>
                                    <p className="text-xs font-semibold text-[#0755E8]">
                                        {formatTimeInTz(new Date(selectedSessionModal.startTime))} – {formatTimeInTz(new Date(selectedSessionModal.endTime))}
                                    </p>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${getStatusBadge(selectedSessionModal.status).classes}`}>
                                        {getStatusBadge(selectedSessionModal.status).label}
                                    </span>
                                </div>
                            </div>

                            {/* Calendar Sync Options */}
                            <div className="p-3.5 sm:p-4 rounded-2xl border border-blue-200/70 bg-gradient-to-r from-blue-50/60 to-indigo-50/30 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div className="min-w-0">
                                    <p className="font-display text-xs sm:text-[13px] font-bold text-slate-900 leading-tight">Sync With Your Calendar</p>
                                    <p className="text-[11px] text-slate-500 mt-0.5">Export invite to stay reminded on your calendar app</p>
                                </div>
                                <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0 w-full sm:w-auto">
                                    <a
                                        href={generateGoogleCalendarUrl(selectedSessionModal)}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="px-3 py-2 sm:py-1.5 rounded-xl bg-white border border-blue-200 text-[#0755E8] hover:bg-blue-50 font-semibold text-xs flex items-center justify-center gap-1.5 shadow-2xs transition-colors whitespace-nowrap"
                                    >
                                        <ExternalLink className="w-3.5 h-3.5 text-[#0755E8] shrink-0" />
                                        <span>Google Cal</span>
                                    </a>
                                    <button
                                        onClick={() => downloadIcsFile(selectedSessionModal)}
                                        className="px-3 py-2 sm:py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold text-xs flex items-center justify-center gap-1.5 shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
                                    >
                                        <Download className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                                        <span>.ics Invite</span>
                                    </button>
                                </div>
                            </div>

                            {/* Hero Action: Join Room or Evaluation */}
                            {(isSessionNoShow(selectedSessionModal) ||
                                (!isSessionReviewed(selectedSessionModal) && (selectedSessionModal.status?.toLowerCase() === 'completed' || isSessionEnded(selectedSessionModal))) ||
                                selectedSessionModal.earlyEnded ||
                                selectedSessionModal.status?.toLowerCase() === 'cancelled' ||
                                (selectedSessionModal.status?.toLowerCase() !== 'completed' && !isSessionEnded(selectedSessionModal))) && (
                            <div>
                                {isSessionNoShow(selectedSessionModal) ? (
                                    <div className="w-full py-3.5 px-4 rounded-xl font-bold text-amber-900 bg-amber-50 border border-amber-300 text-xs flex flex-col items-center justify-center gap-1">
                                        <div className="flex items-center gap-1.5">
                                            <AlertTriangle className="w-4 h-4 text-amber-600" />
                                            <span>Candidate Marked as No-Show</span>
                                        </div>
                                        <span className="text-[11px] font-normal text-amber-700 text-center">
                                            Evaluation skipped • Payout credited: ₹{getSessionPayoutAmount(selectedSessionModal)} • Excluded from certificate eligibility
                                        </span>
                                    </div>
                                ) : selectedSessionModal.status?.toLowerCase() === 'completed' || isSessionEnded(selectedSessionModal) ? (
                                    <div className="space-y-2">
                                        {!isSessionReviewed(selectedSessionModal) && (
                                            <button
                                                onClick={() => openReviewModal(selectedSessionModal)}
                                                className="w-full py-3 px-4 rounded-xl font-bold text-white text-xs flex items-center justify-center gap-2 bg-rose-600 hover:bg-rose-700 cursor-pointer shadow-md transition-all animate-pulse"
                                            >
                                                <Star className="w-4 h-4 fill-current" />
                                                <span>Review Candidate & Write Evaluation</span>
                                            </button>
                                        )}
                                        {selectedSessionModal.earlyEnded && (
                                            <p className="text-center text-[11px] text-slate-500 font-medium">
                                                Interview completed early at {formatTimeInTz(new Date(selectedSessionModal.actualEndTime || selectedSessionModal.startTime))}.
                                            </p>
                                        )}
                                    </div>
                                ) : selectedSessionModal.status?.toLowerCase() === 'cancelled' ? (
                                    <div className="w-full py-3 px-4 rounded-xl font-bold text-rose-700 bg-rose-50 border border-rose-200 text-xs flex items-center justify-center gap-2">
                                        <span>Session Cancelled</span>
                                    </div>
                                ) : (

                                    <>

                                        {(() => {

                                            const modalStart = new Date(selectedSessionModal.startTime).getTime();

                                            const modalEnd = new Date(selectedSessionModal.endTime).getTime();

                                            const nowMs = currentTime.getTime();

                                            const bufferStartMs = modalStart - 5 * 60 * 1000;

                                            const isModalSessionStarted = nowMs >= bufferStartMs;

                                            const hasCandidateJoinedModal = Boolean((selectedSessionModal as any).candidateJoinedAt || (selectedSessionModal as any).attendanceStatus === 'attended');

                                            const graceEndMs = modalStart + noShowGraceMinutes * 60 * 1000;

                                            const isGraceActive = nowMs >= modalStart && nowMs < graceEndMs;

                                            const isSessionExpired = nowMs >= modalEnd;

                                            const graceRemainingMs = Math.max(0, graceEndMs - nowMs);

                                            const graceRemainingMin = Math.floor(graceRemainingMs / 60000);

                                            const graceRemainingSec = Math.floor((graceRemainingMs % 60000) / 1000);

                                            const canMarkNoShowModal = nowMs >= graceEndMs && nowMs < modalEnd && !hasCandidateJoinedModal;



                                            return (

                                                <div className="space-y-3">

                                                    <button

                                                        onClick={() => handleJoin(selectedSessionModal)}

                                                        disabled={!isSessionActive(selectedSessionModal) || loading}

                                                        className={`w-full py-3 px-4 rounded-xl font-bold text-white text-xs flex items-center justify-center gap-2 shadow-sm ${

                                                            isSessionActive(selectedSessionModal)

                                                                ? 'bg-blue-600 hover:bg-blue-700 cursor-pointer shadow-md'

                                                                : 'bg-slate-300 cursor-not-allowed text-slate-500'

                                                        }`}

                                                    >

                                                        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Video className="w-4 h-4" />}

                                                        {loading ? 'Joining Room...' : isSessionActive(selectedSessionModal) ? 'Join Live Meeting Room' : 'Join Meeting (Opens at Scheduled Time)'}

                                                    </button>

                                                    {!isSessionActive(selectedSessionModal) && (

                                                        <p className="text-center text-[11px] text-slate-400 mt-1.5">

                                                            Access opens at scheduled start time ({formatTimeInTz(new Date(selectedSessionModal.startTime))}).

                                                        </p>

                                                    )}



                                                    {/* Session Controls: End Session & Candidate No-Show */}

                                                    {isModalSessionStarted && (

                                                        <div className="mt-2.5 p-3.5 rounded-xl border border-slate-200/90 bg-slate-50/80 space-y-2.5 text-left">

                                                            <div className="flex items-center justify-between text-xs">

                                                                <span className="font-bold uppercase tracking-wider text-slate-500 text-[10px]">

                                                                    Attendance & Session Actions

                                                                </span>

                                                                {hasCandidateJoinedModal ? (

                                                                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">

                                                                        <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Candidate In Session

                                                                    </span>

                                                                ) : (

                                                                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">

                                                                        <Clock className="w-3 h-3 text-amber-600" /> Awaiting Candidate

                                                                    </span>

                                                                )}

                                                            </div>



                                                            {hasCandidateJoinedModal ? (

                                                                /* Candidate HAS joined: Expert can End Session early */

                                                                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1 border-t border-slate-200/60">

                                                                    <p className="text-xs text-slate-600 leading-relaxed">

                                                                        Candidate joined. If you have finished the interview before the scheduled end time, end the session now to proceed directly to evaluation.

                                                                    </p>

                                                                    <button

                                                                        type="button"

                                                                        onClick={() => setEndSessionModalSession(selectedSessionModal)}

                                                                        disabled={endingSession}

                                                                        className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-rose-300 bg-white hover:bg-rose-50 text-rose-700 font-bold text-xs flex items-center justify-center gap-1.5 shadow-2xs transition-all cursor-pointer shrink-0 hover:shadow-xs active:scale-98"

                                                                    >

                                                                        <PhoneOff className="w-3.5 h-3.5 text-rose-600" />

                                                                        <span>End Session</span>

                                                                    </button>

                                                                </div>

                                                            ) : (

                                                                /* Candidate has NOT joined: 15-Minute Grace Period or Mark Absent */

                                                                <div className="space-y-2.5 pt-1 border-t border-slate-200/60">

                                                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">

                                                                        <div className="space-y-0.5">

                                                                            <p className="text-xs font-semibold text-slate-800">

                                                                                {isSessionExpired

                                                                                    ? `Session Concluded`

                                                                                    : isGraceActive

                                                                                    ? `${noShowGraceMinutes}-Minute Grace Period Active`

                                                                                    : nowMs < modalStart

                                                                                    ? `Scheduled Start Pending`

                                                                                    : `Candidate Absent Window Open`}

                                                                            </p>

                                                                            <p className="text-[11px] text-slate-500">

                                                                                {isSessionExpired

                                                                                    ? `Session concluded.`

                                                                                    : isGraceActive

                                                                                    ? `Candidate has 15 minutes from the scheduled start time to join. You can mark them absent only after the grace period if they have not joined.`

                                                                                    : nowMs < modalStart

                                                                                    ? `Session begins at ${formatTimeInTz(new Date(selectedSessionModal.startTime))}.`

                                                                                    : `Candidate has not joined within the grace period. You may now mark them absent.`}

                                                                            </p>

                                                                        </div>



                                                                        {canMarkNoShowModal ? (

                                                                            <button

                                                                                type="button"

                                                                                onClick={() => setNoShowModalSession(selectedSessionModal)}

                                                                                className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer shrink-0 hover:shadow-md active:scale-98"

                                                                            >

                                                                                <UserX className="w-3.5 h-3.5 text-white" />

                                                                                <span>Mark Absent</span>

                                                                            </button>

                                                                        ) : isSessionExpired ? (

                                                                            <div className="w-full sm:w-auto px-3.5 py-2 rounded-xl bg-slate-100 border border-slate-200 text-slate-400 font-bold text-xs flex items-center justify-center gap-1.5 shrink-0 cursor-not-allowed">

                                                                                <span>Session Concluded</span>

                                                                            </div>

                                                                        ) : (

                                                                            <button

                                                                                type="button"

                                                                                disabled={true}

                                                                                title="Candidate has 15 minutes from the scheduled start time to join. You can mark them absent only after the grace period if they have not joined."

                                                                                className="w-full sm:w-auto px-3.5 py-2 rounded-xl bg-slate-100 border border-slate-200 text-slate-400 font-bold text-xs flex items-center justify-center gap-1.5 shrink-0 cursor-not-allowed"

                                                                            >

                                                                                <Lock className="w-3.5 h-3.5 text-slate-400" />

                                                                                <span>Mark Absent (Locked - {graceRemainingMin}m {graceRemainingSec.toString().padStart(2, '0')}s)</span>

                                                                            </button>

                                                                        )}

                                                                    </div>



                                                                    {isGraceActive && (

                                                                        <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">

                                                                            <div

                                                                                className="h-full bg-amber-500 rounded-full transition-all duration-1000 ease-linear"

                                                                                style={{ width: `${Math.min(100, Math.max(0, ((nowMs - modalStart) / (noShowGraceMinutes * 60 * 1000)) * 100))}%` }}

                                                                            />

                                                                        </div>

                                                                    )}

                                                                </div>

                                                            )}

                                                        </div>

                                                    )}

                                                </div>

                                            );

                                        })()}

                                    </>

                                )}

                            </div>
                            )}

                            {/* Candidate Briefing Card */}
                            <div className="p-3.5 sm:p-5 rounded-2xl border border-slate-200/90 bg-slate-50/60 space-y-3 shadow-2xs">
                                <div className="flex items-center justify-between gap-2">
                                    <h4 className="font-display text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                                        <UserIcon className="w-3.5 h-3.5 text-[#0755E8] shrink-0" />
                                        <span>Candidate Dossier & Resume</span>
                                    </h4>
                                    <button
                                        onClick={() => setSelectedCandidateProfile(selectedSessionModal)}
                                        className="text-xs font-semibold text-[#0755E8] hover:underline flex items-center gap-0.5 cursor-pointer shrink-0 whitespace-nowrap"
                                    >
                                        <span>Full Profile</span>
                                        <ChevronRight className="w-3.5 h-3.5" />
                                    </button>
                                </div>

                                <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 space-y-3 shadow-2xs">
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="w-10 h-10 rounded-full bg-blue-50 text-[#0755E8] flex items-center justify-center font-display font-bold text-sm shrink-0 border border-blue-200">
                                                {(selectedSessionModal.candidateName || "CA").slice(0, 2).toUpperCase()}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <p className="font-display font-bold text-slate-900 text-sm truncate">{selectedSessionModal.candidateName}</p>
                                                <p className="text-[11px] text-slate-500 truncate flex items-center gap-1">
                                                    <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                                                    <span className="truncate">{selectedSessionModal.candidateDetails?.email || selectedSessionModal.candidateId}</span>
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
                                            <button
                                                onClick={() => handleViewResume(selectedSessionModal)}
                                                className="flex-1 sm:flex-none justify-center px-3 py-2 sm:py-1.5 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-[#0755E8] font-semibold text-xs flex items-center gap-1.5 shadow-2xs cursor-pointer whitespace-nowrap"
                                            >
                                                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                                                <span>View Resume</span>
                                            </button>
                                            <button
                                                onClick={() => handleDownloadResume(selectedSessionModal)}
                                                className="p-2 sm:p-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 shadow-2xs cursor-pointer shrink-0"
                                                title="Download Resume PDF"
                                            >
                                                <Download className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    </div>

                                    {/* Focus Topics */}
                                    <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center gap-1.5 text-xs">
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">Focus:</span>
                                        {(selectedSessionModal.topics?.length ? selectedSessionModal.topics : ['1:1 Technical Interview']).map((t, idx) => (
                                            <span key={idx} className="text-[11px] px-2 py-0.5 rounded-md bg-blue-50 text-[#0755E8] font-semibold border border-blue-100">
                                                {t}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* Evaluation Status Banner */}
                            {Boolean((selectedSessionModal as any).expertReview || (selectedSessionModal as any).review?.reviewerRole === 'expert') ? (
                                <div className="p-3.5 sm:p-4 rounded-2xl border border-emerald-200 bg-emerald-50/40 space-y-2.5">
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                                        <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                                            <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                                                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                            </div>
                                            <div className="min-w-0">
                                                <h4 className="font-display text-xs font-bold uppercase tracking-wider text-emerald-900 leading-tight">
                                                    Interview Evaluation Completed
                                                </h4>
                                                <p className="text-[11px] text-emerald-700 mt-0.5">Review submitted &amp; wallet payout released</p>
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => openReviewModal(selectedSessionModal)}
                                            className="self-start sm:self-center text-xs font-semibold text-emerald-700 hover:text-emerald-900 underline cursor-pointer shrink-0 whitespace-nowrap"
                                        >
                                            Edit Evaluation
                                        </button>
                                    </div>
                                </div>

                            ) : isSessionEnded(selectedSessionModal) ? (

                                <div className="p-4 rounded-2xl border border-rose-200 bg-rose-50/50 space-y-3">

                                    <div className="flex items-center justify-between">

                                        <div className="flex items-center gap-2">

                                            <div className="w-7 h-7 rounded-lg bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">

                                                <AlertCircle className="w-4 h-4 text-rose-600" />

                                            </div>

                                            <div>

                                                <h4 className="text-xs font-bold uppercase tracking-wider text-rose-900 leading-tight">

                                                    Evaluation Required

                                                </h4>

                                                <p className="text-[11px] text-rose-700">Submit rubric evaluation to release your payout</p>

                                            </div>

                                        </div>

                                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-rose-200/80 text-rose-800 border border-rose-300">

                                            Action Needed

                                        </span>

                                    </div>

                                    <button

                                        type="button"

                                        onClick={() => openReviewModal(selectedSessionModal)}

                                        className="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-2xs cursor-pointer flex items-center justify-center gap-2"

                                    >

                                        <Star className="w-3.5 h-3.5 fill-current" />

                                        <span>Write Evaluation & Rubric Marks</span>

                                    </button>

                                </div>

                            ) : (

                                <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 flex items-center gap-3">

                                    <div className="w-7 h-7 rounded-lg bg-slate-200 text-slate-600 flex items-center justify-center shrink-0">

                                        <Lock className="w-4 h-4 text-slate-500" />

                                    </div>

                                    <div>

                                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">Evaluation Rubric Locked</h4>

                                        <p className="text-[11px] text-slate-500">Unlocks automatically once this meeting concludes.</p>

                                    </div>

                                </div>

                            )}

                        </div>



                        {/* Modal Footer */}
                        <div className="px-4 sm:px-6 py-3 sm:py-4 border-t border-slate-100 flex items-center justify-end bg-slate-50/50">
                            <SecondaryButton onClick={handleCloseSessionModal}>Close</SecondaryButton>
                        </div>
                    </div>
                </div>
            )}

            {/* ======================================================== */}
            {/* --- 6. CANDIDATE PROFILE MODAL --- */}
            {/* ======================================================== */}
            {selectedCandidateProfile && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-6">
                    <div
                        className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs transition-opacity"
                        onClick={handleCloseCandidateProfile}
                    ></div>
                    <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150 border border-slate-200">
                        <div className="sticky top-0 z-10 bg-white border-b border-slate-100 px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between gap-3">
                            <div className="min-w-0">
                                <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 capitalize truncate">
                                    {formatDisplayName(selectedCandidateProfile.candidateName || "Candidate Profile")}
                                </h3>
                                <p className="text-[11px] sm:text-xs text-slate-500">Applicant Details & Qualifications</p>
                            </div>
                            <button
                                onClick={handleCloseCandidateProfile}
                                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer shrink-0"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="p-4 sm:p-6 space-y-5 overflow-y-auto thin-scrollbar">

                            <div className="flex flex-col sm:flex-row gap-5 items-start bg-slate-50 p-4 rounded-xl border border-slate-100">

                                <div className="w-16 h-16 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xl font-bold shrink-0 border border-blue-200">

                                    {(selectedCandidateProfile.candidateName || "CA").slice(0, 2).toUpperCase()}

                                </div>

                                <div className="flex-1 space-y-2">

                                    <h4 className="font-bold text-sm text-slate-900">Personal Information</h4>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">

                                        <div className="flex items-center gap-2">

                                            <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />

                                            <span className="text-slate-700 font-medium truncate">

                                                {selectedCandidateProfile.candidateDetails?.email || "Not provided"}

                                            </span>

                                        </div>

                                        <div className="flex items-center gap-2">

                                            <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />

                                            <span className="text-slate-700 font-medium">

                                                {selectedCandidateProfile.candidateDetails?.phone || "Not provided"}

                                            </span>

                                        </div>

                                        <div className="flex items-center gap-2">

                                            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />

                                            <span className="text-slate-700 font-medium">

                                                {selectedCandidateProfile.candidateDetails?.location || "Not specified"}

                                            </span>

                                        </div>

                                    </div>

                                </div>

                            </div>



                            {/* Skills Section */}

                            <div className="space-y-2.5">

                                <h4 className="font-bold text-xs uppercase tracking-wider text-slate-500 flex items-center gap-2">

                                    <Award className="w-3.5 h-3.5 text-blue-600" />

                                    Skills & Expertise

                                </h4>

                                <div className="flex flex-wrap gap-1.5">

                                    {(selectedCandidateProfile.candidateDetails?.skills && selectedCandidateProfile.candidateDetails.skills.length > 0) ? (

                                        selectedCandidateProfile.candidateDetails.skills.map((skill, i) => (

                                            <span key={i} className="px-2.5 py-1 bg-blue-50 text-blue-700 text-xs font-semibold rounded-md border border-blue-100">

                                                {skill}

                                            </span>

                                        ))

                                    ) : (

                                        <span className="text-xs text-slate-400 italic">No skills listed</span>

                                    )}

                                </div>

                            </div>



                            {/* Work Experience */}

                            <div className="space-y-2.5">

                                <h4 className="font-bold text-xs uppercase tracking-wider text-slate-500 flex items-center gap-2">

                                    <Briefcase className="w-3.5 h-3.5 text-emerald-600" />

                                    Work Experience

                                </h4>

                                <div className="space-y-2.5">

                                    {(selectedCandidateProfile.candidateDetails?.experience && selectedCandidateProfile.candidateDetails.experience.length > 0) ? (

                                        selectedCandidateProfile.candidateDetails.experience.map((exp, i) => (

                                            <div key={i} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">

                                                <h5 className="font-bold text-slate-900">{exp.position}</h5>

                                                <p className="text-slate-600 font-medium">{exp.company}</p>

                                                <p className="text-slate-400 text-[11px] mt-0.5">

                                                    {new Date(exp.startDate).getFullYear()} - {exp.current ? 'Present' : (exp.endDate ? new Date(exp.endDate).getFullYear() : '')}

                                                </p>

                                            </div>

                                        ))

                                    ) : (

                                        <p className="text-xs text-slate-400 italic">No work experience listed</p>

                                    )}

                                </div>

                            </div>



                            {/* Education */}

                            <div className="space-y-2.5">

                                <h4 className="font-bold text-xs uppercase tracking-wider text-slate-500 flex items-center gap-2">

                                    <GraduationCap className="w-3.5 h-3.5 text-purple-600" />

                                    Education

                                </h4>

                                <div className="space-y-2.5">

                                    {(selectedCandidateProfile.candidateDetails?.education && selectedCandidateProfile.candidateDetails.education.length > 0) ? (

                                        selectedCandidateProfile.candidateDetails.education.map((edu, i) => (

                                            <div key={i} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">

                                                <h5 className="font-bold text-slate-900">{edu.degree || edu.institution}</h5>

                                                <p className="text-slate-600">{edu.field || edu.institution}</p>

                                            </div>

                                        ))

                                    ) : (

                                        <p className="text-xs text-slate-400 italic">No education details listed</p>

                                    )}

                                </div>

                            </div>

                        </div>



                        <div className="p-4 border-t border-slate-100 flex items-center justify-between bg-slate-50/50">

                            <button

                                onClick={() => handleViewResume(selectedCandidateProfile)}

                                className="px-3.5 py-1.5 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs flex items-center gap-1.5 cursor-pointer"

                            >

                                <ExternalLink className="w-3.5 h-3.5" />

                                <span>View Candidate Resume</span>

                            </button>

                            <SecondaryButton onClick={handleCloseCandidateProfile}>Close</SecondaryButton>

                        </div>

                    </div>

                </div>

            )}



            {/* ======================================================== */}

            {/* --- 7. STRUCTURED INTERVIEW EVALUATION RUBRIC MODAL --- */}

            {/* ======================================================== */}

            {/* --- END SESSION CONFIRMATION MODAL --- */}

            {/* ======================================================== */}

            {endSessionModalSession && (

                <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">

                    <div

                        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"

                        onClick={() => !endingSession && setEndSessionModalSession(null)}

                    />

                    <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 overflow-hidden animate-in fade-in zoom-in-95 duration-150 border border-slate-200 space-y-4">

                        <div className="flex items-center gap-3">

                            <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600 shrink-0">

                                <PhoneOff className="w-5 h-5" />

                            </div>

                            <div>

                                <h3 className="font-bold text-slate-900 text-base">End this interview?</h3>

                                <p className="text-xs text-slate-500">Conclude early & unlock evaluation</p>

                            </div>

                        </div>



                        <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-3.5 rounded-xl border border-slate-100">

                            The interview will be marked as completed at the current time. You can proceed with your evaluation and feedback.

                        </p>



                        <div className="flex items-center justify-end gap-2.5 pt-2">

                            <button

                                type="button"

                                disabled={endingSession}

                                onClick={() => setEndSessionModalSession(null)}

                                className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer disabled:opacity-50"

                            >

                                Cancel

                            </button>

                            <button

                                type="button"

                                disabled={endingSession}

                                onClick={handleConfirmEndSession}

                                className="px-4 py-2 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-xl shadow-xs transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-50"

                            >

                                {endingSession ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}

                                <span>{endingSession ? 'Ending Interview...' : 'Confirm & End Session'}</span>

                            </button>

                        </div>

                    </div>

                </div>

            )}



            {/* ======================================================== */}

            {/* No-Show Confirmation Dialog */}

            {noShowModalSession && (

                <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 sm:p-6">

                    <div

                        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"

                        onClick={() => !submittingNoShow && setNoShowModalSession(null)}

                    />

                    <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150 border border-slate-200">

                        {/* Header */}

                        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-amber-50/70">

                            <div className="flex items-center gap-2.5">

                                <div className="w-9 h-9 rounded-xl bg-amber-100 border border-amber-200 flex items-center justify-center text-amber-700 shrink-0">

                                    <AlertTriangle className="w-5 h-5" />

                                </div>

                                <div>

                                    <h3 className="font-bold text-slate-900 text-base">Mark Candidate as No-Show?</h3>

                                    <p className="text-xs text-slate-500">Scheduled interview attendance verification</p>

                                </div>

                            </div>

                            <button

                                onClick={() => !submittingNoShow && setNoShowModalSession(null)}

                                disabled={submittingNoShow}

                                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"

                            >

                                <X className="w-5 h-5" />

                            </button>

                        </div>



                        {/* Body */}

                        <div className="p-6 space-y-4">

                            <p className="text-sm text-slate-700 leading-relaxed font-medium">

                                The candidate has not joined the meeting within the {noShowGraceMinutes}-minute grace period. Confirming this will close the session under the no-show policy.

                            </p>



                            {/* Candidate & Session Details */}

                            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2">

                                <div className="flex justify-between items-center">

                                    <span className="text-slate-500 font-medium">Candidate:</span>

                                    <span className="font-bold text-slate-900">{noShowModalSession.candidateName || 'Candidate'}</span>

                                </div>

                                <div className="flex justify-between items-center">

                                    <span className="text-slate-500 font-medium">Scheduled Time:</span>

                                    <span className="font-semibold text-slate-800">

                                        {formatTimeInTz(new Date(noShowModalSession.startTime))} - {formatTimeInTz(new Date(noShowModalSession.endTime))}

                                    </span>

                                </div>

                                <div className="flex justify-between items-center">

                                    <span className="text-slate-500 font-medium">Grace Period Status:</span>

                                    <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">

                                        {noShowGraceMinutes}-min Grace Period Elapsed

                                    </span>

                                </div>

                                <div className="flex justify-between items-center pt-2 border-t border-slate-200">

                                    <span className="text-slate-500 font-medium">Applicable Expert Payout:</span>

                                    <span className="font-extrabold text-emerald-700 text-sm">

                                        ₹{getSessionPayoutAmount(noShowModalSession)}

                                    </span>

                                </div>

                            </div>



                            {/* Optional Reason */}

                            <div>

                                <label className="block text-xs font-semibold text-slate-700 mb-1">

                                    Absence Notes / Reason (Optional)

                                </label>

                                <textarea

                                    value={noShowReason}

                                    onChange={(e) => setNoShowReason(e.target.value)}

                                    placeholder={`e.g. Candidate did not join within ${noShowGraceMinutes}-minute grace window`}

                                    rows={2}

                                    className="w-full text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 resize-none"

                                />

                            </div>

                        </div>



                        {/* Footer Buttons */}

                        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3">

                            <SecondaryButton

                                onClick={() => setNoShowModalSession(null)}

                                disabled={submittingNoShow}

                            >

                                Cancel

                            </SecondaryButton>

                            <button

                                onClick={handleConfirmNoShow}

                                disabled={submittingNoShow}

                                className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center gap-2 shadow-sm transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"

                            >

                                {submittingNoShow ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserX className="w-4 h-4" />}

                                <span>{submittingNoShow ? 'Confirming...' : 'Confirm Mark Absent'}</span>

                            </button>

                        </div>

                    </div>

                </div>

            )}



            {reviewSession && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-6">
                    <div
                        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
                        onClick={handleCloseReviewModal}
                    ></div>
                    <div className="relative bg-white rounded-2xl sm:rounded-3xl shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150 border border-slate-200/90">
                        <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#0755E8]/45 to-transparent pointer-events-none z-20" />
                        {/* Modal Header */}
                        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 flex items-center justify-between gap-3 sticky top-0 bg-white z-10">
                            <div className="min-w-0">
                                <h3 className="font-display font-bold text-slate-900 text-sm sm:text-base flex items-center gap-2 tracking-tight">
                                    <Award className="w-4.5 h-4.5 sm:w-5 sm:h-5 text-[#0755E8] shrink-0" />
                                    <span className="truncate">Interview Evaluation Rubric</span>
                                </h3>
                                <p className="text-[11px] sm:text-xs text-slate-500 truncate mt-0.5">Structured assessment &amp; hiring decision</p>
                            </div>
                            <button
                                onClick={handleCloseReviewModal}
                                aria-label="Close evaluation rubric"
                                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer shrink-0"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="p-4 sm:p-6 space-y-5 overflow-y-auto thin-scrollbar">
                            {/* Candidate Summary Card */}
                            <div className="bg-slate-50/80 p-3 sm:p-3.5 rounded-2xl border border-slate-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                                <div className="flex items-center gap-3 min-w-0">
                                    <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-blue-50 text-[#0755E8] flex items-center justify-center font-display font-bold text-xs sm:text-sm shrink-0 border border-blue-200">
                                        {(reviewSession.candidateName || "C").slice(0, 2).toUpperCase()}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="font-display font-bold text-slate-900 text-sm truncate">{reviewSession.candidateName}</p>
                                        <p className="text-[11px] text-slate-500 leading-snug">
                                            {formatDateHeadingInTz(new Date(reviewSession.startTime))} • {formatTimeInTz(new Date(reviewSession.startTime))} – {formatTimeInTz(new Date(reviewSession.endTime))}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                                    {(reviewSession.topics?.length ? reviewSession.topics : ['Technical Interview']).slice(0, 2).map((top, idx) => (
                                        <span key={idx} className="px-2.5 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700 text-[11px] font-semibold">
                                            {top}
                                        </span>
                                    ))}
                                </div>
                            </div>

                            {/* 1. HIRING RECOMMENDATION SELECTOR */}
                            <div className="space-y-2">
                                <label className="block font-display text-xs font-bold uppercase tracking-wider text-slate-800">
                                    1. Final Hiring Recommendation <span className="text-rose-500">*</span>
                                </label>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5">
                                    {[
                                        { id: 'Strong Hire', label: 'Strong Hire', dot: 'bg-emerald-500', desc: 'Exceeds bar', activeClass: 'border-emerald-500 bg-emerald-50/80 text-emerald-900 ring-2 ring-emerald-500/20' },
                                        { id: 'Hire', label: 'Hire', dot: 'bg-[#0755E8]', desc: 'Meets expectations', activeClass: 'border-[#0755E8] bg-blue-50/80 text-slate-900 ring-2 ring-[#0755E8]/20' },
                                        { id: 'Lean Hire', label: 'Lean Hire', dot: 'bg-amber-400', desc: 'Borderline fit', activeClass: 'border-amber-500 bg-amber-50/80 text-amber-900 ring-2 ring-amber-500/20' },
                                        { id: 'No Hire', label: 'No Hire', dot: 'bg-rose-500', desc: 'Below bar', activeClass: 'border-rose-500 bg-rose-50/80 text-rose-900 ring-2 ring-rose-500/20' }
                                    ].map(item => {
                                        const isSelected = reviewForm.hiringDecision === item.id;
                                        return (
                                            <button
                                                key={item.id}
                                                type="button"
                                                onClick={() => setReviewForm(prev => ({ ...prev, hiringDecision: item.id as any }))}
                                                className={`p-2.5 sm:p-3 rounded-xl border text-left transition-all cursor-pointer ${isSelected
                                                    ? item.activeClass
                                                    : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                                                    }`}
                                            >
                                                <div className="flex items-center gap-1.5 font-display text-xs font-bold mb-0.5 whitespace-nowrap">
                                                    <span className={`w-2 h-2 rounded-full shrink-0 ${item.dot}`} />
                                                    <span>{item.label}</span>
                                                </div>
                                                <p className="text-[10.5px] text-slate-500 leading-tight">{item.desc}</p>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* 2. STRUCTURED COMPETENCY RUBRIC */}
                            <div className="space-y-2.5">
                                <div className="flex items-center justify-between gap-2">
                                    <label className="font-display text-xs font-bold uppercase tracking-wider text-slate-800">
                                        2. Core Competencies <span className="whitespace-nowrap">(1–5)</span>
                                    </label>
                                    <span className="font-display text-[11px] font-bold text-[#0755E8] bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200/80 whitespace-nowrap shrink-0">
                                        Avg: {formatScoreDisplay(
                                            (reviewForm.technicalRating + reviewForm.problemSolvingRating + reviewForm.designRating + reviewForm.communicationRating + reviewForm.behavioralRating) / 5
                                        )} / 5
                                    </span>
                                </div>

                                <div className="space-y-2 bg-slate-50/75 p-2.5 sm:p-3.5 rounded-2xl border border-slate-200/90">
                                    {[
                                        { key: 'technicalRating', label: 'Technical & DSA Core', desc: 'Algorithm correctness, data structure choices, code efficiency' },
                                        { key: 'problemSolvingRating', label: 'Problem Solving & Logic', desc: 'Edge cases, breakdown of complex problems, trade-off reasoning' },
                                        { key: 'designRating', label: 'System Design & Architecture', desc: 'Scalability, modularity, API clarity, distributed concepts' },
                                        { key: 'communicationRating', label: 'Communication & Articulation', desc: 'Clarity of thought, active listening, explanation quality' },
                                        { key: 'behavioralRating', label: 'Behavioral & Culture Fit', desc: 'Receptiveness to hints, collaboration, engineering attitude' }
                                    ].map(crit => {
                                        const currentVal = (reviewForm as any)[crit.key] || 1;
                                        return (
                                            <div key={crit.key} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 sm:p-3 rounded-xl bg-white border border-slate-200/80">
                                                <div className="min-w-0">
                                                    <p className="font-display text-xs sm:text-[13px] font-bold text-slate-900">{crit.label}</p>
                                                    <p className="text-[11px] text-slate-500 leading-snug mt-0.5">{crit.desc}</p>
                                                </div>
                                                <div className="grid grid-cols-5 sm:flex items-center gap-1.5 shrink-0">
                                                    {[1, 2, 3, 4, 5].map(score => (
                                                        <button
                                                            key={score}
                                                            type="button"
                                                            onClick={() => setReviewForm(prev => ({ ...prev, [crit.key]: score }))}
                                                            className={`h-8 sm:w-8 sm:h-8 rounded-lg font-display text-xs font-bold transition-all cursor-pointer ${currentVal === score
                                                                ? 'bg-[#0755E8] text-white shadow-xs'
                                                                : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                                                                }`}
                                                        >
                                                            {score}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* 3. OVERALL PERFORMANCE (AUTHORITATIVE COMPUTED AVERAGE) */}
                            {(() => {
                                const computedRubricAvg = Number(((reviewForm.technicalRating + reviewForm.problemSolvingRating + reviewForm.designRating + reviewForm.communicationRating + reviewForm.behavioralRating) / 5).toFixed(1));
                                return (
                                    <div className="space-y-1.5">
                                        <div>
                                            <label className="block font-display text-xs font-bold uppercase tracking-wider text-slate-800">
                                                3. Overall Rating
                                            </label>
                                            <p className="text-[11px] text-slate-500">Equal-weight 5-category rubric average</p>
                                        </div>
                                        <div className="flex items-center justify-between gap-3 bg-slate-50/75 p-3 rounded-xl border border-slate-200/90">
                                            <div className="flex gap-1.5">
                                                {[1, 2, 3, 4, 5].map((star) => (
                                                    <div
                                                        key={star}
                                                        className={`${star <= Math.round(computedRubricAvg) ? 'text-amber-400' : 'text-slate-200'}`}
                                                    >
                                                        <Star className="w-5.5 h-5.5 sm:w-6 sm:h-6 fill-current" />
                                                    </div>
                                                ))}
                                            </div>
                                            <span className="font-display text-sm sm:text-base font-bold text-slate-900 whitespace-nowrap">
                                                {formatScoreDisplay(computedRubricAvg)} / 5
                                            </span>
                                        </div>
                                    </div>
                                );
                            })()}

                            {/* 4. KEY STRENGTHS */}
                            <div className="space-y-1.5">
                                <div>
                                    <label className="block font-display text-xs font-bold uppercase tracking-wider text-slate-800">
                                        4. Candidate Strengths
                                    </label>
                                    <p className="text-[11px] text-slate-500">Type comma-separated strengths or tap quick tags</p>
                                </div>
                                <input
                                    className="w-full border border-slate-200 rounded-xl p-2.5 text-xs sm:text-[13px] text-slate-900 focus:outline-none focus:border-[#0755E8] focus:ring-2 focus:ring-[#0755E8]/15"
                                    placeholder="e.g. Strong DSA fundamentals, clean modular code"
                                    value={reviewForm.strengths}
                                    onChange={e => setReviewForm(prev => ({ ...prev, strengths: e.target.value }))}
                                />
                                <div className="flex flex-wrap gap-1.5 pt-0.5">
                                    {['Optimal DSA Solutions', 'Clean Modular Code', 'Crisp Communication', 'Solid Design Intuition', 'Fast Debugging'].map((tag, i) => (
                                        <button
                                            key={i}
                                            type="button"
                                            onClick={() => {
                                                const current = reviewForm.strengths ? reviewForm.strengths.split(',').map(s => s.trim()) : [];
                                                if (!current.includes(tag)) {
                                                    setReviewForm(prev => ({
                                                        ...prev,
                                                        strengths: current.concat(tag).join(', ')
                                                    }));
                                                }
                                            }}
                                            className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-semibold border border-emerald-200/80 transition-colors cursor-pointer"
                                        >
                                            + {tag}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* 5. AREAS FOR IMPROVEMENT */}
                            <div className="space-y-1.5">
                                <div>
                                    <label className="block font-display text-xs font-bold uppercase tracking-wider text-slate-800">
                                        5. Areas for Improvement
                                    </label>
                                    <p className="text-[11px] text-slate-500">Type comma-separated gaps or tap quick tags</p>
                                </div>
                                <input
                                    className="w-full border border-slate-200 rounded-xl p-2.5 text-xs sm:text-[13px] text-slate-900 focus:outline-none focus:border-[#0755E8] focus:ring-2 focus:ring-[#0755E8]/15"
                                    placeholder="e.g. Edge case verification, time complexity analysis"
                                    value={reviewForm.weaknesses}
                                    onChange={e => setReviewForm(prev => ({ ...prev, weaknesses: e.target.value }))}
                                />
                                <div className="flex flex-wrap gap-1.5 pt-0.5">
                                    {['Edge Cases Handling', 'Time Complexity Analysis', 'Database Schema Scaling', 'Clarifying Assumptions Early'].map((tag, i) => (
                                        <button
                                            key={i}
                                            type="button"
                                            onClick={() => {
                                                const current = reviewForm.weaknesses ? reviewForm.weaknesses.split(',').map(s => s.trim()) : [];
                                                if (!current.includes(tag)) {
                                                    setReviewForm(prev => ({
                                                        ...prev,
                                                        weaknesses: current.concat(tag).join(', ')
                                                    }));
                                                }
                                            }}
                                            className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 text-[11px] font-semibold border border-amber-200/80 transition-colors cursor-pointer"
                                        >
                                            + {tag}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* 6. DETAILED FEEDBACK & SUGGESTIONS */}
                            <div className="space-y-3.5">
                                <div>
                                    <label className="block font-display text-xs font-bold uppercase tracking-wider text-slate-800 mb-1">
                                        6. Written Evaluation &amp; Feedback
                                    </label>
                                    <textarea
                                        className="w-full border border-slate-200 rounded-xl p-3 text-xs sm:text-[13px] text-slate-900 focus:outline-none focus:border-[#0755E8] focus:ring-2 focus:ring-[#0755E8]/15 min-h-[84px]"
                                        placeholder="Detailed qualitative feedback on coding structure, approach, and interview execution..."
                                        value={reviewForm.feedback}
                                        onChange={e => setReviewForm(prev => ({ ...prev, feedback: e.target.value }))}
                                    ></textarea>
                                </div>

                                <div>
                                    <label className="block font-display text-xs font-bold uppercase tracking-wider text-slate-800 mb-1">
                                        7. Actionable Next Steps
                                    </label>
                                    <textarea
                                        className="w-full border border-slate-200 rounded-xl p-3 text-xs sm:text-[13px] text-slate-900 focus:outline-none focus:border-[#0755E8] focus:ring-2 focus:ring-[#0755E8]/15 min-h-[75px]"
                                        placeholder="Specific topics, algorithms, or resources for the candidate to review..."
                                        value={reviewForm.suggestions}
                                        onChange={e => setReviewForm(prev => ({ ...prev, suggestions: e.target.value }))}
                                    ></textarea>
                                </div>
                            </div>
                        </div>

                        {/* Modal Footer */}
                        <div className="px-4 sm:px-6 py-3 sm:py-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-slate-50/90 sticky bottom-0 z-10">
                            <span className="text-[11px] sm:text-xs text-emerald-700 font-medium text-center sm:text-left">
                                Payout releases to wallet upon submit
                            </span>
                            <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0">
                                <button
                                    type="button"
                                    onClick={handleCloseReviewModal}
                                    className="px-4 py-2 sm:py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-all cursor-pointer text-center whitespace-nowrap"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={handleSubmitReview}
                                    disabled={submittingReview}
                                    className="inline-flex items-center justify-center gap-1.5 px-4 sm:px-5 py-2 bg-[#0755E8] hover:bg-[#0645C7] text-white text-xs font-semibold rounded-xl shadow-sm transition-all cursor-pointer disabled:opacity-60 whitespace-nowrap"
                                >
                                    {submittingReview && <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />}
                                    <span>{submittingReview ? 'Saving...' : 'Submit Evaluation'}</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Google Meet Attach / Edit Modal */}
            {meetModalSession && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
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
                                        Session with {meetModalSession.candidateName || "Candidate"}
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
                                        {meetModalSession.topics?.[0] || "Mock Interview"}
                                    </span>
                                    <span className="text-slate-500 text-[11px]">
                                        {formatDateHeadingInTz(new Date(meetModalSession.startTime))} • {formatTimeInTz(new Date(meetModalSession.startTime))} - {formatTimeInTz(new Date(meetModalSession.endTime))}
                                    </span>
                                </div>
                                <span className="px-2 py-0.5 rounded-full bg-blue-100 text-[#0755E8] font-bold text-[10px]">
                                    {Math.max(1, differenceInMinutes(new Date(meetModalSession.endTime), new Date(meetModalSession.startTime)))} Mins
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

