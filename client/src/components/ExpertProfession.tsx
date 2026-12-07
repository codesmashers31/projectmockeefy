import { useState, useEffect } from "react";
import { IconButton, Input, PrimaryButton, SecondaryButton } from "../pages/ExpertDashboard";
import axios from '../lib/axios';
import { toast } from "sonner";
import { useAuth } from "../context/AuthContext";
import { AlertCircle, Check } from "lucide-react";
import ExpertPageSkeleton from "./ExpertPageSkeleton";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

interface ExpertProfessionProps {
  onUpdate?: () => void;
  profileData?: any;
  isMissing?: boolean;
}

const ExpertProfession = ({ onUpdate, isMissing }: ExpertProfessionProps) => {
  const { user } = useAuth();

  const initialProfile = {
    professional: {
      title: "",
      company: "",
      totalExperience: "",
      totalExperienceMonths: "0",
      industry: "",
      previous: []
    }
  };

  const [profile, setProfile] = useState<{ professional: { title: string; company: string; totalExperience: string; totalExperienceMonths: string; industry: string; level?: string; previous: any[] } }>(initialProfile);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);

  const fetchProfessional = async () => {
    try {
      setLoading(true);
      const res = await axios.get("/api/expert/profession");
      if (res.data.success) {
        setProfile({ professional: res.data.data });
      }
    } catch (err: any) {
      console.error("Failed to fetch professional info:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfessional();
  }, [user]);

  const setProfessionalField = (field: string, value: string) =>
    setProfile((p) => ({ ...p, professional: { ...p.professional, [field]: value } }));

  const addExperience = () =>
    setProfile((p) => ({
      ...p,
      professional: {
        ...p.professional,
        previous: [...p.professional.previous, { company: "", title: "", start: "", end: "", startMonth: "January", endMonth: "January" }]
      }
    }));

  const updateExperience = (idx: number, field: string, value: string) => {
    setProfile((p) => {
      const prev = [...p.professional.previous];
      prev[idx] = { ...prev[idx], [field]: value };
      return { ...p, professional: { ...p.professional, previous: prev } };
    });
  };

  const removeExperience = async (idx: number) => {
    try {
      const newPrevious = profile.professional.previous.filter((_, i) => i !== idx);
      setProfile((p) => ({
        ...p,
        professional: { ...p.professional, previous: newPrevious }
      }));

      const res = await axios.delete(
        `/api/expert/profession/previous/${idx}`
      );

      if (!res.data.success) {
        toast.error("Failed to remove experience in DB");
      } else {
        if (onUpdate) onUpdate();
      }
    } catch (err: any) {
      console.error("Error removing experience:", err);
      toast.error("Server error");
    }
  };

  const saveProfessional = async () => {
    try {
      const res = await axios.put(
        "/api/expert/profession",
        { professionalDetails: profile.professional }
      );

      if (res.data.success) {
        toast.success("Professional details saved successfully!");
        setIsEditing(false);
        if (onUpdate) onUpdate();
      } else {
        toast.error("Failed to save professional info");
      }
    } catch (err: any) {
      console.error(err);
      toast.error("Server error");
    }
  };

  if (loading) return <ExpertPageSkeleton variant="form" />;

  return (
    <div className="h-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-5 pb-4 border-b border-slate-100">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 tracking-tight">
              Professional Details
            </h3>
            {isMissing ? (
              <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1.5 whitespace-nowrap"><span className="w-1.5 h-1.5 rounded-full bg-amber-500" /> Action Required</span>
            ) : (
              <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 whitespace-nowrap"><Check className="w-3.5 h-3.5 text-emerald-600" /> Completed</span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">Current role and work history</p>
        </div>
        {isEditing && (
          <div className="shrink-0">
            <button
              type="button"
              onClick={addExperience}
              className="px-3.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-[#0755E8] border border-blue-200/90 rounded-xl font-semibold text-xs transition-all cursor-pointer active:scale-98 whitespace-nowrap"
            >
              + Add Previous
            </button>
          </div>
        )}
      </div>

      <div className="space-y-4">
        <div className="space-y-1">
          <label className="text-xs font-bold text-slate-700 tracking-wide">Current Job Title</label>
          <input
            disabled={!isEditing}
            placeholder="e.g. Senior Software Engineer"
            value={profile.professional?.title || ""}
            onChange={(e) => setProfessionalField("title", e.target.value)}
            className={`w-full border rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all outline-none ${
              !isEditing
                ? "bg-slate-50/70 text-slate-800 border-slate-200/90 shadow-2xs cursor-default"
                : "bg-white text-slate-900 border-slate-300 focus:border-[#0755E8] focus:ring-2 focus:ring-[#0755E8]/20 shadow-2xs"
            }`}
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-bold text-slate-700 tracking-wide">Current Company</label>
          <input
            disabled={!isEditing}
            placeholder="Company name"
            value={profile.professional?.company || ""}
            onChange={(e) => setProfessionalField("company", e.target.value)}
            className={`w-full border rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all outline-none ${
              !isEditing
                ? "bg-slate-50/70 text-slate-800 border-slate-200/90 shadow-2xs cursor-default"
                : "bg-white text-slate-900 border-slate-300 focus:border-[#0755E8] focus:ring-2 focus:ring-[#0755E8]/20 shadow-2xs"
            }`}
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700 tracking-wide">
              <span className="sm:hidden">Experience (Yrs)</span>
              <span className="hidden sm:inline">Total Experience (Years)</span>
            </label>
            <input
              disabled={!isEditing}
              type="number"
              placeholder="0"
              value={profile.professional?.totalExperience || ""}
              onChange={(e) => setProfessionalField("totalExperience", e.target.value)}
              className={`w-full border rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all outline-none ${
                !isEditing
                  ? "bg-slate-50/70 text-slate-800 border-slate-200/90 shadow-2xs cursor-default"
                  : "bg-white text-slate-900 border-slate-300 focus:border-[#0755E8] focus:ring-2 focus:ring-[#0755E8]/20 shadow-2xs"
              }`}
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700 tracking-wide">
              <span className="sm:hidden">Months</span>
              <span className="hidden sm:inline">Total Experience (Months)</span>
            </label>
            {isEditing ? (
              <select
                value={profile.professional?.totalExperienceMonths || "0"}
                onChange={(e) => setProfessionalField("totalExperienceMonths", e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm bg-white text-slate-900 font-semibold cursor-pointer outline-none transition-all focus:ring-2 focus:ring-[#0755E8]/20 focus:border-[#0755E8] shadow-2xs"
              >
                {Array.from({ length: 12 }, (_, index) => (
                  <option key={index} value={String(index)}>
                    {index} {index === 1 ? "month" : "months"}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                disabled
                value={`${profile.professional?.totalExperienceMonths || "0"} ${profile.professional?.totalExperienceMonths === "1" ? "month" : "months"}`}
                className="w-full border border-slate-200/90 bg-slate-50/70 text-slate-800 rounded-xl px-3.5 py-2.5 text-sm outline-none cursor-default font-semibold shadow-2xs"
              />
            )}
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-bold text-slate-700 tracking-wide">Industry Expertise</label>
          <input
            disabled={!isEditing}
            placeholder="e.g. IT Services"
            value={profile.professional?.industry || ""}
            onChange={(e) => setProfessionalField("industry", e.target.value)}
            className={`w-full border rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all outline-none ${
              !isEditing
                ? "bg-slate-50/70 text-slate-800 border-slate-200/90 shadow-2xs cursor-default"
                : "bg-white text-slate-900 border-slate-300 focus:border-[#0755E8] focus:ring-2 focus:ring-[#0755E8]/20 shadow-2xs"
            }`}
          />
        </div>
      </div>

      {profile.professional.previous.length > 0 && (
        <div className="mt-5 space-y-3.5">
          {profile.professional.previous.map((exp: any, i: number) => (
            <div key={i} className="border border-slate-200/90 rounded-2xl p-4 sm:p-5 relative bg-slate-50/75">
              {isEditing && (
                <IconButton onClick={() => removeExperience(i)} className="absolute top-3 right-3">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </IconButton>
              )}
              {!isEditing ? (
                <div className="space-y-1.5 text-slate-800">
                  <p className="font-display text-sm sm:text-base font-bold text-slate-900 break-words">{exp.title || "Untitled Role"}</p>
                  <p className="text-xs sm:text-sm font-semibold text-slate-600 break-words">{exp.company || "Unknown Company"}</p>
                  <p className="text-xs font-semibold text-[#0755E8] bg-blue-50 border border-blue-200/70 rounded-lg px-2.5 py-1 inline-block shadow-2xs">
                    {exp.startMonth || "January"} {exp.start || "YYYY"} — {exp.endMonth || "January"} {exp.end || "YYYY"}
                  </p>
                </div>
              ) : (
                <div className="space-y-3.5 pt-2 sm:pt-0">
                  <div className="pr-8">
                    <Input
                      placeholder="Company Name"
                      value={exp.company}
                      onChange={(v) => updateExperience(i, "company", v)}
                    />
                  </div>
                  <Input
                    placeholder="Job Title"
                    value={exp.title}
                    onChange={(v) => updateExperience(i, "title", v)}
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                    {/* Start Period */}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold text-slate-700 tracking-wide">Start Date</label>
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={exp.startMonth || "January"}
                          onChange={(e) => updateExperience(i, "startMonth", e.target.value)}
                          className="border border-slate-300 rounded-xl px-2.5 py-2 text-sm bg-white text-slate-900 font-semibold cursor-pointer outline-none transition-all focus:border-[#0755E8] focus:ring-2 focus:ring-[#0755E8]/20 shadow-2xs"
                        >
                          {MONTHS.map((m) => (
                            <option key={m} value={m}>{m}</option>
                          ))}
                        </select>
                        <Input
                          placeholder="Year"
                          type="number"
                          value={exp.start || ""}
                          onChange={(v) => updateExperience(i, "start", v)}
                        />
                      </div>
                    </div>

                    {/* End Period */}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-bold text-slate-700 tracking-wide">End Date</label>
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={exp.endMonth || "January"}
                          onChange={(e) => updateExperience(i, "endMonth", e.target.value)}
                          className="border border-slate-300 rounded-xl px-2.5 py-2 text-sm bg-white text-slate-900 font-semibold cursor-pointer outline-none transition-all focus:border-[#0755E8] focus:ring-2 focus:ring-[#0755E8]/20 shadow-2xs"
                        >
                          {MONTHS.map((m) => (
                            <option key={m} value={m}>{m}</option>
                          ))}
                        </select>
                        <Input
                          placeholder="Year"
                          type="number"
                          value={exp.end || ""}
                          onChange={(v) => updateExperience(i, "end", v)}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="mt-6 flex justify-end pt-4 border-t border-slate-100">
        {isEditing ? (
          <div className="grid grid-cols-2 sm:flex gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => {
                fetchProfessional();
                setIsEditing(false);
              }}
              className="px-4 sm:px-6 py-2.5 border border-slate-200/90 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer active:scale-98 text-center whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={saveProfessional}
              className="px-4 sm:px-6 py-2.5 bg-[#0755E8] hover:bg-[#0645C7] text-white rounded-xl font-semibold text-xs sm:text-sm transition-all shadow-sm cursor-pointer active:scale-98 text-center whitespace-nowrap"
            >
              Save Changes
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setIsEditing(true)}
            className="w-full sm:w-auto px-6 py-2.5 bg-[#0755E8] hover:bg-[#0645C7] text-white rounded-xl font-semibold text-xs sm:text-sm transition-all shadow-sm cursor-pointer active:scale-98 whitespace-nowrap"
          >
            Edit Experience
          </button>
        )}
      </div>
    </div>
  );
};

export default ExpertProfession;
