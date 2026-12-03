import { useState, useEffect } from "react";
import { Input, PrimaryButton, SecondaryButton, IconButton } from "../pages/ExpertDashboard";
import axios from '../lib/axios';
import { toast } from "sonner";
import { useAuth } from "../context/AuthContext";
import { AlertCircle, Check } from "lucide-react";
import ExpertPageSkeleton from "./ExpertPageSkeleton";

interface ExpertEducationProps {
    onUpdate?: () => void;
    profileData?: any;
    isMissing?: boolean;
}

const ExpertEducation = ({ onUpdate, isMissing }: ExpertEducationProps) => {
    const { user } = useAuth();
    const userId = user?.id || "";

    const initialProfile = { education: [] as any[] };
    const [profile, setProfile] = useState(initialProfile);
    const [loading, setLoading] = useState(true);
    const [isEditing, setIsEditing] = useState(false);

    const addEducation = () =>
        setProfile((p) => ({
            ...p,
            education: [...p.education, { degree: "", institution: "", field: "", start: "", end: "" }]
        }));

    const updateEducation = (idx: number, field: string, value: string) => {
        setProfile((p) => {
            const ed = [...p.education];
            ed[idx] = { ...ed[idx], [field]: value };
            return { ...p, education: ed };
        });
    };

    const fetchEducation = async () => {
        try {
            setLoading(true);
            const response = await axios.get("/api/expert/education");

            if (response.data.success) {
                setProfile({ education: response.data.data });
            }
        } catch (err: any) {
            if (err.response && err.response.status === 404) {
                // ignore
            } else {
                console.error("Failed to fetch education:", err);
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!userId) {
            setLoading(false);
            return;
        }

        fetchEducation();
    }, [userId]);

    const saveEducation = async () => {
        if (!userId) {
            toast.error("User not logged in");
            return;
        }

        for (let i = 0; i < profile.education.length; i++) {
            const edu = profile.education[i];
            if (!edu.degree || !String(edu.degree).trim()) {
                toast.error(`Please enter Degree for education #${i + 1}`);
                return;
            }
            if (!edu.institution || !String(edu.institution).trim()) {
                toast.error(`Please enter College / Institution for education #${i + 1}`);
                return;
            }
        }

        try {
            const response = await axios.put(
                "/api/expert/education",
                { education: profile.education }
            );

            if (response.data.success) {
                toast.success("Education saved successfully!");
                setIsEditing(false);
                if (onUpdate) onUpdate();
            } else {
                toast.error("Failed to save education");
            }
        } catch (err) {
            console.error(err);
            toast.error("Server error");
        }
    };

    const removeEducation = async (idx: number) => {
        try {
            setProfile((p) => ({
                ...p,
                education: p.education.filter((_, i) => i !== idx)
            }));

            const response = await axios.delete(
                `/api/expert/education/${idx}`
            );

            if (!response.data.success) {
                toast.error("Failed to remove education in DB");
            } else {
                if (onUpdate) onUpdate();
            }
        } catch (err) {
            console.error("Error removing education:", err);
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
                            Education
                        </h3>
                        {isMissing ? (
                            <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1.5 whitespace-nowrap"><span className="w-1.5 h-1.5 rounded-full bg-amber-500" /> Action Required</span>
                        ) : (
                            <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 whitespace-nowrap"><Check className="w-3.5 h-3.5 text-emerald-600" /> Completed</span>
                        )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">Add degrees and study periods</p>
                </div>
                {isEditing && (
                    <div className="shrink-0">
                        <button
                            type="button"
                            onClick={addEducation}
                            className="px-3.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-[#0755E8] border border-blue-200/90 rounded-xl font-semibold text-xs transition-all cursor-pointer active:scale-98 whitespace-nowrap"
                        >
                            + Add Education
                        </button>
                    </div>
                )}
            </div>

            {profile.education.length === 0 ? (
                <div className="text-center text-xs font-medium text-slate-500 py-8">No education entries yet.</div>
            ) : (
                <div className="space-y-4">
                    {profile.education.map((edu: any, i: number) => (
                        <div key={i} className="border border-slate-200/90 rounded-2xl p-4 sm:p-5 relative bg-slate-50/75 space-y-3.5">
                            {isEditing && (
                                <button
                                    type="button"
                                    onClick={() => removeEducation(i)}
                                    className="absolute top-3.5 right-3.5 p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                                    title="Remove Education"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            )}

                            <div className="space-y-3">
                                <div className="space-y-1">
                                    <label className="text-xs font-bold text-slate-700 tracking-wide">Degree</label>
                                    <input
                                        disabled={!isEditing}
                                        placeholder="Degree (e.g. B.E, B.Tech, M.S)"
                                        value={edu.degree}
                                        onChange={(e) => updateEducation(i, "degree", e.target.value)}
                                        className={`w-full border rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all outline-none ${
                                            !isEditing
                                                ? "bg-white/90 text-slate-800 border-slate-200/90 shadow-2xs cursor-default"
                                                : "bg-white text-slate-900 border-slate-300 focus:border-[#0755E8] focus:ring-2 focus:ring-[#0755E8]/20 shadow-2xs"
                                        }`}
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-bold text-slate-700 tracking-wide">College / Institution</label>
                                    <input
                                        disabled={!isEditing}
                                        placeholder="College / Institution name"
                                        value={edu.institution}
                                        onChange={(e) => updateEducation(i, "institution", e.target.value)}
                                        className={`w-full border rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all outline-none ${
                                            !isEditing
                                                ? "bg-white/90 text-slate-800 border-slate-200/90 shadow-2xs cursor-default"
                                                : "bg-white text-slate-900 border-slate-300 focus:border-[#0755E8] focus:ring-2 focus:ring-[#0755E8]/20 shadow-2xs"
                                        }`}
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-bold text-slate-700 tracking-wide">Field of Study</label>
                                    <input
                                        disabled={!isEditing}
                                        placeholder="Field of Study (e.g. CSE, IT, Electronics)"
                                        value={edu.field}
                                        onChange={(e) => updateEducation(i, "field", e.target.value)}
                                        className={`w-full border rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all outline-none ${
                                            !isEditing
                                                ? "bg-white/90 text-slate-800 border-slate-200/90 shadow-2xs cursor-default"
                                                : "bg-white text-slate-900 border-slate-300 focus:border-[#0755E8] focus:ring-2 focus:ring-[#0755E8]/20 shadow-2xs"
                                        }`}
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="space-y-1">
                                        <label className="text-xs font-bold text-slate-700 tracking-wide">Start Year</label>
                                        <input
                                            disabled={!isEditing}
                                            placeholder="Start Year"
                                            type="number"
                                            value={edu.start}
                                            onChange={(e) => updateEducation(i, "start", e.target.value)}
                                            className={`w-full border rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all outline-none ${
                                                !isEditing
                                                    ? "bg-white/90 text-slate-800 border-slate-200/90 shadow-2xs cursor-default"
                                                    : "bg-white text-slate-900 border-slate-300 focus:border-[#0755E8] focus:ring-2 focus:ring-[#0755E8]/20 shadow-2xs"
                                            }`}
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-xs font-bold text-slate-700 tracking-wide">End Year</label>
                                        <input
                                            disabled={!isEditing}
                                            placeholder="End Year"
                                            type="number"
                                            value={edu.end}
                                            onChange={(e) => updateEducation(i, "end", e.target.value)}
                                            className={`w-full border rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all outline-none ${
                                                !isEditing
                                                    ? "bg-white/90 text-slate-800 border-slate-200/90 shadow-2xs cursor-default"
                                                    : "bg-white text-slate-900 border-slate-300 focus:border-[#0755E8] focus:ring-2 focus:ring-[#0755E8]/20 shadow-2xs"
                                            }`}
                                        />
                                    </div>
                                </div>
                            </div>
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
                                fetchEducation();
                                setIsEditing(false);
                            }}
                            className="px-4 sm:px-6 py-2.5 border border-slate-200/90 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer active:scale-98 text-center whitespace-nowrap"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={saveEducation}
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
                        Edit Education
                    </button>
                )}
            </div>
        </div>
    );
};

export default ExpertEducation;
