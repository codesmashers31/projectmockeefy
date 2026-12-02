import React, { useState, useEffect, useMemo, useLayoutEffect, useRef } from "react";
import { useParams, useNavigate, Link, useLocation } from "react-router-dom";
import axios from "../lib/axios";
import {
  Star,
  Award,
  CheckCircle2,
  ShieldCheck,
  BadgeCheck,
  Briefcase,
  GraduationCap,
  Calendar,
  Clock,
  MapPin,
  Share2,
  Bookmark,
  ArrowLeft,
  ArrowRight,
  Zap,
  Video,
  Sparkles,
  Check,
  Globe,
  MessageSquare,
  ChevronRight,
  AlertCircle,
  Target,
  Code2,
  LineChart,
  FileSearch,
  Shield,
  Layers
} from "lucide-react";
import { toast } from "sonner";
import { mapExpertToProfile, Profile } from "../lib/bookSessionUtils";
import { getProfileImageUrl } from "../lib/imageUtils";
import { formatDisplayName } from "../lib/utils";
import { BookingModal } from "../components/BookingModal";
import { useAuth } from "../context/AuthContext";
import MockeefyLogo from "../components/MockeefyLogo";
import { getPendingBooking, clearPendingBooking, PendingBookingIntent } from "../lib/pendingBooking";

interface ReviewItem {
  id: string;
  name: string;
  role: string;
  rating: number;
  comment: string;
  date: string;
  avatar?: string;
}

export const ExpertProfileSkeleton: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#F4F7FC] text-slate-900 font-sans antialiased flex flex-col">
      {/* Clean Public Top Bar */}
      <header className="w-full bg-white/95 backdrop-blur-md border-b border-slate-200/90 sticky top-0 z-40 shadow-xs font-sans">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <MockeefyLogo className="h-8.5 w-8.5 sm:h-9 sm:w-9" variant="brand" />
            <span className="text-[19px] sm:text-[20px] font-sans font-extrabold tracking-tight text-[#0755E8]">
              Mockeefy
            </span>
            <span className="hidden sm:inline-flex items-center gap-1.5 ml-2 px-2.5 py-0.5 rounded-full bg-[#EAF2FF] text-[#0755E8] text-[11px] font-bold border border-blue-200/60 shadow-2xs">
              <ShieldCheck className="w-3.5 h-3.5 text-[#0755E8]" />
              Expert Profile
            </span>
          </div>

          <div className="h-9 w-36 rounded-xl bg-slate-100 border border-slate-200/90 animate-pulse" />
        </div>
      </header>

      {/* Main Profile Body */}
      <main className="flex-1 w-full max-w-6xl mx-auto space-y-4 sm:space-y-5 pb-16 px-3 sm:px-6 pt-4 font-sans text-left">
        {/* Breadcrumb Navigation Row */}
        <div className="flex items-center justify-between gap-3">
          <div className="h-8 w-44 rounded-xl bg-white border border-slate-300 animate-pulse shadow-2xs" />
          <div className="hidden sm:flex items-center gap-2">
            <div className="h-3.5 w-12 rounded bg-slate-200 animate-pulse" />
            <span className="text-slate-300">/</span>
            <div className="h-3.5 w-24 rounded bg-slate-200 animate-pulse" />
            <span className="text-slate-300">/</span>
            <div className="h-3.5 w-28 rounded bg-slate-200 animate-pulse" />
          </div>
        </div>

        {/* 1. Executive Hero Profile Card */}
        <div className="bg-white rounded-2xl border border-slate-300 p-5 sm:p-6 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.08),0_1px_3px_rgba(15,23,42,0.06)] relative">
          <div className="space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              {/* Left: Avatar + Identity */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-4 min-w-0 flex-1">
                <div className="relative shrink-0 self-start sm:self-auto">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-[22px] bg-slate-200 border-2 border-[#D3E4FF] animate-pulse" />
                </div>

                <div className="space-y-2 min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="h-6 w-44 rounded-lg bg-slate-200 animate-pulse" />
                    <div className="w-5 h-5 rounded-full bg-slate-200 animate-pulse" />
                    <div className="h-5 w-24 rounded-full bg-slate-100 border border-slate-200 animate-pulse" />
                    <div className="h-5 w-36 rounded-full bg-slate-100 border border-slate-200 animate-pulse" />
                    <div className="h-5 w-28 rounded-full bg-slate-100 border border-slate-200 animate-pulse" />
                  </div>
                  <div className="h-4 w-72 max-w-full rounded bg-slate-100 animate-pulse" />
                </div>
              </div>

              {/* Right: Action Buttons */}
              <div className="flex items-center gap-2 shrink-0">
                <div className="h-9 w-36 sm:w-40 rounded-xl bg-slate-200 border border-slate-300 animate-pulse shadow-xs" />
                <div className="h-9 w-20 rounded-xl bg-white border border-slate-300 animate-pulse" />
                <div className="h-9 w-20 rounded-xl bg-white border border-slate-300 animate-pulse" />
              </div>
            </div>

            {/* Meta tags bar */}
            <div className="pt-3 border-t border-slate-100 flex items-center gap-3 flex-wrap">
              <div className="h-6 w-32 rounded-lg bg-slate-100 border border-slate-200 animate-pulse" />
              <div className="h-6 w-32 rounded-lg bg-slate-50 border border-slate-200 animate-pulse" />
              <div className="h-6 w-28 rounded-lg bg-slate-50 border border-slate-200 animate-pulse" />
              <div className="h-6 w-36 rounded-lg bg-slate-50 border border-slate-200 animate-pulse" />
            </div>
          </div>
        </div>

        {/* 2. Main 2-Column Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* LEFT 2 COLUMNS: Profile Sections */}
          <div className="lg:col-span-2 space-y-4 sm:space-y-5">
            {/* About Card */}
            <div className="bg-white rounded-2xl border border-slate-300 p-5 sm:p-6 space-y-4 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.08),0_1px_3px_rgba(15,23,42,0.06)]">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-slate-100 animate-pulse" />
                  <div className="h-5 w-40 rounded bg-slate-200 animate-pulse" />
                </div>
                <div className="h-4 w-28 rounded bg-slate-100 animate-pulse" />
              </div>

              <div className="space-y-2">
                <div className="h-3.5 w-full rounded bg-slate-100 animate-pulse" />
                <div className="h-3.5 w-4/5 rounded bg-slate-100 animate-pulse" />
              </div>

              {/* What you will get grid (4 cards) */}
              <div className="pt-2 space-y-2.5">
                <div className="h-3 w-48 rounded bg-slate-200 animate-pulse" />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="p-3.5 rounded-xl border border-slate-200 bg-[#F8FAFC] space-y-2">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-slate-200 animate-pulse" />
                        <div className="h-3.5 w-32 rounded bg-slate-200 animate-pulse" />
                      </div>
                      <div className="h-3 w-full rounded bg-slate-100 animate-pulse" />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Mentorship Levels Offered (4 tier cards in 2x2 grid) */}
            <div className="bg-white rounded-2xl border border-slate-300 p-5 sm:p-6 space-y-4 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.08),0_1px_3px_rgba(15,23,42,0.06)]">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-slate-100 animate-pulse" />
                  <div className="h-5 w-44 rounded bg-slate-200 animate-pulse" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="p-4 rounded-xl border border-slate-300 bg-white space-y-3 shadow-2xs">
                    <div className="flex items-center justify-between">
                      <div className="h-4 w-24 rounded bg-slate-200 animate-pulse" />
                      <div className="h-4 w-12 rounded bg-slate-200 animate-pulse" />
                    </div>
                    <div className="h-3.5 w-36 rounded bg-slate-200 animate-pulse" />
                    <div className="space-y-1">
                      <div className="h-2.5 w-full rounded bg-slate-100 animate-pulse" />
                      <div className="h-2.5 w-4/5 rounded bg-slate-100 animate-pulse" />
                    </div>
                    <div className="h-7 w-full rounded-lg bg-slate-100 border border-slate-200 animate-pulse" />
                  </div>
                ))}
              </div>
            </div>

            {/* Skills & Domain Expertise Card */}
            <div className="bg-white rounded-2xl border border-slate-300 p-5 sm:p-6 space-y-3 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.08),0_1px_3px_rgba(15,23,42,0.06)]">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <div className="w-8 h-8 rounded-xl bg-slate-100 animate-pulse" />
                <div className="h-4 w-36 rounded bg-slate-200 animate-pulse" />
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="h-6 w-24 rounded-lg bg-white border border-slate-300 animate-pulse" />
                ))}
              </div>
            </div>

            {/* Work Experience Card */}
            <div className="bg-white rounded-2xl border border-slate-300 p-5 sm:p-6 space-y-3 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.08),0_1px_3px_rgba(15,23,42,0.06)]">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-slate-100 animate-pulse" />
                  <div className="h-4 w-28 rounded bg-slate-200 animate-pulse" />
                </div>
                <div className="h-3 w-20 rounded bg-slate-100 animate-pulse" />
              </div>
              <div className="p-3.5 rounded-xl border border-slate-300 bg-white flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-200 animate-pulse" />
                  <div className="space-y-1">
                    <div className="h-3.5 w-44 rounded bg-slate-200 animate-pulse" />
                    <div className="h-3 w-24 rounded bg-slate-100 animate-pulse" />
                  </div>
                </div>
                <div className="h-3 w-16 rounded bg-slate-100 animate-pulse" />
              </div>
            </div>

            {/* Education & Credentials Card */}
            <div className="bg-white rounded-2xl border border-slate-300 p-5 sm:p-6 space-y-3 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.08),0_1px_3px_rgba(15,23,42,0.06)]">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-slate-100 animate-pulse" />
                  <div className="h-4 w-36 rounded bg-slate-200 animate-pulse" />
                </div>
                <div className="h-3 w-24 rounded bg-slate-100 animate-pulse" />
              </div>
              <div className="p-3.5 rounded-xl border border-slate-300 bg-white flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-200 animate-pulse" />
                  <div className="space-y-1">
                    <div className="h-3.5 w-48 rounded bg-slate-200 animate-pulse" />
                    <div className="h-3 w-20 rounded bg-slate-100 animate-pulse" />
                  </div>
                </div>
                <div className="h-3 w-20 rounded bg-slate-100 animate-pulse" />
              </div>
            </div>

            {/* Candidate Reviews Card */}
            <div className="bg-white rounded-2xl border border-slate-300 p-5 sm:p-6 space-y-3 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.08),0_1px_3px_rgba(15,23,42,0.06)]">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-slate-100 animate-pulse" />
                  <div className="h-4 w-32 rounded bg-slate-200 animate-pulse" />
                </div>
                <div className="h-5 w-20 rounded-md bg-slate-100 border border-slate-200 animate-pulse" />
              </div>
              <div className="p-6 rounded-xl border border-slate-200 bg-[#F8FAFC] flex flex-col items-center justify-center space-y-2.5">
                <div className="w-10 h-10 rounded-full bg-slate-200 animate-pulse" />
                <div className="h-3.5 w-40 rounded bg-slate-200 animate-pulse" />
                <div className="h-3 w-64 rounded bg-slate-100 animate-pulse" />
                <div className="h-8 w-44 rounded-xl bg-slate-200 animate-pulse mt-2" />
              </div>
            </div>
          </div>

          {/* RIGHT 1 COLUMN: Sticky Booking Investment Card */}
          <div className="space-y-4">
            <div className="lg:sticky lg:top-20 bg-white rounded-2xl border border-slate-300 p-5 sm:p-6 space-y-4 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.08),0_1px_3px_rgba(15,23,42,0.06)]">
              <div className="flex items-center justify-between">
                <div className="h-3 w-28 rounded bg-slate-200 animate-pulse" />
                <div className="h-5 w-24 rounded-full bg-slate-100 border border-slate-200 animate-pulse" />
              </div>

              <div className="space-y-1">
                <div className="flex items-baseline gap-2">
                  <div className="h-7 w-20 rounded bg-slate-200 animate-pulse" />
                  <div className="h-4 w-12 rounded bg-slate-100 animate-pulse" />
                  <div className="h-4 w-14 rounded bg-slate-100 animate-pulse" />
                </div>
                <div className="h-3 w-48 rounded bg-slate-100 animate-pulse" />
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-2">
                <div className="h-3 w-28 rounded bg-slate-200 animate-pulse" />
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="flex items-center gap-2">
                    <div className="w-3.5 h-3.5 rounded-full bg-slate-200 animate-pulse shrink-0" />
                    <div className="h-3 w-full rounded bg-slate-100 animate-pulse" />
                  </div>
                ))}
              </div>

              <div className="pt-2 space-y-2">
                <div className="h-10 w-full rounded-xl bg-slate-200 border border-slate-300 animate-pulse shadow-xs" />
                <div className="h-8 w-full rounded-xl bg-white border border-slate-300 animate-pulse" />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-start gap-2">
                <div className="w-4 h-4 rounded-full bg-slate-200 animate-pulse shrink-0 mt-0.5" />
                <div className="h-6 w-full rounded bg-slate-100 animate-pulse" />
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default function ExpertProfilePage() {
  const { expertId } = useParams<{ expertId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const locationState = location.state as any;
  const initialData = locationState?.initialExpert;

  const [rawExpert, setRawExpert] = useState<any | null>(() => initialData || null);
  const [profile, setProfile] = useState<Profile | null>(() => {
    if (initialData) {
      try {
        return mapExpertToProfile(initialData);
      } catch {
        // ignore mapping error
      }
    }
    return null;
  });
  const [expertLoaded, setExpertLoaded] = useState<boolean>(false);
  const [reviewsLoaded, setReviewsLoaded] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState<boolean>(() => {
    try {
      if (typeof window === "undefined") return false;
      const pending = getPendingBooking();
      const resume = new URLSearchParams(window.location.search).get("resumeBooking") === "true";
      return Boolean(pending || resume);
    } catch {
      return false;
    }
  });

  // Check if current logged-in user is viewing their own profile
  const isOwnProfile = useMemo(() => {
    if (!user) return false;
    const currentUserId = String(user.id || (user as any)._id || (user as any).userId || "");
    const targetExpertId = String(expertId || profile?.id || rawExpert?._id || rawExpert?.userId || "");
    const rawExpertUserId = String(rawExpert?.userId || "");
    const rawExpertId = String(rawExpert?._id || "");

    if (currentUserId && (currentUserId === targetExpertId || currentUserId === rawExpertUserId || currentUserId === rawExpertId)) {
      return true;
    }
    if (user.email && rawExpert?.email && user.email.toLowerCase() === rawExpert.email.toLowerCase()) {
      return true;
    }
    if (user.userType?.toLowerCase() === "expert") {
      if (profile?.name && user.name && profile.name.trim().toLowerCase() === user.name.trim().toLowerCase()) {
        return true;
      }
    }
    return false;
  }, [user, expertId, profile, rawExpert]);

  const hasResumedBookingRef = useRef(false);
  const [pendingBookingData, setPendingBookingData] = useState<PendingBookingIntent | null>(() => {
    try {
      if (typeof window === "undefined") return null;
      return getPendingBooking();
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (!user || hasResumedBookingRef.current) return;
    const pending = getPendingBooking();
    const resumeParam = new URLSearchParams(location.search).get("resumeBooking") === "true";
    if (pending || resumeParam) {
      const targetId = pending?.expertId;
      if (
        !targetId ||
        String(targetId) === String(expertId) ||
        String(targetId) === String(profile?.id) ||
        String(targetId) === String(rawExpert?._id)
      ) {
        hasResumedBookingRef.current = true;
        setPendingBookingData(pending);
        setIsBookingModalOpen(true);
        if (resumeParam) {
          window.history.replaceState({}, document.title, window.location.pathname);
        }
        toast.success(
          `Welcome back, ${user.name?.split(" ")[0] || "there"}! Resuming your booking with ${profile?.name || pending?.expertName || "your mentor"}.`
        );
      }
    }
  }, [user, expertId, profile, rawExpert, location.search]);

  // Immediately force scroll to top (0, 0) before paint
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [expertId]);

  // Bookmark / Save state
  const [isSaved, setIsSaved] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem("savedExperts");
      if (saved && expertId) {
        const parsed = JSON.parse(saved);
        return parsed.some((item: any) => (item.expertID || item.id || item._id) === expertId);
      }
    } catch {
      // ignore
    }
    return false;
  });

  const toggleSave = () => {
    if (!profile) return;
    try {
      const saved = localStorage.getItem("savedExperts");
      let parsed: any[] = saved ? JSON.parse(saved) : [];
      const currentId = profile.id || expertId;

      if (isSaved) {
        parsed = parsed.filter((item: any) => (item.expertID || item.id || item._id) !== currentId);
        setIsSaved(false);
        toast.info(`Removed ${profile.name} from saved experts`);
      } else {
        parsed.push({
          expertID: currentId,
          id: currentId,
          _id: currentId,
          name: profile.name,
          role: profile.role,
          company: profile.company,
          avatar: profile.avatar,
          rating: profile.rating,
          reviews: profile.reviews,
          price: profile.price,
          experience: profile.experience,
          skills: profile.skills,
          category: profile.category,
        });
        setIsSaved(true);
        toast.success(`Saved ${profile.name} to your wishlist`);
      }
      localStorage.setItem("savedExperts", JSON.stringify(parsed));
      window.dispatchEvent(new Event("storage"));
    } catch (e) {
      console.error("Save error:", e);
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    const shareData = {
      title: `${profile?.name || "Expert"} on Mockeefy`,
      text: `Book a 1:1 Mock Interview session with ${profile?.name || "this expert"} on Mockeefy!`,
      url,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(url);
        toast.success("Profile link copied to clipboard!");
      }
    } catch {
      try {
        await navigator.clipboard.writeText(url);
        toast.success("Profile link copied to clipboard!");
      } catch {
        toast.error("Could not copy link.");
      }
    }
  };

  // Fetch expert details
  useEffect(() => {
    if (!expertId) {
      setError("Expert ID not specified.");
      setExpertLoaded(true);
      return;
    }

    let isMounted = true;
    const fetchExpert = async () => {
      setError(null);

      try {
        let fetchedData: any = null;

        // 1. Try public profile endpoint first (clean, PII stripped)
        try {
          const res = await axios.get(`/api/expert/public/profile/${expertId}`);
          if (res.data?.success && res.data?.profile) {
            fetchedData = res.data.profile;
          }
        } catch (apiErr: any) {
          if (apiErr.response?.status === 404) {
            setError(apiErr.response?.data?.message || "This expert profile is private or not available.");
            return;
          }
        }

        // 2. Fallback to /api/expert/verified list
        if (!fetchedData) {
          const res = await axios.get("/api/expert/verified");
          const experts = res.data?.data || res.data || [];
          fetchedData = experts.find(
            (e: any) => (e._id || e.userId || e.id) === expertId
          );
        }

        if (!isMounted) return;

        if (fetchedData) {
          setRawExpert(fetchedData);
          const mapped = mapExpertToProfile(fetchedData);
          setProfile(mapped);
        } else {
          setError("Interview expert not found or inactive.");
        }
      } catch (err: any) {
        if (!isMounted) return;
        console.error("Error loading expert profile:", err);
        setError("Failed to load expert profile. Please try again.");
      } finally {
        if (isMounted) setExpertLoaded(true);
      }
    };

    fetchExpert();

    return () => {
      isMounted = false;
    };
  }, [expertId]);

  // Search Engine Indexing (robots meta tag management)
  useEffect(() => {
    if (!rawExpert) return;
    const isIndexed = rawExpert.allowSearchEngines !== false && rawExpert.settings?.allowSearchEngines !== false;

    let meta = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
    const wasCreated = !meta;
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "robots";
      document.head.appendChild(meta);
    }
    meta.content = isIndexed ? "index, follow" : "noindex, nofollow";

    return () => {
      if (wasCreated && meta && meta.parentNode) {
        meta.parentNode.removeChild(meta);
      } else if (meta) {
        meta.content = "index, follow";
      }
    };
  }, [rawExpert]);

  useEffect(() => {
    if (!expertId) return;
    let isMounted = true;

    // Fetch reviews
    const fetchReviews = async () => {
      try {
        const res = await axios.get(`/api/reviews/expert/${expertId}`);
        if (isMounted && res.data?.success && Array.isArray(res.data.data)) {
          setReviews(
            res.data.data.map((r: any) => ({
              id: r._id || r.id || String(Math.random()),
              name: r.candidateName || r.name || "Candidate",
              role: r.candidateRole || r.role || "Software Engineer",
              rating: r.overallRating || r.rating || 5,
              comment: r.feedback || r.comment || "Great mock interview with insightful feedback.",
              date: r.createdAt
                ? new Date(r.createdAt).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })
                : "Recently",
              avatar: r.candidateAvatar || r.avatar,
            }))
          );
        }
      } catch (err) {
        console.error("Failed to load reviews:", err);
      } finally {
        if (isMounted) setReviewsLoaded(true);
      }
    };

    fetchReviews();

    return () => {
      isMounted = false;
    };
  }, [expertId]);

  const [initialMountLoading, setInitialMountLoading] = useState(true);

  useEffect(() => {
    setInitialMountLoading(true);
    const timer = setTimeout(() => {
      setInitialMountLoading(false);
    }, 600);
    return () => clearTimeout(timer);
  }, [expertId]);

  const isPageReady = expertLoaded && reviewsLoaded && !initialMountLoading;

  if (!isPageReady && !error) {
    return <ExpertProfileSkeleton />;
  }

  if (error || !profile) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans antialiased flex flex-col justify-center items-center py-12 px-4 text-center">
        <div className="w-full max-w-lg bg-white rounded-2xl border border-slate-200/80 p-8 sm:p-10 shadow-xs">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 border border-amber-200/80 flex items-center justify-center mx-auto mb-4 shadow-2xs">
            <AlertCircle className="w-7 h-7" />
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mb-2 tracking-tight">
            Expert Profile Unavailable
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mb-6 max-w-md mx-auto leading-relaxed">
            {error || "We couldn't locate this interview expert profile. Explore our verified experts directory."}
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0755E8] hover:bg-[#0645C7] text-white rounded-xl text-xs sm:text-sm font-bold shadow-xs hover:shadow-md transition-all active:scale-95 cursor-pointer"
          >
            <Briefcase className="w-4 h-4" />
            <span>Browse All Interview Experts</span>
          </Link>
        </div>
      </div>
    );
  }

  const avatarUrl =
    profile.avatar ||
    (rawExpert?.profileImage ? getProfileImageUrl(rawExpert.profileImage) : null) ||
    getProfileImageUrl(null);

  const bioText =
    rawExpert?.personalInformation?.bio ||
    (rawExpert as any)?.bio ||
    `Experienced ${profile.role} with ${profile.experience} in the industry. Specialized in conducting realistic mock interviews, code reviews, and providing actionable feedback to help candidates crack top tech companies.`;

  const educationList: any[] = rawExpert?.education || [];
  const previousJobs: any[] = rawExpert?.professionalDetails?.previous || [];

  const expertLevels = profile.levels && profile.levels.length > 0
    ? profile.levels
    : [profile.level || "Rising Mentor"];

  const hasReviews = reviews.length > 0 || (profile.reviews && profile.reviews > 0);
  const displayRating = hasReviews ? (profile.rating > 0 ? profile.rating.toFixed(1) : "5.0") : "5.0";
  const displayReviewCount = hasReviews ? (reviews.length || profile.reviews) : 0;
  const cleanPrice = profile.price ? parseInt(profile.price.replace(/[^\d]/g, ""), 10) || 499 : 499;
  const originalPrice = Math.max(cleanPrice + 500, Math.round((cleanPrice * 1.4) / 100) * 100 - 1);

  const handleBack = () => {
    if (user?.userType?.toLowerCase() === "expert") {
      navigate("/dashboard");
      return;
    }
    if (window.history.length > 2 && document.referrer && document.referrer.includes(window.location.host)) {
      navigate(-1);
      return;
    }
    const targetId = profile?.id || expertId;
    const targetName = profile?.name;

    navigate("/", {
      state: {
        scrollToExpertId: targetId,
        scrollToExpertName: targetName,
        preventScrollTop: true,
      },
    });
  };

  return (
    <div className="min-h-screen bg-[#F4F7FC] text-slate-900 font-sans antialiased selection:bg-[#EAF2FF] selection:text-[#0755E8] flex flex-col">
      {/* Clean Public Top Bar */}
      <header className="w-full bg-white/95 backdrop-blur-md border-b border-slate-200/90 sticky top-0 z-40 shadow-xs font-sans">
        <div className="max-w-6xl mx-auto px-3.5 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2.5 sm:gap-3">
          <Link to="/" className="flex items-center gap-2 sm:gap-2.5 group active:scale-95 transition-transform shrink-0">
            <MockeefyLogo className="h-8 w-8 sm:h-9 sm:w-9" variant="brand" />
            <span className="text-[18px] sm:text-[20px] font-sans font-extrabold tracking-tight text-[#0755E8] group-hover:text-[#0645C7] transition-colors">
              Mockeefy
            </span>
            <span className="hidden sm:inline-flex items-center gap-1.5 ml-2 px-2.5 py-0.5 rounded-full bg-[#EAF2FF] text-[#0755E8] text-[11px] font-bold border border-blue-200/60 shadow-2xs">
              <ShieldCheck className="w-3.5 h-3.5 text-[#0755E8]" />
              Expert Profile
            </span>
          </Link>

          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl bg-white hover:bg-slate-50 active:bg-slate-100 text-slate-700 hover:text-slate-900 border border-slate-200/90 text-[11.5px] sm:text-xs font-bold transition-all shadow-2xs hover:shadow-xs cursor-pointer active:scale-95 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-slate-500 stroke-[2.5] shrink-0" />
            <span>{user?.userType?.toLowerCase() === "expert" ? "Back to Dashboard" : "Back to Experts"}</span>
          </button>
        </div>
      </header>

      {/* Main Profile Body */}
      <main className="flex-1 w-full max-w-6xl mx-auto space-y-3.5 sm:space-y-5 pb-24 lg:pb-16 px-3 sm:px-6 pt-3.5 sm:pt-4 font-sans text-left">
        {/* Breadcrumb Navigation */}
        <div className="flex items-center justify-between gap-3">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-medium text-slate-500 min-w-0">
            <Link to="/" className="text-slate-600 hover:text-[#0755E8] transition-colors font-semibold shrink-0">
              Home
            </Link>
            <span className="text-slate-300 shrink-0">/</span>
            <button
              type="button"
              onClick={handleBack}
              className="text-slate-600 hover:text-[#0755E8] transition-colors cursor-pointer font-semibold shrink-0 whitespace-nowrap"
            >
              Interview Experts
            </button>
            <span className="text-slate-300 shrink-0">/</span>
            <span className="text-[#0755E8] font-bold truncate capitalize">
              {formatDisplayName(profile.name)}
            </span>
          </nav>

          <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 bg-white px-2.5 py-1 rounded-lg border border-slate-200/80 shadow-2xs shrink-0">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Verified Mentor Profile
          </span>
        </div>

        {/* 2. Executive Hero Profile Card */}
        <div className="relative overflow-hidden bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-6 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.06)] animate-saved-card">
          <div className="absolute top-0 inset-x-0 h-[2.5px] bg-gradient-to-r from-transparent via-[#0755E8]/55 to-transparent pointer-events-none" />
          <div className="space-y-3.5 sm:space-y-4">
            {/* Main Top Row: Avatar + Info + Actions */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 sm:gap-4">
              {/* Left: Avatar + Details */}
              <div className="space-y-2.5 sm:space-y-0 flex flex-col sm:flex-row sm:items-center sm:gap-4.5 min-w-0 flex-1">
                {/* Mobile Top Identity Row (Avatar side-by-side with Name/Role on Mobile) */}
                <div className="flex items-center gap-3.5 sm:contents">
                  {/* Avatar with Double Border and Verification Badge */}
                  <div className="relative group shrink-0">
                    <div className="w-16 h-16 sm:w-22 sm:h-22 rounded-2xl bg-white p-1 border-2 border-blue-100 shadow-sm overflow-hidden">
                      <img
                        src={avatarUrl}
                        alt={profile.name}
                        className="w-full h-full object-cover object-top rounded-xl"
                        onError={(e) => {
                          e.currentTarget.src = getProfileImageUrl(null);
                        }}
                      />
                    </div>

                    <span
                      className="absolute -bottom-1 -right-1 w-5.5 h-5.5 sm:w-6 sm:h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center ring-2 ring-white shadow-xs z-10"
                      title="Verified Expert"
                    >
                      <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5 stroke-[3]" />
                    </span>
                  </div>

                  {/* Mobile-side Name & Company (on sm+, wraps inside normal flex column) */}
                  <div className="min-w-0 flex-1 space-y-1 sm:hidden">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <h1 className="text-[18px] font-black text-slate-900 tracking-tight leading-tight capitalize truncate">
                        {formatDisplayName(profile.name)}
                      </h1>
                      <BadgeCheck className="w-4.5 h-4.5 text-white fill-[#0755E8] shrink-0" title="Verified Expert" />
                    </div>
                    <p className="text-xs font-semibold text-slate-600 leading-snug line-clamp-2">
                      {profile.role}
                    </p>
                    {profile.company && (
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-slate-100/90 border border-slate-200 text-slate-900 font-bold text-[11px] shadow-2xs">
                        <span className="w-3.5 h-3.5 rounded bg-[#0755E8] text-white flex items-center justify-center text-[9px] font-black">
                          {profile.company[0].toUpperCase()}
                        </span>
                        <span>{profile.company}</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Desktop Identity & Badges + Mobile Badges Strip */}
                <div className="space-y-1.5 min-w-0 flex-1">
                  {/* Name + Verified Badges */}
                  <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                    <h1 className="hidden sm:block text-xl sm:text-2xl font-black text-slate-900 tracking-tight leading-tight capitalize">
                      {formatDisplayName(profile.name)}
                    </h1>
                    <BadgeCheck className="hidden sm:block w-5 h-5 text-white fill-[#0755E8] shrink-0" title="Verified Expert" />
                    <span className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/90 text-[10.5px] sm:text-[11px] font-bold tracking-wide shadow-2xs">
                      <ShieldCheck className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-emerald-600" />
                      Verified Mentor
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-0.5 rounded-full bg-[#EAF2FF] text-[#0755E8] border border-[#93B8FF]/70 text-[10.5px] sm:text-[11px] font-bold tracking-wide shadow-2xs">
                      {profile.category || "Software Development"}
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/90 text-[10.5px] sm:text-[11px] font-bold tracking-wide shadow-2xs">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Accepting Bookings
                    </span>
                  </div>

                  {/* Role & Company (Desktop) */}
                  <div className="hidden sm:flex text-xs sm:text-sm font-semibold text-slate-600 items-center gap-2 flex-wrap">
                    <span>{profile.role}</span>
                    {profile.company && (
                      <>
                        <span className="text-slate-300">•</span>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-slate-100/90 border border-slate-200 text-slate-900 font-bold text-xs shadow-2xs">
                          <span className="w-4 h-4 rounded-md bg-[#0755E8] text-white flex items-center justify-center text-[10px] font-black">
                            {profile.company[0].toUpperCase()}
                          </span>
                          <span>{profile.company}</span>
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Right: Actions (Responsive 2-row symmetric grid on Mobile, 1-row on sm+) */}
              <div className="grid grid-cols-2 sm:flex items-center gap-2 sm:gap-2.5 shrink-0 self-stretch sm:self-auto">
                <button
                  type="button"
                  disabled={isOwnProfile}
                  onClick={() => {
                    if (isOwnProfile) return;
                    setIsBookingModalOpen(true);
                  }}
                  className={`col-span-2 sm:col-span-1 sm:flex-none px-4 sm:px-5 py-2.5 rounded-xl text-xs font-bold transition-all inline-flex items-center justify-center gap-2 whitespace-nowrap ${
                    isOwnProfile
                      ? "bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed shadow-none"
                      : "bg-gradient-to-r from-[#0755E8] to-[#0A47B8] hover:from-[#0645C7] hover:to-[#083CA3] text-white shadow-sm shadow-blue-500/25 hover:shadow-md cursor-pointer active:scale-[0.98]"
                  }`}
                  title={isOwnProfile ? "Booking is disabled for your own profile" : "Book Mock Interview"}
                >
                  <Calendar className={`w-3.5 h-3.5 shrink-0 ${isOwnProfile ? "text-slate-400" : "text-white"}`} />
                  <span>{isOwnProfile ? "Book Mock Interview (Disabled)" : "Book Mock Interview"}</span>
                  {!isOwnProfile && <ArrowRight className="w-3.5 h-3.5 shrink-0" />}
                </button>

                <button
                  type="button"
                  disabled={isOwnProfile}
                  onClick={isOwnProfile ? undefined : toggleSave}
                  className={`px-3.5 py-2.5 rounded-xl border text-xs font-bold transition-all inline-flex items-center justify-center gap-1.5 active:scale-95 whitespace-nowrap ${
                    isOwnProfile
                      ? "bg-slate-50 text-slate-300 border-slate-200 cursor-not-allowed opacity-60"
                      : isSaved
                      ? "bg-rose-50 text-rose-600 border-rose-200 shadow-2xs cursor-pointer"
                      : "bg-white hover:bg-slate-50 text-slate-700 border-slate-200/90 shadow-2xs cursor-pointer"
                  }`}
                  title={isOwnProfile ? "You cannot save your own profile" : isSaved ? "Saved to wishlist" : "Save expert to wishlist"}
                >
                  <Bookmark className={`w-3.5 h-3.5 shrink-0 ${isSaved && !isOwnProfile ? "fill-rose-500 text-rose-500" : "text-slate-500"}`} />
                  <span>{isSaved && !isOwnProfile ? "Saved" : "Save"}</span>
                </button>

                <button
                  type="button"
                  onClick={handleShare}
                  className="px-3.5 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/90 text-xs font-bold transition-all cursor-pointer shadow-2xs active:scale-95 inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  title="Share expert profile"
                >
                  <Share2 className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <span>Share</span>
                </button>
              </div>
            </div>

            {/* Meta Stats Strip (Clean 2x2 grid on Mobile, horizontal pills on sm+) */}
            <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 sm:gap-2.5 text-[11px] sm:text-xs font-medium text-slate-700 sm:flex-wrap pt-3 border-t border-slate-100">
              {hasReviews ? (
                <div className="flex items-center gap-1.5 text-amber-900 font-bold bg-amber-50 px-2.5 sm:px-3 py-1.5 rounded-xl border border-amber-200/80 shadow-2xs min-w-0">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 shrink-0" />
                  <span>{displayRating}</span>
                  <span className="text-slate-500 font-normal truncate">({displayReviewCount} {displayReviewCount === 1 ? 'rev' : 'revs'})</span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-emerald-800 font-bold bg-emerald-50 px-2.5 sm:px-3 py-1.5 rounded-xl border border-emerald-200/80 shadow-2xs min-w-0">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 shrink-0" />
                  <span>5.0</span>
                  <span className="text-emerald-700 font-normal truncate">(Verified)</span>
                </div>
              )}

              <div className="flex items-center gap-1.5 text-slate-800 bg-[#F8FAFC] px-2.5 sm:px-3 py-1.5 rounded-xl border border-slate-200/90 shadow-2xs min-w-0">
                <Briefcase className="w-3.5 h-3.5 text-[#0755E8] shrink-0" />
                <span className="font-semibold truncate">{profile.experience} Exp</span>
              </div>

              <div className="flex items-center gap-1.5 text-slate-800 bg-[#F8FAFC] px-2.5 sm:px-3 py-1.5 rounded-xl border border-slate-200/90 shadow-2xs min-w-0">
                <Video className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                <span className="font-semibold truncate">1:1 Live Video</span>
              </div>

              {profile.location && (
                <div className="flex items-center gap-1.5 text-slate-700 bg-[#F8FAFC] px-2.5 sm:px-3 py-1.5 rounded-xl border border-slate-200/90 shadow-2xs min-w-0">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{profile.location}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 3. Main Grid Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5 sm:gap-5">
          {/* Left / Main Details (2 cols) */}
          <div className="lg:col-span-2 space-y-3.5 sm:space-y-5">
            {/* About Section */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-[0_2px_12px_rgba(15,23,42,0.05)] p-4 sm:p-6 space-y-3.5 sm:space-y-4 animate-saved-card [animation-delay:70ms]">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <h2 className="text-[15px] sm:text-base font-black text-slate-900 flex items-center gap-2.5 min-w-0">
                  <div className="w-8.5 h-8.5 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-[#0755E8] to-[#032C82] text-white flex items-center justify-center border border-[#0755E8]/30 shadow-[0_2px_8px_rgba(7,85,232,0.25)] shrink-0">
                    <Sparkles className="w-4 h-4 sm:w-4.5 sm:h-4.5 stroke-[2.2]" />
                  </div>
                  <span className="truncate">About {formatDisplayName(profile.name)}</span>
                </h2>
                <span className="hidden sm:inline-block text-[11px] font-bold text-slate-400 uppercase tracking-wider shrink-0">Verified Mentor Profile</span>
              </div>

              <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed whitespace-pre-line font-normal">
                {bioText}
              </p>

              {/* What you will get in this mock interview */}
              <div className="pt-1 sm:pt-2">
                <h3 className="text-[11px] sm:text-xs font-black text-slate-900 uppercase tracking-wider mb-2.5 sm:mb-3 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>What You Will Get In This Mock Interview</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                  <div className="p-3.5 sm:p-4 rounded-xl bg-white hover:bg-[#F8FAFC] border border-slate-200/90 hover:border-blue-200 transition-all shadow-2xs hover:shadow-xs space-y-1.5 group">
                    <div className="flex items-center gap-2.5 text-xs font-bold text-slate-900">
                      <div className="w-7.5 h-7.5 sm:w-8 sm:h-8 rounded-xl bg-blue-50 text-[#0755E8] border border-blue-200/80 flex items-center justify-center shrink-0 shadow-2xs group-hover:scale-105 transition-transform">
                        <Target className="w-4 h-4" />
                      </div>
                      <span>Targeted Company Questions</span>
                    </div>
                    <p className="text-[11.5px] text-slate-500 leading-relaxed pl-0 sm:pl-10">
                      Real-world technical &amp; behavioral question sets tailored to your target company's hiring bar.
                    </p>
                  </div>

                  <div className="p-3.5 sm:p-4 rounded-xl bg-white hover:bg-[#F8FAFC] border border-slate-200/90 hover:border-blue-200 transition-all shadow-2xs hover:shadow-xs space-y-1.5 group">
                    <div className="flex items-center gap-2.5 text-xs font-bold text-slate-900">
                      <div className="w-7.5 h-7.5 sm:w-8 sm:h-8 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-200/80 flex items-center justify-center shrink-0 shadow-2xs group-hover:scale-105 transition-transform">
                        <Code2 className="w-4 h-4" />
                      </div>
                      <span>Live Coding &amp; System Design</span>
                    </div>
                    <p className="text-[11.5px] text-slate-500 leading-relaxed pl-0 sm:pl-10">
                      Real-time code execution, complexity analysis, and whiteboard architecture evaluation in live sandbox.
                    </p>
                  </div>

                  <div className="p-3.5 sm:p-4 rounded-xl bg-white hover:bg-[#F8FAFC] border border-slate-200/90 hover:border-blue-200 transition-all shadow-2xs hover:shadow-xs space-y-1.5 group">
                    <div className="flex items-center gap-2.5 text-xs font-bold text-slate-900">
                      <div className="w-7.5 h-7.5 sm:w-8 sm:h-8 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200/80 flex items-center justify-center shrink-0 shadow-2xs group-hover:scale-105 transition-transform">
                        <LineChart className="w-4 h-4" />
                      </div>
                      <span>Actionable Written Scorecard</span>
                    </div>
                    <p className="text-[11.5px] text-slate-500 leading-relaxed pl-0 sm:pl-10">
                      Verbal debrief plus permanent written scoring on problem solving, code quality, and communication.
                    </p>
                  </div>

                  <div className="p-3.5 sm:p-4 rounded-xl bg-white hover:bg-[#F8FAFC] border border-slate-200/90 hover:border-blue-200 transition-all shadow-2xs hover:shadow-xs space-y-1.5 group">
                    <div className="flex items-center gap-2.5 text-xs font-bold text-slate-900">
                      <div className="w-7.5 h-7.5 sm:w-8 sm:h-8 rounded-xl bg-amber-50 text-amber-700 border border-amber-200/80 flex items-center justify-center shrink-0 shadow-2xs group-hover:scale-105 transition-transform">
                        <FileSearch className="w-4 h-4" />
                      </div>
                      <span>Resume &amp; GitHub Critique</span>
                    </div>
                    <p className="text-[11.5px] text-slate-500 leading-relaxed pl-0 sm:pl-10">
                      Line-by-line portfolio, GitHub, and resume review with insider tips from active tech interviewers.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Supported Mentorship Levels */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-[0_2px_12px_rgba(15,23,42,0.05)] p-4 sm:p-6 space-y-3.5 sm:space-y-4 animate-saved-card [animation-delay:140ms]">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8.5 h-8.5 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-[#0755E8] text-white flex items-center justify-center border border-indigo-500/30 shadow-[0_2px_8px_rgba(79,70,229,0.25)] shrink-0">
                    <Award className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-[15px] sm:text-base font-black text-slate-900 leading-tight">
                      Mentorship Levels Offered
                    </h2>
                    <p className="text-[11.5px] sm:text-xs text-slate-500 leading-snug mt-0.5">
                      Choose the tier that matches your career level and target preparation depth.
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-3.5 pt-1">
                {expertLevels.map((lvl, lvlIdx) => {
                  const isRising = lvl.toLowerCase().includes("rising");
                  const isElite = lvl.toLowerCase().includes("elite");
                  const isSenior = lvl.toLowerCase().includes("senior");
                  const isPro = lvl.toLowerCase().includes("professional");

                  const badgeStyle = isRising
                    ? "bg-blue-50 text-[#0755E8] border-blue-200/90"
                    : isPro
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200/90"
                    : isSenior
                    ? "bg-indigo-50 text-indigo-700 border-indigo-200/90"
                    : isElite
                    ? "bg-amber-50 text-amber-800 border-amber-200/90"
                    : "bg-slate-50 text-slate-700 border-slate-200";

                  return (
                    <div
                      key={lvl}
                      style={{ animationDelay: `${180 + lvlIdx * 55}ms` }}
                      className="bg-white rounded-xl border border-slate-200/90 hover:border-[#0755E8] p-3.5 sm:p-4.5 shadow-[0_2px_8px_rgba(15,23,42,0.04)] hover:shadow-md active:scale-[0.99] transition-all flex flex-col justify-between gap-3 sm:gap-3.5 group animate-saved-card"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${badgeStyle}`}>
                            {lvl}
                          </span>
                          <span className="text-base sm:text-lg font-black text-slate-900">
                            ₹{cleanPrice}
                          </span>
                        </div>

                        <h3 className="text-xs font-bold text-slate-900 leading-snug">
                          1:1 Mock Interview &amp; Evaluation
                        </h3>

                        <ul className="text-[11px] text-slate-600 space-y-1.5 pt-0.5 font-medium">
                          <li className="flex items-center gap-2">
                            <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[3] shrink-0" />
                            <span>Full 45-60 min live interactive session</span>
                          </li>
                          <li className="flex items-center gap-2">
                            <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[3] shrink-0" />
                            <span>Personalized rubric report scorecard</span>
                          </li>
                        </ul>
                      </div>

                      <button
                        type="button"
                        disabled={isOwnProfile}
                        onClick={() => {
                          if (isOwnProfile) return;
                          setIsBookingModalOpen(true);
                        }}
                        className={`w-full py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                          isOwnProfile
                            ? "bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed shadow-none"
                            : "bg-[#EAF2FF] group-hover:bg-gradient-to-r group-hover:from-[#0755E8] group-hover:to-[#0A47B8] text-[#0755E8] group-hover:text-white border border-[#93B8FF]/80 group-hover:border-transparent cursor-pointer shadow-2xs group-hover:shadow-[0_2px_8px_rgba(7,85,232,0.25)] active:scale-98"
                        }`}
                        title={isOwnProfile ? "Booking is disabled for your own profile" : "Select Tier & Book"}
                      >
                        <span>{isOwnProfile ? "Select Tier & Book (Disabled)" : "Select Tier & Book"}</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Skills & Expertise */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-[0_2px_12px_rgba(15,23,42,0.05)] p-4 sm:p-6 space-y-3.5 sm:space-y-4 animate-saved-card [animation-delay:210ms]">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="text-[15px] sm:text-base font-black text-slate-900 flex items-center gap-2.5">
                  <div className="w-8.5 h-8.5 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 text-white flex items-center justify-center border border-amber-400/30 shadow-[0_2px_8px_rgba(245,158,11,0.25)] shrink-0">
                    <Zap className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
                  </div>
                  <span>Skills &amp; Domain Expertise</span>
                </h2>
              </div>

              {profile.skills && profile.skills.length > 0 && (
                <div>
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2.5">
                    Technical Problem Solving &amp; Tools
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {profile.skills.map((skill, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50/80 hover:bg-[#EAF2FF] border border-slate-200/90 hover:border-[#93B8FF] text-slate-700 hover:text-[#0755E8] text-xs font-semibold shadow-2xs transition-all"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-[#0755E8] ring-2 ring-blue-100" />
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {profile.languages && profile.languages.length > 0 && (
                <div className="pt-3 border-t border-slate-100">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2.5 flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-slate-400" />
                    <span>Spoken Languages</span>
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {profile.languages.map((lang, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200/90 text-xs font-semibold shadow-2xs"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        {lang}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Experience & Career History */}
            {previousJobs && previousJobs.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-[0_2px_12px_rgba(15,23,42,0.05)] p-4 sm:p-6 space-y-3.5 sm:space-y-4 animate-saved-card [animation-delay:260ms]">
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <h2 className="text-[15px] sm:text-base font-black text-slate-900 flex items-center gap-2.5">
                    <div className="w-8.5 h-8.5 sm:w-9 sm:h-9 rounded-xl bg-[#EAF2FF] text-[#0755E8] flex items-center justify-center border border-[#93B8FF]/70 shadow-2xs shrink-0">
                      <Briefcase className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
                    </div>
                    <span>Work Experience</span>
                  </h2>
                  <span className="hidden sm:inline-block text-[11px] font-bold text-slate-400 uppercase tracking-wider shrink-0">Verified History</span>
                </div>

                <div className="space-y-3 pt-0.5">
                  {previousJobs.map((job, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-xl bg-white border border-slate-200/90 flex items-start gap-3.5 shadow-2xs hover:shadow-xs transition-all"
                    >
                      <div className="w-10 h-10 rounded-xl bg-[#0755E8] text-white flex items-center justify-center font-black text-sm shrink-0 shadow-2xs">
                        {job.company ? job.company[0].toUpperCase() : "W"}
                      </div>
                      <div className="min-w-0 space-y-1 flex-1">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <h3 className="text-xs sm:text-sm font-bold text-slate-900">
                            {job.title || "Software Engineer"}
                          </h3>
                          {job.start && (
                            <span className="text-[11px] font-semibold text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-md border border-slate-200/90 shadow-2xs">
                              {job.start} {job.end ? `- ${job.end}` : "- Present"}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#0755E8] font-bold">
                          {job.company || "Company"}
                        </p>
                        {job.description && (
                          <p className="text-xs text-slate-500 pt-0.5 leading-relaxed font-normal">
                            {job.description}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Education */}
            {educationList && educationList.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-[0_2px_12px_rgba(15,23,42,0.05)] p-4 sm:p-6 space-y-3.5 sm:space-y-4 animate-saved-card [animation-delay:310ms]">
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <h2 className="text-[15px] sm:text-base font-black text-slate-900 flex items-center gap-2.5">
                    <div className="w-8.5 h-8.5 sm:w-9 sm:h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center border border-emerald-200/80 shadow-2xs shrink-0">
                      <GraduationCap className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
                    </div>
                    <span>Education &amp; Credentials</span>
                  </h2>
                  <span className="hidden sm:inline-block text-[11px] font-bold text-slate-400 uppercase tracking-wider shrink-0">Verified Academics</span>
                </div>

                <div className="space-y-3 pt-0.5">
                  {educationList.map((edu, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-xl bg-white border border-slate-200/90 flex items-start gap-3.5 shadow-2xs hover:shadow-xs transition-all"
                    >
                      <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200/80 flex items-center justify-center font-bold text-sm shrink-0 shadow-2xs">
                        <GraduationCap className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 space-y-1 flex-1">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <h3 className="text-xs sm:text-sm font-bold text-slate-900">
                            {edu.degree || "Degree"} {edu.field ? `in ${edu.field}` : ""}
                          </h3>
                          {edu.end && (
                            <span className="text-[11px] font-semibold text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-md border border-slate-200/90 shadow-2xs">
                              Class of {edu.end}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-emerald-800 font-bold">
                          {edu.institution || "University"}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Candidate Reviews */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-[0_2px_12px_rgba(15,23,42,0.05)] p-4 sm:p-6 space-y-3.5 sm:space-y-4 animate-saved-card [animation-delay:360ms]">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <h2 className="text-[14.5px] sm:text-base font-black text-slate-900 flex items-center gap-2 sm:gap-2.5 min-w-0">
                  <div className="w-8.5 h-8.5 sm:w-9 sm:h-9 rounded-xl bg-[#EAF2FF] text-[#0755E8] flex items-center justify-center border border-[#93B8FF]/70 shadow-2xs shrink-0">
                    <MessageSquare className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
                  </div>
                  <span className="truncate">Candidate Reviews ({reviews.length})</span>
                </h2>
                <div className="flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs font-bold text-amber-800 bg-amber-50 px-2 sm:px-3 py-1 rounded-lg border border-amber-200/70 shadow-2xs whitespace-nowrap shrink-0">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 shrink-0" />
                  <span>{displayRating} <span className="hidden sm:inline">rating</span></span>
                </div>
              </div>

              {reviews.length > 0 ? (
                <div className="space-y-3 pt-0.5">
                  {reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200/90 space-y-2 hover:bg-white transition-colors shadow-2xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-[#0755E8] text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-2xs">
                            {rev.name ? rev.name[0].toUpperCase() : "C"}
                          </div>
                          <div>
                            <span className="text-xs font-bold text-slate-900 block leading-tight">
                              {rev.name}
                            </span>
                            <span className="text-[11px] text-slate-500 block leading-tight mt-0.5">
                              {rev.role}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={`w-3.5 h-3.5 ${
                                star <= rev.rating
                                  ? "fill-amber-400 text-amber-400"
                                  : "fill-slate-200 text-slate-200"
                              }`}
                            />
                          ))}
                        </div>
                      </div>

                      <p className="text-xs text-slate-700 leading-relaxed italic font-normal">
                        "{rev.comment}"
                      </p>

                      <div className="text-[10.5px] font-medium text-slate-400 text-right">
                        {rev.date}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-8 px-4 text-center bg-white rounded-xl border border-slate-200/90 shadow-2xs space-y-2.5">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-50 to-amber-100/70 border border-amber-200/80 flex items-center justify-center mx-auto text-amber-500 shadow-2xs">
                    <Star className="w-6 h-6 fill-amber-400 text-amber-400" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">Be the First Verified Reviewer</h3>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                    Book a 1:1 mock interview with {formatDisplayName(profile.name)}. Receive an actionable scorecard and share your candid feedback to help future candidates!
                  </p>
                  <div className="pt-2">
                    <button
                      type="button"
                      disabled={isOwnProfile}
                      onClick={() => {
                        if (isOwnProfile) return;
                        setIsBookingModalOpen(true);
                      }}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl transition-all ${
                        isOwnProfile
                          ? "bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed shadow-none"
                          : "bg-[#0755E8] hover:bg-[#0645C7] active:bg-[#053BA8] text-white shadow-sm shadow-blue-500/25 hover:shadow-md cursor-pointer active:scale-95"
                      }`}
                      title={isOwnProfile ? "Booking is disabled for your own profile" : "Book Session & Review First"}
                    >
                      <Calendar className={`w-3.5 h-3.5 ${isOwnProfile ? "text-slate-400" : "text-white"}`} />
                      <span>{isOwnProfile ? "Book Session (Disabled)" : "Book Session & Review First"}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Sticky Booking Sidebar (1 col) */}
          <div className="space-y-4">
            <div className="sticky top-20 bg-white rounded-2xl border border-slate-200/90 shadow-[0_4px_20px_rgba(15,23,42,0.06)] overflow-hidden text-left">
              <div className="p-4 sm:p-6 space-y-4">
                {/* Session Investment Price Header */}
                <div>
                  <div className="flex items-center justify-between gap-2 flex-wrap mb-2">
                    <span className="text-[9.5px] sm:text-[10px] font-black text-[#0755E8] uppercase tracking-wider bg-[#EAF2FF] px-2.5 py-1 rounded-md border border-[#93B8FF]/70 whitespace-nowrap">
                      SESSION INVESTMENT
                    </span>
                    <span className="text-[10px] sm:text-[10.5px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200/90 flex items-center gap-1.5 whitespace-nowrap">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                      <span>Available Slots Open</span>
                    </span>
                  </div>

                  <div className="flex items-baseline gap-2.5 pt-1">
                    <span className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
                      ₹{cleanPrice}
                    </span>
                    <span className="text-xs font-semibold text-slate-400 line-through">
                      ₹{originalPrice}
                    </span>
                    <span className="text-[11px] font-black text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/90">
                      Save 30%
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 font-medium mt-1">
                    Per 1:1 comprehensive mock interview with full rubric report
                  </p>
                </div>

                {/* Session Highlights */}
                <div className="space-y-2.5 pt-3 border-t border-slate-100">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                    What's Included:
                  </span>
                  <ul className="space-y-2 text-xs text-slate-700 font-medium">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#0755E8] shrink-0 mt-0.5 stroke-[2.5]" />
                      <span>1:1 Live Interactive Video Mock Interview</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#0755E8] shrink-0 mt-0.5 stroke-[2.5]" />
                      <span>Real Coding Sandbox &amp; Architecture Practice</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#0755E8] shrink-0 mt-0.5 stroke-[2.5]" />
                      <span>Instant Written Rubric Scorecard &amp; Feedback</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#0755E8] shrink-0 mt-0.5 stroke-[2.5]" />
                      <span>Flexible 30 or 60 minute slot lengths</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5 stroke-[2.5]" />
                      <span>Free Rescheduling up to 2 hours prior</span>
                    </li>
                  </ul>
                </div>

                {/* Primary and Secondary Action Buttons */}
                <div className="space-y-2.5 pt-2">
                  <button
                    type="button"
                    disabled={isOwnProfile}
                    onClick={() => {
                      if (isOwnProfile) return;
                      setIsBookingModalOpen(true);
                    }}
                    className={`w-full py-3.5 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 ${
                      isOwnProfile
                        ? "bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed shadow-none"
                        : "bg-[#0755E8] hover:bg-[#0645C7] active:bg-[#053BA8] text-white shadow-sm shadow-blue-500/25 hover:shadow-md cursor-pointer active:scale-98"
                    }`}
                    title={isOwnProfile ? "Booking is disabled for your own profile" : "Select Date & Time Slot"}
                  >
                    <Calendar className={`w-4 h-4 ${isOwnProfile ? "text-slate-400" : "text-white"}`} />
                    <span>{isOwnProfile ? "Select Date & Time Slot (Disabled)" : "Select Date & Time Slot"}</span>
                    {!isOwnProfile && <ChevronRight className="w-4 h-4" />}
                  </button>

                  {isOwnProfile && (
                    <div className="p-3 bg-amber-50/90 border border-amber-200/80 rounded-xl text-center space-y-1">
                      <div className="flex items-center justify-center gap-1.5 text-[11px] font-bold text-amber-800">
                        <AlertCircle size={13} className="text-amber-600" />
                        <span>Preview Mode</span>
                      </div>
                      <p className="text-[10.5px] text-amber-700 leading-snug">
                        You are viewing your own public profile. Booking is disabled for your account.
                      </p>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={isOwnProfile}
                    onClick={isOwnProfile ? undefined : toggleSave}
                    className={`w-full py-2.5 px-4 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                      isOwnProfile
                        ? "bg-slate-50 text-slate-300 border-slate-200 cursor-not-allowed opacity-60"
                        : isSaved
                        ? "bg-rose-50 text-rose-600 border-rose-200 shadow-2xs cursor-pointer"
                        : "bg-white hover:bg-slate-50 active:bg-slate-100 text-slate-700 border-slate-200/90 shadow-2xs cursor-pointer"
                    }`}
                    title={isOwnProfile ? "You cannot save your own profile" : isSaved ? "Saved to wishlist" : "Save to Shortlist"}
                  >
                    <Bookmark className={`w-3.5 h-3.5 ${isSaved && !isOwnProfile ? "fill-rose-500 text-rose-500" : "text-slate-500"}`} />
                    <span>{isSaved && !isOwnProfile ? "Saved to Wishlist" : "Save to Shortlist"}</span>
                  </button>
                </div>

                {/* Guarantee & Money Back Policy */}
                <div className="pt-3 border-t border-slate-100">
                  <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200 flex items-start gap-2.5 text-[11.5px] text-slate-600 leading-relaxed">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-slate-800 font-bold">100% Candidate Money Safety:</strong> If an expert fails to attend, your funds are immediately refunded to your wallet.
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Sticky Floating Mobile Booking Bar (< lg) */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 px-3.5 py-2.5 shadow-[0_-8px_28px_rgba(15,23,42,0.09)] flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-baseline gap-1.5">
            <span className="text-lg font-black text-slate-900 tracking-tight leading-none">
              ₹{cleanPrice}
            </span>
            <span className="text-[11px] font-medium text-slate-400">/ session</span>
          </div>
          <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-emerald-700 mt-0.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>Slots Open</span>
          </span>
        </div>

        <button
          type="button"
          disabled={isOwnProfile}
          onClick={() => {
            if (isOwnProfile) return;
            setIsBookingModalOpen(true);
          }}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 ${
            isOwnProfile
              ? "bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed shadow-none"
              : "bg-gradient-to-r from-[#0755E8] to-[#0A47B8] hover:from-[#0645C7] hover:to-[#083CA3] text-white shadow-sm shadow-blue-500/30 cursor-pointer active:scale-95"
          }`}
        >
          <Calendar className="w-3.5 h-3.5 shrink-0" />
          <span>{isOwnProfile ? "Preview Mode" : "Select Date & Slot"}</span>
          {!isOwnProfile && <ArrowRight className="w-3.5 h-3.5 shrink-0" />}
        </button>
      </div>

      {/* Booking Modal (Opened directly from this Profile Page) */}
      {isBookingModalOpen && (
        <BookingModal
          isOpen={isBookingModalOpen}
          onClose={() => {
            setIsBookingModalOpen(false);
            setPendingBookingData(null);
            clearPendingBooking();
          }}
          expertId={expertId}
          initialProfile={profile}
          initialPendingBooking={pendingBookingData}
        />
      )}
    </div>
  );
}
