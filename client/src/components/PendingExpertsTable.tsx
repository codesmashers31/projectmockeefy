import React, { useState, useEffect } from "react";
import axios from '../lib/axios';
import { useDataSync } from "../context/SocketContext";
import { ChevronLeft, ChevronRight, Search, X, RefreshCw, Eye, CheckCircle, ShieldCheck, AlertTriangle, FileText, ExternalLink, Download } from "lucide-react";
import { toast } from "sonner";
import { getProfileImageUrl } from "../lib/imageUtils";
import { API_BASE_URL } from "../config";

interface PersonalInformation {
    userName: string;
    mobile: string;
    gender: string;
    dob: string;
    country: string;
    state: string;
    city: string;
    category?: string;
}

interface Education {
    degree: string;
    institution: string;
    field: string;
    start: number;
    end: number;
}

interface ProfessionalDetails {
    title: string;
    company: string;
    totalExperience: number;
    industry: string;
}

interface SkillsAndExpertise {
    mode: string;
    domains: string[];
    tools: string[];
    languages: string[];
}

interface Verification {
    aadhar?: {
        url?: string;
        name?: string;
        isVerified?: boolean;
        number?: string;
        rawNumber?: string;
        maskedNumber?: string;
        nameOnAadhaar?: string;
        nameMatchScore?: number;
        nameMatchStatus?: "MATCH" | "REVIEW_NEEDED" | "MISMATCH" | "UNVERIFIED";
        verifiedAt?: string;
    };
    aadharFile?: string;
    companyId?: { url?: string; name?: string };
    companyIdFile?: string;
    linkedin?: string;
}

interface Expert {
    _id: string;
    price?: number;
    completion?: number;
    personalInformation: PersonalInformation;
    education: Education[];
    professionalDetails: ProfessionalDetails;
    skillsAndExpertise: SkillsAndExpertise;
    verification: Verification;
    agreement?: {
        isSigned?: boolean;
        signedAt?: string;
        companyName?: string;
        jobTitle?: string;
        agreementPdf?: { url: string; name: string };
        signatureFile?: { url: string; name: string };
        agreedTerms?: boolean;
    };
    userDetails?: {
        email: string;
        _id: string;
    };
}

const getCompanyDocUrl = (
    expert: Expert | null,
    mode: 'view' | 'download' = 'view',
    type: 'company' | 'agreement' | 'aadhar' = 'company'
): string => {
    if (!expert) return "";
    if (type === 'agreement') {
        const agr = expert.agreement as any;
        const raw = agr?.agreementPdf?.url || (typeof agr?.agreementPdf === 'string' ? agr?.agreementPdf : '') ||
                    agr?.signatureFile?.url || (typeof agr?.signatureFile === 'string' ? agr?.signatureFile : '');
        if (!raw) return "";
        return `${API_BASE_URL}/api/expert/company-doc/${expert._id}?type=agreement&mode=${mode}`;
    }
    const v = expert.verification as any;
    if (!v) return "";
    if (type === 'aadhar') {
        const raw = v?.aadhar?.url || (typeof v?.aadhar === 'string' ? v?.aadhar : '') || v?.aadharFile || '';
        if (!raw && !v?.aadhar?.isVerified && !v?.aadhar?.number && !v?.aadhar?.rawNumber) return "";
        return `${API_BASE_URL}/api/expert/company-doc/${expert._id}?type=aadhar&mode=${mode}`;
    }
    let raw = "";
    if (typeof v.companyId === "string" && v.companyId.trim()) {
        raw = v.companyId.trim();
    } else if (v.companyId && typeof v.companyId.url === "string" && v.companyId.url.trim()) {
        raw = v.companyId.url.trim();
    } else if (typeof v.companyIdFile === "string" && v.companyIdFile.trim()) {
        raw = v.companyIdFile.trim();
    }
    if (!raw) return "";
    return `${API_BASE_URL}/api/expert/company-doc/${expert._id}?type=company&mode=${mode}`;
};

const getCompanyDocName = (expert: Expert | null): string => {
    if (!expert || !expert.verification) return "Company_Letter";
    const v = expert.verification as any;
    return v.companyId?.name || "Company_Letter";
};

const PendingExpertsTable: React.FC = () => {
    const [selectedExpert, setSelectedExpert] = useState<Expert | null>(null);
    const [searchTerm, setSearchTerm] = useState<string>("");
    const [pendingExperts, setPendingExperts] = useState<Expert[]>([]);
    const [loading, setLoading] = useState(true);
    const [hasLoaded, setHasLoaded] = useState(false);
    const [loadError, setLoadError] = useState<string | null>(null);

    // Reject Modal State
    const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
    const [rejectionReason, setRejectionReason] = useState("");
    const [isProcessing, setIsProcessing] = useState(false);

    // Approve Modal State
    const [isApproveModalOpen, setIsApproveModalOpen] = useState(false);
    const [approveCategory, setApproveCategory] = useState("IT");
    const [approveLevel, setApproveLevel] = useState("Rising Mentor");
    const [calculatedPrice, setCalculatedPrice] = useState<number | null>(null);
    const [categoriesList, setCategoriesList] = useState<any[]>([]);

    useEffect(() => {
        const fetchCategories = async () => {
            try {
                const res = await axios.get('/api/categories');
                if (Array.isArray(res.data)) {
                    setCategoriesList(res.data);
                }
            } catch (err) {
                console.error("Failed to load categories:", err);
            }
        };
        fetchCategories();
    }, []);

    useEffect(() => {
        if (!isApproveModalOpen) return;
        const fetchPrice = async () => {
            try {
                const catDoc = categoriesList.find(c => c.name === approveCategory);
                if (catDoc) {
                    const res = await axios.get(`/api/pricing/category/${catDoc._id}?base=true`);
                    const rule = (res.data || []).find((r: any) => r.level === approveLevel && r.duration === 30);
                    if (rule) {
                        setCalculatedPrice(rule.price);
                    } else {
                        setCalculatedPrice(catDoc.amount ?? 499);
                    }
                } else {
                    setCalculatedPrice(499);
                }
            } catch (err) {
                console.error("Error calculating dynamic price:", err);
                setCalculatedPrice(499);
            }
        };
        fetchPrice();
    }, [approveCategory, approveLevel, isApproveModalOpen, categoriesList]);

    const handleApproveClick = () => {
        const appliedCat = selectedExpert?.personalInformation?.category || "IT";
        const primaryCats = ["IT", "HR", "Business", "Design", "AI"];
        const matchedCat = primaryCats.includes(appliedCat) ? appliedCat : "IT";
        setApproveCategory(matchedCat);

        // Pre-populate with the expert's chosen level
        const appliedLevel = selectedExpert?.professionalDetails?.level ||
            (selectedExpert?.professionalDetails?.levels && selectedExpert.professionalDetails.levels[0]) ||
            "Rising Mentor";
        setApproveLevel(appliedLevel);

        setIsApproveModalOpen(true);
    };

    const handleApproveConfirm = async () => {
        if (!selectedExpert) return;
        setIsProcessing(true);
        try {
            const response = await axios.put(`/api/expert/approve/${selectedExpert._id}`, {
                category: approveCategory,
                level: approveLevel
            });
            if (response.data.success) {
                toast.success("Expert approved successfully!");
                setPendingExperts(prev => prev.filter(exp => exp._id !== selectedExpert._id));
                setIsApproveModalOpen(false);
                setSelectedExpert(null);
            }
        } catch (error) {
            console.error("Error approving expert:", error);
            toast.error("Failed to approve expert");
        } finally {
            setIsProcessing(false);
        }
    };

    // Pagination State
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 8;

    const fetchPendingExperts = async () => {
        setLoading(true);
        setLoadError(null);
        try {
            const response = await axios.get("/api/expert/pending");
            if (!response.data.success || !Array.isArray(response.data.data)) {
                throw new Error(response.data.message || "Invalid pending experts response");
            }
            setPendingExperts(response.data.data);
            setHasLoaded(true);
        } catch (error) {
            console.error("Error fetching pending experts:", error);
            setLoadError("Pending experts could not be loaded. Check your connection and try again.");
            toast.error("Failed to load pending experts");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPendingExperts();
    }, []);

    useDataSync(["STATUS_UPDATED", "EXPERT_STATUS_UPDATED", "VERIFICATION_UPDATED", "RECONNECTED"], () => {
        fetchPendingExperts();
    });

    // Effect to reset pagination when search changes
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm]);

    const handleRejectClick = () => {
        setIsRejectModalOpen(true);
    };

    const submitRejection = async () => {
        if (!selectedExpert) return;
        if (!rejectionReason.trim()) {
            toast.error("Please enter a reason for rejection");
            return;
        }

        setIsProcessing(true);
        try {
            const response = await axios.put(`/api/expert/reject/${selectedExpert._id}`, {
                reason: rejectionReason
            });

            if (response.data.success) {
                toast.success("Expert rejected.");
                setPendingExperts(prev => prev.filter(exp => exp._id !== selectedExpert._id));
                setIsRejectModalOpen(false);
                setSelectedExpert(null);
                setRejectionReason("");
            }
        } catch (error) {
            console.error("Error rejecting expert:", error);
            toast.error("Failed to reject expert");
        } finally {
            setIsProcessing(false);
        }
    };

    const filteredExperts = pendingExperts.filter(exp =>
        (exp.personalInformation?.userName?.toLowerCase() || "").includes(searchTerm.toLowerCase()) ||
        (exp.professionalDetails?.industry?.toLowerCase() || "").includes(searchTerm.toLowerCase())
    );

    const totalPages = Math.ceil(filteredExperts.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentExperts = filteredExperts.slice(startIndex, endIndex);

    const handlePageChange = (page: number) => {
        if (page >= 1 && page <= totalPages) {
            setCurrentPage(page);
        }
    };

    // Skeleton Row for Flicker-Free Loading
    const SkeletonRow = () => (
        <tr className="border-b border-slate-100/80">
            <td className="px-6 py-4">
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-slate-200/80 shimmer-shining shrink-0" />
                    <div className="space-y-1.5 min-w-0">
                        <div className="h-4 bg-slate-200/80 shimmer-shining rounded-md w-32" />
                        <div className="h-3 bg-slate-100 shimmer-shining rounded-md w-24" />
                    </div>
                </div>
            </td>
            <td className="px-6 py-4"><div className="h-6 bg-[#EAF2FF] shimmer-shining rounded-full w-24" /></td>
            <td className="px-6 py-4"><div className="h-4 bg-slate-200/80 shimmer-shining rounded-md w-20" /></td>
            <td className="px-6 py-4"><div className="h-4 bg-slate-100 shimmer-shining rounded-md w-28" /></td>
            <td className="px-6 py-4 text-right"><div className="h-8 bg-[#EAF2FF] shimmer-shining rounded-xl w-24 ml-auto" /></td>
        </tr>
    );

    return (
        // MAIN PAGE CONTAINER - SINGLE CARD LAYOUT
        <div className="bg-white rounded-2xl shadow-xs border border-slate-200/80 p-4 sm:p-6 lg:p-8 min-h-[calc(100vh-8rem)]">

            {/* Header with Search and Refresh */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 sm:mb-8">
                <div>
                    <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">Pending Experts</h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1">Review and verify eligible experts (min 80% completion, mandatory verification documents & signed agreement).</p>
                </div>
                <div className="flex items-center gap-2.5 sm:gap-3 w-full md:w-auto">
                    <div className="relative flex-1 md:w-72 min-w-0">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Search experts..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#0755E8]/15 focus:border-[#0755E8] transition-all"
                        />
                    </div>
                    <button
                        onClick={fetchPendingExperts}
                        className="p-2 text-slate-500 hover:text-[#0755E8] bg-slate-50 hover:bg-blue-50 rounded-xl border border-slate-200 transition-colors shrink-0 cursor-pointer"
                        title="Refresh List"
                    >
                        <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
                    </button>
                </div>
            </div>

            {loadError && hasLoaded && (
                <div role="alert" className="mb-4 flex flex-col gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between">
                    <span>{loadError} Previously loaded experts are still shown.</span>
                    <button type="button" onClick={fetchPendingExperts} className="font-semibold underline" disabled={loading}>Retry</button>
                </div>
            )}

            {/* Table Container */}
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden min-h-[400px]">
                <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-sm">
                    <thead className="bg-gray-50/50 border-b border-gray-100">
                        <tr>
                            <th className="py-4 px-6 font-medium text-gray-500 text-xs uppercase tracking-wider">Expert Name</th>
                            <th className="py-4 px-6 font-medium text-gray-500 text-xs uppercase tracking-wider">Category</th>
                            <th className="py-4 px-6 font-medium text-gray-500 text-xs uppercase tracking-wider">Amount (30 min)</th>
                            <th className="py-4 px-6 font-medium text-gray-500 text-xs uppercase tracking-wider">Location</th>
                            <th className="py-4 px-6 font-medium text-gray-500 text-xs uppercase tracking-wider text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {loading && !hasLoaded ? (
                            // Flicker-Free Skeleton Loading
                            Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)
                        ) : loadError && !hasLoaded ? (
                            <tr>
                                <td colSpan={5} className="py-16 text-center" role="alert">
                                    <p className="text-sm text-red-700">{loadError}</p>
                                    <button type="button" onClick={fetchPendingExperts} className="mt-3 font-semibold text-[#004fcb] underline">Retry</button>
                                </td>
                            </tr>
                        ) : currentExperts.length > 0 ? (
                            currentExperts.map((exp) => (
                                <tr key={exp._id} className="hover:bg-gray-50/50 transition-colors">
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-9 h-9 rounded-lg bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-xs uppercase shrink-0">
                                                {(exp.personalInformation?.userName || "EX").substring(0, 2)}
                                            </div>
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <p className="font-medium text-gray-900">{exp.personalInformation.userName}</p>
                                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                                        <CheckCircle className="w-2.5 h-2.5 text-emerald-600" /> {exp.completion ?? 100}% Complete
                                                    </span>
                                                </div>
                                                <p className="text-xs text-gray-500 mt-0.5">{exp.professionalDetails.title}</p>
                                                {Boolean(exp.verification?.aadhar?.rawNumber || exp.verification?.aadhar?.number) && (
                                                    <p className="text-[11px] font-mono text-amber-800 flex items-center gap-1 mt-0.5">
                                                        <ShieldCheck className="w-3 h-3 text-amber-600" />
                                                        <span>Aadhaar: {exp.verification?.aadhar?.rawNumber ? exp.verification.aadhar.rawNumber.replace(/(\d{4})(\d{4})(\d{4})/, "$1 $2 $3") : exp.verification?.aadhar?.number}</span>
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-100">
                                            {exp.personalInformation.category || exp.professionalDetails.industry}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className="font-semibold text-gray-900 tabular-nums text-xs">
                                            {exp.priceDisplay || (typeof exp.price === "number" && Number.isFinite(exp.price) ? `₹${exp.price}` : "—")}
                                        </span>
                                        <span className="ml-1.5 text-[10px] text-gray-500 font-medium">INR</span>
                                    </td>
                                    <td className="px-6 py-4 text-gray-600">
                                        {exp.personalInformation.city}, {exp.personalInformation.state}
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <div className="flex items-center justify-end space-x-2">
                                            <button
                                                onClick={() => setSelectedExpert(exp)}
                                                className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors border border-blue-200"
                                            >
                                                <Eye size={14} />
                                                Review
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan={5} className="px-6 py-20 text-left sm:text-center text-slate-500">
                                    No pending experts found.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
                </div>
            </div>

            {/* Pagination Footer */}
            {!loading && filteredExperts.length > 0 && (
                <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-100 pt-4">
                    <span className="text-sm text-gray-500">
                        Showing {startIndex + 1} to {Math.min(endIndex, filteredExperts.length)} of {filteredExperts.length}
                    </span>
                    <div className="flex items-center space-x-2">
                        <button
                            onClick={() => handlePageChange(currentPage - 1)}
                            disabled={currentPage === 1}
                            className={`p-2 rounded-lg border ${currentPage === 1 ? 'border-gray-100 text-gray-300 cursor-not-allowed' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}
                        >
                            <ChevronLeft className="w-4 h-4" />
                        </button>
                        <div className="flex items-center gap-1 flex-wrap justify-center">
                            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
                                if (page !== 1 && page !== totalPages && (page < currentPage - 1 || page > currentPage + 1)) {
                                    if (page === currentPage - 2 || page === currentPage + 2) {
                                        return <span key={page} className="px-1 text-slate-400 text-xs">…</span>;
                                    }
                                    return null;
                                }
                                return (
                                    <button
                                        key={page}
                                        onClick={() => handlePageChange(page)}
                                        className={`w-8 h-8 flex items-center justify-center rounded-lg text-xs sm:text-sm font-medium transition-colors ${currentPage === page
                                            ? 'bg-[#0755E8] text-white'
                                            : 'text-slate-600 hover:bg-slate-50'
                                            }`}
                                    >
                                        {page}
                                    </button>
                                );
                            })}
                        </div>
                        <button
                            onClick={() => handlePageChange(currentPage + 1)}
                            disabled={currentPage === totalPages}
                            className={`p-2 rounded-lg border ${currentPage === totalPages ? 'border-gray-100 text-gray-300 cursor-not-allowed' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}
                        >
                            <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            )}

            {/* Profile Detail Modal */}
            {selectedExpert && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
                    <div
                        className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm transition-opacity"
                        onClick={() => setSelectedExpert(null)}
                    ></div>

                    <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
                        <div className="sticky top-0 z-10 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between">
                            <div>
                                <h3 className="text-xl font-bold text-gray-900">{selectedExpert.personalInformation.userName}</h3>
                                <p className="text-sm text-gray-500">Applicant Details</p>
                            </div>
                            <button
                                onClick={() => setSelectedExpert(null)}
                                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="p-6 space-y-8">
                            {/* Detailed sections */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <section>
                                    <h4 className="text-xs font-semibold text-blue-600 uppercase tracking-wide mb-4 flex items-center gap-2">
                                        <span className="w-8 h-0.5 bg-blue-600 rounded-full"></span>
                                        Personal Info
                                    </h4>
                                    <div className="space-y-3 pl-10">
                                        <div className="flex justify-between py-2 border-b border-gray-50">
                                            <span className="text-sm text-gray-500">Email</span>
                                            <span className="text-sm font-medium text-gray-900">{selectedExpert.userDetails?.email || "N/A"}</span>
                                        </div>
                                        <div className="flex justify-between py-2 border-b border-gray-50">
                                            <span className="text-sm text-gray-500">Mobile</span>
                                            <span className="text-sm font-medium text-gray-900">{selectedExpert.personalInformation.mobile}</span>
                                        </div>
                                        <div className="flex justify-between py-2 border-b border-gray-50">
                                            <span className="text-sm text-gray-500">Location</span>
                                            <span className="text-sm font-medium text-gray-900">{selectedExpert.personalInformation?.city || "N/A"}, {selectedExpert.personalInformation?.country || "N/A"}</span>
                                        </div>
                                        {Boolean(selectedExpert.verification?.aadhar?.rawNumber || selectedExpert.verification?.aadhar?.number) && (
                                            <div className="flex justify-between py-2 border-b border-gray-50 items-center">
                                                <span className="text-sm text-gray-500">Aadhaar No.</span>
                                                <span className="text-sm font-bold text-amber-900 font-mono tracking-wider bg-amber-50 px-2.5 py-0.5 rounded border border-amber-200">
                                                    {selectedExpert.verification?.aadhar?.rawNumber
                                                        ? selectedExpert.verification.aadhar.rawNumber.replace(/(\d{4})(\d{4})(\d{4})/, "$1 $2 $3")
                                                        : selectedExpert.verification?.aadhar?.number}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                </section>

                                <section>
                                    <h4 className="text-xs font-semibold text-green-600 uppercase tracking-wide mb-4 flex items-center gap-2">
                                        <span className="w-8 h-0.5 bg-green-600 rounded-full"></span>
                                        Professional
                                    </h4>
                                    <div className="space-y-3 pl-10">
                                        <div className="flex justify-between py-2 border-b border-gray-50">
                                            <span className="text-sm text-gray-500">Title</span>
                                            <span className="text-sm font-medium text-gray-900">{selectedExpert.professionalDetails.title}</span>
                                        </div>
                                        <div className="flex justify-between py-2 border-b border-gray-50">
                                            <span className="text-sm text-gray-500">Company</span>
                                            <span className="text-sm font-medium text-gray-900">{selectedExpert.professionalDetails.company}</span>
                                        </div>
                                        <div className="flex justify-between py-2 border-b border-gray-50">
                                            <span className="text-sm text-gray-500">Experience</span>
                                            <span className="text-sm font-medium text-gray-900">{selectedExpert.professionalDetails?.totalExperience || 0} Years</span>
                                        </div>
                                        <div className="flex justify-between py-2 border-b border-gray-50">
                                            <span className="text-sm text-gray-500">Requested Category</span>
                                            <span className="text-sm font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-100">{selectedExpert.personalInformation?.category || "N/A"}</span>
                                        </div>
                                        <div className="flex justify-between py-2 border-b border-gray-50">
                                            <span className="text-sm text-gray-500">Requested Level(s)</span>
                                            <span className="text-sm font-bold text-purple-700 bg-purple-50 px-2.5 py-0.5 rounded-full border border-purple-100">
                                                {selectedExpert.professionalDetails?.levels && selectedExpert.professionalDetails.levels.length > 0
                                                    ? selectedExpert.professionalDetails.levels.join(", ")
                                                    : (selectedExpert.professionalDetails?.level || "N/A")}
                                            </span>
                                        </div>
                                    </div>
                                </section>
                            </div>

                            {/* Education & Skills */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <section>
                                    <h4 className="text-xs font-semibold text-purple-600 uppercase tracking-wide mb-4 flex items-center gap-2">
                                        <span className="w-8 h-0.5 bg-purple-600 rounded-full"></span>
                                        Education
                                    </h4>
                                    <div className="pl-10 space-y-3">
                                        {selectedExpert.education?.length > 0 ? (
                                            selectedExpert.education.map((edu, i) => (
                                                <div key={i} className="p-3 bg-purple-50/50 rounded-lg border border-purple-100">
                                                    <div className="flex justify-between text-sm">
                                                        <span className="font-semibold text-gray-900">{edu.degree}</span>
                                                        <span className="text-purple-700 font-medium">{edu.start} - {edu.end}</span>
                                                    </div>
                                                    <p className="text-xs text-gray-500 mt-1">{edu.institution}</p>
                                                </div>
                                            ))
                                        ) : (
                                            <p className="text-sm text-gray-500 italic">No education details provided</p>
                                        )}
                                    </div>
                                </section>

                                <section>
                                    <h4 className="text-xs font-semibold text-amber-600 uppercase tracking-wide mb-4 flex items-center gap-2">
                                        <span className="w-8 h-0.5 bg-amber-600 rounded-full"></span>
                                        Skills
                                    </h4>
                                    <div className="pl-10">
                                        <div className="flex flex-wrap gap-2">
                                            {selectedExpert.skillsAndExpertise?.domains?.map((skill, i) => (
                                                <span key={i} className="px-2.5 py-1 bg-amber-50 text-amber-700 text-xs font-medium rounded-md border border-amber-100">
                                                    {skill}
                                                </span>
                                            ))}
                                            {selectedExpert.skillsAndExpertise?.tools?.map((skill, i) => (
                                                <span key={`tool-${i}`} className="px-2.5 py-1 bg-gray-100 text-gray-700 text-xs font-medium rounded-md border border-gray-200">
                                                    {skill}
                                                </span>
                                            ))}
                                            {(!selectedExpert.skillsAndExpertise?.domains?.length && !selectedExpert.skillsAndExpertise?.tools?.length) && (
                                                <p className="text-sm text-gray-500 italic">No skills provided</p>
                                            )}
                                        </div>
                                    </div>
                                </section>
                            </div>

                            {/* Verification Links */}
                            <section className="pt-4 border-t border-gray-100">
                                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                                    <h4 className="text-xs font-semibold text-gray-900 uppercase tracking-wide">Verification Documents</h4>
                                    {(selectedExpert.verification?.aadhar?.rawNumber || selectedExpert.verification?.aadhar?.number) && (
                                        <span className="text-xs font-medium text-amber-900 bg-amber-50 px-2.5 py-1 rounded-md border border-amber-200">
                                            Aadhaar No: <strong className="text-gray-900 font-mono">
                                                {selectedExpert.verification?.aadhar?.rawNumber
                                                    ? selectedExpert.verification.aadhar.rawNumber.replace(/(\d{4})(\d{4})(\d{4})/, "$1 $2 $3")
                                                    : selectedExpert.verification?.aadhar?.number}
                                            </strong>
                                        </span>
                                    )}
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {selectedExpert.verification?.linkedin ? (
                                        <a
                                            href={selectedExpert.verification.linkedin}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="flex items-center justify-center gap-2 p-3 bg-blue-50 text-blue-700 rounded-lg text-sm font-medium hover:bg-blue-100 transition-colors border border-blue-200"
                                        >
                                            <span>LinkedIn Profile</span>
                                            <ExternalLink className="w-3.5 h-3.5 text-blue-500" />
                                        </a>
                                    ) : (
                                        <div className="flex items-center justify-center gap-2 p-3 bg-gray-50 text-gray-400 rounded-lg text-sm font-medium italic border border-gray-100">
                                            No LinkedIn
                                        </div>
                                    )}

                                    {Boolean(getCompanyDocUrl(selectedExpert, 'view', 'company')) ? (
                                        <div className="flex items-center gap-2">
                                            <a
                                                href={getCompanyDocUrl(selectedExpert, 'view', 'company')}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="flex-1 flex items-center justify-center gap-2 p-3 bg-purple-50 text-purple-700 hover:text-purple-900 rounded-lg text-sm font-semibold hover:bg-purple-100 transition-colors border border-purple-200 cursor-pointer shadow-xs"
                                                title="Open Company Letter PDF in new tab"
                                            >
                                                <FileText className="w-4 h-4 text-purple-600" />
                                                <span>View Company Letter (PDF)</span>
                                                <ExternalLink className="w-3.5 h-3.5 text-purple-500" />
                                            </a>
                                            <a
                                                href={getCompanyDocUrl(selectedExpert, 'download', 'company')}
                                                download
                                                className="p-3 bg-purple-100 text-purple-800 hover:bg-purple-200 rounded-lg border border-purple-200 transition-colors flex items-center justify-center shadow-xs"
                                                title="Download Company Letter as PDF"
                                            >
                                                <Download className="w-4 h-4 text-purple-700" />
                                            </a>
                                        </div>
                                    ) : (
                                        <div className="flex items-center justify-center gap-2 p-3 bg-gray-50 text-gray-400 rounded-lg text-sm font-medium italic border border-gray-100">
                                            Company Doc Missing
                                        </div>
                                    )}

                                    {selectedExpert.agreement?.isSigned ? (
                                        <div className="col-span-1 sm:col-span-2 flex items-center gap-2">
                                            <a
                                                href={getCompanyDocUrl(selectedExpert, 'view', 'agreement')}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="flex-1 flex items-center justify-center gap-2 p-3 bg-emerald-50 text-emerald-700 hover:text-emerald-900 rounded-lg text-sm font-semibold hover:bg-emerald-100 transition-colors border border-emerald-200 cursor-pointer shadow-xs"
                                                title="Open Signed Agreement PDF in new tab"
                                            >
                                                <CheckCircle className="w-4 h-4 text-emerald-600" />
                                                <span>View Signed Agreement (Company Non-Conflict & Working Proof)</span>
                                                <ExternalLink className="w-3.5 h-3.5 text-emerald-600" />
                                            </a>
                                            <a
                                                href={getCompanyDocUrl(selectedExpert, 'download', 'agreement')}
                                                download
                                                className="p-3 bg-emerald-100 text-emerald-800 hover:bg-emerald-200 rounded-lg border border-emerald-200 transition-colors flex items-center justify-center shadow-xs"
                                                title="Download Signed Agreement as PDF"
                                            >
                                                <Download className="w-4 h-4 text-emerald-700" />
                                            </a>
                                        </div>
                                    ) : (
                                        <div className="flex items-center justify-center gap-2 p-3 bg-gray-50 text-gray-400 rounded-lg text-sm font-medium italic border border-gray-100 col-span-1 sm:col-span-2">
                                            Agreement Not Signed
                                        </div>
                                    )}
                                </div>
                            </section>

                            <div className="flex justify-end gap-3 pt-6 border-t border-gray-100">
                                <button
                                    onClick={handleRejectClick}
                                    disabled={isProcessing}
                                    className="px-6 py-2.5 bg-white text-red-600 text-sm font-medium border border-red-200 rounded-lg hover:bg-red-50 transition-colors disabled:opacity-50"
                                >
                                    Reject Application
                                </button>
                                <button
                                    onClick={handleApproveClick}
                                    disabled={isProcessing}
                                    className="px-6 py-2.5 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 transition-colors shadow-sm disabled:opacity-50"
                                >
                                    {isProcessing ? "Processing..." : "Approve Expert"}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Rejection Modal */}
            {isRejectModalOpen && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
                    <div
                        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
                        onClick={() => setIsRejectModalOpen(false)}
                    ></div>
                    <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-md p-6 transform transition-all">
                        <div className="mb-4">
                            <h3 className="text-lg font-bold text-gray-900">Reject Application</h3>
                            <p className="text-sm text-gray-500 mt-1">
                                Please provide a reason for rejecting this expert. This will be shared with the applicant.
                            </p>
                        </div>

                        <textarea
                            value={rejectionReason}
                            onChange={(e) => setRejectionReason(e.target.value)}
                            className="w-full h-32 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 resize-none text-sm"
                            placeholder="Enter detailed reason..."
                        />

                        <div className="flex justify-end gap-3 mt-6">
                            <button
                                onClick={() => setIsRejectModalOpen(false)}
                                className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={submitRejection}
                                disabled={isProcessing || !rejectionReason.trim()}
                                className="px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isProcessing ? "Rejecting..." : "Confirm Rejection"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Approval Config Modal */}
            {isApproveModalOpen && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
                    <div
                        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
                        onClick={() => setIsApproveModalOpen(false)}
                    ></div>
                    <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 transform transition-all border border-gray-100 animate-in zoom-in-95 duration-200">
                        <div className="mb-6">
                            <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                                <span className="p-1.5 bg-green-50 text-green-600 rounded-lg">
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                                        <polyline points="22 4 12 14.01 9 11.01" />
                                    </svg>
                                </span>
                                Confirm Expert Approval
                            </h3>
                            <p className="text-xs text-gray-500 mt-2 leading-relaxed">
                                Are you sure you want to approve <strong>{selectedExpert?.personalInformation?.userName}</strong> as an active mentor? The expert will be approved with the following requested details:
                            </p>

                            {selectedExpert && (
                                <div className="mt-4 p-4 bg-purple-50/70 border border-purple-100 rounded-xl text-sm space-y-2 text-purple-950 font-medium">
                                    <div>
                                        <span className="font-bold text-purple-900">Requested Category:</span> {selectedExpert.personalInformation?.category || "N/A"}
                                    </div>
                                    <div>
                                        <span className="font-bold text-purple-900">Requested Level(s):</span> {selectedExpert.professionalDetails?.levels && selectedExpert.professionalDetails.levels.length > 0
                                            ? selectedExpert.professionalDetails.levels.join(", ")
                                            : (selectedExpert.professionalDetails?.level || "N/A")}
                                    </div>
                                    <div className="pt-2 border-t border-purple-100 flex justify-between items-center text-xs mt-2">
                                        <span className="font-bold text-purple-900">Estimated Price Range:</span>
                                        <span className="font-bold text-purple-750 text-sm">{selectedExpert.priceDisplay || "—"}</span>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="flex justify-end gap-3 mt-8">
                            <button
                                onClick={() => setIsApproveModalOpen(false)}
                                className="px-4 py-2 text-xs font-bold text-gray-500 hover:bg-gray-50 rounded-xl transition border border-transparent"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleApproveConfirm}
                                disabled={isProcessing}
                                className="px-5 py-2 bg-green-600 text-white text-xs font-bold rounded-xl hover:bg-green-700 transition shadow-lg shadow-green-100 disabled:opacity-50"
                            >
                                {isProcessing ? "Approving..." : "Confirm Approval"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PendingExpertsTable;
