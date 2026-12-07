import { useState, useEffect, useMemo, useCallback } from "react";
import { Bell, Shield, Clock, Save, Sliders, CheckCircle2, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import axios from "../../lib/axios";
import { useAuth } from "../../context/AuthContext";
import ExpertPageSkeleton from "../../components/ExpertPageSkeleton";

// Simple Tailwind Switch Component
const Toggle = ({
    checked,
    onChange,
    label,
    description,
    disabled = false
}: {
    checked: boolean;
    onChange: () => void;
    label: string;
    description?: string;
    disabled?: boolean;
}) => (
    <div className="flex items-start justify-between py-4 px-4 sm:py-4.5 sm:px-6 gap-3.5 sm:gap-4 hover:bg-slate-50/70 transition-colors duration-150">
        <div className="flex-1 min-w-0 pr-1 sm:pr-2">
            <label
                className={`font-display text-sm font-bold text-slate-900 select-none ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer hover:text-[#0755E8]"} transition-colors`}
                onClick={disabled ? undefined : onChange}
            >
                {label}
            </label>
            {description && <p className="text-xs text-slate-500 mt-1 leading-relaxed font-normal">{description}</p>}
        </div>
        <button
            type="button"
            disabled={disabled}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full p-0.5 border transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-[#0755E8]/30 ${
                checked
                    ? 'bg-[#0755E8] border-[#0755E8] shadow-[inset_0_1px_2px_rgba(0,0,0,0.15)]'
                    : 'bg-slate-200 border-slate-300'
            } ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
            role="switch"
            aria-checked={checked}
            onClick={disabled ? undefined : onChange}
        >
            <span
                aria-hidden="true"
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.2),0_1px_2px_rgba(0,0,0,0.1)] transition duration-200 ease-in-out ${
                    checked ? 'translate-x-5' : 'translate-x-0'
                }`}
            />
        </button>
    </div>
);

export interface ExpertSettingsState {
    emailAlerts: boolean;
    smsAlerts: boolean;
    marketingEmails: boolean;
    publicProfile: boolean;
    showOnlineStatus: boolean;
    allowSearchEngines: boolean;
    autoAccept: boolean;
    allowRescheduling: boolean;
}

const DEFAULT_SETTINGS: ExpertSettingsState = {
    emailAlerts: true,
    smsAlerts: false,
    marketingEmails: false,
    publicProfile: true,
    showOnlineStatus: true,
    allowSearchEngines: true,
    autoAccept: false,
    allowRescheduling: true
};

export default function Settings() {
    const { isLoading: isAuthLoading } = useAuth();
    const [initialLoading, setInitialLoading] = useState(true);
    const [loading, setLoading] = useState(false);
    const [settings, setSettings] = useState<ExpertSettingsState>(DEFAULT_SETTINGS);
    const [initialSettings, setInitialSettings] = useState<ExpertSettingsState | null>(null);

    // Fetch persisted preferences from MongoDB
    const fetchSettings = useCallback(async () => {
        try {
            const res = await axios.get("/api/expert/settings");
            if (res.data?.success && res.data.settings) {
                const loaded: ExpertSettingsState = { ...DEFAULT_SETTINGS, ...res.data.settings };
                setSettings(loaded);
                setInitialSettings(loaded);
            }
        } catch (err: any) {
            console.error("Error loading expert settings:", err);
            toast.error(err.response?.data?.message || "Failed to load preferences from server.");
        } finally {
            setInitialLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchSettings();
    }, [fetchSettings]);

    // Detect unsaved changes (dirty state)
    const isDirty = useMemo(() => {
        if (!initialSettings) return false;
        return (Object.keys(settings) as Array<keyof ExpertSettingsState>).some(
            (key) => settings[key] !== initialSettings[key]
        );
    }, [settings, initialSettings]);

    // Unsaved modifications browser navigation warning
    useEffect(() => {
        const handleBeforeUnload = (e: BeforeUnloadEvent) => {
            if (isDirty) {
                e.preventDefault();
                e.returnValue = "";
            }
        };
        window.addEventListener("beforeunload", handleBeforeUnload);
        return () => window.removeEventListener("beforeunload", handleBeforeUnload);
    }, [isDirty]);

    const handleToggle = (key: keyof ExpertSettingsState) => {
        setSettings((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    const handleReset = () => {
        if (initialSettings) {
            setSettings(initialSettings);
            toast.info("Unsaved modifications reverted.");
        }
    };

    const handleSave = async () => {
        if (!isDirty || loading) return;
        setLoading(true);

        try {
            const res = await axios.put("/api/expert/settings", settings);
            if (res.data?.success && res.data.settings) {
                const saved: ExpertSettingsState = { ...DEFAULT_SETTINGS, ...res.data.settings };
                setSettings(saved);
                setInitialSettings(saved);
                toast.success(res.data.message || "Settings saved successfully");
            } else {
                throw new Error(res.data?.message || "Failed to save settings");
            }
        } catch (err: any) {
            console.error("Error persisting expert settings:", err);
            toast.error(err.response?.data?.message || "Failed to save settings. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    if (isAuthLoading || initialLoading) {
        return <ExpertPageSkeleton variant="settings" />;
    }

    return (
        <div className="w-full space-y-5 sm:space-y-6 font-sans text-left animate-in fade-in duration-200">
            {/* Executive Top Header Card */}
            <div className="bg-white border border-slate-300 rounded-2xl p-4 sm:p-6 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.08),0_1px_3px_rgba(15,23,42,0.06)] relative overflow-hidden">
                <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#0755E8]/40 to-transparent pointer-events-none" />
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="flex items-start sm:items-center gap-3 sm:gap-3.5 min-w-0">
                        <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-blue-50 border border-blue-200/80 text-[#0755E8] flex items-center justify-center shrink-0 shadow-xs">
                            <Sliders size={19} className="stroke-[2.2]" />
                        </div>
                        <div className="min-w-0">
                            <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap">
                                <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">Settings</h1>
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-blue-50 text-[#0755E8] border border-blue-200/70 whitespace-nowrap">
                                    Preferences
                                </span>
                            </div>
                            <p className="text-xs sm:text-sm text-slate-500 mt-0.5 font-normal leading-relaxed">
                                Manage your notifications, privacy, and interview preferences
                            </p>
                        </div>
                    </div>

                    <div className={`flex items-center gap-2 sm:gap-2.5 w-full sm:w-auto flex-wrap ${isDirty ? "justify-between sm:justify-end" : "justify-end"}`}>
                        {isDirty ? (
                            <>
                                <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-300/80 shadow-xs whitespace-nowrap">
                                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse shrink-0" />
                                    <span>Unsaved changes</span>
                                </span>
                                <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
                                    <button
                                        type="button"
                                        onClick={handleReset}
                                        disabled={loading}
                                        className="inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-300 rounded-xl transition-all cursor-pointer shadow-xs active:scale-95 whitespace-nowrap"
                                        title="Discard unsaved changes"
                                    >
                                        <RotateCcw size={13} className="shrink-0" />
                                        <span>Reset</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleSave}
                                        disabled={!isDirty || loading}
                                        className="inline-flex items-center justify-center gap-1.5 px-4 sm:px-5 py-2 text-xs font-bold rounded-xl transition-all bg-[#0755E8] text-white hover:bg-[#0544BC] shadow-[0_2px_8px_-2px_rgba(7,85,232,0.35)] cursor-pointer active:scale-95 whitespace-nowrap"
                                    >
                                        {loading ? (
                                            <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin shrink-0" />
                                        ) : (
                                            <Save size={14} className="shrink-0" />
                                        )}
                                        <span>{loading ? "Saving..." : "Save Changes"}</span>
                                    </button>
                                </div>
                            </>
                        ) : (
                            <>
                                <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium text-slate-500 bg-slate-50 border border-slate-200 whitespace-nowrap">
                                    <CheckCircle2 size={13} className="text-emerald-500 shrink-0" />
                                    <span>All changes saved</span>
                                </span>
                                <button
                                    type="button"
                                    onClick={handleSave}
                                    disabled
                                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-bold rounded-xl bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed whitespace-nowrap"
                                >
                                    <Save size={15} className="shrink-0" />
                                    <span>Save Changes</span>
                                </button>
                            </>
                        )}
                    </div>
                </div>
            </div>

            {/* Content Cards */}
            <div className="space-y-4 sm:space-y-6">
                {/* Notifications Section Card */}
                <section className="bg-white rounded-2xl border border-slate-300 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.08),0_1px_3px_rgba(15,23,42,0.06)] overflow-hidden">
                    <div className="p-4 sm:p-6 pb-3.5 sm:pb-4 border-b border-slate-200 flex items-center justify-between flex-wrap gap-2.5 sm:gap-3 bg-gradient-to-r from-slate-50/60 to-white">
                        <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
                            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-blue-50 border border-blue-200/80 text-[#0755E8] flex items-center justify-center shrink-0 shadow-xs">
                                <Bell size={18} className="stroke-[2.2]" />
                            </div>
                            <div className="min-w-0">
                                <h2 className="font-display text-base font-bold text-slate-900 tracking-tight">Notifications</h2>
                                <p className="text-xs text-slate-500 mt-0.5 leading-snug">Configure your booking notifications and alert channels</p>
                            </div>
                        </div>
                        <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-blue-50 text-[#0755E8] border border-blue-200/60 whitespace-nowrap">
                            Alert Channels
                        </span>
                    </div>
                    <div className="divide-y divide-slate-100 bg-white">
                        <Toggle
                            label="Email Notifications"
                            description="Receive updates about new bookings and messages via email."
                            checked={settings.emailAlerts}
                            onChange={() => handleToggle('emailAlerts')}
                        />
                        <Toggle
                            label="SMS Alerts"
                            description="Get text messages for immediate reminders (charges may apply)."
                            checked={settings.smsAlerts}
                            onChange={() => handleToggle('smsAlerts')}
                        />
                        <Toggle
                            label="Product Updates"
                            description="Receive news about new features and improvements."
                            checked={settings.marketingEmails}
                            onChange={() => handleToggle('marketingEmails')}
                        />
                    </div>
                </section>

                {/* Privacy & Visibility Section Card */}
                <section className="bg-white rounded-2xl border border-slate-300 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.08),0_1px_3px_rgba(15,23,42,0.06)] overflow-hidden">
                    <div className="p-4 sm:p-6 pb-3.5 sm:pb-4 border-b border-slate-200 flex items-center justify-between flex-wrap gap-2.5 sm:gap-3 bg-gradient-to-r from-slate-50/60 to-white">
                        <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
                            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-emerald-50 border border-emerald-200/80 text-emerald-600 flex items-center justify-center shrink-0 shadow-xs">
                                <Shield size={18} className="stroke-[2.2]" />
                            </div>
                            <div className="min-w-0">
                                <h2 className="font-display text-base font-bold text-slate-900 tracking-tight">Privacy & Visibility</h2>
                                <p className="text-xs text-slate-500 mt-0.5 leading-snug">Control candidate discoverability and online presence</p>
                            </div>
                        </div>
                        <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/60 whitespace-nowrap">
                            Discoverability
                        </span>
                    </div>
                    <div className="divide-y divide-slate-100 bg-white">
                        <Toggle
                            label="Public Profile"
                            description="Allow your profile to be visible to candidates searching for experts."
                            checked={settings.publicProfile}
                            onChange={() => handleToggle('publicProfile')}
                        />
                        <Toggle
                            label="Show Online Status"
                            description="Let others know when you are currently active."
                            checked={settings.showOnlineStatus}
                            onChange={() => handleToggle('showOnlineStatus')}
                        />
                        <Toggle
                            label="Search Engine Indexing"
                            description="Allow your profile to appear in Google search results."
                            checked={settings.allowSearchEngines}
                            onChange={() => handleToggle('allowSearchEngines')}
                        />
                    </div>
                </section>

                {/* Session Preferences Section Card */}
                <section className="bg-white rounded-2xl border border-slate-300 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.08),0_1px_3px_rgba(15,23,42,0.06)] overflow-hidden">
                    <div className="p-4 sm:p-6 pb-3.5 sm:pb-4 border-b border-slate-200 flex items-center justify-between flex-wrap gap-2.5 sm:gap-3 bg-gradient-to-r from-slate-50/60 to-white">
                        <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
                            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-purple-50 border border-purple-200/80 text-purple-600 flex items-center justify-center shrink-0 shadow-xs">
                                <Clock size={18} className="stroke-[2.2]" />
                            </div>
                            <div className="min-w-0">
                                <h2 className="font-display text-base font-bold text-slate-900 tracking-tight">Session Preferences</h2>
                                <p className="text-xs text-slate-500 mt-0.5 leading-snug">Configure scheduling automation and candidate rescheduling rules</p>
                            </div>
                        </div>
                        <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-purple-50 text-purple-700 border border-purple-200/60 whitespace-nowrap">
                            Booking Engine
                        </span>
                    </div>
                    <div className="divide-y divide-slate-100 bg-white">
                        <Toggle
                            label="Auto-Accept Bookings"
                            description="Automatically accept booking requests that match your availability."
                            checked={settings.autoAccept}
                            onChange={() => handleToggle('autoAccept')}
                        />
                        <Toggle
                            label="Allow Rescheduling"
                            description="Allow candidates to reschedule sessions up to 24h in advance."
                            checked={settings.allowRescheduling}
                            onChange={() => handleToggle('allowRescheduling')}
                        />
                    </div>
                </section>
            </div>
        </div>
    );
}
