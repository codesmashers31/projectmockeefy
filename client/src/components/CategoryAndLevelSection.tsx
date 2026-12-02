import { useState, useEffect } from "react";
import axios from "../lib/axios";
import { toast } from "sonner";
import { useAuth } from "../context/AuthContext";
import { PrimaryButton } from "../pages/ExpertDashboard";
import { Award, CheckSquare, Square, Check } from "lucide-react";
import ExpertPageSkeleton from "./ExpertPageSkeleton";

interface CategoryAndLevelSectionProps {
  onUpdate?: () => void;
  profileData?: any;
  isMissing?: boolean;
}

const AVAILABLE_LEVELS = [
  "Rising Mentor",
  "Professional Mentor",
  "Senior Mentor",
  "Elite Mentor",
  "FAANG Mentor"
];

export default function CategoryAndLevelSection({ onUpdate, profileData, isMissing }: CategoryAndLevelSectionProps) {
  const { user } = useAuth();
  
  const [categories, setCategories] = useState<{ _id: string; name: string }[]>([]);
  const [selectedCategory, setSelectedCategory] = useState(profileData?.category || profileData?.personalInformation?.category || "");
  const [selectedLevels, setSelectedLevels] = useState<string[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      const [personalRes, profRes, catRes] = await Promise.all([
        axios.get("/api/expert/personalinfo"),
        axios.get("/api/expert/profession"),
        axios.get("/api/categories")
      ]);

      const catList = Array.isArray(catRes.data) ? catRes.data : [];
      setCategories(catList.filter((c: any) => c.name).map((c: any) => ({ _id: c._id, name: c.name })));

      let resolvedCat = profileData?.category || "";
      if (personalRes.data?.success && personalRes.data.data) {
        resolvedCat = personalRes.data.data.category || resolvedCat;
      }
      setSelectedCategory(resolvedCat);

      if (profRes.data?.success && profRes.data.data) {
        const data = profRes.data.data;
        const initialLevels = data.levels && data.levels.length > 0
          ? data.levels
          : (data.level ? [data.level] : []);
        setSelectedLevels(resolvedCat ? initialLevels : []);
      }
    } catch (err) {
      console.error("Failed to load Category & Level data:", err);
      toast.error("Failed to load details");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInitialData();
  }, [user]);

  const handleToggleLevel = (level: string) => {
    setSelectedLevels(prev => {
      if (prev.includes(level)) {
        // Keep at least one level selected
        if (prev.length <= 1) {
          toast.warning("Please keep at least one level selected");
          return prev;
        }
        return prev.filter(l => l !== level);
      } else {
        return [...prev, level];
      }
    });
  };

  const handleSave = async () => {
    if (!selectedCategory) {
      toast.error("Please choose a category");
      return;
    }
    if (selectedLevels.length === 0) {
      toast.error("Please select at least one expert level");
      return;
    }

    try {
      setSaving(true);

      // Save category & levels via atomic endpoint
      await axios.put("/api/expert/category-level", {
        category: selectedCategory,
        levels: selectedLevels
      });

      toast.success("Category & Level settings saved!");
      setIsEditing(false);
      if (onUpdate) onUpdate();
    } catch (err: any) {
      console.error("Failed to save category and level:", err);
      toast.error(err.response?.data?.message || "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <ExpertPageSkeleton variant="form" />;
  }

  const isCompleted = Boolean(selectedCategory) && selectedLevels.length > 0;

  return (
    <div className="w-full space-y-6">
      <div className="flex items-center gap-3 border-b border-slate-100 pb-5">
        <div className="p-2.5 bg-blue-50 rounded-xl text-blue-600 shrink-0">
          <Award className="w-5 h-5" />
        </div>
        <div>
          <h3 className="text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
            Category & Level
            {isCompleted ? (
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-300/80 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                <Check className="w-3.5 h-3.5 text-emerald-600" /> Completed
              </span>
            ) : (
              <span className="text-xs font-bold text-amber-700 bg-amber-50 border border-amber-300/80 px-2.5 py-0.5 rounded-full flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500" /> Action Required
              </span>
            )}
          </h3>
          <p className="text-xs text-slate-500 font-medium mt-1">Configure your expertise category and choose your expert levels.</p>
        </div>
      </div>

      <div className="space-y-6">
        {!isEditing ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-slate-50/70 border border-slate-200/90 rounded-2xl p-5 space-y-2.5 shadow-2xs">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Expertise Category</label>
              <p className="text-base sm:text-lg font-extrabold text-slate-900">{selectedCategory || "Not specified"}</p>
              <p className="text-xs text-slate-500 font-medium">Your primary consulting domain for mock interviews and candidate sessions.</p>
            </div>

            <div className="bg-slate-50/70 border border-slate-200/90 rounded-2xl p-5 space-y-2.5 shadow-2xs">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Active Expert Levels</label>
              <div className="flex flex-wrap gap-2 pt-0.5">
                {selectedLevels.length > 0 ? (
                  selectedLevels.map((level) => (
                    <span key={level} className="bg-[#0755E8]/[0.08] text-[#0755E8] border border-[#0755E8]/20 px-3.5 py-1.5 rounded-xl text-xs font-extrabold shadow-2xs inline-flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#0755E8]" />
                      {level}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-400 italic">No levels selected yet</span>
                )}
              </div>
              <p className="text-xs text-slate-500 font-medium">Tiers candidates can select when booking an interview with you.</p>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-slate-700">Expertise Category</label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-slate-800 font-medium shadow-2xs"
              >
                <option value="">Choose Expertise Category</option>
                {categories.map((c) => (
                  <option key={c._id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
              <p className="text-xs text-slate-500">Choose the main field you want to conduct sessions for.</p>
            </div>

            <div className="flex flex-col gap-2.5">
              <label className="text-sm font-semibold text-slate-700">Expert Levels (Choose Multi-option)</label>
              <p className="text-xs text-slate-500 mb-1">Select all levels you wish to support. Candidates can choose their preferred tier when booking you.</p>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {AVAILABLE_LEVELS.map((level) => {
                  const isChecked = selectedLevels.includes(level);
                  return (
                    <button
                      key={level}
                      type="button"
                      onClick={() => handleToggleLevel(level)}
                      className={`flex items-center gap-3 p-3.5 rounded-xl border text-left transition-all ${
                        isChecked
                          ? "border-blue-600 bg-blue-50/40 text-blue-900 shadow-sm font-semibold cursor-pointer"
                          : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 cursor-pointer"
                      }`}
                    >
                      <div className="shrink-0 text-blue-600">
                        {isChecked ? (
                          <CheckSquare className="w-5 h-5" />
                        ) : (
                          <Square className="w-5 h-5 text-slate-300" />
                        )}
                      </div>
                      <span className="text-sm">{level}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        <div className="pt-6 border-t border-slate-100 flex items-center justify-end">
          {isEditing ? (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  fetchInitialData();
                  setIsEditing(false);
                }}
                className="px-6 py-2.5 border border-slate-300 rounded-xl text-xs sm:text-sm font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer active:scale-95"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="w-full sm:w-auto px-6 py-2.5 bg-[#0755E8] hover:bg-[#0645C7] text-white rounded-xl font-bold text-xs sm:text-sm transition-all shadow-[0_2px_8px_rgba(7,85,232,0.28)] hover:shadow-[0_4px_16px_rgba(7,85,232,0.35)] cursor-pointer active:scale-95"
              >
                {saving ? "Saving Changes..." : "Save Settings"}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="w-full sm:w-auto px-6 py-2.5 bg-[#0755E8] hover:bg-[#0645C7] text-white rounded-xl font-bold text-xs sm:text-sm transition-all shadow-[0_2px_8px_rgba(7,85,232,0.28)] hover:shadow-[0_4px_16px_rgba(7,85,232,0.35)] cursor-pointer active:scale-95"
            >
              Edit Category & Level
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
