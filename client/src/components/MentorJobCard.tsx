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
      className={`group relative bg-white rounded-2xl border transition-all duration-200 p-4 flex flex-col justify-between gap-3 h-full w-full cursor-pointer text-left box-border overflow-hidden scroll-mt-28 hover:border-[#275DF5]/50 hover:shadow-[0_10px_26px_-6px_rgba(18,18,36,0.10)] hover:-translate-y-0.5 ${
        isActive
          ? "border-[#E7E9F0] shadow-[0_2px_10px_-2px_rgba(18,18,36,0.06)] max-sm:border-[#275DF5]/35 max-sm:shadow-[0_12px_28px_-8px_rgba(39,93,245,0.14)]"
          : "border-[#E7E9F0] shadow-[0_2px_10px_-2px_rgba(18,18,36,0.06)]"
      }`}
    >
      <div className="space-y-3 flex-1 flex flex-col relative z-10">
        {/* 1. Profile Header: Strong Naukri-style Primary Title + Secondary Subtitle */}
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            {/* Clean Avatar Frame */}
            <div className="relative shrink-0">
              <div className="w-12 h-12 rounded-xl border border-[#E7E9F0] bg-[#F7F9FC] overflow-hidden flex items-center justify-center">
                {avatarFailed || !avatarUrl ? (
                  <span className="text-sm font-bold tracking-tight text-[#275DF5] bg-[#EEF3FF] w-full h-full flex items-center justify-center select-none">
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
              <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white shadow-2xs" />
            </div>

            {/* Name (Level 1) & Role + Company (Level 2) */}
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex items-center gap-1.5 min-w-0">
                <h3
                  title={nameDisplay}
                  className="font-display text-[16px] font-bold text-[#121224] group-hover:text-[#275DF5] transition-colors tracking-[-0.02em] truncate leading-[1.3] capitalize"
                >
                  {nameDisplay}
                </h3>
                <span title="Verified Interview Expert" className="inline-flex items-center shrink-0">
                  <BadgeCheck className="w-4 h-4 text-white fill-[#275DF5]" />
                </span>
              </div>

              <p className="text-[13px] text-[#474D6A] font-medium truncate leading-[1.35]">
                <span>{roleDisplay}</span>
                {companyDisplay && (
                  <>
                    <span className="mx-1.5 text-slate-300">•</span>
                    <span className="font-semibold text-[#121224]">{companyDisplay}</span>
                  </>
                )}
              </p>
            </div>
          </div>

          {/* Bookmark Button */}
          <button
            onClick={toggleSave}
            title={isSaved ? "Remove from Saved Interview Experts" : "Save to Interview Experts"}
            aria-label={isSaved ? "Remove from Saved Interview Experts" : "Save to Interview Experts"}
            className={`w-8 h-8 rounded-full transition-all flex items-center justify-center shrink-0 cursor-pointer active:scale-95 ${
              isSaved
                ? "bg-[#EEF3FF] text-[#275DF5]"
                : "text-[#717B9E] hover:text-[#121224] hover:bg-[#F7F9FC]"
            }`}
          >
            <Bookmark
              className={`w-4 h-4 transition-colors ${
                isSaved ? "fill-[#275DF5] text-[#275DF5]" : "stroke-[1.9]"
              }`}
            />
          </button>
        </div>

        {/* 2. Naukri-Style Clean Metadata Row (Divider-separated, high scanability) */}
        <div className="flex items-center gap-2 text-[12.5px] text-[#474D6A] flex-wrap">
          <div className="inline-flex items-center gap-1 font-bold text-[#121224] shrink-0">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 shrink-0" />
            <span>{ratingDisplay}</span>
            <span className="text-[#717B9E] font-normal text-[11.5px]">({reviewsCount})</span>
          </div>

          <span className="text-slate-300 select-none" aria-hidden="true">|</span>

          <div className="inline-flex items-center gap-1 font-medium text-[#474D6A] shrink-0">
            <Calendar className="w-3.5 h-3.5 text-[#717B9E] shrink-0" />
            <span>{expDisplay}</span>
          </div>

          <span className="text-slate-300 select-none" aria-hidden="true">|</span>

          <div className="inline-flex items-center gap-1 font-medium text-[#474D6A] shrink-0 min-w-0 max-w-[130px]">
            <MapPin className="w-3.5 h-3.5 text-[#717B9E] shrink-0" />
            <span className="truncate">{locationDisplay}</span>
          </div>
        </div>

        {/* 3. Skills Row: Clean Subtle Tags */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {displayedSkills.map((skill, idx) => (
            <span
              key={idx}
              className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#F4F6FA] text-[#474D6A] text-[11.5px] font-medium"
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
              className="text-[11.5px] font-semibold text-[#275DF5] hover:underline cursor-pointer px-1 py-0.5"
            >
              {showAllSkills ? "less" : `+${remainingCount} more`}
            </button>
          )}
        </div>
      </div>

      {/* Bottom Area: Clean Price + Action Row */}
      <div className="pt-3 relative z-10 border-t border-[#ECEEF4] mt-auto space-y-2.5">
        <div className="flex items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-1">
            <span className="font-display text-[19px] font-bold text-[#121224] leading-none tracking-[-0.02em] tabular-nums">
              ₹{priceNum.toLocaleString("en-IN")}
            </span>
            <span className="text-[12px] font-normal text-[#717B9E]">
              / session
            </span>
          </div>
          <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
            Available
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleViewProfile}
            className="w-full h-9 px-2.5 rounded-full border border-[#DCE0EA] bg-white hover:bg-[#F7F9FC] hover:border-[#C7CEDE] active:scale-[0.98] text-[#121224] font-semibold text-[12.5px] transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <User className="w-3.5 h-3.5 text-[#474D6A] stroke-[2] shrink-0" />
            <span className="whitespace-nowrap">View Profile</span>
          </button>

          <button
            type="button"
            onClick={handleBookNow}
            className="group w-full h-9 px-2.5 rounded-full bg-[#275DF5] hover:bg-[#1D4ED8] active:scale-[0.98] text-white font-semibold text-[12.5px] shadow-xs transition-all flex items-center justify-center gap-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93B8FF]"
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
