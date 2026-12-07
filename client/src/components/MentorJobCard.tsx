import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bookmark,
  MapPin,
  Star,
  BadgeCheck,
  ArrowRight,
  Calendar,
  Briefcase,
  Code2,
  FlaskConical,
  Eye,
  Database,
  User,
  Users,
  Sparkles,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { BookingModal } from "./BookingModal";
import { getProfileImageUrl } from "../lib/imageUtils";
import { formatDisplayName } from "../lib/utils";

// Types
export interface MentorProfile {
  id: string;
  expertID: string;
  name: string;
  role: string;
  company?: string;
  location: string;
  rating: number;
  reviews: number;
  avatar: string;
  activeTime?: string;
  isVerified: boolean;
  price: string;
  minPrice?: number;
  maxPrice?: number;
  minOriginalPrice?: number;
  maxOriginalPrice?: number;
  skills: string[];
  experience: string;
  totalSessions: number;
  category?: string;
  allTags?: string[];
  bio?: string;
  level?: string;
  levels?: string[];
  availability?: any;
  rawExpert?: any;
}

interface MentorJobCardProps {
  mentor: MentorProfile;
  isActive?: boolean;
}

export const MentorJobCard = React.memo(({ mentor, isActive = false }: MentorJobCardProps) => {
  const navigate = useNavigate();
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [showAllSkills, setShowAllSkills] = useState(false);

  const mentorId = mentor.expertID || mentor.id || (mentor as any)._id;

  const [isSaved, setIsSaved] = useState(() => {
    try {
      const saved = localStorage.getItem("savedExperts");
      if (saved) {
        const parsed = JSON.parse(saved);
        return parsed.some((m: MentorProfile) => m.expertID === mentor.expertID);
      }
    } catch (e) {
      // Ignore JSON error
    }
    return false;
  });

  const handleBookNow = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsBookingModalOpen(true);
  };

  const handleViewProfile = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigate(`/expert-profile/${mentorId}`, {
      state: {
        initialExpert: mentor.rawExpert || mentor,
      },
    });
  };

  const handleCardClick = () => {
    navigate(`/expert-profile/${mentorId}`, {
      state: {
        initialExpert: mentor.rawExpert || mentor,
      },
    });
  };

  const toggleSave = (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const saved = localStorage.getItem("savedExperts");
      let parsed: MentorProfile[] = saved ? JSON.parse(saved) : [];

      if (isSaved) {
        parsed = parsed.filter((m) => m.expertID !== mentor.expertID);
        toast.info("Removed from Saved Interview Experts");
      } else {
        parsed.push(mentor);
        toast.success("Added to Saved Interview Experts");
      }

      localStorage.setItem("savedExperts", JSON.stringify(parsed));
      setIsSaved(!isSaved);
      window.dispatchEvent(new Event("storage"));
      window.dispatchEvent(new CustomEvent("saved-experts-updated"));
    } catch (e) {
      console.error("Failed to toggle save", e);
    }
  };

  const avatarUrl = getProfileImageUrl(
    mentor.avatar || (mentor as any).profileImage,
    mentor.name
  );

  const priceNum =
    mentor.minPrice !== undefined && mentor.minPrice !== null
      ? mentor.minPrice
      : mentor.price && mentor.price !== "₹—"
      ? parseInt(mentor.price.toString().replace(/[^\d]/g, ""), 10) || 1
      : 1;

  const initials = (mentor.name || "Sudhan")
    .trim()
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const roleDisplay = mentor.role || "Web Developer";
  const companyDisplay = mentor.company || "Zoho";
  const nameDisplay = formatDisplayName(mentor.name || "Sudhan");
  const ratingDisplay = mentor.rating > 0 ? mentor.rating.toFixed(1) : "5.0";
  const reviewsCount = mentor.reviews !== undefined && mentor.reviews !== null ? mentor.reviews : 1;

  const expDisplay = (() => {
    if (!mentor.experience) return "5 yrs";
    const cleaned = mentor.experience.trim();
    if (cleaned.toLowerCase().includes("yr")) return cleaned;
    const num = cleaned.replace(/[^\d]/g, "");
    return num ? `${num} yrs` : "5 yrs";
  })();

  const locationDisplay = mentor.location || "Chennai";

  const skillsList = React.useMemo(() => {
    const rawDomains = Array.isArray(mentor.rawExpert?.skillsAndExpertise?.domains)
      ? mentor.rawExpert.skillsAndExpertise.domains
      : [];
    const rawTools = Array.isArray(mentor.rawExpert?.skillsAndExpertise?.tools)
      ? mentor.rawExpert.skillsAndExpertise.tools
      : [];
    const combined = Array.from(
      new Set([...(mentor.skills || []), ...rawDomains, ...rawTools])
    ).filter(Boolean);

    return combined.length > 0 ? combined : ["Interview Prep", "System Design"];
  }, [mentor.skills, mentor.rawExpert]);

  const categoryLower = (mentor.category || "").toLowerCase();
  const nonDuplicateSkills = React.useMemo(() => {
    return skillsList.filter((s) => s.toLowerCase() !== categoryLower);
  }, [skillsList, categoryLower]);

  const displayedSkills = showAllSkills ? nonDuplicateSkills : nonDuplicateSkills.slice(0, 2);
  const remainingCount = nonDuplicateSkills.length - 2;

  const getSkillIcon = (skill: string) => {
    const s = skill.toLowerCase();
    if (s.includes("a/b") || s.includes("test") || s.includes("qa") || s.includes("experiment") || s.includes("lab")) {
      return <FlaskConical className="w-3 h-3 text-[#1865F2] shrink-0" />;
    }
    if (s.includes("vision") || s.includes("image") || s.includes("ui") || s.includes("design") || s.includes("ux")) {
      return <Eye className="w-3 h-3 text-[#1865F2] shrink-0" />;
    }
    if (s.includes("data") || s.includes("sql") || s.includes("backend") || s.includes("db")) {
      return <Database className="w-3 h-3 text-[#1865F2] shrink-0" />;
    }
    return <Code2 className="w-3 h-3 text-[#1865F2] shrink-0" />;
  };

  return (
    <article
      id={`expert-card-${mentorId}`}
      data-expert-id={mentorId}
      data-expert-name={mentor.name}
      onClick={handleCardClick}
      aria-label={`Interview expert profile for ${nameDisplay}`}
      className={`group relative bg-white rounded-2xl border transition-all duration-300 p-3.5 sm:p-4 flex flex-col justify-between gap-3 h-full w-full cursor-pointer text-left box-border overflow-hidden scroll-mt-28 hover:border-[#0755E8]/60 hover:shadow-[0_12px_28px_-6px_rgba(7,85,232,0.16)] hover:-translate-y-0.5 ${
        isActive
          ? "border-slate-300 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.08),0_1px_3px_rgba(15,23,42,0.06)] max-sm:border-[#0755E8]/45 max-sm:shadow-[0_16px_34px_-10px_rgba(7,85,232,0.22)] max-sm:ring-1 max-sm:ring-[#0755E8]/15"
          : "border-slate-300 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.08),0_1px_3px_rgba(15,23,42,0.06)]"
      }`}
    >
      {/* Mobile glossy sheen sweep when card locks into active focus */}
      {isActive && (
        <div
          aria-hidden="true"
          className="sm:hidden pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-blue-100/45 to-transparent mobile-card-sheen z-20"
        />
      )}
      {/* Subtle top hairline gradient accent */}
      <div
        className={`absolute inset-x-0 top-0 h-[2.5px] bg-gradient-to-r from-transparent via-[#0755E8]/0 group-hover:via-[#0755E8]/60 to-transparent transition-all duration-300 pointer-events-none ${
          isActive ? "max-sm:via-[#0755E8]/70" : ""
        }`}
      />
      <div className="space-y-2.5 flex-1 flex flex-col relative z-10">
        {/* 1. Profile Header with Spark Accent & Bookmark */}
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            {/* Avatar Frame with Spark Accents & Online Dot */}
            <div className="relative shrink-0">
              {/* Three blue spark rays on top-left of avatar container */}
              <div className="absolute -top-1 -left-1 w-3.5 h-3.5 pointer-events-none select-none text-[#2563EB]">
                <svg viewBox="0 0 16 16" fill="none" className="w-full h-full stroke-current" strokeWidth="2.4" strokeLinecap="round">
                  <line x1="2" y1="9" x2="0.5" y2="9" />
                  <line x1="3.5" y1="4.5" x2="1.5" y2="2.5" />
                  <line x1="9" y1="2" x2="9" y2="0.5" />
                </svg>
              </div>

              {/* Light-blue border wrapper with rounded square corners */}
              <div className="p-0.5 rounded-[15px] border-2 border-[#D3E4FF] bg-white shadow-2xs">
                <div className="w-[44px] h-[44px] rounded-[12px] bg-slate-100 overflow-hidden flex items-center justify-center">
                  {avatarFailed || !avatarUrl ? (
                    <span className="text-xs sm:text-sm font-extrabold tracking-tight text-[#0755E8] bg-[#EAF2FF] w-full h-full flex items-center justify-center select-none">
                      {initials}
                    </span>
                  ) : (
                    <img
                      src={avatarUrl}
                      alt={nameDisplay}
                      className="w-full h-full object-cover object-top transition-transform duration-200 group-hover:scale-105"
                      onError={() => setAvatarFailed(true)}
                    />
                  )}
                </div>
              </div>

              {/* Online Green Indicator Dot with Subtle Ring */}
              <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white shadow-2xs ring-1 ring-emerald-400/20" />
            </div>

            {/* Name & Designation */}
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex items-center gap-1.5 min-w-0">
                <h3
                  title={nameDisplay}
                  className="font-display text-[15.5px] sm:text-[16px] font-bold text-[#121224] group-hover:text-[#0755E8] transition-colors tracking-[-0.015em] truncate leading-snug capitalize"
                >
                  {nameDisplay}
                </h3>
                <span title="Verified Interview Expert" className="inline-flex items-center shrink-0">
                  <BadgeCheck className="w-4 h-4 text-white fill-[#0755E8]" />
                </span>
              </div>

              {/* Role & Company Chip */}
              <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                <span className="text-[12.5px] text-slate-600 font-medium truncate max-w-[165px]">
                  {roleDisplay}
                </span>
                {companyDisplay && (
                  <span className="inline-flex items-center text-[11px] font-semibold text-slate-700 bg-slate-100 border border-slate-200/80 px-2 py-0.5 rounded-md shrink-0">
                    {companyDisplay}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Bookmark Button */}
          <button
            onClick={toggleSave}
            title={isSaved ? "Remove from Saved Interview Experts" : "Save to Interview Experts"}
            aria-label={isSaved ? "Remove from Saved Interview Experts" : "Save to Interview Experts"}
            className={`w-8 h-8 rounded-full transition-all flex items-center justify-center shrink-0 cursor-pointer active:scale-95 ${
              isSaved
                ? "bg-blue-50 text-[#0755E8] border border-blue-200/60 shadow-2xs"
                : "text-slate-400 hover:text-slate-700 hover:bg-slate-100 border border-slate-200/60"
            }`}
          >
            <Bookmark
              className={`w-3.5 h-3.5 transition-colors ${
                isSaved ? "fill-[#0755E8] text-[#0755E8]" : "stroke-[2]"
              }`}
            />
          </button>
        </div>

        {/* 2. Metadata Row: Rating, Experience, Location */}
        <div className="flex items-center gap-2 text-[12px] text-slate-600 flex-wrap pt-0.5">
          <div className="inline-flex items-center gap-1 font-bold text-[#121224] bg-amber-50/90 border border-amber-200/60 px-2 py-0.5 rounded-lg shrink-0">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 shrink-0" />
            <span className="text-[12px] font-bold">{ratingDisplay}</span>
            <span className="text-slate-500 font-medium text-[11px]">({reviewsCount})</span>
          </div>

          <div className="inline-flex items-center gap-1 text-[12px] font-medium text-slate-600 bg-slate-50 border border-slate-200/70 px-2 py-0.5 rounded-lg shrink-0">
            <Calendar className="w-3 h-3 text-[#0755E8] shrink-0" />
            <span>{expDisplay}</span>
          </div>

          <div className="inline-flex items-center gap-1 text-[12px] font-medium text-slate-500 shrink-0 min-w-0 max-w-[125px]">
            <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
            <span className="truncate">{locationDisplay}</span>
          </div>
        </div>

        {/* 3. Skills Section: Clean, Minimalist Chips */}
        <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
          {displayedSkills.map((skill, idx) => (
            <span
              key={idx}
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-slate-50 text-slate-700 text-[11.5px] font-medium border border-slate-200/80"
            >
              {skill}
            </span>
          ))}

          {nonDuplicateSkills.length > 2 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowAllSkills((prev) => !prev);
              }}
              className="text-[11.5px] font-semibold text-[#0755E8] hover:underline cursor-pointer px-1 py-0.5"
            >
              {showAllSkills ? "less" : `+${remainingCount} more`}
            </button>
          )}
        </div>
      </div>

      {/* Bottom Area: Pricing + Action Buttons */}
      <div className="space-y-2.5 pt-3 relative z-10 border-t border-slate-200/90 mt-auto">
        {/* Pricing Row */}
        <div className="flex items-baseline gap-1 px-0.5">
          <span className="font-display text-[20px] font-extrabold text-[#121224] leading-none tracking-[-0.02em] tabular-nums">
            ₹{priceNum.toLocaleString("en-IN")}
          </span>
          <span className="text-[12px] font-normal text-slate-500">
            / session
          </span>
        </div>

        {/* Action Buttons Row */}
        <div className="grid grid-cols-2 gap-2">
          {/* View Profile Button */}
          <button
            type="button"
            onClick={handleViewProfile}
            className="w-full h-[38px] px-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 hover:border-slate-400 active:scale-[0.98] text-slate-700 font-semibold text-[12.5px] transition-all flex items-center justify-center gap-1 sm:gap-1.5 cursor-pointer shadow-2xs hover:shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93B8FF]"
          >
            <User className="w-3.5 h-3.5 text-slate-500 stroke-[2] shrink-0" />
            <span className="whitespace-nowrap">View Profile</span>
          </button>

          {/* Book Session Button */}
          <button
            type="button"
            onClick={handleBookNow}
            className="group w-full h-[38px] px-2.5 rounded-xl bg-gradient-to-r from-[#0755E8] to-[#0A47B8] hover:from-[#0645C7] hover:to-[#083CA3] active:scale-[0.98] text-white font-semibold text-[12.5px] shadow-[0_2px_8px_rgba(7,85,232,0.22)] hover:shadow-[0_4px_12px_rgba(7,85,232,0.32)] transition-all flex items-center justify-center gap-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93B8FF]"
          >
            <Calendar className="hidden sm:inline-block w-3.5 h-3.5 text-white shrink-0" />
            <span className="whitespace-nowrap">Book Session</span>
            <ArrowRight className="w-3.5 h-3.5 text-white shrink-0 transition-transform duration-200 group-hover:translate-x-0.5" />
          </button>
        </div>
      </div>

      {/* Booking Modal (Step 1 modal view on Book Session) */}
      {isBookingModalOpen && (
        <BookingModal
          isOpen={isBookingModalOpen}
          onClose={() => setIsBookingModalOpen(false)}
          expertId={mentorId}
          initialProfile={mentor}
        />
      )}
    </article>
  );
});

MentorJobCard.displayName = "MentorJobCard";

export const MentorCardSkeleton = () => (
  <div className="relative bg-white border border-slate-300 rounded-2xl p-4 flex flex-col justify-between gap-3 h-full w-full overflow-hidden shadow-[0_2px_8px_-2px_rgba(15,23,42,0.08),0_1px_3px_rgba(15,23,42,0.06)]">
    <div className="space-y-2.5">
      {/* 1. Header: Avatar + Name/Role + Bookmark */}
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {/* Avatar Placeholder with double frame */}
          <div className="relative shrink-0">
            <div className="p-0.5 rounded-[15px] border-2 border-[#D3E4FF] bg-white">
              <div className="w-[44px] h-[44px] rounded-[12px] bg-slate-200/80 animate-pulse" />
            </div>
          </div>
          <div className="flex-1 min-w-0 space-y-1.5">
            <div className="flex items-center gap-1.5">
              <div className="h-4 w-32 bg-slate-200/80 rounded animate-pulse" />
              <div className="w-4 h-4 rounded-full bg-slate-200 animate-pulse shrink-0" />
            </div>
            <div className="h-3 w-40 max-w-full bg-slate-100 rounded animate-pulse" />
          </div>
        </div>
        <div className="w-8 h-8 rounded-full bg-slate-100 animate-pulse shrink-0" />
      </div>

      {/* 2. Metadata Row Skeletons */}
      <div className="flex items-center gap-2 flex-wrap pt-0.5">
        <div className="h-6 w-18 bg-slate-100 border border-slate-200/60 rounded-lg animate-pulse" />
        <div className="h-6 w-16 bg-slate-100 border border-slate-200/60 rounded-lg animate-pulse" />
        <div className="h-4 w-20 bg-slate-100 rounded animate-pulse" />
      </div>

      {/* 3. Skills Section Skeleton */}
      <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
        <div className="h-5 w-20 bg-slate-100 rounded-md animate-pulse" />
        <div className="h-5 w-24 bg-slate-100 rounded-md animate-pulse" />
      </div>
    </div>

    {/* 4. Bottom Area: Pricing + Action Buttons */}
    <div className="space-y-2.5 pt-3 relative z-10 border-t border-slate-100 mt-auto">
      {/* Price */}
      <div className="flex items-baseline gap-1.5">
        <div className="h-5 w-16 bg-slate-200 rounded animate-pulse" />
        <div className="h-3 w-14 bg-slate-100 rounded animate-pulse" />
      </div>

      {/* 2 Neutral Action Buttons */}
      <div className="grid grid-cols-2 gap-2">
        <div className="h-[36px] rounded-xl border border-slate-200/90 bg-white shadow-2xs flex items-center justify-center animate-pulse">
          <div className="h-3 w-20 bg-slate-200/80 rounded" />
        </div>
        <div className="h-[36px] rounded-xl bg-slate-200/90 border border-slate-200 shadow-2xs flex items-center justify-center animate-pulse">
          <div className="h-3 w-20 bg-slate-100 rounded" />
        </div>
      </div>
    </div>
  </div>
);
