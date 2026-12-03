import { useState, useEffect, useCallback, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import ExpertProfileHeader from "../../components/ExpertProfileHeader";
import PersonalInfo from "../../components/PersonalInfo";
import ExpertEducation from "../../components/ExpertEducation";
import ExpertProfession from "../../components/ExpertProfession";
import VerificationManager from "../../components/expert/VerificationManager";
import CategoryAndLevelSection from "../../components/CategoryAndLevelSection";
import AgreementPage from "./Agreement";
import axios from '../../lib/axios';
import { useAuth } from "../../context/AuthContext";
import { useDataSync } from "../../context/SocketContext";
import ExpertPageSkeleton from "../../components/ExpertPageSkeleton";
import {
  User,
  BookOpen,
  Briefcase,
  ShieldCheck,
  LayoutDashboard,
  CheckCircle2,
  Award,
  FileText,
  ExternalLink,
  ChevronRight,
  Sparkles,
  Clock,
} from "lucide-react";

// Define the tabs with icons and identifiers
const TABS: { id: string; label: string; shortLabel?: string; icon: any }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "personal", label: "Personal Info", shortLabel: "Personal", icon: User },
  { id: "tier", label: "Category & Level", shortLabel: "Tier", icon: Award },
  { id: "education", label: "Education", icon: BookOpen },
  { id: "profession", label: "Experience", icon: Briefcase },
  { id: "verification", label: "Verification", icon: ShieldCheck },
  { id: "agreement", label: "Agreement", icon: FileText },
];

export default function ProfilePage() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const tabQuery = searchParams.get("tab");
  const [active, setActive] = useState<string>(tabQuery || "overview");

  useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam && tabParam !== active) {
      setActive(tabParam);
    }
  }, [searchParams]);

  const handleTabSelect = (tabId: string) => {
    setActive(tabId);
    setSearchParams({ tab: tabId });
  };

  const [status, setStatus] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [initialMountLoading, setInitialMountLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setInitialMountLoading(false);
    }, 800);
    return () => clearTimeout(timer);
  }, []);
  const [profileData, setProfileData] = useState<any>(null);
  const [completion, setCompletion] = useState<number>(0);
  const [missingSections, setMissingSections] = useState<string[]>([]);
  const [bonusBreakdown, setBonusBreakdown] = useState<any>(null);
  const hasLoadedRef = useRef(false);

  const hasAvailability = Boolean(
    bonusBreakdown?.availability?.completed ?? (
      profileData?.availability?.weekly &&
      Object.values(profileData.availability.weekly).some((arr: any) => Array.isArray(arr) && arr.length > 0)
    )
  );

  const hasSkills = Boolean(
    bonusBreakdown?.skills?.completed ?? (
      (Array.isArray(profileData?.expertSkills) && profileData.expertSkills.length > 0) ||
      (Array.isArray(profileData?.skillsAndExpertise?.tools) && profileData.skillsAndExpertise.tools.length > 0) ||
      (Array.isArray(profileData?.skillsAndExpertise?.domains) && profileData.skillsAndExpertise.domains.length > 0)
    )
  );

  const isApproved = Boolean(
    user?.isExpertVerified ||
    user?.expertStatus?.toLowerCase() === "active" ||
    user?.expertStatus?.toLowerCase() === "approved" ||
    status === "Active" ||
    status === "approved" ||
    profileData?.isVerified ||
    profileData?.status?.toLowerCase() === "active" ||
    profileData?.status?.toLowerCase() === "approved"
  );

  const isUnderReview = !isApproved && Boolean(
    user?.verificationRequested ||
    profileData?.verificationRequested
  );

  // Derived state to check if a specific section is missing
  const isSectionMissing = (tabId: string) => {
    const isActive = status?.toLowerCase() === "active" || status?.toLowerCase() === "approved" || completion >= 100;
    if (isActive) return false;

    if (tabId === "overview") return false;

    if (tabId === "tier") {
      if (profileData?.category || profileData?.personalInformation?.category || !missingSections.includes("Skills & Expertise")) {
        return false;
      }
    }

    if (tabId === "verification") {
      const v = profileData?.verification;
      const hasCompanyId = Boolean(v?.companyId?.url);
      const hasAadhaar = Boolean(v?.aadhar?.isVerified || v?.aadhar?.url || v?.aadhar?.hash || v?.aadhar?.number || v?.aadhar?.rawNumber || v?.aadhar?.maskedNumber);
      if (hasCompanyId || hasAadhaar || !missingSections.includes("Verification Documents")) return false;
    }

    if (tabId === "personal") {
      if ((profileData?.name && (profileData?.mobile || profileData?.personalInfo?.phone || profileData?.phone)) || !missingSections.includes("Personal Information")) {
        return false;
      }
    }

    if (tabId === "education") {
      if ((Array.isArray(profileData?.education) && profileData.education.length > 0) || !missingSections.includes("Education")) {
        return false;
      }
    }

    if (tabId === "profession") {
      if (profileData?.title || profileData?.professionalDetails?.title || profileData?.company || !missingSections.includes("Professional Details")) {
        return false;
      }
    }

    if (tabId === "agreement") {
      if (profileData?.agreement?.isSigned || !missingSections.includes("Service Agreement") || isActive) {
        return false;
      }
    }

    const sectionMap: Record<string, string> = {
      personal: "Personal Information",
      tier: "Skills & Expertise",
      education: "Education",
      profession: "Professional Details",
      verification: "Verification Documents",
      agreement: "Service Agreement"
    };

    const backendName = sectionMap[tabId];
    if (!backendName) return false;

    return missingSections.includes(backendName);
  };

  const isTabIncomplete = (tabId: string) => {
    const isActive = status?.toLowerCase() === "active" || status?.toLowerCase() === "approved" || completion >= 100;
    if (isActive) return false;
    if (tabId === 'overview') return false;
    return isSectionMissing(tabId);
  };

  const completedModulesCount = TABS.filter(
    (t) => t.id !== "overview" && !isTabIncomplete(t.id)
  ).length;

  const fetchProfileData = useCallback(async () => {
    if (!user) return;

    try {
      if (!hasLoadedRef.current) {
        setLoading(true);
      }
      const res = await axios.get("/api/expert/profile");
      if (res.data?.success) {
        const p = res.data.profile || {};
        const newStatus = p.status || "pending";
        setStatus(newStatus);
        setProfileData(p);
        setCompletion(res.data.completion || 0);
        setMissingSections(res.data.missingSections || []);
        setBonusBreakdown(res.data.bonusBreakdown || null);
        hasLoadedRef.current = true;
      }
    } catch (err) {
      console.error("Failed to fetch profile", err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchProfileData();
    }
  }, [user, fetchProfileData]);

  // Synchronize in real time when any profile section is updated
  useDataSync(
    [
      "PROFILE_UPDATED",
      "PERSONAL_INFO_UPDATED",
      "STATUS_UPDATED",
      "EXPERT_STATUS_UPDATED",
      "VERIFICATION_UPDATED",
      "EDUCATION_UPDATED",
      "EXPERIENCE_UPDATED",
      "SKILLS_UPDATED",
      "AVAILABILITY_UPDATED",
      "AGREEMENT_UPDATED",
      "RECONNECTED",
    ],
    (payload) => {
      if ((payload.type === "STATUS_UPDATED" || payload.type === "EXPERT_STATUS_UPDATED") && payload.data?.status) {
        setStatus(payload.data.status);
      }
      fetchProfileData();
    }
  );

  const handleUpdate = () => {
    fetchProfileData();
  };

  const renderContent = () => {
    const commonProps = { onUpdate: handleUpdate, profileData };

    switch (active) {
      case "overview":
        return <ExpertProfileHeader onNavigate={(tab) => handleTabSelect(tab)} onRefresh={fetchProfileData} />;
      case "personal":
        return <PersonalInfo {...commonProps} isMissing={isSectionMissing('personal')} />;
      case "tier":
        return <CategoryAndLevelSection {...commonProps} isMissing={isSectionMissing('tier')} />;
      case "education":
        return <ExpertEducation {...commonProps} isMissing={isSectionMissing('education')} />;
      case "profession":
        return <ExpertProfession {...commonProps} isMissing={isSectionMissing('professional') || isSectionMissing('profession')} />;
      case "verification":
        return <VerificationManager onUpdate={handleUpdate} />;
      case "agreement":
        return <AgreementPage onUpdate={handleUpdate} />;
      default:
        return <ExpertProfileHeader onNavigate={(tab) => handleTabSelect(tab)} onRefresh={fetchProfileData} />;
    }
  };

  if (isAuthLoading || loading || initialMountLoading) {
    return <ExpertPageSkeleton variant="profile" />;
  }

  return (
    <div className="w-full space-y-4 sm:space-y-5 font-sans text-left animate-in fade-in duration-200">
      {/* 1. Executive Profile Hub Header */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#EBF2FF]/70 via-white to-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 md:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#0755E8]/45 to-transparent pointer-events-none" />

        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-blue-50 text-[#0755E8] flex items-center justify-center border border-blue-200/80 shadow-2xs shrink-0">
            <User className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-display text-lg sm:text-xl md:text-2xl font-bold text-slate-900 tracking-tight leading-snug">
                Expert Profile &amp; Hub
              </h1>
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${
                isApproved
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : isUnderReview
                  ? "bg-blue-50 text-[#0755E8] border-blue-200"
                  : "bg-amber-50 text-amber-700 border-amber-200"
              }`}>
                <span className={`w-1.5 h-1.5 rounded-full ${isApproved ? "bg-emerald-500 animate-pulse" : isUnderReview ? "bg-[#0755E8] animate-pulse" : "bg-amber-500"}`} />
                {isApproved ? "Approved Mentor" : isUnderReview ? "Under Review" : `${completion}% Complete`}
              </span>
            </div>
            <p className="text-xs sm:text-[13px] text-slate-500 font-normal leading-relaxed">
              Manage executive credentials, coaching tracks, session pricing, and verified background details.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
          {user?.id && (
            <button
              onClick={() => window.open(`/expert-profile/${user.id}`, "_blank")}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 bg-white border border-slate-200/90 hover:border-blue-300 text-[#0755E8] text-xs font-semibold rounded-xl hover:bg-blue-50/70 transition-all shadow-2xs cursor-pointer whitespace-nowrap active:scale-98"
              title="Preview how candidates view your profile"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#0755E8] shrink-0" />
              <span>Preview Public Profile</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. Main Executive 2-Column Layout (Static flow on mobile/tablet; Sticky sidebar ONLY on lg:+) */}
      <div className="flex flex-col lg:flex-row gap-4 sm:gap-5 items-start">
        {/* Left Navigation Card */}
        <aside className="relative overflow-hidden w-full lg:w-64 shrink-0 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-3.5 sm:p-4 space-y-3.5 lg:sticky lg:top-[80px] self-start font-sans">
          <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#0755E8]/35 to-transparent pointer-events-none" />
          <div className="space-y-2.5">
            <div className="px-1 pt-0.5 pb-2 border-b border-slate-100 flex items-center justify-between gap-2">
              <span className="font-display text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Profile Sections
              </span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-[#0755E8] border border-blue-200/80 whitespace-nowrap">
                {TABS.length} Modules
              </span>
            </div>

            {/* 2-col responsive module switcher on < sm (zero horizontal cutoff), flex wrap on sm-md, vertical stack on lg+ */}
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap lg:flex-col gap-1.5">
              {TABS.map((tab, idx) => {
                const isIncomplete = isTabIncomplete(tab.id);
                const isActive = active === tab.id;
                const isOddLast = idx === TABS.length - 1 && TABS.length % 2 === 1;

                return (
                  <button
                    key={tab.id}
                    onClick={() => handleTabSelect(tab.id)}
                    className={`flex items-center justify-between gap-1.5 px-2.5 sm:px-3 py-2 sm:py-2.5 text-[11.5px] sm:text-xs font-semibold rounded-xl transition-all cursor-pointer text-left min-w-0 lg:w-full ${
                      isOddLast ? "col-span-2 sm:col-span-1" : ""
                    } ${
                      isActive
                        ? "bg-blue-50 text-[#0755E8] border border-blue-200/90 shadow-2xs"
                        : "bg-slate-50/70 lg:bg-transparent text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 border border-slate-200/60 lg:border-transparent"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                      <tab.icon className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 stroke-[2.2] ${isActive ? "text-[#0755E8]" : "text-slate-400"}`} />
                      <span className="truncate">
                        {tab.shortLabel ? (
                          <>
                            <span className="sm:hidden">{tab.shortLabel}</span>
                            <span className="hidden sm:inline">{tab.label}</span>
                          </>
                        ) : (
                          tab.label
                        )}
                      </span>
                    </div>

                    <div className="shrink-0">
                      {isIncomplete ? (
                        <span className={`text-[9.5px] font-semibold px-1.5 py-0.5 rounded-full whitespace-nowrap ${
                          isActive ? "bg-[#0755E8] text-white" : "bg-amber-50 text-amber-700 border border-amber-200"
                        }`}>
                          Setup
                        </span>
                      ) : (
                        <CheckCircle2 className={`w-3.5 h-3.5 ${isActive ? "text-[#0755E8]" : "text-emerald-500"}`} />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bottom Mentor Status Card */}
          <div className="pt-2.5 border-t border-slate-100">
            {isApproved ? (
              <div className="bg-gradient-to-br from-emerald-50/85 to-teal-50/40 border border-emerald-200/90 rounded-2xl p-3 space-y-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-xs font-bold text-emerald-950 truncate">Approved Mentor</p>
                    <p className="text-[11px] text-emerald-700 font-medium">100% Discoverable</p>
                  </div>
                </div>
                <div className="flex items-center justify-between text-[11px] pt-1.5 border-t border-emerald-200/60 font-semibold text-emerald-800">
                  <span>MNC Credentials Live</span>
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                </div>
              </div>
            ) : isUnderReview ? (
              <div className="bg-gradient-to-br from-blue-50/85 to-indigo-50/40 border border-blue-200/90 rounded-2xl p-3 space-y-2 text-left">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-[#0755E8] text-white flex items-center justify-center shrink-0 shadow-2xs">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-xs font-bold text-blue-950 truncate">Under Admin Review</p>
                    <p className="text-[11px] text-[#0755E8] font-medium">100% Profile Complete</p>
                  </div>
                </div>
                <div className="flex items-center justify-between text-[11px] pt-1.5 border-t border-blue-200/60 font-semibold text-blue-800">
                  <span>Waiting for Approval</span>
                  <span className="w-2 h-2 rounded-full bg-[#0755E8] animate-pulse shrink-0" />
                </div>
              </div>
            ) : (
              <div className="bg-slate-50/90 border border-slate-200/80 rounded-2xl p-3 space-y-2 text-left">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-800">
                  <span className="font-display font-bold">Profile Progress</span>
                  <div className="flex items-baseline gap-0.5">
                    <span className="font-display text-[#0755E8] font-bold text-sm">{completion}%</span>
                    <span className="text-[10px] text-slate-400">/ 100%</span>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="space-y-1">
                  <div className="relative h-2 w-full bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-blue-600 to-[#0755E8] rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(completion, 100)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[10px] font-medium text-slate-400 px-0.5">
                    <span>0%</span>
                    <span className="text-[#0755E8] font-semibold">{completedModulesCount} of 6 Modules</span>
                    <span>100%</span>
                  </div>
                </div>

                {/* Qualification Status */}
                <div className={`p-2 rounded-xl border text-[11px] space-y-0.5 ${
                  isApproved
                    ? "bg-emerald-50/90 border-emerald-200/90 text-emerald-950"
                    : isUnderReview
                    ? "bg-blue-50/90 border-blue-200/90 text-blue-950"
                    : completion >= 80
                    ? "bg-blue-50/90 border-blue-200/90 text-blue-950"
                    : "bg-amber-50/80 border-amber-200/80 text-amber-950"
                }`}>
                  <div className="flex items-center justify-between font-semibold gap-1">
                    <span className="flex items-center gap-1.5 min-w-0 truncate">
                      {isApproved ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      ) : isUnderReview ? (
                        <Clock className="w-3.5 h-3.5 text-[#0755E8] shrink-0" />
                      ) : completion >= 80 ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#0755E8] shrink-0" />
                      ) : (
                        <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      )}
                      <span className="truncate">
                        {isApproved
                          ? "Approved Mentor"
                          : isUnderReview
                          ? "Admin Review"
                          : completion >= 80
                          ? "Ready to Submit"
                          : "Mentor In Setup"}
                      </span>
                    </span>
                    <span className={`text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded-full shrink-0 whitespace-nowrap ${
                      isApproved
                        ? "bg-emerald-200/80 text-emerald-800"
                        : isUnderReview
                        ? "bg-blue-200/80 text-blue-800"
                        : completion >= 80
                        ? "bg-blue-200/80 text-blue-800"
                        : "bg-amber-200/80 text-amber-800"
                    }`}>
                      {isApproved
                        ? "Approved"
                        : isUnderReview
                        ? "Pending"
                        : completion >= 80
                        ? "Eligible"
                        : "Setup"}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-500 leading-tight">
                    {isApproved
                      ? "Your mentor account is approved and active on the platform."
                      : isUnderReview
                      ? "Your credentials have been submitted for admin review."
                      : completion >= 80
                      ? "80%+ met. Ready to submit for admin approval."
                      : "Complete required profile modules to unlock approval."}
                  </p>
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* Right Content Area */}
        <main className="flex-1 min-w-0 w-full">
          {active === "overview" ? (
            renderContent()
          ) : (
            <div className="relative overflow-hidden bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 sm:p-6 md:p-7 space-y-5 animate-in fade-in duration-150">
              {/* Top Hairline Accent */}
              <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#0755E8]/40 to-transparent pointer-events-none" />
              {renderContent()}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
