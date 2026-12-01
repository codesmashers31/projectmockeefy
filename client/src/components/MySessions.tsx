import { useState, useEffect, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import { useNavigate, useLocation, Navigate } from "react-router-dom";
import { useSkeleton } from "../context/SkeletonContext";
import {
  Calendar,
  ChevronRight,
  ChevronDown,
  Sparkles,
  Briefcase,
  Award,
  Bookmark,
  Heart,
  Check,
  Star,
  X,
  MessageSquare,
  Clock,
  Send,
  Bell,
  CheckCircle2,
  BadgeCheck,
  AlertCircle,
  AlertTriangle,
  Loader2,
  Search,
  ArrowRight,
  Zap,
  Filter,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "../context/AuthContext";
import { useDataSync } from "../context/SocketContext";
import axios from '../lib/axios';
import { getProfileImageUrl } from "../lib/imageUtils";
import { formatScoreDisplay, formatDisplayName } from "../lib/utils";
import { MentorJobCard } from "./MentorJobCard";
import MySessionsSkeleton, { SessionCardSkeleton } from "./MySessionsSkeleton";
import { IdentityConfirmationModal } from "./IdentityConfirmationModal";
import { useCertificateVerification } from "../hooks/useCertificateVerification";
import Swal from "sweetalert2";

// --- Types ---
type ReviewInfo = {
  overallRating?: number;
  technicalRating?: number;
  communicationRating?: number;
  problemSolvingRating?: number;
  designRating?: number;
  behavioralRating?: number;
  feedback?: string;
  suggestions?: string;
  strengths?: string[];
  weaknesses?: string[];
  createdAt?: string;
};

type Session = {
  id: string;
  sessionId: string;
  expert: string;
  role: string;
  company: string;
  date: string;
  time: string;
  duration: string;
  status: string;
  score?: number;
  meetLink?: string;
  profileImage?: string | null;
  startTime?: string;
  endTime?: string;
  category?: string;
  expertId?: string;
  candidateId?: string;
  expertReview?: ReviewInfo | null;
  candidateReview?: ReviewInfo | null;
  feedbackRequested?: boolean;
  feedbackRequestedAt?: string | null;
  feedbackRequestCount?: number;
  firstFeedbackRequestedAt?: string | null;
  lastFeedbackRequestedAt?: string | null;
  allocatedCertificateId?: string | null;
  certificateId?: string | null;
  allocatedMilestone?: number | null;
};

function StatusBadge({ status }: { status: string }) {
  const s = (status || "").toLowerCase();
  if (s === "pending") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[10.5px] font-bold tracking-tight shadow-2xs shrink-0">
        <Clock className="w-3 h-3 text-amber-600 shrink-0" />
        <span>Pending Mentor Confirmation</span>
      </span>
    );
  }
  if (s === "completed") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[10.5px] font-bold tracking-tight shadow-2xs shrink-0">
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
        <span>Completed</span>
      </span>
    );
  }
  if (s === "live") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10.5px] font-black uppercase tracking-tight shadow-2xs shrink-0">
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping shrink-0" />
        <span>Live Now</span>
      </span>
    );
  }
  if (s === "cancelled") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 text-rose-600 border border-rose-200 text-[10.5px] font-bold tracking-tight shadow-2xs shrink-0">
        <span>Cancelled</span>
      </span>
    );
  }
  if (s === "expired") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 border border-slate-200 text-[10.5px] font-semibold tracking-tight shrink-0">
        <span>Expired</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EAF2FF] text-[#0755E8] border border-[#93B8FF]/70 text-[10.5px] font-bold tracking-tight shadow-2xs shrink-0">
      <span>{status || "Upcoming"}</span>
    </span>
  );
}

function SessionAvatar({
  name,
  profileImage,
  className
}: {
  name: string;
  profileImage?: string | null;
  className?: string;
}) {
  const [imageError, setImageError] = useState(false);
  const initial = (name || "E").trim().substring(0, 2).toUpperCase();
  const avatarUrl = getProfileImageUrl(profileImage, name);

  if (imageError || !avatarUrl) {
    return (
      <div className={`w-full h-full rounded-xl bg-[#EAF2FF] text-[#0755E8] flex items-center justify-center font-black uppercase text-xs ${className || ""}`}>
        {initial}
      </div>
    );
  }

  return (
    <img
      src={avatarUrl}
      alt={name}
      className={`w-full h-full object-cover object-top rounded-xl ${className || ""}`}
      onError={() => setImageError(true)}
    />
  );
}

function MySessionsSkeletonDesktop() {
  return (
    <tbody className="divide-y divide-slate-50">
      {Array.from({ length: 5 }).map((_, index) => (
        <tr key={`desktop-skeleton-${index}`} className="animate-pulse">
          <td className="px-6 py-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200/60 shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="h-3 w-48 bg-slate-100 rounded mb-2" />
                <div className="h-2.5 w-28 bg-slate-100 rounded" />
              </div>
            </div>
          </td>
          <td className="px-6 py-5 hidden sm:table-cell">
            <div className="h-3 w-24 bg-slate-100 rounded mb-2" />
            <div className="h-2.5 w-16 bg-slate-100 rounded" />
          </td>
          <td className="px-6 py-5">
            <div className="h-6 w-20 bg-slate-100 rounded-lg" />
          </td>
          <td className="px-6 py-5 text-right">
            <div className="h-8 w-24 bg-slate-100 rounded-lg ml-auto" />
          </td>
        </tr>
      ))}
    </tbody>
  );
}

function MySessionsSkeletonMobile() {
  return (
    <>
      {Array.from({ length: 4 }).map((_, index) => (
        <div key={`mobile-skeleton-${index}`} className="p-4 animate-pulse">
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200/60 shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="h-3 w-40 bg-slate-100 rounded mb-2" />
              <div className="h-2.5 w-28 bg-slate-100 rounded mb-2" />
              <div className="h-2.5 w-32 bg-slate-100 rounded" />
              <div className="mt-3 flex items-center justify-between gap-2">
                <div className="h-6 w-20 bg-slate-100 rounded-lg" />
                <div className="h-7 w-24 bg-slate-100 rounded-lg" />
              </div>
            </div>
          </div>
        </div>
      ))}
    </>
  );
}

/** Session is joinable from startTime until endTime (e.g. 2:00–2:30 → joinable until 2:30). */
function canJoinSession(session: Session): boolean {
  const st = (session.status || '').toLowerCase();
  if (['completed', 'cancelled', 'no-show', 'candidate_no_show', 'no_show', 'candidate_absent'].includes(st)) return false;
  const now = new Date();
  const start = session.startTime ? new Date(session.startTime) : null;
  const end = session.endTime ? new Date(session.endTime) : null;
  if (!start) return true;
  if (now < start) return false; // not started yet
  if (end && now > end) return false; // already ended → expire after endTime only
  return true; // now >= start && (no end || now <= end)
}

/** Expired only after endTime (e.g. 2:00–2:30 → Expired only after 2:30). */
function getDisplayStatus(session: Session): string {
  const st = (session.status || '').toLowerCase();
  if (st === 'pending') return 'Pending';
  if (st === 'completed') return 'Completed';
  if (st === 'cancelled') return 'Cancelled';
  if (['no-show', 'candidate_no_show', 'no_show', 'candidate_absent'].includes(st)) return 'No-Show';
  const now = new Date();
  const end = session.endTime ? new Date(session.endTime) : null;
  const start = session.startTime ? new Date(session.startTime) : null;
  if (end && now > end) return 'Expired';
  if (start && now >= start && (!end || now <= end)) return 'Live';
  return (session.status || '').charAt(0).toUpperCase() + (session.status || '').slice(1);
}

/** Session time (e.g. "3:45 PM") and countdown. Countdown runs 3 min before start; Join only when countdown done. */
function getSessionTimeAndCountdown(session: Session, now: Date): { timeLabel: string; countdown: string | null; joinable: boolean } {
  const start = session.startTime ? new Date(session.startTime) : null;
  const end = session.endTime ? new Date(session.endTime) : null;
  const timeLabel = start ? start.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' }) : (session.time || '—');
  const st = (session.status || '').toLowerCase();
  if (['completed', 'cancelled'].includes(st)) return { timeLabel, countdown: null, joinable: false };
  if (!start) return { timeLabel, countdown: null, joinable: true };
  if (end && now > end) return { timeLabel, countdown: null, joinable: false };
  if (now >= start && (!end || now <= end)) return { timeLabel, countdown: null, joinable: true };
  const diffMs = start.getTime() - now.getTime();
  const threeMinMs = 3 * 60 * 1000;
  if (diffMs > threeMinMs) {
    const days = Math.floor(diffMs / (24 * 60 * 60 * 1000));
    const hours = Math.floor((diffMs % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
    const minutes = Math.floor((diffMs % (60 * 60 * 1000)) / 60000);

    let countdownStr = "Starts in ";
    if (days > 0) {
      countdownStr += `${days}d ${hours}h`;
    } else if (hours > 0) {
      countdownStr += `${hours}h ${minutes}m`;
    } else {
      countdownStr += `${minutes} min`;
    }
    return { timeLabel, countdown: countdownStr, joinable: false };
  }
  const m = Math.floor(diffMs / 60000);
  const s = Math.floor((diffMs % 60000) / 1000);
  return { timeLabel, countdown: `Starts in ${m}:${s.toString().padStart(2, '0')}`, joinable: false };
}

const SessionCard: React.FC<{
  session: Session;
  now: Date;
  getDisplayStatus: (s: Session) => string;
  getSessionTimeAndCountdown: (s: Session, n: Date) => { timeLabel: string; countdown: string | null; joinable: boolean };
  setCertificateModalSession: (s: Session) => void;
  setReviewModalSession: (s: Session) => void;
  handleOpenReviewModal: (s: Session) => void;
  handleRequestFeedback: (id: string) => void;
  handleJoin: (s: Session) => void;
  getCompletedCountForCategory: (cat: string) => number;
  navigate: any;
  requestingFeedbackId?: string | null;
}> = ({
  session, now, getDisplayStatus, getSessionTimeAndCountdown, setCertificateModalSession, setReviewModalSession, handleOpenReviewModal, handleRequestFeedback, handleJoin, getCompletedCountForCategory, navigate, requestingFeedbackId
}) => {
  const displayStatus = getDisplayStatus(session);
  const { timeLabel, countdown, joinable } = getSessionTimeAndCountdown(session, now);
  const dateStr = session.startTime ? new Date(session.startTime).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' }) : '—';
  const expertProfileUrl = session.expertId ? `/expert-profile/${session.expertId}` : `/book-session?expertId=${session.expertId || ""}`;

  const displayTopic =
    session.topic && session.topic.trim().toLowerCase() !== (session.category || "").toLowerCase()
      ? session.topic
      : `${session.category || "Technical"} 1-on-1 Mock Interview`;

  return (
    <article className="group relative bg-white rounded-2xl border border-slate-200/90 hover:border-[#0755E8]/55 shadow-[0_2px_10px_-2px_rgba(15,23,42,0.06)] hover:shadow-[0_12px_28px_-6px_rgba(7,85,232,0.14)] hover:-translate-y-0.5 transition-all duration-200 p-3.5 sm:p-5 flex flex-col justify-between h-full w-full text-left box-border animate-saved-card">
      <div className="space-y-2.5 sm:space-y-3 flex-1 flex flex-col">
        {/* 1. Header: Avatar + Expert Name & Top Status Pill */}
        <div className="space-y-2">
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
              {/* Clickable Expert Avatar Frame with Signature Spark Accents */}
              <div
                onClick={() => session.expertId && navigate(expertProfileUrl)}
                className="relative shrink-0 cursor-pointer"
                title={`View ${session.expert}'s profile`}
              >
                {/* Three blue spark rays on top-left of avatar container */}
                <div className="absolute -top-1 -left-1 w-3.5 h-3.5 pointer-events-none select-none text-[#2563EB]">
                  <svg viewBox="0 0 16 16" fill="none" className="w-full h-full stroke-current" strokeWidth="2.4" strokeLinecap="round">
                    <line x1="2" y1="9" x2="0.5" y2="9" />
                    <line x1="3.5" y1="4.5" x2="1.5" y2="2.5" />
                    <line x1="9" y1="2" x2="9" y2="0.5" />
                  </svg>
                </div>

                {/* Light-blue double border wrapper with rounded square corners */}
                <div className="p-0.5 rounded-[14px] sm:rounded-[15px] border-2 border-[#D3E4FF] bg-white shadow-2xs group-hover:border-[#0755E8]/50 transition-colors">
                  <div className="w-10 h-10 sm:w-11 sm:h-11 min-w-[40px] min-h-[40px] sm:min-w-[44px] sm:min-h-[44px] rounded-[11px] sm:rounded-[12px] bg-slate-100 overflow-hidden flex items-center justify-center">
                    <SessionAvatar name={session.expert} profileImage={session.profileImage} />
                  </div>
                </div>

                {/* Status Indicator Dot */}
                <span className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white shadow-xs ${
                  displayStatus === 'Completed' ? 'bg-emerald-500' :
                  displayStatus === 'Live' ? 'bg-emerald-500 animate-pulse' :
                  displayStatus === 'Cancelled' ? 'bg-rose-500' : 'bg-blue-500'
                }`} />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  <h3
                    onClick={() => session.expertId && navigate(expertProfileUrl)}
                    className="font-extrabold text-slate-900 text-[15px] sm:text-base truncate group-hover:text-[#0755E8] transition-colors leading-tight cursor-pointer capitalize"
                    title={session.expert}
                  >
                    {formatDisplayName(session.expert)}
                  </h3>
                  <span title="Verified Interview Expert" className="inline-flex items-center shrink-0">
                    <BadgeCheck className="w-4 h-4 text-[#0755E8] fill-[#0755E8]/15" />
                  </span>
                </div>

                <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-500 font-medium truncate mt-1">
                  {session.company && (
                    <>
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-slate-100 font-bold text-slate-800 text-[11px] shrink-0 border border-slate-200/70 shadow-2xs">
                        {session.company}
                      </span>
                      <span className="text-slate-300">•</span>
                    </>
                  )}
                  <span className="truncate">{session.role || "Technical Expert"}</span>
                </div>
              </div>
            </div>

            {/* Status or Countdown Badge (Top Right) */}
            <div className="shrink-0 pt-0.5 whitespace-nowrap">
              {joinable ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-300/80 text-[10.5px] sm:text-[11px] font-bold tracking-tight shadow-2xs">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                  <span>Live Now</span>
                </span>
              ) : countdown ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#EAF2FF] text-[#0755E8] border border-[#93B8FF]/80 text-[10.5px] sm:text-[11px] font-bold tracking-tight shadow-2xs">
                  <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#0755E8]" />
                  <span>{countdown}</span>
                </span>
              ) : (
                <StatusBadge status={displayStatus} />
              )}
            </div>
          </div>

          {/* Mobile full-width Company + Role line (prevents "Se..." awkward cutoffs next to top-right badge) */}
          <div className="sm:hidden flex items-center gap-1.5 text-[11.5px] text-slate-600 font-medium min-w-0">
            {session.company && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 font-bold text-slate-800 text-[10.5px] shrink-0 border border-slate-200/80">
                {session.company}
              </span>
            )}
            <span className="truncate">{session.role || "Technical Expert"}</span>
          </div>
        </div>

        {/* 2. Schedule & Session Focus Details */}
        <div className="bg-[#F8FAFF] rounded-xl border border-slate-200/85 p-2.5 sm:p-3.5 space-y-2">
          {/* Clean Single-Row Schedule Bar */}
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-slate-800 whitespace-nowrap">
              <Calendar className="w-3.5 h-3.5 text-[#0755E8] shrink-0" />
              <span>{dateStr}</span>
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-slate-200/80 text-[11px] font-semibold text-slate-600 whitespace-nowrap shrink-0 tabular-nums shadow-2xs">
              <Clock className="w-3 h-3 text-[#0755E8] shrink-0" />
              <span>{timeLabel}</span>
            </span>
          </div>

          {/* Track Pill + Concise Focus Title */}
          <div className="pt-2 border-t border-slate-200/70 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#EAF2FF] text-[#0755E8] border border-blue-200/80 text-[10.5px] font-bold max-w-full">
                <Briefcase className="w-3 h-3 text-[#0755E8] shrink-0" />
                <span className="truncate">{session.category || "General Track"}</span>
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[11.5px] sm:text-xs text-slate-700 font-medium min-w-0">
              <Sparkles className="w-3.5 h-3.5 text-[#0755E8] shrink-0" />
              <span className="truncate font-semibold text-slate-800">{displayTopic}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Action Row */}
      <div className="w-full pt-3 mt-3 border-t border-slate-200/80">
        {displayStatus === 'Completed' ? (
          <div className="space-y-2 w-full">
            {/* Clean Always-2-Column Action Grid for Completed Sessions */}
            <div className="grid grid-cols-2 gap-2 w-full min-w-0">
              {/* Row 1, Col 1: Reviewed / Rate Expert */}
              {!session.candidateReview ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleOpenReviewModal(session);
                  }}
                  className="group/rate w-full h-9 px-2 sm:px-3 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300/90 rounded-xl text-[11px] sm:text-xs font-bold transition-all flex items-center justify-center gap-1 sm:gap-1.5 shadow-2xs hover:shadow-xs cursor-pointer active:scale-95 min-w-0"
                >
                  <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500 group-hover/rate:scale-110 transition-transform shrink-0" />
                  <span className="truncate">Rate Expert</span>
                </button>
              ) : (
                <div
                  className="w-full h-9 px-2 sm:px-3 bg-emerald-50 text-emerald-800 border border-emerald-300/90 rounded-xl text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1 sm:gap-1.5 shadow-2xs min-w-0"
                  title={session.candidateReview.feedback ? `Your feedback: ${session.candidateReview.feedback}` : "Review submitted"}
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span className="truncate">
                    Rated {session.candidateReview.overallRating ? `${formatScoreDisplay(session.candidateReview.overallRating)}★` : ""}
                  </span>
                </div>
              )}

              {/* Row 1, Col 2: Request Feedback / View Feedback / Feedback Requested / Send Reminder */}
              {session.expertReview ? (
                <button
                  type="button"
                  onClick={() => setCertificateModalSession(session)}
                  className="group/view w-full h-9 px-2 sm:px-3 bg-[#EAF2FF] hover:bg-[#D9E8FF] text-[#0755E8] border border-[#93B8FF]/90 rounded-xl text-[11px] sm:text-xs font-bold transition-all flex items-center justify-center gap-1 sm:gap-1.5 shadow-2xs hover:shadow-xs cursor-pointer active:scale-95 min-w-0"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-[#0755E8] group-hover/view:scale-110 transition-transform shrink-0" />
                  <span className="sm:hidden truncate">Feedback</span>
                  <span className="hidden sm:inline truncate">View Feedback</span>
                </button>
              ) : (() => {
                const reqCount = session.feedbackRequestCount ?? (session.feedbackRequested ? 1 : 0);
                const firstReqTime = session.firstFeedbackRequestedAt
                  ? new Date(session.firstFeedbackRequestedAt).getTime()
                  : (session.feedbackRequestedAt ? new Date(session.feedbackRequestedAt).getTime() : 0);
                const lastReqTime = session.lastFeedbackRequestedAt
                  ? new Date(session.lastFeedbackRequestedAt).getTime()
                  : (session.feedbackRequestedAt ? new Date(session.feedbackRequestedAt).getTime() : 0);
                const nowTime = now.getTime();
                const TWELVE_HOURS = 12 * 60 * 60 * 1000;
                const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000;

                // Case 0: No requests yet or 24h rolling cycle reset
                if (reqCount === 0 || (reqCount >= 2 && firstReqTime && (nowTime - firstReqTime >= TWENTY_FOUR_HOURS))) {
                  return (
                    <button
                      type="button"
                      disabled={requestingFeedbackId === session.sessionId}
                      onClick={() => handleRequestFeedback(session.sessionId)}
                      className="group/req w-full h-9 px-2 sm:px-3 bg-white hover:bg-slate-50 text-slate-700 hover:text-[#0755E8] border border-slate-300 hover:border-[#0755E8]/40 rounded-xl text-[11px] sm:text-xs font-bold transition-all flex items-center justify-center gap-1 sm:gap-1.5 shadow-2xs hover:shadow-xs cursor-pointer active:scale-95 min-w-0 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {requestingFeedbackId === session.sessionId ? <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0755E8] shrink-0" /> : <Send className="w-3.5 h-3.5 text-[#0755E8] shrink-0" />}
                      <span className="sm:hidden truncate">{requestingFeedbackId === session.sessionId ? "Sending..." : "Get Feedback"}</span>
                      <span className="hidden sm:inline truncate">{requestingFeedbackId === session.sessionId ? "Requesting..." : "Request Feedback"}</span>
                    </button>
                  );
                }

                // Case 1: First request sent. Next reminder available after 12h
                if (reqCount === 1) {
                  const elapsed = lastReqTime ? (nowTime - lastReqTime) : 0;
                  if (elapsed < TWELVE_HOURS) {
                    const remMs = TWELVE_HOURS - elapsed;
                    const totalRemSec = Math.max(0, Math.ceil(remMs / 1000));
                    const remH = Math.floor(totalRemSec / 3600);
                    const remM = Math.floor((totalRemSec % 3600) / 60);
                    const remS = totalRemSec % 60;
                    const timeStr = remH > 0 ? `${remH}h ${remM}m` : `${remM}m ${remS}s`;
                    return (
                      <button
                        disabled
                        title={`You can send another reminder in ${remH}h ${remM}m`}
                        className="w-full h-9 px-2 sm:px-2.5 bg-slate-50 border border-slate-300 text-slate-400 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-not-allowed min-w-0"
                      >
                        <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate text-[11px]">Reminder in {timeStr}</span>
                      </button>
                    );
                  } else {
                    // Exactly 12 hours or more elapsed -> automatically enable "Send Reminder" without refresh!
                    return (
                      <button
                        type="button"
                        disabled={requestingFeedbackId === session.sessionId}
                        onClick={() => handleRequestFeedback(session.sessionId)}
                        className="group/rem w-full h-9 px-2.5 sm:px-3 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-2xs hover:shadow-xs cursor-pointer active:scale-95 min-w-0 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {requestingFeedbackId === session.sessionId ? <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-600 shrink-0" /> : <Bell className="w-3.5 h-3.5 text-amber-600 shrink-0 group-hover/rem:scale-110 transition-transform" />}
                        <span className="truncate">{requestingFeedbackId === session.sessionId ? "Sending..." : "Send Reminder"}</span>
                      </button>
                    );
                  }
                }

                // Case 2: Max 2 requests sent within current 24-hour cycle
                const elapsed24 = firstReqTime ? (nowTime - firstReqTime) : 0;
                const rem24Ms = Math.max(0, TWENTY_FOUR_HOURS - elapsed24);
                const totalRemMinutes = Math.max(0, Math.ceil(rem24Ms / 60000));
                const rem24H = Math.floor(totalRemMinutes / 60);
                const rem24M = totalRemMinutes % 60;
                return (
                  <button
                    disabled
                    title={`Max 2 requests per 24 hours. Resets in ${rem24H}h ${rem24M}m`}
                    className="w-full h-9 px-2 sm:px-2.5 bg-slate-50 border border-slate-300 text-slate-400 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-not-allowed min-w-0"
                  >
                    <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate text-[11px]">Feedback Requested</span>
                  </button>
                );
              })()}

              {/* Row 2, Col 1: Certificate */}
              <button
                type="button"
                onClick={() => {
                  // Alert if user hasn't rated the expert yet
                  if (!session.candidateReview) {
                    Swal.fire({
                      icon: "warning",
                      title: "Rate the Expert First!",
                      html: `
                        <div style="font-size: 13.5px; color: #475569; line-height: 1.6; text-align: center;">
                          <p style="margin-bottom: 8px;">
                            Please review and rate your expert <strong>${session.expert || "interviewer"}</strong> to unlock and access your certificate!
                          </p>
                          <p style="font-size: 12px; color: #64748b;">
                            Submitting your rating unlocks certificate eligibility and verifies your interview participation.
                          </p>
                        </div>
                      `,
                      showCancelButton: true,
                      confirmButtonText: "⭐ Rate Expert Now",
                      cancelButtonText: "Later",
                      confirmButtonColor: "#F59E0B",
                      cancelButtonColor: "#94A3B8",
                      customClass: {
                        popup: "rounded-2xl shadow-xl",
                        confirmButton: "rounded-xl font-bold px-4 py-2",
                        cancelButton: "rounded-xl font-semibold px-4 py-2",
                      },
                    }).then((result) => {
                      if (result.isConfirmed) {
                        handleOpenReviewModal(session);
                      }
                    });
                    return;
                  }

                  if (session.allocatedCertificateId) {
                    const targetSessionId = session.sessionId || session.id;
                    const targetCertId = session.allocatedCertificateId;
                    navigate(
                      `/certificates?certId=${encodeURIComponent(targetCertId)}&sessionId=${encodeURIComponent(targetSessionId)}`,
                      {
                        state: {
                          selectedCertId: targetCertId,
                          selectedSessionId: targetSessionId,
                          expertId: session.expertId,
                          expertName: session.expert,
                          category: session.category,
                        },
                      }
                    );
                  } else {
                    Swal.fire({
                      icon: "info",
                      title: "Expert Rated Successfully!",
                      html: `
                        <div style="font-size: 13.5px; color: #475569; line-height: 1.6; text-align: center;">
                          <p style="margin-bottom: 8px;">
                            You have completed and reviewed this session!
                          </p>
                          <p style="font-size: 12.5px; color: #64748b;">
                            Official certificates are earned when you complete <strong>3 qualifying sessions</strong> in <strong>${session.category || "this domain"}</strong>.
                          </p>
                        </div>
                      `,
                      showCancelButton: true,
                      confirmButtonText: "View Certificate Journey",
                      cancelButtonText: "Close",
                      confirmButtonColor: "#0755E8",
                      cancelButtonColor: "#94A3B8",
                      customClass: {
                        popup: "rounded-2xl shadow-xl",
                        confirmButton: "rounded-xl font-bold px-4 py-2",
                        cancelButton: "rounded-xl font-semibold px-4 py-2",
                      },
                    }).then((res) => {
                      if (res.isConfirmed) {
                        navigate("/certificates");
                      }
                    });
                  }
                }}
                className={`w-full h-9 px-2 sm:px-3 rounded-xl text-[11px] sm:text-xs font-bold transition-all flex items-center justify-center gap-1 sm:gap-1.5 shadow-2xs min-w-0 ${
                  session.allocatedCertificateId
                    ? "bg-gradient-to-r from-indigo-50 to-blue-50 hover:from-indigo-100 hover:to-blue-100 text-indigo-700 border border-indigo-300 shadow-2xs cursor-pointer active:scale-95"
                    : "bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 cursor-pointer"
                }`}
                title={
                  session.allocatedCertificateId
                    ? "View your official completion certificate"
                    : "Certificate not yet issued for this session"
                }
              >
                <Award className={`w-3.5 h-3.5 shrink-0 ${session.allocatedCertificateId ? "text-indigo-600" : "text-slate-500"}`} />
                <span className="truncate">{session.allocatedCertificateId ? "Certificate" : "Not Issued"}</span>
              </button>

              {/* Row 2, Col 2: Book Again (Primary Action Button) */}
              <button
                type="button"
                onClick={() => session.expertId ? navigate(`/book-session?expertId=${session.expertId}`) : navigate('/find-mentor')}
                className="group/book w-full h-9 px-2 sm:px-3 bg-gradient-to-r from-[#0755E8] to-[#0A47B8] hover:from-[#0645C7] hover:to-[#083CA3] text-white rounded-xl text-[11px] sm:text-xs font-bold transition-all flex items-center justify-center gap-1 shadow-[0_2px_8px_rgba(7,85,232,0.25)] hover:shadow-[0_4px_12px_rgba(7,85,232,0.32)] cursor-pointer active:scale-95 min-w-0"
              >
                <span className="truncate">Book Again</span>
                <ChevronRight className="w-3.5 h-3.5 text-white/90 group-hover/book:translate-x-0.5 transition-all shrink-0 stroke-[2.5]" />
              </button>
            </div>

            {session.candidateReview && (
              <div className="flex items-center justify-between px-1 text-[11px] font-semibold text-slate-500 pt-0.5">
                <span className="flex items-center gap-1">
                  <Check className="w-3 h-3 text-emerald-600" /> Feedback submitted
                </span>
                <span className="inline-flex items-center gap-1 text-amber-600 font-bold bg-amber-50 border border-amber-200/70 px-2 py-0.5 rounded-md">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                  {formatScoreDisplay(session.candidateReview.overallRating)} / 5
                </span>
              </div>
            )}
          </div>
        ) : displayStatus === 'No-Show' ? (
          <div className="space-y-2.5 w-full">
            <div className="p-3 bg-amber-50/80 border border-amber-200/90 rounded-xl text-xs text-amber-900 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-amber-800">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Interview Marked as Absent</span>
              </div>
              <p className="text-[11px] text-amber-700 leading-relaxed">
                You were marked as absent for this scheduled interview. Under platform policy, unattended sessions do not count toward certificate eligibility and are non-refundable.
              </p>
            </div>
            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-[11px] font-semibold text-slate-400">
                Ineligible for certificate credit
              </span>
              <button
                type="button"
                onClick={() => session.expertId ? navigate(`/book-session?expertId=${session.expertId}`) : navigate('/find-mentor')}
                className="h-8.5 px-3.5 bg-[#EAF2FF] hover:bg-[#D9E8FF] text-[#0755E8] border border-[#93B8FF]/70 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs active:scale-95"
              >
                Book New Session
              </button>
            </div>
          </div>
        ) : displayStatus === 'Cancelled' ? (
          <button
            type="button"
            onClick={() => session.expertId ? navigate(`/book-session?expertId=${session.expertId}`) : navigate('/find-mentor')}
            className="w-full h-9 px-4 bg-white hover:bg-slate-50 text-slate-700 hover:text-[#0755E8] border border-slate-300 hover:border-[#0755E8]/40 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs active:scale-95"
          >
            <span>Book Another Interview Expert</span>
            <ChevronRight className="w-3.5 h-3.5 stroke-[2.5]" />
          </button>
        ) : joinable ? (
          <button
            type="button"
            onClick={() => handleJoin(session)}
            className="w-full h-10 px-5 bg-gradient-to-r from-[#0755E8] to-[#0645C7] hover:from-[#0645C7] hover:to-[#0538A8] text-white rounded-xl text-xs sm:text-sm font-black transition-all shadow-md shadow-[#0755E8]/20 flex items-center justify-center gap-2 active:scale-98 cursor-pointer"
          >
            <span className="w-2.5 h-2.5 rounded-full bg-white animate-ping" />
            <span>Join Live Interview Meeting</span>
            <ChevronRight className="w-4 h-4 stroke-[3]" />
          </button>
        ) : countdown ? (
          <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200/90 text-[11.5px] sm:text-xs font-medium text-slate-600 min-w-0">
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
              </span>
              <span className="truncate">Link activates at start time</span>
            </div>
            <button
              type="button"
              onClick={() => session.expertId && navigate(expertProfileUrl)}
              className="group/exp h-9 px-3.5 sm:px-4 bg-[#EAF2FF] hover:bg-[#0755E8] active:bg-[#0645C7] text-[#0755E8] hover:text-white border border-[#93B8FF]/90 hover:border-[#0755E8] rounded-xl text-xs font-bold transition-all duration-200 shrink-0 cursor-pointer shadow-2xs hover:shadow-xs active:scale-95 flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <span>View Expert</span>
              <ChevronRight className="w-3.5 h-3.5 text-[#0755E8] group-hover/exp:text-white group-hover/exp:translate-x-0.5 transition-all duration-200 stroke-[2.5]" />
            </button>
          </div>
        ) : (
          <div className="w-full flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-400">
              {displayStatus === 'Expired' ? 'Session Expired' : displayStatus}
            </span>
            <button
              type="button"
              onClick={() => session.expertId ? navigate(`/book-session?expertId=${session.expertId}`) : navigate('/find-mentor')}
              className="h-9 px-4 bg-[#EAF2FF] hover:bg-[#D9E8FF] text-[#0755E8] border border-[#93B8FF]/70 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs active:scale-95"
            >
              Book Again
            </button>
          </div>
        )}
      </div>
    </article>
  );
};

const MySessions = ({
  initialViewOverride,
  showSkeletons: propShowSkeletons,
}: {
  initialViewOverride?: 'overview' | 'jobs' | 'saved';
  showSkeletons?: boolean;
} = {}) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const location = useLocation();
  const { data: verificationData, confirmIdentity: confirmIdentityApi, refreshVerification } = useCertificateVerification();
  const [showIdentityModal, setShowIdentityModal] = useState(false);
  const [pendingJoinSession, setPendingJoinSession] = useState<Session | null>(null);
  const searchParams = new URLSearchParams(location.search);
  const initialView = (initialViewOverride || (searchParams.get('view') as any) || 'overview') as any;

  // If logged-in user is an expert viewing sessions (not saved experts), redirect to expert sessions
  if (user?.userType?.toLowerCase() === "expert" && initialView !== "saved") {
    return <Navigate to="/dashboard/sessions" replace />;
  }

  const [activeView, setActiveView] = useState(initialView);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [initialMountLoading, setInitialMountLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [requestingFeedbackId, setRequestingFeedbackId] = useState<string | null>(null);
  const [joiningSessionId, setJoiningSessionId] = useState<string | null>(null);

  const { showSkeletons: contextShowSkeletons } = useSkeleton();

  useEffect(() => {
    setInitialMountLoading(true);
    const timer = setTimeout(() => {
      setInitialMountLoading(false);
    }, 700);
    return () => clearTimeout(timer);
  }, [location.pathname]);

  useEffect(() => {
    if (initialViewOverride) {
      setActiveView(initialViewOverride);
      return;
    }
    const view = new URLSearchParams(location.search).get('view');
    if (view === 'certificates') {
      navigate('/certificates', { replace: true });
      return;
    }
    if (view) {
      setActiveView(view as any);
    } else {
      setActiveView('overview');
    }
  }, [location.pathname, location.search, initialViewOverride, navigate]);

  const [savedExperts, setSavedExperts] = useState<any[]>([]);
  const [reviewModalSession, setReviewModalSession] = useState<Session | null>(null);
  const [certificateModalSession, setCertificateModalSession] = useState<Session | null>(null);
  const [reviewForm, setReviewForm] = useState({
    overallRating: 0,
    feedback: "",
  });
  const [formError, setFormError] = useState<string>("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const handleOpenReviewModal = (session: Session) => {
    if (session.candidateReview) {
      toast.info("A review has already been submitted for this session.");
      return;
    }
    setReviewForm({
      overallRating: 0,
      feedback: "",
    });
    setFormError("");
    setReviewModalSession(session);
  };

  const handleCloseReviewModal = () => {
    if (submittingReview) return;
    setReviewModalSession(null);
    setFormError("");
  };

  const handleRatingChange = (val: number) => {
    setReviewForm((prev) => ({
      ...prev,
      overallRating: val,
    }));
    setFormError("");
  };

  useEffect(() => {
    if (!reviewModalSession) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submittingReview) {
        handleCloseReviewModal();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [reviewModalSession, submittingReview]);
  const [now, setNow] = useState(() => new Date());

  const [statusFilter, setStatusFilter] = useState<'all' | 'upcoming' | 'completed' | 'cancelled'>('all');

  // Bookings list: newest first
  const sortedSessions = useMemo(() => {
    return [...sessions].sort(
      (a, b) => new Date(b.startTime || 0).getTime() - new Date(a.startTime || 0).getTime()
    );
  }, [sessions]);

  const upcomingCount = useMemo(() => {
    return sessions.filter(s => {
      const st = (s.status || '').toLowerCase();
      if (['completed', 'cancelled'].includes(st)) return false;
      const end = s.endTime ? new Date(s.endTime) : null;
      if (end && now > end) return false;
      return true;
    }).length;
  }, [sessions, now]);

  const completedCount = useMemo(() => {
    return sessions.filter(s => (s.status || '').toLowerCase() === 'completed').length;
  }, [sessions]);

  const cancelledCount = useMemo(() => {
    return sessions.filter(s => (s.status || '').toLowerCase() === 'cancelled').length;
  }, [sessions]);

  const initialSearchQuery = (searchParams.get("q") || searchParams.get("search") || "");
  const [liveSearchQuery, setLiveSearchQuery] = useState(initialSearchQuery);

  // Sync with URL when location.search changes
  useEffect(() => {
    const q = searchParams.get("q") || searchParams.get("search") || "";
    setLiveSearchQuery(q);
  }, [location.search]);

  // Sync immediately with real-time navbar typing (0ms instant response)
  useEffect(() => {
    const handleLiveSearch = (e: any) => {
      if (typeof e.detail?.query === "string") {
        setLiveSearchQuery(e.detail.query);
      }
    };
    window.addEventListener("nav-search-change", handleLiveSearch);
    return () => window.removeEventListener("nav-search-change", handleLiveSearch);
  }, []);

  const sessionSearchQuery = liveSearchQuery.trim().toLowerCase();
  const savedSearchQuery = liveSearchQuery.trim().toLowerCase();

  const filteredSessions = useMemo(() => {
    let result = sortedSessions;
    if (statusFilter === 'upcoming') {
      result = sortedSessions.filter(s => {
        const st = (s.status || '').toLowerCase();
        if (['completed', 'cancelled'].includes(st)) return false;
        const end = s.endTime ? new Date(s.endTime) : null;
        if (end && now > end) return false;
        return true;
      });
    } else if (statusFilter === 'completed') {
      result = sortedSessions.filter(s => (s.status || '').toLowerCase() === 'completed');
    } else if (statusFilter === 'cancelled') {
      result = sortedSessions.filter(s => (s.status || '').toLowerCase() === 'cancelled');
    }

    if (sessionSearchQuery) {
      result = result.filter(s => {
        const expertName = (s.expert || '').toLowerCase();
        const role = (s.role || '').toLowerCase();
        const company = (s.company || '').toLowerCase();
        const topic = (s.topic || '').toLowerCase();
        const category = (s.category || '').toLowerCase();
        const sessionId = (s.sessionId || s.id || '').toLowerCase();
        return (
          expertName.includes(sessionSearchQuery) ||
          role.includes(sessionSearchQuery) ||
          company.includes(sessionSearchQuery) ||
          topic.includes(sessionSearchQuery) ||
          category.includes(sessionSearchQuery) ||
          sessionId.includes(sessionSearchQuery)
        );
      });
    }

    return result;
  }, [sortedSessions, statusFilter, now, sessionSearchQuery]);

  const [savedCategoryFilter, setSavedCategoryFilter] = useState("All");
  const [savedSortBy, setSavedSortBy] = useState("default");
  const [localSavedSearch, setLocalSavedSearch] = useState("");

  const effectiveSavedSearch = (localSavedSearch || liveSearchQuery).trim().toLowerCase();

  const savedCategories = useMemo(() => {
    const counts: Record<string, number> = {};
    savedExperts.forEach((exp: any) => {
      const cat = exp.category || exp.personalInformation?.category || "General";
      counts[cat] = (counts[cat] || 0) + 1;
    });
    return counts;
  }, [savedExperts]);

  const availableNowCount = useMemo(() => {
    return savedExperts.filter((exp: any) => {
      const active = (exp.activeTime || "").toLowerCase();
      return active.includes("today") || active.includes("now") || exp.isOnline;
    }).length;
  }, [savedExperts]);

  const avgSavedRating = useMemo(() => {
    if (savedExperts.length === 0) return "5.0";
    const sum = savedExperts.reduce((acc, curr) => acc + (Number(curr.rating) || 4.9), 0);
    return (sum / savedExperts.length).toFixed(1);
  }, [savedExperts]);

  const filteredSavedExperts = useMemo(() => {
    let list = [...savedExperts];

    // 1. Search Query Filter
    if (effectiveSavedSearch) {
      list = list.filter((expert: any) => {
        const name = (expert.name || expert.personalInformation?.name || "").toLowerCase();
        const role = (expert.role || expert.professionalDetails?.currentRole || "").toLowerCase();
        const company = (expert.company || expert.professionalDetails?.currentCompany || "").toLowerCase();
        const category = (expert.category || expert.personalInformation?.category || "").toLowerCase();
        const bio = (expert.bio || expert.professionalDetails?.bio || "").toLowerCase();
        const skills = Array.isArray(expert.skills)
          ? expert.skills.join(" ").toLowerCase()
          : Array.isArray(expert.skillsAndExpertise?.domains)
          ? expert.skillsAndExpertise.domains.join(" ").toLowerCase()
          : "";
        return (
          name.includes(effectiveSavedSearch) ||
          role.includes(effectiveSavedSearch) ||
          company.includes(effectiveSavedSearch) ||
          category.includes(effectiveSavedSearch) ||
          bio.includes(effectiveSavedSearch) ||
          skills.includes(effectiveSavedSearch)
        );
      });
    }

    // 2. Track / Category Filter
    if (savedCategoryFilter !== "All") {
      list = list.filter((expert: any) => {
        const cat = (expert.category || expert.personalInformation?.category || "").toLowerCase().trim();
        return cat === savedCategoryFilter.toLowerCase().trim();
      });
    }

    // 3. Sort Order
    list.sort((a: any, b: any) => {
      if (savedSortBy === "rating") {
        return (Number(b.rating) || 0) - (Number(a.rating) || 0);
      }
      if (savedSortBy === "price-low") {
        const priceA = a.minPrice ?? parseInt(String(a.price || 0).replace(/[^\d]/g, ""), 10) ?? 0;
        const priceB = b.minPrice ?? parseInt(String(b.price || 0).replace(/[^\d]/g, ""), 10) ?? 0;
        return priceA - priceB;
      }
      if (savedSortBy === "price-high") {
        const priceA = a.minPrice ?? parseInt(String(a.price || 0).replace(/[^\d]/g, ""), 10) ?? 0;
        const priceB = b.minPrice ?? parseInt(String(b.price || 0).replace(/[^\d]/g, ""), 10) ?? 0;
        return priceB - priceA;
      }
      if (savedSortBy === "experience") {
        const getExpYears = (m: any) => {
          const match = String(m.experience || "").match(/\d+/);
          return match ? parseInt(match[0], 10) : 0;
        };
        return getExpYears(b) - getExpYears(a);
      }
      return 0; // Default: Recently Saved
    });

    return list;
  }, [savedExperts, effectiveSavedSearch, savedCategoryFilter, savedSortBy]);

  const PAGE_SIZE = 10;
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(filteredSessions.length / PAGE_SIZE));
  const isUserPaginationAction = useRef(false);
  const sessionsTopAnchorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Ordinary filter changes reset to page 1 WITHOUT triggering pagination scroll reset
    setPage(1);
  }, [filteredSessions.length, statusFilter]);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  // PART 9: After user navigates pagination (Next / Prev), reset scroll to top of sessions content
  useEffect(() => {
    if (isUserPaginationAction.current) {
      isUserPaginationAction.current = false;
      // 1. If an internal scroll container exists (overflow-y auto/scroll), reset it
      let node: HTMLElement | null = sessionsTopAnchorRef.current?.parentElement || null;
      let handledByContainer = false;
      while (node && node !== document.body) {
        const style = window.getComputedStyle(node);
        if (node.scrollHeight > node.clientHeight && (style.overflowY === 'auto' || style.overflowY === 'scroll')) {
          node.scrollTo({ top: 0, behavior: 'smooth' });
          handledByContainer = true;
          break;
        }
        node = node.parentElement;
      }

      // 2. Document-level scroll to the top of the sessions content
      if (sessionsTopAnchorRef.current) {
        const rect = sessionsTopAnchorRef.current.getBoundingClientRect();
        const targetY = window.scrollY + rect.top - 84; // 84px offset for sticky navbar
        window.scrollTo({
          top: Math.max(0, targetY),
          behavior: 'smooth'
        });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  }, [page]);

  const handlePageChange = (newPage: number) => {
    if (newPage === page || newPage < 1 || newPage > totalPages) return;
    isUserPaginationAction.current = true;
    setPage(newPage);
  };

  const pageStartIdx = (page - 1) * PAGE_SIZE;
  const pageEndIdx = Math.min(filteredSessions.length, pageStartIdx + PAGE_SIZE);
  const pagedSessions = filteredSessions.slice(pageStartIdx, pageEndIdx);

  // Tick every second when on overview and there are upcoming sessions (for countdown)
  useEffect(() => {
    if (activeView !== 'overview' || sessions.length === 0) return;
    const hasUpcoming = sessions.some(s => {
      if (['Completed', 'Cancelled'].includes(s.status)) return false;
      const start = s.startTime ? new Date(s.startTime) : null;
      const end = s.endTime ? new Date(s.endTime) : null;
      const n = new Date();
      return start && n < start || (start && end && n >= start && n <= end);
    });
    if (!hasUpcoming) return;
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, [activeView, sessions]);

  const fetchSessions = async () => {
    const userId = user?.id || user?._id;
    if (!userId) {
      window.dispatchEvent(new CustomEvent("page-loading-state", { detail: { loading: false } }));
      return;
    }
    window.dispatchEvent(new CustomEvent("page-loading-state", { detail: { loading: true } }));
    try {
      const res = await axios.get(`/api/sessions/candidate/${userId}`);
      if (res.data) {
        const mapped = res.data.map((s: any) => ({
          id: s._id,
          sessionId: s.sessionId,
          expert: s.expertDetails?.name || s.expertName || 'Expert',
          role: s.expertDetails?.role || s.role || 'Tech Expert',
          company: s.expertDetails?.company || s.company || '',
          profileImage: s.expertDetails?.profileImage || s.profileImage || null,
          category: s.category || s.expertDetails?.category || 'IT',
          topic: s.skill || (s.topics && s.topics[0]) || 'Interview Simulation',
          startTime: s.startTime,
          endTime: s.endTime,
          time: new Date(s.startTime).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' }),
          status: (s.status || '').charAt(0).toUpperCase() + (s.status || '').slice(1),
          score: s.expertReview?.overallRating != null ? s.expertReview.overallRating * 20 : undefined,
          expertId: s.expertId,
          candidateId: s.candidateId,
          expertReview: s.expertReview || null,
          candidateReview: s.candidateReview || null,
          meetLink: s.meetingLink || undefined,
          meetingLink: s.meetingLink || undefined,
          allocatedCertificateId: s.allocatedCertificateId || s.certificateId || null,
          allocatedMilestone: s.allocatedMilestone || null,
          certificateId: s.certificateId || s.allocatedCertificateId || null,
          feedbackRequested: Boolean(s.feedbackRequested),
          feedbackRequestedAt: s.feedbackRequestedAt || null,
          feedbackRequestCount: Number(s.feedbackRequestCount || (s.feedbackRequested ? 1 : 0)),
          firstFeedbackRequestedAt: s.firstFeedbackRequestedAt || s.feedbackRequestedAt || null,
          lastFeedbackRequestedAt: s.lastFeedbackRequestedAt || s.feedbackRequestedAt || null,
        }));
        setSessions(mapped);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
      window.dispatchEvent(new CustomEvent("page-loading-state", { detail: { loading: false } }));
    }
  };

  // Real-time synchronization for candidate bookings (registered at component level)
  useDataSync(['SESSION_CREATED', 'SESSION_UPDATED', 'RECONNECTED'], () => {
    console.log('[MySessions] Real-time session sync event received');
    fetchSessions();
  });

  const loadSavedExperts = async () => {
    let list: any[] = [];
    try {
      const saved = localStorage.getItem("savedExperts");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          list = parsed;
        }
      }
    } catch {
      list = [];
    }

    // If local list is empty and user is logged in, try fetching from backend
    const userId = user?.id || user?._id;
    if (list.length === 0 && userId) {
      try {
        const res = await axios.get("/api/user/saved-experts");
        if (res.data?.success && Array.isArray(res.data?.data)) {
          list = res.data.data.map((item: any) => {
            const exp = item.expertId || item;
            return {
              id: exp._id || item._id,
              expertID: exp._id || item._id,
              name: exp.personalInformation?.userName || exp.name || "Interview Expert",
              role: exp.professionalDetails?.title || exp.role || "Consultant",
              company: exp.professionalDetails?.company || exp.company || "",
              avatar: getProfileImageUrl(exp.profileImage, exp.personalInformation?.userName || exp.name),
              rating: exp.metrics?.avgRating || 4.9,
              reviews: exp.metrics?.totalReviews || 0,
              price: exp.price ? String(exp.price) : "799",
              skills: exp.skillsAndExpertise?.domains || exp.skills || ["Mock Interview"],
              experience: exp.professionalDetails?.totalExperience ? `${exp.professionalDetails.totalExperience} yrs` : "5+ yrs",
              location: exp.personalInformation?.city || "Remote",
              isVerified: true,
              totalSessions: exp.metrics?.totalSessions || 10,
              category: exp.personalInformation?.category || "IT",
            };
          });
          if (list.length > 0) {
            localStorage.setItem("savedExperts", JSON.stringify(list));
            window.dispatchEvent(new Event("storage"));
            window.dispatchEvent(new CustomEvent("saved-experts-updated"));
          }
        }
      } catch (err) {
        console.error("Failed to load saved experts from backend:", err);
      }
    }

    setSavedExperts(list);
  };

  useEffect(() => {
    if ((user?.id || user?._id) && activeView !== 'saved') {
      fetchSessions();
    } else {
      setLoading(false);
      window.dispatchEvent(new CustomEvent("page-loading-state", { detail: { loading: false } }));
    }
    loadSavedExperts();

    const handleStorageChange = () => {
      loadSavedExperts();
    };

    window.addEventListener("storage", handleStorageChange);
    window.addEventListener("saved-experts-updated", handleStorageChange);
    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("saved-experts-updated", handleStorageChange);
    };
  }, [user?.id, user?._id, activeView]);

  const handleJoin = (session: Session) => {
    if (joiningSessionId) return;
    setJoiningSessionId(session.sessionId);
    try {
      // Intercept if approaching third qualifying interview and recipient name confirmation is required
      if (verificationData?.confirmationRequired) {
        setPendingJoinSession(session);
        setShowIdentityModal(true);
        return;
      }
      navigate(`/live-meeting/${session.sessionId}`, { state: { session } });
    } finally {
      setTimeout(() => setJoiningSessionId(null), 1000);
    }
  };

  const handleIdentityConfirmed = async () => {
    setShowIdentityModal(false);
    await refreshVerification();
    if (pendingJoinSession) {
      const sessionToJoin = pendingJoinSession;
      setPendingJoinSession(null);
      navigate(`/live-meeting/${sessionToJoin.sessionId}`, { state: { session: sessionToJoin } });
    }
  };

  const handleRequestFeedback = async (sessionId: string) => {
    if (requestingFeedbackId) return;
    setRequestingFeedbackId(sessionId);
    try {
      const res = await axios.post(`/api/sessions/${sessionId}/request-feedback`);
      if (res.data.success) {
        toast.success(res.data.message || "Feedback requested successfully.");
        const updated = res.data.session;
        // Update local session status/flag
        setSessions(prev => prev.map(s => s.sessionId === sessionId ? {
          ...s,
          feedbackRequested: true,
          feedbackRequestCount: updated?.feedbackRequestCount || (s.feedbackRequestCount || 0) + 1,
          feedbackRequestedAt: updated?.feedbackRequestedAt || new Date().toISOString(),
          firstFeedbackRequestedAt: updated?.firstFeedbackRequestedAt || s.firstFeedbackRequestedAt || new Date().toISOString(),
          lastFeedbackRequestedAt: updated?.lastFeedbackRequestedAt || new Date().toISOString(),
        } : s));
      } else {
        toast.error(res.data.message || "Failed to request feedback.");
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err.response?.data?.message || "Failed to request feedback.");
    } finally {
      setRequestingFeedbackId(null);
    }
  };

  const getCompletedCountForCategory = (categoryName: string) => {
    return sessions.filter(
      (s) =>
        (s.status || "").toLowerCase() === "completed" &&
        (s.category || "IT") === categoryName &&
        s.candidateReview &&
        s.expertReview
    ).length;
  };

  const handleSubmitReview = async () => {
    if (!reviewModalSession) return;
    if (submittingReview) return;

    const currentUserId = user?.id || user?._id;
    if (!currentUserId) {
      toast.error("Please log in to submit your review");
      return;
    }

    // Validation: single overall rating required between 1 and 5
    const rating = Number(reviewForm.overallRating);
    if (!rating || rating < 1 || rating > 5) {
      const msg = "Please select a star rating before submitting your review.";
      setFormError(msg);
      toast.error(msg);
      return;
    }

    setFormError("");
    setSubmittingReview(true);

    try {
      const targetSessionId = reviewModalSession.sessionId || reviewModalSession.id;
      const res = await axios.post(`/api/sessions/${targetSessionId}/review`, {
        overallRating: rating,
        feedback: reviewForm.feedback ? reviewForm.feedback.trim() : "",
        reviewerRole: "candidate",
        expertId: reviewModalSession.expertId,
        candidateId: reviewModalSession.candidateId || currentUserId,
      });

      if (res.data?.success) {
        toast.success("Feedback submitted.");
        setReviewModalSession(null);
        setReviewForm({
          overallRating: 0,
          feedback: "",
        });
        await fetchSessions();
      } else {
        const errorMsg = res.data?.message || "Failed to submit review. Please try again.";
        setFormError(errorMsg);
        toast.error(errorMsg);
      }
    } catch (e: any) {
      console.error("Submit Review Error:", e);
      const errMsg =
        e.response?.data?.message ||
        (e.response?.status === 409
          ? "A review has already been submitted for this session."
          : e.message || "Failed to submit review");
      setFormError(errMsg);
      toast.error(errMsg);
    } finally {
      setSubmittingReview(false);
    }
  };

  const isPageLoading = (propShowSkeletons ?? false) || contextShowSkeletons || loading || initialMountLoading;

  if (isPageLoading) {
    return <MySessionsSkeleton />;
  }

  return (
    <div className="w-full space-y-6 font-sans text-left">
      {/* EXECUTIVE DASHBOARD PANEL - OVERVIEW */}
      {activeView === 'overview' && (
        <div className="space-y-3.5 sm:space-y-5">
          {/* Clean Executive Header for Bookings Hub */}
          <div className="relative overflow-hidden bg-gradient-to-br from-white via-[#F8FAFF] to-[#EAF2FF]/80 rounded-2xl border border-blue-200/70 p-3.5 sm:p-5.5 shadow-[0_4px_20px_-6px_rgba(7,85,232,0.12)] animate-saved-card">
            <div className="absolute top-0 inset-x-0 h-[2.5px] bg-gradient-to-r from-[#0755E8]/70 via-blue-400/60 to-indigo-500/60 pointer-events-none" />
            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
              <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br from-[#0755E8] to-[#032C82] text-white flex items-center justify-center shadow-[0_4px_12px_rgba(7,85,232,0.28)] shrink-0">
                  <Calendar className="w-4.5 h-4.5 sm:w-5 sm:h-5 text-white" />
                </div>
                <div className="min-w-0">
                  <h1 className="text-[16px] sm:text-xl font-extrabold text-slate-900 tracking-tight leading-tight m-0 truncate">
                    My Bookings
                  </h1>
                  <p className="text-[11.5px] sm:text-[13px] text-slate-500 font-medium mt-0.5 leading-snug">
                    Real-time sessions, countdowns &amp; expert feedback
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-2 pt-2.5 sm:pt-0 border-t sm:border-t-0 border-blue-100/80 flex-wrap shrink-0">
                <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                  {upcomingCount > 0 && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[11px] sm:text-xs shadow-2xs whitespace-nowrap">
                      <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                      <span>{upcomingCount} Upcoming</span>
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1 rounded-full bg-[#EAF2FF] border border-blue-200 text-[#0755E8] font-extrabold text-[11px] sm:text-xs tracking-wide uppercase shadow-2xs whitespace-nowrap">
                    {sessions.length} Total
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => navigate('/find-mentor')}
                  className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl bg-white hover:bg-blue-50 text-[#0755E8] border border-blue-200/90 text-[11px] sm:text-xs font-bold shadow-2xs transition-all cursor-pointer active:scale-95 whitespace-nowrap shrink-0"
                >
                  <span>+ Book New</span>
                  <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                </button>
              </div>
            </div>
          </div>

            {/* Identity Verification Alert Banner before 3rd Qualifying Interview */}
            {verificationData?.confirmationRequired && (
              <div className="w-full p-4 rounded-2xl bg-gradient-to-r from-[#EBF3FF] via-indigo-50/50 to-white border border-[#93B8FF]/70 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#EAF2FF] text-[#0755E8] flex items-center justify-center shrink-0 border border-[#93B8FF]/60 shadow-2xs">
                    <Award className="w-5 h-5 text-[#0755E8]" />
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-[#0755E8] uppercase tracking-wider">
                      Verify Your Certificate Name
                    </div>
                    <div className="text-xs sm:text-sm font-semibold text-slate-800">
                      Your certificate will be issued using the name on file (<span className="text-[#0755E8] font-bold">{verificationData.profileName}</span>). Please confirm before proceeding with your qualifying interview.
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIdentityModal(true)}
                  className="px-4 py-2 bg-[#0755E8] hover:bg-[#0645C7] active:bg-[#053BA8] text-white rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer shadow-xs active:scale-98 whitespace-nowrap"
                >
                  Verify Name
                </button>
              </div>
            )}

            {/* Filter Tabs & Quick Search Control Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 pt-0.5">
              {/* Status Filter Tabs - Modern Segmented Control */}
              <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto py-1 pr-2 no-scrollbar touch-pan-x">
                {[
                  {
                    id: 'all',
                    label: 'All',
                    count: sessions.length,
                  },
                  {
                    id: 'upcoming',
                    label: 'Upcoming',
                    count: upcomingCount,
                    hasDot: true,
                  },
                  {
                    id: 'completed',
                    label: 'Completed',
                    count: completedCount,
                  },
                  {
                    id: 'cancelled',
                    label: 'Cancelled',
                    count: cancelledCount,
                  },
                ].map((tab) => {
                  const isActive = statusFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setStatusFilter(tab.id as any)}
                      className={`group inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0 active:scale-95 ${
                        isActive
                          ? 'bg-gradient-to-r from-[#0755E8] to-[#0A47B8] text-white shadow-[0_3px_12px_rgba(7,85,232,0.28)]'
                          : 'bg-white hover:bg-blue-50/50 text-slate-700 hover:text-[#0755E8] border border-slate-300 hover:border-blue-300 shadow-2xs'
                      }`}
                    >
                      {tab.hasDot && (
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            isActive ? 'bg-emerald-300 animate-pulse' : 'bg-emerald-500'
                          }`}
                        />
                      )}
                      <span>{tab.label}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded-md text-[10px] font-black tabular-nums transition-colors ${
                          isActive
                            ? 'bg-white/20 text-white'
                            : 'bg-slate-100 text-slate-600 group-hover:bg-blue-100/70 group-hover:text-[#0755E8]'
                        }`}
                      >
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* In-page session search bar */}
              <div className="relative w-full sm:w-60 shrink-0">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={liveSearchQuery}
                  onChange={(e) => setLiveSearchQuery(e.target.value)}
                  placeholder="Filter sessions..."
                  className="w-full h-9.5 pl-8.5 pr-7 text-xs bg-white border border-slate-300 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#0755E8] focus:ring-2 focus:ring-[#93B8FF]/25 shadow-[0_1px_3px_rgba(15,23,42,0.06)] transition-all"
                />
                {liveSearchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setLiveSearchQuery("");
                      const nextParams = new URLSearchParams(location.search);
                      nextParams.delete("q");
                      nextParams.delete("search");
                      const queryStr = nextParams.toString();
                      navigate(queryStr ? `${location.pathname}?${queryStr}` : location.pathname);
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* If session search query active, show clear search indicator banner */}
            {sessionSearchQuery && (
              <div className="flex items-center justify-between bg-blue-50/70 border border-blue-200/80 rounded-xl px-4 py-2 text-xs">
                <span className="text-slate-700">
                  Showing sessions matching <span className="font-bold text-[#0755E8]">"{sessionSearchQuery}"</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const nextParams = new URLSearchParams(location.search);
                    nextParams.delete("q");
                    nextParams.delete("search");
                    const queryStr = nextParams.toString();
                    navigate(queryStr ? `${location.pathname}?${queryStr}` : location.pathname);
                  }}
                  className="text-xs font-bold text-[#0755E8] hover:underline cursor-pointer"
                >
                  Clear search
                </button>
              </div>
            )}

            {/* List */}
            <div ref={sessionsTopAnchorRef} className="scroll-mt-24">
              {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4.5">
                  {Array.from({ length: 4 }).map((_, index) => (
                    <SessionCardSkeleton key={`skeleton-${index}`} />
                  ))}
                </div>
              ) : pagedSessions.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4.5">
                  {pagedSessions.map(session => (
                    <SessionCard
                      key={session.id}
                      session={session}
                      now={now}
                      getDisplayStatus={getDisplayStatus}
                      getSessionTimeAndCountdown={getSessionTimeAndCountdown}
                      setCertificateModalSession={setCertificateModalSession}
                      setReviewModalSession={setReviewModalSession}
                      handleOpenReviewModal={handleOpenReviewModal}
                      handleRequestFeedback={handleRequestFeedback}
                      handleJoin={handleJoin}
                      getCompletedCountForCategory={getCompletedCountForCategory}
                      navigate={navigate}
                      requestingFeedbackId={requestingFeedbackId}
                    />
                  ))}
                </div>
              ) : (
                <div className="py-16 text-center bg-slate-50/50 border border-slate-200/80 rounded-2xl p-6 shadow-xs">
                  <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200 flex items-center justify-center mx-auto mb-3 shadow-xs">
                    <Briefcase className="w-6 h-6 text-slate-400" />
                  </div>
                  <h3 className="text-gray-900 font-bold text-[15px]">
                    {statusFilter === 'all' && 'No bookings yet'}
                    {statusFilter === 'upcoming' && 'No upcoming sessions'}
                    {statusFilter === 'completed' && 'No completed sessions yet'}
                    {statusFilter === 'cancelled' && 'No cancelled sessions'}
                  </h3>
                  <p className="text-gray-500 text-xs font-medium mt-1 max-w-sm mx-auto">
                    {statusFilter === 'all' && 'Your bookings will appear here after you schedule a session with an interview expert.'}
                    {statusFilter === 'upcoming' && 'You have no active sessions scheduled. Explore interview experts to book a mock interview.'}
                    {statusFilter === 'completed' && 'Your finished sessions, feedback reports, and certificates will appear here.'}
                    {statusFilter === 'cancelled' && 'All your scheduled sessions are currently active or completed.'}
                  </p>
                  {statusFilter !== 'cancelled' && (
                    <button
                      type="button"
                      onClick={() => navigate("/find-mentor")}
                      className="mt-5 px-5 py-2.5 bg-[#0755E8] hover:bg-[#0645C7] text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <Briefcase className="w-3.5 h-3.5" />
                      <span>Explore Interview Experts</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Pagination footer */}
            {!loading && filteredSessions.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-2 py-3.5 mt-3 border-t border-slate-200">
                <div className="text-[11px] font-bold text-slate-500">
                  Showing <span className="text-slate-700 tabular-nums">{pageStartIdx + 1}</span>–<span className="text-slate-700 tabular-nums">{pageEndIdx}</span> of{" "}
                  <span className="text-slate-700 tabular-nums">{filteredSessions.length}</span>
                </div>
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={() => handlePageChange(page - 1)}
                    disabled={page <= 1}
                    className="px-3 py-1.5 sm:py-2 rounded-xl border border-slate-200 text-slate-600 text-[11px] font-black hover:border-[#0755E8] hover:text-[#0755E8] disabled:opacity-45 disabled:hover:border-slate-200 disabled:hover:text-slate-600 transition-all cursor-pointer bg-white"
                  >
                    Prev
                  </button>
                  <div className="px-3 py-1.5 sm:py-2 rounded-xl bg-white border border-slate-200 text-[11px] font-black text-slate-700 tabular-nums">
                    {page} / {totalPages}
                  </div>
                  <button
                    type="button"
                    onClick={() => handlePageChange(page + 1)}
                    disabled={page >= totalPages}
                    className="px-3 py-1.5 sm:py-2 rounded-xl border border-slate-200 text-slate-600 text-[11px] font-black hover:border-[#0755E8] hover:text-[#0755E8] disabled:opacity-45 disabled:hover:border-slate-200 disabled:hover:text-slate-600 transition-all cursor-pointer bg-white"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* SAVED EXPERTS VIEW */}
        {activeView === 'saved' && (
          <div className="space-y-3.5 sm:space-y-5">
            {/* Clean Executive Header for Saved Shortlist */}
            <div className="relative overflow-hidden bg-gradient-to-br from-white via-[#F8FAFF] to-[#EAF2FF]/80 rounded-2xl border border-blue-200/70 p-3.5 sm:p-5.5 shadow-[0_4px_20px_-6px_rgba(7,85,232,0.12)] animate-saved-card">
              <div className="absolute top-0 inset-x-0 h-[2.5px] bg-gradient-to-r from-[#0755E8]/70 via-blue-400/60 to-indigo-500/60 pointer-events-none" />
              <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
                <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
                  <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br from-[#0755E8] to-[#032C82] text-white flex items-center justify-center shadow-[0_4px_12px_rgba(7,85,232,0.28)] shrink-0">
                    <Bookmark className="w-4.5 h-4.5 sm:w-5 sm:h-5 fill-current text-white" />
                  </div>
                  <div className="min-w-0">
                    <h1 className="text-[16px] sm:text-xl font-extrabold text-slate-900 tracking-tight leading-tight m-0 truncate">
                      Saved Interview Experts
                    </h1>
                    <p className="text-[11.5px] sm:text-[13px] text-slate-500 font-medium mt-0.5 leading-snug">
                      Shortlisted mentors ready for 1:1 mock interviews
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-2 pt-2.5 sm:pt-0 border-t sm:border-t-0 border-blue-100/80 flex-wrap shrink-0">
                  <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                    {availableNowCount > 0 && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[11px] sm:text-xs shadow-2xs whitespace-nowrap">
                        <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                        <span>{availableNowCount} Ready to Book</span>
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1 rounded-full bg-[#EAF2FF] border border-blue-200 text-[#0755E8] font-extrabold text-[11px] sm:text-xs tracking-wide uppercase shadow-2xs whitespace-nowrap">
                      {savedExperts.length} SAVED
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => navigate('/find-mentor')}
                    className="sm:hidden inline-flex items-center gap-1 text-[11px] font-bold text-[#0755E8] hover:underline cursor-pointer whitespace-nowrap"
                  >
                    <span>+ Browse</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate('/find-mentor')}
                    className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-blue-50 text-[#0755E8] border border-blue-200/90 text-xs font-bold shadow-2xs transition-all cursor-pointer active:scale-95 whitespace-nowrap shrink-0"
                  >
                    <span>Browse Experts</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Filter Pills, Search & Sort Control Bar */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-3 pt-0.5">
              {/* Left: Domain / Track Filter Pills */}
              <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto py-1 pr-2 no-scrollbar touch-pan-x">
                <button
                  type="button"
                  onClick={() => setSavedCategoryFilter("All")}
                  className={`group inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0 active:scale-95 ${
                    savedCategoryFilter === "All"
                      ? "bg-gradient-to-r from-[#0755E8] to-[#0A47B8] text-white shadow-[0_3px_12px_rgba(7,85,232,0.28)] font-bold"
                      : "bg-white border border-slate-300 text-slate-700 hover:border-[#0755E8]/40 hover:text-[#0755E8] font-semibold shadow-2xs"
                  }`}
                >
                  <span>All Tracks</span>
                  <span
                    className={`text-[10px] sm:text-[10.5px] px-1.5 sm:px-2 py-0.5 rounded-full font-black tabular-nums transition-colors ${
                      savedCategoryFilter === "All"
                        ? "bg-white/20 text-white"
                        : "bg-slate-100 text-slate-600 group-hover:bg-blue-100/70 group-hover:text-[#0755E8]"
                    }`}
                  >
                    {savedExperts.length}
                  </span>
                </button>

                {Object.entries(savedCategories).map(([category, count]) => {
                  const isSelected = savedCategoryFilter.toLowerCase() === category.toLowerCase();
                  return (
                    <button
                      key={category}
                      type="button"
                      onClick={() => setSavedCategoryFilter(category)}
                      className={`group inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0 active:scale-95 max-w-[205px] sm:max-w-none ${
                        isSelected
                          ? "bg-gradient-to-r from-[#0755E8] to-[#0A47B8] text-white shadow-[0_3px_12px_rgba(7,85,232,0.28)] font-bold"
                          : "bg-white border border-slate-300 text-slate-700 hover:border-[#0755E8]/40 hover:text-[#0755E8] font-semibold shadow-2xs"
                      }`}
                    >
                      <span className="truncate">{category}</span>
                      <span
                        className={`text-[10px] sm:text-[10.5px] px-1.5 sm:px-2 py-0.5 rounded-full font-black tabular-nums transition-colors shrink-0 ${
                          isSelected
                            ? "bg-white/20 text-white"
                            : "bg-slate-100 text-slate-600 group-hover:bg-blue-100/70 group-hover:text-[#0755E8]"
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Right: Search & Sort Bar */}
              <div className="grid grid-cols-[1.2fr_0.8fr] sm:flex items-center gap-2 sm:gap-2.5 shrink-0 w-full lg:w-auto">
                {/* In-page search input */}
                <div className="relative min-w-0 sm:flex-1 lg:w-56">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={localSavedSearch}
                    onChange={(e) => setLocalSavedSearch(e.target.value)}
                    placeholder="Search experts..."
                    className="w-full h-9.5 pl-8.5 pr-7 text-xs bg-white border border-slate-300 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#0755E8] focus:ring-2 focus:ring-[#93B8FF]/25 shadow-2xs transition-all"
                  />
                  {localSavedSearch && (
                    <button
                      type="button"
                      onClick={() => setLocalSavedSearch("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Sort Dropdown */}
                <div className="relative min-w-0 shrink-0">
                  <select
                    value={savedSortBy}
                    onChange={(e) => setSavedSortBy(e.target.value)}
                    aria-label="Sort saved interview experts"
                    className="w-full h-9.5 text-[11.5px] sm:text-xs font-bold bg-white border border-slate-300 rounded-xl pl-2.5 sm:pl-3 pr-7 sm:pr-8 text-slate-700 hover:border-slate-400 focus:outline-none focus:border-[#0755E8] focus:ring-2 focus:ring-[#93B8FF]/25 cursor-pointer shadow-2xs appearance-none transition-all truncate"
                  >
                    <option value="default">Sort: Recent</option>
                    <option value="rating">Top Rated</option>
                    <option value="price-low">Price: Low–High</option>
                    <option value="price-high">Price: High–Low</option>
                    <option value="experience">Most Experience</option>
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 sm:right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
            </div>

            {/* If search or category filter active, show active filter bar */}
            {(effectiveSavedSearch || savedCategoryFilter !== "All") && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-blue-50/70 border border-blue-200/80 rounded-xl px-3.5 py-2.5 text-xs">
                <div className="flex items-center gap-2 text-slate-700 min-w-0">
                  <Filter className="w-3.5 h-3.5 text-[#0755E8] shrink-0" />
                  <span className="leading-snug">
                    Showing{" "}
                    <strong className="text-slate-900 font-bold">{filteredSavedExperts.length}</strong> of{" "}
                    <strong className="text-slate-900 font-bold">{savedExperts.length}</strong> saved experts
                    {savedCategoryFilter !== "All" && (
                      <span>
                        {" "}in <span className="font-bold text-[#0755E8]">"{savedCategoryFilter}"</span>
                      </span>
                    )}
                    {effectiveSavedSearch && (
                      <span>
                        {" "}matching <span className="font-bold text-[#0755E8]">"{effectiveSavedSearch}"</span>
                      </span>
                    )}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSavedCategoryFilter("All");
                    setLocalSavedSearch("");
                    if (liveSearchQuery) {
                      const nextParams = new URLSearchParams(location.search);
                      nextParams.delete("q");
                      nextParams.delete("search");
                      const queryStr = nextParams.toString();
                      navigate(queryStr ? `${location.pathname}?${queryStr}` : location.pathname);
                    }
                  }}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#0755E8] hover:text-[#0645C7] cursor-pointer whitespace-nowrap self-start sm:self-center shrink-0"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset filters</span>
                </button>
              </div>
            )}

            {/* List - 2-column grid matching interview experts */}
            {savedExperts.length === 0 ? (
              <div className="bg-gradient-to-b from-blue-50/40 via-white to-white rounded-2xl border border-slate-200/90 p-10 sm:p-14 text-center flex flex-col items-center shadow-xs">
                <div className="relative mb-4">
                  <div className="w-16 h-16 rounded-2xl bg-[#EAF2FF] border border-[#93B8FF] flex items-center justify-center shadow-xs">
                    <Bookmark className="w-8 h-8 text-[#0755E8] fill-[#0755E8]" />
                  </div>
                  <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-emerald-500 border-2 border-white flex items-center justify-center">
                    <Sparkles className="w-3 h-3 text-white" />
                  </div>
                </div>
                <h3 className="text-gray-900 font-black text-lg mb-1.5">No Saved Interview Experts Yet</h3>
                <p className="text-gray-500 text-xs sm:text-sm font-medium max-w-md mx-auto leading-relaxed">
                  Bookmark top interviewers from Google, Amazon, Microsoft and more so you can easily compare rubrics, monitor availability, and schedule sessions in 1 click.
                </p>

                {/* 3 Value Pillars */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-lg w-full mt-6 mb-6 text-left">
                  <div className="p-3 rounded-xl bg-white border border-slate-200/80 shadow-2xs">
                    <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                      <span>Top 1% Experts</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">Shortlist specialists in Coding, System Design & HR.</p>
                  </div>
                  <div className="p-3 rounded-xl bg-white border border-slate-200/80 shadow-2xs">
                    <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Instant Slots</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">Book available dates without searching again.</p>
                  </div>
                  <div className="p-3 rounded-xl bg-white border border-slate-200/80 shadow-2xs">
                    <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-blue-500" />
                      <span>Verified Rubrics</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">Get real company scoring & actionable reports.</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => navigate('/find-mentor')}
                  className="px-6 py-2.5 bg-[#0755E8] hover:bg-[#0645C7] text-white rounded-xl text-xs sm:text-sm font-bold shadow-sm hover:shadow-md transition-all active:scale-95 cursor-pointer inline-flex items-center gap-2"
                >
                  <Briefcase className="w-4 h-4" />
                  <span>Browse Verified Interview Experts</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : filteredSavedExperts.length === 0 ? (
              <div className="bg-slate-50/60 rounded-2xl border border-slate-200/80 p-10 text-center flex flex-col items-center shadow-xs">
                <div className="w-12 h-12 rounded-xl bg-[#EAF2FF] border border-[#93B8FF] flex items-center justify-center mb-3 shadow-xs">
                  <Bookmark className="w-6 h-6 text-[#0755E8]" />
                </div>
                <h3 className="text-gray-900 font-bold text-base mb-1">No Matching Saved Experts</h3>
                <p className="text-gray-500 text-xs font-medium max-w-sm mx-auto">
                  No shortlisted experts matched your active filters. Try searching for a different name, company, or domain.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSavedCategoryFilter("All");
                    setLocalSavedSearch("");
                    if (liveSearchQuery) {
                      const nextParams = new URLSearchParams(location.search);
                      nextParams.delete("q");
                      nextParams.delete("search");
                      const queryStr = nextParams.toString();
                      navigate(queryStr ? `${location.pathname}?${queryStr}` : location.pathname);
                    }
                  }}
                  className="mt-4 px-4 py-2 bg-[#0755E8] hover:bg-[#0645C7] text-white rounded-xl text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Clear Filters</span>
                </button>
              </div>
            ) : (
              <div className="space-y-4 sm:space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4.5">
                  {filteredSavedExperts.map((expert, idx) => (
                    <div
                      key={`${savedCategoryFilter}-${savedSortBy}-${expert.expertID || expert.id}`}
                      style={{ animationDelay: `${Math.min(idx, 8) * 65}ms` }}
                      className="flex animate-saved-card transition-transform duration-200 active:scale-[0.985]"
                    >
                      <MentorJobCard mentor={expert} isActive={idx === 0} />
                    </div>
                  ))}
                </div>

                {/* Pro-Tip Ribbon below the grid */}
                <div className="rounded-2xl p-3.5 sm:p-4.5 bg-gradient-to-r from-white via-[#F8FAFF] to-[#EFF6FF] border border-blue-200/70 shadow-[0_2px_10px_-2px_rgba(15,23,42,0.06)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left animate-in fade-in duration-500">
                  <div className="flex items-start sm:items-center gap-3 min-w-0">
                    <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#EAF2FF] text-[#0755E8] flex items-center justify-center shrink-0 border border-blue-200/80 shadow-2xs">
                      <Sparkles className="w-4.5 h-4.5 sm:w-5 sm:h-5 text-[#0755E8]" />
                    </div>
                    <div className="flex-1 text-xs text-slate-600 leading-relaxed min-w-0">
                      <strong className="text-slate-900 font-bold">Mockeefy Shortlist Tip:</strong> Candidates who schedule mock interviews across both technical problem solving and system architecture have an <strong className="text-[#0755E8] font-bold">84% higher placement rate</strong> at tier-1 MNCs.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/find-mentor')}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-blue-50 text-[#0755E8] border border-blue-200/90 text-xs font-bold shadow-2xs transition-all cursor-pointer active:scale-95 whitespace-nowrap shrink-0 self-start sm:self-center"
                  >
                    <span>Explore All Experts</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* CERTIFICATES VIEW */}
        {activeView === 'certificates' && (
          <div className="space-y-6">
            <div className="flex items-center gap-2.5">
              <Award className="w-5 h-5 text-elite-blue" />
              <h2 className="font-elite leading-none text-xl">My Certificates</h2>
            </div>

            {sessions.filter(s => s.status === 'Completed').length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4.5">
                {sessions.filter(s => s.status === 'Completed').map(session => (
                  <div key={session.id} className="relative bg-gradient-to-b from-[#f0f5ff]/60 via-white to-white border border-slate-200/80 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between text-left h-full overflow-hidden">
                    {/* Decorative gradient glow */}
                    <div className="absolute -top-10 -right-10 w-32 h-32 rounded-full bg-gradient-to-br from-blue-100/40 via-indigo-100/35 to-transparent blur-2xl pointer-events-none" />
                    <div className="absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-[#f0f5ff]/50 to-transparent pointer-events-none" />
                    <div>
                      <div className="w-12 h-12 rounded-xl bg-blue-50/50 border border-blue-100 flex items-center justify-center text-blue-600 mb-4 shadow-sm">
                        <Award size={22} />
                      </div>
                      <h3 className="font-black text-slate-800 text-[15px] leading-tight">Certificate of Completion</h3>
                      <p className="text-xs font-semibold text-slate-500 mt-1">{session.category} Simulation with {session.expert}</p>
                    </div>

                    <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                      <div>
                        <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Date Issued</p>
                        <p className="text-xs font-bold text-gray-700 mt-0.5">{new Date(session.startTime!).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' })}</p>
                      </div>
                      <button 
                        onClick={() => {
                          if (session.allocatedCertificateId) {
                            navigate(`/certificates?certId=${encodeURIComponent(session.allocatedCertificateId)}&sessionId=${encodeURIComponent(session.id || (session as any)._id)}`);
                          } else {
                            navigate("/certificates");
                          }
                        }}
                        className="px-4 py-2 border border-slate-200 hover:border-blue-600 hover:text-blue-600 text-slate-600 rounded-xl text-xs font-black transition-all flex items-center gap-1 bg-white cursor-pointer shadow-sm active:scale-95"
                      >
                        <span>View Certificate</span>
                        <ChevronRight size={13} strokeWidth={3} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-20 text-center flex flex-col items-center">
                <div className="w-16 h-16 rounded-full bg-gray-50 flex items-center justify-center mb-4">
                  <Award className="w-8 h-8 text-gray-300" />
                </div>
                <h3 className="text-gray-900 font-bold mb-1">No Certificates Yet</h3>
                <p className="text-gray-500 font-medium text-sm max-w-xs mx-auto">Complete 3 sessions with any expert to unlock your first certification.</p>
                <button onClick={() => navigate('/')} className="mt-6 px-6 py-2.5 bg-blue-600 text-white rounded-xl text-[13px] font-bold shadow-sm hover:bg-blue-700">Book a Session</button>
              </div>
            )}
          </div>
        )}

        {/* Other views fallback */}
        {activeView !== 'overview' && activeView !== 'saved' && activeView !== 'certificates' && (
          <div className="bg-white rounded-2xl border border-slate-200/60 p-16 text-center shadow-sm">
            <Briefcase className="w-10 h-10 text-slate-100 mx-auto mb-4" />
            <p className="text-slate-500 text-[10px] font-black tracking-tight">Intel Core "{activeView}" Encrypted</p>
            <button onClick={() => setActiveView('overview')} className="mt-8 px-8 py-2.5 bg-[#0755E8] text-white rounded-xl text-[10px] font-black tracking-tight hover:bg-[#0645C7] transition-all shadow-xl shadow-[#0755E8]/20">Return to Nexus</button>
          </div>
        )}

        {/* Give Review Modal (candidate) - Rendered through React Portal into document.body to prevent navbar overlap */}
        {reviewModalSession && typeof document !== "undefined" && createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="review-modal-title"
            className="fixed inset-0 z-[99999] flex items-center justify-center p-4 sm:p-6 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto"
            onClick={handleCloseReviewModal}
          >
            <div
              className="bg-white rounded-2xl shadow-2xl w-full max-w-lg flex flex-col max-h-[calc(100dvh-32px)] overflow-hidden animate-in zoom-in-95 duration-200 text-left border border-slate-200/80 my-auto"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Pinned Modal Header */}
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70 shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200/80 flex items-center justify-center text-amber-600 shadow-2xs">
                    <Star size={20} className="fill-amber-500 text-amber-500" />
                  </div>
                  <div>
                    <h3 id="review-modal-title" className="font-bold text-slate-900 text-base leading-tight">
                      Give Your Review
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Session with <span className="font-semibold text-slate-700">{reviewModalSession.expert}</span>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCloseReviewModal}
                  disabled={submittingReview}
                  className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                  aria-label="Close review modal"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Internally Scrollable Modal Body */}
              <div className="p-6 space-y-5 overflow-y-auto flex-1">
                {/* Form Error Banner */}
                {formError && (
                  <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2.5 animate-in fade-in duration-150">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                    <span>{formError}</span>
                  </div>
                )}

                {/* 1. Overall Rating (Required) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-bold text-slate-800 flex items-center gap-1">
                      <span>Overall Rating</span>
                      <span className="text-rose-500 font-bold">*</span>
                    </label>
                    {reviewForm.overallRating > 0 ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200/80 shadow-2xs">
                        <Star size={12} className="fill-amber-500 text-amber-500" />
                        <span>{formatScoreDisplay(reviewForm.overallRating)} of 5 stars</span>
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400 font-medium">Select a rating</span>
                    )}
                  </div>

                  {/* Interactive Star Row */}
                  <div
                    className="flex items-center justify-center gap-2.5 p-3.5 bg-slate-50/80 rounded-xl border border-slate-200/70"
                    role="radiogroup"
                    aria-label="Overall Rating"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {[1, 2, 3, 4, 5].map((star) => {
                      const isSelected = star <= reviewForm.overallRating;
                      return (
                        <button
                          key={star}
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleRatingChange(star);
                          }}
                          className="p-1 rounded-lg transition-transform hover:scale-115 active:scale-95 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                          title={`Rate ${star} star${star > 1 ? "s" : ""}`}
                          aria-label={`Rate ${star} star${star > 1 ? "s" : ""}`}
                        >
                          <Star
                            size={32}
                            className={`transition-colors ${
                              isSelected
                                ? "text-amber-400 fill-amber-400 drop-shadow-xs"
                                : "text-slate-300 fill-slate-100 hover:text-slate-400 hover:fill-slate-200"
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Written Feedback & Suggestions (Optional) */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-800">
                    Written Feedback &amp; Suggestions <span className="text-slate-400 font-normal text-xs">(optional)</span>
                  </label>
                  <textarea
                    value={reviewForm.feedback}
                    onChange={(e) => setReviewForm((prev) => ({ ...prev, feedback: e.target.value }))}
                    onClick={(e) => e.stopPropagation()}
                    placeholder="Share how the mock interview went and any feedback for the expert..."
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0755E8]/20 focus:border-[#0755E8] transition-all resize-none shadow-2xs"
                    rows={4}
                    maxLength={2000}
                  />
                  <div className="flex justify-end">
                    <span className="text-[10px] text-slate-400">
                      {reviewForm.feedback.length}/2000 characters
                    </span>
                  </div>
                </div>
              </div>

              {/* Pinned Modal Footer */}
              <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/70 flex items-center justify-end gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={handleCloseReviewModal}
                  disabled={submittingReview}
                  className="px-4 py-2 border border-slate-300 bg-white hover:bg-slate-100 active:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all shadow-2xs cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSubmitReview}
                  disabled={submittingReview}
                  className="px-5 py-2 bg-[#0755E8] hover:bg-[#0645C7] active:bg-[#053AB0] text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-blue-500/20 cursor-pointer disabled:opacity-60 flex items-center gap-1.5 active:scale-98"
                >
                  {submittingReview ? (
                    <>
                      <Loader2 size={14} className="animate-spin text-white" />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <span>Submit Review</span>
                  )}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

        {/* Certificate Recipient Identity Confirmation Modal before 3rd Qualifying Interview */}
        <IdentityConfirmationModal
          isOpen={showIdentityModal}
          onClose={() => {
            setShowIdentityModal(false);
            setPendingJoinSession(null);
          }}
          onConfirmed={handleIdentityConfirmed}
          candidateName={verificationData?.profileName || user?.name || "Candidate"}
          onConfirmApi={confirmIdentityApi}
        />

        {/* View Certificate Modal — expert feedback (marks) and certificate details - Rendered via React Portal */}
        {certificateModalSession && typeof document !== "undefined" && createPortal(
          <div
            className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto"
            onClick={() => setCertificateModalSession(null)}
          >
            <div
              className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden max-h-[calc(100dvh-32px)] flex flex-col my-auto border border-slate-200/80"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-white shrink-0">
                <h3 className="font-bold text-slate-900 flex items-center gap-2">
                  <Award size={20} className="text-[#0755E8]" />
                  <span>Session Evaluation & Feedback</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setCertificateModalSession(null)}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                  aria-label="Close modal"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="p-6 space-y-4 overflow-y-auto flex-1">
                <div className="flex items-center gap-4 p-4 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="w-12 h-12 rounded-xl bg-[#EAF2FF] flex items-center justify-center shrink-0">
                    <Award className="w-6 h-6 text-[#0755E8]" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 truncate">
                      Session with {certificateModalSession.expert || certificateModalSession.expertDetails?.name || "Interview Expert"}
                    </p>
                    <p className="text-xs text-slate-500">
                      {certificateModalSession.category || certificateModalSession.categoryNameSnapshot || "Technical Track"} · {certificateModalSession.startTime ? new Date(certificateModalSession.startTime).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' }) : ""}
                    </p>
                  </div>
                </div>

                {certificateModalSession.expertReview ? (
                  <>
                    <div className="space-y-3">
                      {/* Overall Rating Header Card */}
                      {certificateModalSession.expertReview.overallRating != null && (
                        <div className="flex items-center justify-between p-3.5 rounded-xl bg-gradient-to-r from-blue-50/80 to-indigo-50/50 border border-blue-200/80">
                          <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-lg bg-white shadow-2xs border border-blue-100 flex items-center justify-center shrink-0">
                              <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
                            </div>
                            <div>
                              <p className="text-xs font-bold text-slate-800">Overall Interview Score</p>
                              <p className="text-[11px] text-slate-500">Comprehensive evaluation score</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="text-lg font-black text-[#0755E8]">
                              {formatScoreDisplay(certificateModalSession.expertReview.overallRating)}
                              <span className="text-xs font-semibold text-slate-400">/5</span>
                            </span>
                            {certificateModalSession.expertReview.recommendation && (
                              <span className="block text-[10px] font-bold text-emerald-700 uppercase tracking-wider">
                                {certificateModalSession.expertReview.recommendation}
                              </span>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Dimension Ratings Grid */}
                      <div>
                        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">Detailed Rubric Marks</p>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          {certificateModalSession.expertReview.technicalRating != null && (
                            <div className="flex items-center justify-between p-2 rounded-lg bg-blue-50/60 border border-blue-100">
                              <span className="text-slate-600 font-medium">Technical</span>
                              <span className="font-bold text-blue-700">{formatScoreDisplay(certificateModalSession.expertReview.technicalRating)}/5</span>
                            </div>
                          )}
                          {certificateModalSession.expertReview.communicationRating != null && (
                            <div className="flex items-center justify-between p-2 rounded-lg bg-emerald-50/60 border border-emerald-100">
                              <span className="text-slate-600 font-medium">Communication</span>
                              <span className="font-bold text-emerald-700">{formatScoreDisplay(certificateModalSession.expertReview.communicationRating)}/5</span>
                            </div>
                          )}
                          {certificateModalSession.expertReview.problemSolvingRating != null && certificateModalSession.expertReview.problemSolvingRating > 0 && (
                            <div className="flex items-center justify-between p-2 rounded-lg bg-violet-50/60 border border-violet-100">
                              <span className="text-slate-600 font-medium">Problem Solving</span>
                              <span className="font-bold text-violet-700">{formatScoreDisplay(certificateModalSession.expertReview.problemSolvingRating)}/5</span>
                            </div>
                          )}
                          {certificateModalSession.expertReview.designRating != null && certificateModalSession.expertReview.designRating > 0 && (
                            <div className="flex items-center justify-between p-2 rounded-lg bg-cyan-50/60 border border-cyan-100">
                              <span className="text-slate-600 font-medium">System Design</span>
                              <span className="font-bold text-cyan-700">{formatScoreDisplay(certificateModalSession.expertReview.designRating)}/5</span>
                            </div>
                          )}
                          {certificateModalSession.expertReview.behavioralRating != null && certificateModalSession.expertReview.behavioralRating > 0 && (
                            <div className="flex items-center justify-between p-2 rounded-lg bg-pink-50/60 border border-pink-100">
                              <span className="text-slate-600 font-medium">Behavioral</span>
                              <span className="font-bold text-pink-700">{formatScoreDisplay(certificateModalSession.expertReview.behavioralRating)}/5</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Detailed Feedback */}
                      {certificateModalSession.expertReview.feedback && (
                        <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl space-y-1">
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Detailed Feedback</p>
                          <p className="text-sm text-slate-700">{certificateModalSession.expertReview.feedback}</p>
                        </div>
                      )}

                      {/* Suggestions / Key Recommendations */}
                      {certificateModalSession.expertReview.suggestions && (
                        <div className="p-3 bg-[#EAF2FF]/50 border border-[#93B8FF] rounded-xl space-y-1">
                          <p className="text-[10px] font-bold text-[#0755E8] uppercase tracking-wider">Key Recommendations & Suggestions</p>
                          <p className="text-sm text-slate-700">{certificateModalSession.expertReview.suggestions}</p>
                        </div>
                      )}

                      {/* Strengths & Weaknesses */}
                      {(certificateModalSession.expertReview.strengths?.length || certificateModalSession.expertReview.weaknesses?.length) ? (
                        <div className="p-3 bg-white border border-slate-200/80 rounded-xl space-y-2">
                          {certificateModalSession.expertReview.strengths?.length ? (
                            <div>
                              <p className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider mb-1">Strengths</p>
                              <div className="flex flex-wrap gap-1.5">
                                {certificateModalSession.expertReview.strengths.map((str: string, i: number) => (
                                  <span key={i} className="inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-medium">
                                    {str}
                                  </span>
                                ))}
                              </div>
                            </div>
                          ) : null}
                          {certificateModalSession.expertReview.weaknesses?.length ? (
                            <div className="pt-2 border-t border-slate-100">
                              <p className="text-[10px] font-bold text-amber-700 uppercase tracking-wider mb-1">Areas to Improve</p>
                              <div className="flex flex-wrap gap-1.5">
                                {certificateModalSession.expertReview.weaknesses.map((w: string, i: number) => (
                                  <span key={i} className="inline-flex items-center px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-xs font-medium">
                                    {w}
                                  </span>
                                ))}
                              </div>
                            </div>
                          ) : null}
                        </div>
                      ) : null}
                    </div>

                    {/* Certificate Callout Card */}
                    <div className="mt-4 p-3.5 bg-gradient-to-r from-[#EAF2FF] to-blue-50/60 border border-[#93B8FF] rounded-xl flex items-center justify-between gap-3">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <Award className="w-5 h-5 text-[#0755E8] shrink-0 mt-0.5" />
                        <div>
                          <p className="text-xs font-bold text-slate-800">Session Verified & Completed</p>
                          <p className="text-[11px] text-slate-600">This interview contributes to your Mockeefy Certificate.</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setCertificateModalSession(null);
                          navigate("/certificates");
                        }}
                        className="shrink-0 px-3 py-1.5 bg-[#0755E8] hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-all shadow-2xs cursor-pointer active:scale-95"
                      >
                        View Certificate
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="py-8 text-center space-y-2">
                    <p className="text-sm font-semibold text-slate-700">Expert Feedback Pending</p>
                    <p className="text-xs text-slate-500">The expert will submit detailed marks and written evaluation shortly.</p>
                  </div>
                )}
              </div>
              <div className="px-6 py-4 border-t border-slate-100 flex justify-end shrink-0 bg-slate-50/70">
                <button
                  type="button"
                  onClick={() => setCertificateModalSession(null)}
                  className="px-4 py-2 bg-slate-200/80 hover:bg-slate-300 text-slate-700 font-semibold rounded-xl text-xs transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

export default MySessions;

