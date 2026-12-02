import { useState, useEffect } from "react";
import axios from "../../lib/axios";
import { toast } from "sonner";
import { 
    FileText, 
    CheckCircle, 
    Clock, 
    Star, 
    Award, 
    Sparkles, 
    ChevronRight, 
    X, 
    PenLine, 
    CheckCircle2,
    Calendar,
    User,
    BarChart3
} from "lucide-react";
import ExpertPageSkeleton from "../../components/ExpertPageSkeleton";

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

    useEffect(() => {
        if (activeTab === 'pending') fetchPendingSessions();
        else fetchReportHistory();
    }, [activeTab]);

    const fetchPendingSessions = async () => {
        setLoading(true);
        try {
            const res = await axios.get("/api/expert/sessions");
            const allSessions = res.data.sessions || [];

            const reportsRes = await axios.get("/api/reports");
            const reportSessionIds = new Set((reportsRes.data || []).map((r: any) => r.sessionId?._id || r.sessionId));

            const pending = allSessions.filter((s: Session) =>
                ['completed', 'Completed'].includes(s.status) && !reportSessionIds.has(s._id)
            );

            setSessions(pending);
        } catch (error) {
            console.error("Error loading pending sessions:", error);
        } finally {
            setLoading(false);
        }
    };

    const fetchReportHistory = async () => {
        setLoading(true);
        try {
            const res = await axios.get("/api/reports");
            setReports(Array.isArray(res.data) ? res.data : []);
        } catch (error) {
            console.error("Failed to load reports:", error);
            toast.error("Failed to load report history");
        } finally {
            setLoading(false);
        }
    };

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
            fetchPendingSessions();
        } catch (error: any) {
            console.error("Failed to submit report:", error);
            toast.error(error.response?.data?.message || "Failed to submit report");
        } finally {
            setIsSubmitting(false);
        }
    };

    if (loading) return <ExpertPageSkeleton variant="reports" />;

    return (
        <div className="w-full space-y-5 sm:space-y-6 font-sans text-left animate-in fade-in duration-200">
            {/* Executive Top Header Card */}
            <div className="bg-white border border-slate-300 rounded-2xl p-5 sm:p-6 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.08),0_1px_3px_rgba(15,23,42,0.06)] relative overflow-hidden">
                <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-[#0755E8]/30 to-transparent" />
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="flex items-start sm:items-center gap-3.5">
                        <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-200/80 text-[#0755E8] flex items-center justify-center shrink-0 shadow-xs">
                            <FileText size={20} className="stroke-[2.2]" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2.5 flex-wrap">
                                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">Interview Reports</h1>
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-blue-50 text-[#0755E8] border border-blue-200/70">
                                    Scorecards
                                </span>
                            </div>
                            <p className="text-xs sm:text-sm text-slate-500 mt-0.5 font-normal">
                                Submit candidate performance evaluations, score competencies, and review scorecard history
                            </p>
                        </div>
                    </div>

                    {/* Segmented Pill Navigation */}
                    <div className="inline-flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 self-start sm:self-auto">
                        <button
                            type="button"
                            onClick={() => setActiveTab('pending')}
                            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                activeTab === 'pending'
                                    ? 'bg-white text-[#0755E8] shadow-xs border border-slate-200/60'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            <span>Pending</span>
                            {sessions.length > 0 && (
                                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-blue-100 text-[#0755E8]">
                                    {sessions.length}
                                </span>
                            )}
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('history')}
                            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                activeTab === 'history'
                                    ? 'bg-white text-[#0755E8] shadow-xs border border-slate-200/60'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            <span>History</span>
                            {reports.length > 0 && (
                                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-slate-200 text-slate-700">
                                    {reports.length}
                                </span>
                            )}
                        </button>
                    </div>
                </div>
            </div>

            {/* Tab Content Section */}
            {activeTab === 'pending' ? (
                <div className="space-y-3">
                    {sessions.length === 0 && !loading && (
                        <div className="bg-white rounded-2xl border border-slate-300 p-10 sm:p-12 text-center shadow-[0_2px_8px_-2px_rgba(15,23,42,0.08),0_1px_3px_rgba(15,23,42,0.06)]">
                            <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 mx-auto flex items-center justify-center mb-3.5 shadow-xs">
                                <CheckCircle2 className="w-6 h-6 stroke-[2.2]" />
                            </div>
                            <h3 className="text-base font-bold text-slate-900">All caught up!</h3>
                            <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-sm mx-auto">
                                You have no pending interview evaluations. Completed sessions requiring feedback scorecards will appear here.
                            </p>
                        </div>
                    )}
                    {sessions.map((session) => (
                        <div 
                            key={session._id} 
                            className="bg-white p-5 rounded-2xl border border-slate-300 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.08),0_1px_3px_rgba(15,23,42,0.06)] hover:border-blue-300 transition-all duration-150"
                        >
                            <div className="flex items-center gap-3.5">
                                <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200/80 text-slate-700 font-bold flex items-center justify-center shrink-0">
                                    {(session.candidateId?.name || "C").charAt(0).toUpperCase()}
                                </div>
                                <div>
                                    <h4 className="text-sm font-bold text-slate-900 tracking-tight">
                                        {session.candidateId?.name || "Candidate"}
                                    </h4>
                                    <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-3 flex-wrap">
                                        <span className="flex items-center gap-1">
                                            <Clock className="w-3.5 h-3.5 text-slate-400" />
                                            {session.startTime ? new Date(session.startTime).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" }) : "Recent Session"}
                                        </span>
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                            Completed
                                        </span>
                                    </div>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => openReportModal(session)}
                                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#0755E8] hover:bg-[#0544BC] text-white text-xs font-bold rounded-xl transition-all shadow-[0_2px_8px_-2px_rgba(7,85,232,0.35)] cursor-pointer active:scale-95 shrink-0 self-end sm:self-auto"
                            >
                                <PenLine size={14} />
                                <span>Write Report</span>
                            </button>
                        </div>
                    ))}
                </div>
            ) : (
                <div>
                    {reports.length === 0 && !loading && (
                        <div className="bg-white rounded-2xl border border-slate-300 p-10 sm:p-12 text-center shadow-[0_2px_8px_-2px_rgba(15,23,42,0.08),0_1px_3px_rgba(15,23,42,0.06)]">
                            <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-200 text-[#0755E8] mx-auto flex items-center justify-center mb-3.5 shadow-xs">
                                <FileText className="w-6 h-6 stroke-[2.2]" />
                            </div>
                            <h3 className="text-base font-bold text-slate-900">No report history yet</h3>
                            <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-sm mx-auto">
                                Submitted candidate scorecards and evaluations will be recorded and archived here.
                            </p>
                        </div>
                    )}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {reports.map((report) => (
                            <div 
                                key={report._id} 
                                className="bg-white p-5 rounded-2xl border border-slate-300 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.08),0_1px_3px_rgba(15,23,42,0.06)] hover:border-blue-300 hover:shadow-md transition-all duration-150 flex flex-col justify-between gap-4"
                            >
                                <div>
                                    <div className="flex justify-between items-start mb-2.5">
                                        <div>
                                            <h4 className="text-sm font-bold text-slate-900 tracking-tight">
                                                {report.candidateId?.name || "Candidate"}
                                            </h4>
                                            <p className="text-xs text-slate-500 mt-0.5">
                                                Evaluated on {report.createdAt ? new Date(report.createdAt).toLocaleDateString("en-US", { dateStyle: "medium" }) : "Recent"}
                                            </p>
                                        </div>
                                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-[#0755E8] border border-blue-200/80">
                                            Scorecard
                                        </span>
                                    </div>
                                    <div className="flex flex-wrap gap-1.5 pt-1">
                                        <span className="bg-slate-50 border border-slate-200/90 text-slate-700 px-2.5 py-1 rounded-lg text-xs font-bold">
                                            Tech: <span className="text-[#0755E8]">{report.scores?.technical ?? 0}/10</span>
                                        </span>
                                        <span className="bg-slate-50 border border-slate-200/90 text-slate-700 px-2.5 py-1 rounded-lg text-xs font-bold">
                                            Comm: <span className="text-[#0755E8]">{report.scores?.communication ?? 0}/10</span>
                                        </span>
                                        <span className="bg-slate-50 border border-slate-200/90 text-slate-700 px-2.5 py-1 rounded-lg text-xs font-bold">
                                            Conf: <span className="text-[#0755E8]">{report.scores?.confidence ?? 0}/10</span>
                                        </span>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setViewingReport(report)}
                                    className="text-xs text-[#0755E8] font-bold hover:text-[#0544BC] flex items-center gap-1 transition-colors self-start cursor-pointer"
                                >
                                    <span>View Scorecard Details</span>
                                    <ChevronRight size={13} />
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Write Report Modal */}
            {selectedSession && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl border border-slate-300 shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
                        <div className="p-5 sm:p-6 border-b border-slate-200 flex justify-between items-center bg-slate-50/70">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 text-[#0755E8] flex items-center justify-center shrink-0">
                                    <PenLine size={18} className="stroke-[2.2]" />
                                </div>
                                <div>
                                    <h3 className="text-base font-bold text-slate-900 tracking-tight">Submit Interview Report</h3>
                                    <p className="text-xs text-slate-500">
                                        Candidate: <span className="font-semibold text-slate-800">{selectedSession.candidateId?.name || "Candidate"}</span>
                                    </p>
                                </div>
                            </div>
                            <button 
                                onClick={() => setSelectedSession(null)} 
                                className="w-8 h-8 rounded-lg hover:bg-slate-200/70 text-slate-400 hover:text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
                            >
                                <X size={18} />
                            </button>
                        </div>
                        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-6 overflow-y-auto flex-1 text-left">
                            {/* Competency Scoring Sliders */}
                            <div>
                                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                                    Competency Ratings (1 - 10)
                                </h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {[
                                        { label: 'Technical Skills', key: 'technical' },
                                        { label: 'Communication', key: 'communication' },
                                        { label: 'Confidence', key: 'confidence' },
                                        { label: 'System Design', key: 'systemDesign' },
                                        { label: 'Problem Solving', key: 'problemSolving' }
                                    ].map((field) => (
                                        <div key={field.key} className="bg-slate-50 border border-slate-200/90 rounded-xl p-3.5">
                                            <div className="flex justify-between items-center mb-1.5">
                                                <span className="text-xs font-bold text-slate-900">{field.label}</span>
                                                <span className="text-xs font-black text-[#0755E8] bg-blue-50 border border-blue-200/60 px-2 py-0.5 rounded-md">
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

                            {/* Qualitative Feedback Textareas */}
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-xs font-bold text-slate-900 mb-1.5">Key Strengths</label>
                                    <textarea
                                        className="w-full border border-slate-300 rounded-xl p-3 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0755E8] focus:ring-2 focus:ring-[#0755E8]/15 outline-none transition-all resize-none"
                                        rows={2}
                                        placeholder="What did the candidate excel at?"
                                        value={formData.strengths}
                                        onChange={(e) => setFormData({ ...formData, strengths: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-900 mb-1.5">Areas for Improvement</label>
                                    <textarea
                                        className="w-full border border-slate-300 rounded-xl p-3 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0755E8] focus:ring-2 focus:ring-[#0755E8]/15 outline-none transition-all resize-none"
                                        rows={2}
                                        placeholder="Where should the candidate focus on leveling up?"
                                        value={formData.improvements}
                                        onChange={(e) => setFormData({ ...formData, improvements: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-900 mb-1.5">Detailed Comments</label>
                                    <textarea
                                        className="w-full border border-slate-300 rounded-xl p-3 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0755E8] focus:ring-2 focus:ring-[#0755E8]/15 outline-none transition-all resize-none"
                                        rows={3}
                                        placeholder="Comprehensive feedback, recommendation for hiring readiness, actionable next steps..."
                                        value={formData.detailedComments}
                                        onChange={(e) => setFormData({ ...formData, detailedComments: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-200">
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
                                    className="px-5 py-2.5 bg-[#0755E8] hover:bg-[#0544BC] text-white text-xs font-bold rounded-xl transition-all shadow-[0_2px_8px_-2px_rgba(7,85,232,0.35)] cursor-pointer active:scale-95 disabled:opacity-50"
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
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl border border-slate-300 shadow-2xl w-full max-w-xl max-h-[90vh] overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
                        <div className="p-5 border-b border-slate-200 flex justify-between items-center bg-slate-50/70">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 text-[#0755E8] flex items-center justify-center shrink-0">
                                    <FileText size={18} className="stroke-[2.2]" />
                                </div>
                                <div>
                                    <h3 className="text-base font-bold text-slate-900 tracking-tight">Scorecard Details</h3>
                                    <p className="text-xs text-slate-500">
                                        Candidate: <span className="font-semibold text-slate-800">{viewingReport.candidateId?.name || "Candidate"}</span>
                                    </p>
                                </div>
                            </div>
                            <button 
                                onClick={() => setViewingReport(null)} 
                                className="w-8 h-8 rounded-lg hover:bg-slate-200/70 text-slate-400 hover:text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
                            >
                                <X size={18} />
                            </button>
                        </div>
                        <div className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1 text-left">
                            <div className="grid grid-cols-3 gap-2">
                                <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl text-center">
                                    <p className="text-[10px] font-bold text-slate-400 uppercase">Technical</p>
                                    <p className="text-base font-bold text-[#0755E8] mt-0.5">{viewingReport.scores?.technical ?? 0}/10</p>
                                </div>
                                <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl text-center">
                                    <p className="text-[10px] font-bold text-slate-400 uppercase">Communication</p>
                                    <p className="text-base font-bold text-[#0755E8] mt-0.5">{viewingReport.scores?.communication ?? 0}/10</p>
                                </div>
                                <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl text-center">
                                    <p className="text-[10px] font-bold text-slate-400 uppercase">Confidence</p>
                                    <p className="text-base font-bold text-[#0755E8] mt-0.5">{viewingReport.scores?.confidence ?? 0}/10</p>
                                </div>
                            </div>
                            {viewingReport.strengths && (
                                <div className="bg-slate-50 border border-slate-200 p-3.5 rounded-xl">
                                    <p className="text-xs font-bold text-slate-900 mb-1">Key Strengths</p>
                                    <p className="text-xs text-slate-600 leading-relaxed">{viewingReport.strengths}</p>
                                </div>
                            )}
                            {viewingReport.improvements && (
                                <div className="bg-slate-50 border border-slate-200 p-3.5 rounded-xl">
                                    <p className="text-xs font-bold text-slate-900 mb-1">Areas for Improvement</p>
                                    <p className="text-xs text-slate-600 leading-relaxed">{viewingReport.improvements}</p>
                                </div>
                            )}
                            {viewingReport.detailedComments && (
                                <div className="bg-slate-50 border border-slate-200 p-3.5 rounded-xl">
                                    <p className="text-xs font-bold text-slate-900 mb-1">Detailed Comments</p>
                                    <p className="text-xs text-slate-600 leading-relaxed">{viewingReport.detailedComments}</p>
                                </div>
                            )}
                        </div>
                        <div className="p-4 border-t border-slate-200 flex justify-end bg-slate-50/50">
                            <button
                                type="button"
                                onClick={() => setViewingReport(null)}
                                className="px-4 py-2 bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-xs font-bold rounded-xl transition-colors cursor-pointer"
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
