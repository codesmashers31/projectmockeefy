import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import axios from "../../lib/axios";
import { toast } from "sonner";
import {
    FileText,
    Clock,
    ChevronRight,
    ArrowRight,
    X,
    PenLine,
    CheckCircle2,
    Sparkles,
} from "lucide-react";
import ExpertPageSkeleton from "../../components/ExpertPageSkeleton";
import { formatDisplayName } from "../../lib/utils";
import { useAuth } from "../../context/AuthContext";

interface Session {
    _id: string;
    candidateId: { _id: string; name: string; email: string };
    startTime: string;
    date?: string;
    status: string;
}

interface Report {
    _id: string;
    sessionId: { _id: string; date?: string; timeSlot?: string };
    candidateId: { name: string };
    scores: {
        technical: number;
        communication: number;
        confidence: number;
        systemDesign?: number;
        problemSolving?: number;
    };
    status: string;
    createdAt: string;
    strengths?: string;
    improvements?: string;
    detailedComments?: string;
}

export default function ExpertReports() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState<'pending' | 'history'>('pending');
    const [sessions, setSessions] = useState<Session[]>([]);
    const [reports, setReports] = useState<Report[]>([]);
    const [loading, setLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Modal State
    const [selectedSession, setSelectedSession] = useState<Session | null>(null);
    const [viewingReport, setViewingReport] = useState<Report | null>(null);
    const [formData, setFormData] = useState({
        technical: 5,
        communication: 5,
        confidence: 5,
        systemDesign: 5,
        problemSolving: 5,
        strengths: '',
        improvements: '',
        detailedComments: ''
    });

    // Fetch both pending sessions & report history in parallel once (prevents tab-switch flicker)
    const loadReportsData = useCallback(async (showSkeleton = false) => {
        if (!user) return;
        if (showSkeleton) setLoading(true);
        try {
            const expertUserId = user.id || (user as any)._id || "me";
            const [sessionsRes, reportsRes] = await Promise.allSettled([
                axios.get(`/api/sessions/expert/${expertUserId}`),
                axios.get("/api/reports"),
            ]);

            const reportList: Report[] =
                reportsRes.status === "fulfilled" && Array.isArray(reportsRes.value.data)
                    ? reportsRes.value.data
                    : [];
            setReports(reportList);

            if (sessionsRes.status === "fulfilled") {
                const raw = sessionsRes.value.data;
                const allSessions: Session[] = Array.isArray(raw) ? raw : (raw?.sessions || []);
                const reportSessionIds = new Set(
                    reportList
                        .map((r: any) => r.sessionId?._id || r.sessionId)
                        .filter(Boolean)
                        .map((id: any) => String(id))
                );
                const pending = allSessions.filter((s: Session) =>
                    ['completed', 'Completed'].includes(s.status) && !reportSessionIds.has(String(s._id))
                );
                setSessions(pending);
            }
        } catch (error) {
            console.error("Error loading reports data:", error);
            toast.error("Failed to load reports");
        } finally {
            setLoading(false);
        }
    }, [user]);

    useEffect(() => {
        loadReportsData(true);
    }, [loadReportsData]);

    const openReportModal = (session: Session) => {
        setSelectedSession(session);
        setFormData({
            technical: 5,
            communication: 5,
            confidence: 5,
            systemDesign: 5,
            problemSolving: 5,
            strengths: '',
            improvements: '',
            detailedComments: ''
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedSession || isSubmitting) return;

        setIsSubmitting(true);
        try {
            await axios.post("/api/reports", {
                sessionId: selectedSession._id,
                ...formData
            });
            toast.success("Interview report submitted successfully");
            setSelectedSession(null);
            await loadReportsData(false);
        } catch (error: any) {
            console.error("Failed to submit report:", error);
            toast.error(error.response?.data?.message || "Failed to submit report");
        } finally {
            setIsSubmitting(false);
        }
    };

    if (loading) return <ExpertPageSkeleton variant="reports" />;

    return (
        <div className="w-full space-y-3.5 sm:space-y-5 font-sans text-left animate-in fade-in duration-200">
            {/* Executive Top Header Card */}
            <div className="relative bg-gradient-to-br from-[#EBF2FF]/75 via-white to-white border border-slate-200/90 rounded-2xl p-3.5 sm:p-5 md:p-6 shadow-xs overflow-hidden">
                <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#0755E8]/45 to-transparent pointer-events-none" />
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3.5 sm:gap-4">
                    <div className="space-y-2 min-w-0">
                        <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-blue-50 border border-blue-200/80 text-[#0755E8] flex items-center justify-center shrink-0 shadow-2xs">
                                <FileText size={19} className="stroke-[2.2]" />
                            </div>
                            <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                    <h1 className="font-display text-lg sm:text-xl md:text-2xl font-bold text-slate-900 tracking-tight leading-snug">
                                        Interview Reports
                                    </h1>
                                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wider uppercase bg-blue-50 text-[#0755E8] border border-blue-200/80 whitespace-nowrap">
                                        Scorecards
                                    </span>
                                </div>
                                <p className="hidden sm:block text-[13px] text-slate-500 mt-0.5 font-normal leading-snug">
                                    Evaluate candidate competencies and review submitted scorecard history.
                                </p>
                            </div>
                        </div>
                        <p className="sm:hidden text-[12px] text-slate-500 font-normal leading-relaxed">
                            Evaluate candidate competencies and review submitted scorecard history.
                        </p>
                    </div>

                    {/* Responsive Segmented Pill Navigation: full-width 2-col grid on mobile, compact toggle on tablet/desktop */}
                    <div className="grid grid-cols-2 md:inline-flex items-center bg-slate-100/90 p-1 rounded-xl border border-slate-200/80 w-full md:w-auto shrink-0">
                        <button
                            type="button"
                            onClick={() => setActiveTab('pending')}
                            className={`flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 sm:py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                                activeTab === 'pending'
                                    ? 'bg-white text-[#0755E8] shadow-xs border border-slate-200/70'
                                    : 'text-slate-600 hover:text-slate-900 border border-transparent'
                            }`}
                        >
                            <span>Pending</span>
                            <span className={`px-1.5 py-[1px] rounded-full text-[10px] font-semibold ${
                                activeTab === 'pending'
                                    ? 'bg-blue-50 text-[#0755E8] border border-blue-200/70'
                                    : 'bg-slate-200/80 text-slate-600'
                            }`}>
                                {sessions.length}
                            </span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('history')}
                            className={`flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 sm:py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                                activeTab === 'history'
                                    ? 'bg-white text-[#0755E8] shadow-xs border border-slate-200/70'
                                    : 'text-slate-600 hover:text-slate-900 border border-transparent'
                            }`}
                        >
                            <span>History</span>
                            <span className={`px-1.5 py-[1px] rounded-full text-[10px] font-semibold ${
                                activeTab === 'history'
                                    ? 'bg-blue-50 text-[#0755E8] border border-blue-200/70'
                                    : 'bg-slate-200/80 text-slate-600'
                            }`}>
                                {reports.length}
                            </span>
                        </button>
                    </div>
                </div>
            </div>

            {/* Tab Content Section */}
            {activeTab === 'pending' ? (
                <div className="space-y-3">
                    {sessions.length === 0 && (
                        <div className="relative bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-10 text-center shadow-xs overflow-hidden">
                            <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-emerald-500/35 to-transparent pointer-events-none" />
                            <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200/80 text-emerald-600 mx-auto flex items-center justify-center mb-3 shadow-2xs">
                                <CheckCircle2 className="w-6 h-6 stroke-[2.2]" />
                            </div>
                            <h3 className="font-display text-base sm:text-lg font-bold text-slate-900">
                                All caught up!
                            </h3>
                            <p className="text-xs sm:text-[13px] text-slate-500 mt-1 max-w-sm mx-auto leading-relaxed">
                                No pending interview evaluations right now. Completed sessions requiring feedback scorecards appear here.
                            </p>
                            <div className="mt-4 flex items-center justify-center gap-2 flex-wrap">
                                <button
                                    type="button"
                                    onClick={() => navigate("/dashboard/sessions")}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0755E8] hover:bg-[#0645C7] text-white text-xs font-semibold transition-all cursor-pointer shadow-2xs"
                                >
                                    <span>View Sessions</span>
                                    <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('history')}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-xs font-semibold transition-all cursor-pointer"
                                >
                                    <span>Report History ({reports.length})</span>
                                </button>
                            </div>
                        </div>
                    )}
                    {sessions.map((session) => (
                        <div
                            key={session._id}
                            className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200/90 border-l-[3.5px] border-l-[#0755E8] flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 shadow-2xs hover:border-blue-300 hover:shadow-xs transition-all duration-150"
                        >
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200/70 text-[#0755E8] font-display font-bold flex items-center justify-center shrink-0">
                                    {(session.candidateId?.name || "C").charAt(0).toUpperCase()}
                                </div>
                                <div className="min-w-0">
                                    <h4 className="font-display text-sm font-bold text-slate-900 tracking-tight capitalize truncate">
                                        {formatDisplayName(session.candidateId?.name || "Candidate")}
                                    </h4>
                                    <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-2 flex-wrap">
                                        <span className="inline-flex items-center gap-1 whitespace-nowrap">
                                            <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                            {session.startTime ? new Date(session.startTime).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "Recent Session"}
                                        </span>
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                            Completed
                                        </span>
                                    </div>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => openReportModal(session)}
                                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#0755E8] hover:bg-[#0544BC] text-white text-xs font-semibold rounded-xl transition-all shadow-sm shadow-[#0755E8]/25 cursor-pointer active:scale-95 shrink-0"
                            >
                                <PenLine size={14} />
                                <span>Write Report</span>
                            </button>
                        </div>
                    ))}
                </div>
            ) : (
                <div>
                    {reports.length === 0 && (
                        <div className="relative bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-10 text-center shadow-xs overflow-hidden">
                            <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#0755E8]/40 to-transparent pointer-events-none" />
                            <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-200/80 text-[#0755E8] mx-auto flex items-center justify-center mb-3 shadow-2xs">
                                <Sparkles className="w-5.5 h-5.5 stroke-[2.1]" />
                            </div>
                            <h3 className="font-display text-base sm:text-lg font-bold text-slate-900">
                                No report history yet
                            </h3>
                            <p className="text-xs sm:text-[13px] text-slate-500 mt-1 max-w-sm mx-auto leading-relaxed">
                                Submitted candidate scorecards and performance evaluations will be archived here.
                            </p>
                            <div className="mt-4 flex items-center justify-center gap-2 flex-wrap">
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('pending')}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#0755E8] border border-blue-200/80 text-xs font-semibold transition-all cursor-pointer"
                                >
                                    <span>Check Pending ({sessions.length})</span>
                                    <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        </div>
                    )}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
                        {reports.map((report) => (
                            <div
                                key={report._id}
                                className="relative bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200/90 shadow-2xs hover:border-blue-300 hover:shadow-md transition-all duration-150 flex flex-col justify-between gap-3.5 overflow-hidden"
                            >
                                <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#0755E8]/35 to-transparent pointer-events-none" />
                                <div>
                                    <div className="flex justify-between items-start gap-2 mb-3">
                                        <div className="min-w-0">
                                            <h4 className="font-display text-sm font-bold text-slate-900 tracking-tight capitalize truncate">
                                                {formatDisplayName(report.candidateId?.name || "Candidate")}
                                            </h4>
                                            <p className="text-[11.5px] text-slate-500 mt-0.5">
                                                Evaluated on {report.createdAt ? new Date(report.createdAt).toLocaleDateString("en-IN", { dateStyle: "medium" }) : "Recent"}
                                            </p>
                                        </div>
                                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-blue-50 text-[#0755E8] border border-blue-200/80 shrink-0">
                                            Scorecard
                                        </span>
                                    </div>
                                    <div className="grid grid-cols-3 gap-2">
                                        <div className="bg-slate-50 border border-slate-200/80 px-2 py-1.5 rounded-xl text-center">
                                            <span className="block text-[10px] font-semibold text-slate-500 uppercase">Tech</span>
                                            <span className="font-display text-xs font-bold text-[#0755E8]">{report.scores?.technical ?? 0}/10</span>
                                        </div>
                                        <div className="bg-slate-50 border border-slate-200/80 px-2 py-1.5 rounded-xl text-center">
                                            <span className="block text-[10px] font-semibold text-slate-500 uppercase">Comm</span>
                                            <span className="font-display text-xs font-bold text-[#0755E8]">{report.scores?.communication ?? 0}/10</span>
                                        </div>
                                        <div className="bg-slate-50 border border-slate-200/80 px-2 py-1.5 rounded-xl text-center">
                                            <span className="block text-[10px] font-semibold text-slate-500 uppercase">Conf</span>
                                            <span className="font-display text-xs font-bold text-[#0755E8]">{report.scores?.confidence ?? 0}/10</span>
                                        </div>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setViewingReport(report)}
                                    className="text-xs text-[#0755E8] font-semibold hover:text-[#0544BC] inline-flex items-center gap-1 transition-colors self-start cursor-pointer"
                                >
                                    <span>View Scorecard Details</span>
                                    <ChevronRight size={14} />
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Write Report Modal */}
            {selectedSession && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4">
                    <div className="relative bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
                        <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-[#0755E8]/45 to-transparent shrink-0" />
                        <div className="p-4 sm:p-5 border-b border-slate-200/80 flex justify-between items-center bg-slate-50/70">
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-blue-50 border border-blue-200 text-[#0755E8] flex items-center justify-center shrink-0">
                                    <PenLine size={17} className="stroke-[2.2]" />
                                </div>
                                <div className="min-w-0">
                                    <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 tracking-tight truncate">
                                        Submit Interview Report
                                    </h3>
                                    <p className="text-xs text-slate-500 truncate">
                                        Candidate: <span className="font-semibold text-slate-800 capitalize">{formatDisplayName(selectedSession.candidateId?.name || "Candidate")}</span>
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={() => setSelectedSession(null)}
                                className="w-8 h-8 rounded-lg hover:bg-slate-200/70 text-slate-400 hover:text-slate-700 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                            >
                                <X size={18} />
                            </button>
                        </div>
                        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-5 overflow-y-auto overscroll-contain flex-1 text-left">
                            <div>
                                <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                                    Competency Ratings (1 - 10)
                                </h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    {[
                                        { label: 'Technical Skills', key: 'technical' },
                                        { label: 'Communication', key: 'communication' },
                                        { label: 'Confidence', key: 'confidence' },
                                        { label: 'System Design', key: 'systemDesign' },
                                        { label: 'Problem Solving', key: 'problemSolving' }
                                    ].map((field) => (
                                        <div key={field.key} className="bg-slate-50 border border-slate-200/90 rounded-xl p-3">
                                            <div className="flex justify-between items-center mb-1.5">
                                                <span className="text-xs font-semibold text-slate-900">{field.label}</span>
                                                <span className="font-display text-xs font-bold text-[#0755E8] bg-blue-50 border border-blue-200/70 px-2 py-0.5 rounded-md">
                                                    {(formData as any)[field.key]}/10
                                                </span>
                                            </div>
                                            <input
                                                type="range"
                                                min="1"
                                                max="10"
                                                step="1"
                                                className="w-full accent-[#0755E8] cursor-pointer"
                                                value={(formData as any)[field.key]}
                                                onChange={(e) => setFormData({ ...formData, [field.key]: Number(e.target.value) })}
                                            />
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="space-y-3.5">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-900 mb-1.5">Key Strengths</label>
                                    <textarea
                                        className="w-full border border-slate-200 rounded-xl p-3 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0755E8] focus:ring-2 focus:ring-[#0755E8]/15 outline-none transition-all resize-none"
                                        rows={2}
                                        placeholder="What did the candidate excel at?"
                                        value={formData.strengths}
                                        onChange={(e) => setFormData({ ...formData, strengths: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-900 mb-1.5">Areas for Improvement</label>
                                    <textarea
                                        className="w-full border border-slate-200 rounded-xl p-3 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0755E8] focus:ring-2 focus:ring-[#0755E8]/15 outline-none transition-all resize-none"
                                        rows={2}
                                        placeholder="Where should the candidate focus on leveling up?"
                                        value={formData.improvements}
                                        onChange={(e) => setFormData({ ...formData, improvements: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-900 mb-1.5">Detailed Comments</label>
                                    <textarea
                                        className="w-full border border-slate-200 rounded-xl p-3 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0755E8] focus:ring-2 focus:ring-[#0755E8]/15 outline-none transition-all resize-none"
                                        rows={3}
                                        placeholder="Comprehensive feedback, recommendation for hiring readiness, actionable next steps..."
                                        value={formData.detailedComments}
                                        onChange={(e) => setFormData({ ...formData, detailedComments: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200/80">
                                <button
                                    type="button"
                                    onClick={() => setSelectedSession(null)}
                                    className="px-4 py-2 text-slate-600 hover:text-slate-900 font-semibold text-xs rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="px-5 py-2 bg-[#0755E8] hover:bg-[#0544BC] text-white text-xs font-semibold rounded-xl transition-all shadow-sm shadow-[#0755E8]/25 cursor-pointer active:scale-95 disabled:opacity-50"
                                >
                                    {isSubmitting ? "Submitting..." : "Submit Report"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* View Report Details Modal */}
            {viewingReport && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4">
                    <div className="relative bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-xl max-h-[90vh] overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
                        <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-[#0755E8]/45 to-transparent shrink-0" />
                        <div className="p-4 sm:p-5 border-b border-slate-200/80 flex justify-between items-center bg-slate-50/70">
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-blue-50 border border-blue-200 text-[#0755E8] flex items-center justify-center shrink-0">
                                    <FileText size={17} className="stroke-[2.2]" />
                                </div>
                                <div className="min-w-0">
                                    <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 tracking-tight truncate">
                                        Scorecard Details
                                    </h3>
                                    <p className="text-xs text-slate-500 truncate">
                                        Candidate: <span className="font-semibold text-slate-800 capitalize">{formatDisplayName(viewingReport.candidateId?.name || "Candidate")}</span>
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={() => setViewingReport(null)}
                                className="w-8 h-8 rounded-lg hover:bg-slate-200/70 text-slate-400 hover:text-slate-700 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                            >
                                <X size={18} />
                            </button>
                        </div>
                        <div className="p-4 sm:p-5 space-y-3.5 overflow-y-auto overscroll-contain flex-1 text-left">
                            <div className="grid grid-cols-3 gap-2">
                                <div className="bg-slate-50 border border-slate-200/90 p-2.5 sm:p-3 rounded-xl text-center">
                                    <p className="text-[10px] font-semibold text-slate-500 uppercase">
                                        <span className="sm:hidden">Tech</span>
                                        <span className="hidden sm:inline">Technical</span>
                                    </p>
                                    <p className="font-display text-sm sm:text-base font-bold text-[#0755E8] mt-0.5">{viewingReport.scores?.technical ?? 0}/10</p>
                                </div>
                                <div className="bg-slate-50 border border-slate-200/90 p-2.5 sm:p-3 rounded-xl text-center">
                                    <p className="text-[10px] font-semibold text-slate-500 uppercase">
                                        <span className="sm:hidden">Comm</span>
                                        <span className="hidden sm:inline">Communication</span>
                                    </p>
                                    <p className="font-display text-sm sm:text-base font-bold text-[#0755E8] mt-0.5">{viewingReport.scores?.communication ?? 0}/10</p>
                                </div>
                                <div className="bg-slate-50 border border-slate-200/90 p-2.5 sm:p-3 rounded-xl text-center">
                                    <p className="text-[10px] font-semibold text-slate-500 uppercase">
                                        <span className="sm:hidden">Conf</span>
                                        <span className="hidden sm:inline">Confidence</span>
                                    </p>
                                    <p className="font-display text-sm sm:text-base font-bold text-[#0755E8] mt-0.5">{viewingReport.scores?.confidence ?? 0}/10</p>
                                </div>
                            </div>
                            {viewingReport.strengths && (
                                <div className="bg-slate-50 border border-slate-200/80 p-3.5 rounded-xl">
                                    <p className="text-xs font-semibold text-slate-900 mb-1">Key Strengths</p>
                                    <p className="text-xs text-slate-600 leading-relaxed">{viewingReport.strengths}</p>
                                </div>
                            )}
                            {viewingReport.improvements && (
                                <div className="bg-slate-50 border border-slate-200/80 p-3.5 rounded-xl">
                                    <p className="text-xs font-semibold text-slate-900 mb-1">Areas for Improvement</p>
                                    <p className="text-xs text-slate-600 leading-relaxed">{viewingReport.improvements}</p>
                                </div>
                            )}
                            {viewingReport.detailedComments && (
                                <div className="bg-slate-50 border border-slate-200/80 p-3.5 rounded-xl">
                                    <p className="text-xs font-semibold text-slate-900 mb-1">Detailed Comments</p>
                                    <p className="text-xs text-slate-600 leading-relaxed">{viewingReport.detailedComments}</p>
                                </div>
                            )}
                        </div>
                        <div className="p-3.5 sm:p-4 border-t border-slate-200/80 flex justify-end bg-slate-50/50">
                            <button
                                type="button"
                                onClick={() => setViewingReport(null)}
                                className="px-4 py-2 bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
