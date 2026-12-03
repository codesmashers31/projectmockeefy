import { useState, useEffect } from "react";
import axios from '../lib/axios';
import { useDataSync } from "../context/SocketContext";
import { ChevronLeft, ChevronRight, Search, RefreshCw, Eye, FileText, Edit2, ExternalLink, Download, CheckCircle, ShieldCheck } from "lucide-react";
import { API_BASE_URL } from "../config";
import { toast } from "sonner";
import { AdminPageError } from "./AdminPageSkeleton";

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
  companyId?: { url?: string; name?: string };
  companyIdFile?: string;
  linkedin?: string;
  aadhar?: {
    number?: string;
    rawNumber?: string;
    maskedNumber?: string;
    url?: string;
    name?: string;
    isVerified?: boolean;
    nameMatchStatus?: string;
    nameMatchScore?: number;
    nameOnAadhaar?: string;
    verifiedAt?: string;
  };
  aadharFile?: string;
}

interface Expert {
  _id: string;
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

interface Session {
  _id: string;
  sessionId: string;
  expertId: string;
  candidateId: string;
  expertName?: string;
  candidateName?: string;
  startTime: string;
  endTime: string;
  topics: string[];
  price: number;
  status: string;
  duration?: number;
  meetingLink?: string;
}

const VerifiedExpertsTable = () => {
  const [selectedExpert, setSelectedExpert] = useState<Expert | null>(null);
  const [showSessions, setShowSessions] = useState<Expert | null>(null);
  const [editingExpert, setEditingExpert] = useState<Expert | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [verifiedExperts, setVerifiedExperts] = useState<Expert[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  const fetchVerifiedExperts = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const response = await axios.get("/api/expert/verified");
      if (!response.data.success || !Array.isArray(response.data.data)) {
        throw new Error(response.data.message || "Invalid verified experts response");
      }
      setVerifiedExperts(response.data.data);
      setHasLoaded(true);
    } catch (error) {
      console.error("Error fetching verified experts:", error);
      setLoadError("Verified experts could not be loaded. Check your connection and try again.");
      toast.error("Failed to load verified experts");
    } finally {
      setLoading(false);
    }
  };

  const fetchSessions = async () => {
    try {
      const response = await axios.get("/api/sessions/all");
      if (response.data.success) {
        const formattedSessions = response.data.data.map((session: any) => ({
          ...session,
          _id: session._id?.$oid || session._id,
          startTime: session.startTime?.$date || session.startTime,
          endTime: session.endTime?.$date || session.endTime,
        }));
        setSessions(formattedSessions);
      }
    } catch (error) {
      console.error("Error fetching sessions:", error);
    }
  };

  useEffect(() => {
    fetchVerifiedExperts();
    fetchSessions(); // Fetch sessions too
  }, []);

  // Real-time synchronization for verified experts and sessions
  useDataSync(['EXPERT_STATUS_UPDATED', 'STATUS_UPDATED', 'PROFILE_UPDATED', 'SESSION_CREATED', 'SESSION_UPDATED', 'RECONNECTED'], () => {
    console.log('[VerifiedExpertsTable] Real-time sync event received');
    fetchVerifiedExperts();
    fetchSessions();
  });

  // Effect to reset pagination when search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  const filteredExperts = verifiedExperts.filter(exp =>
    exp.personalInformation.userName.toLowerCase().includes(searchTerm.toLowerCase())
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

  const handleEditSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingExpert) return;
    try {
      const formData = new FormData(e.currentTarget);
      const data: Record<string, any> = Object.fromEntries(formData);
      
      // Auto-prefix https:// if user typed www.linkedin.com or linkedin.com
      if (typeof data.linkedin === 'string' && data.linkedin.trim()) {
        let l = data.linkedin.trim();
        if (!/^https?:\/\//i.test(l)) {
          l = 'https://' + l;
        }
        data.linkedin = l;
      }

      const response = await axios.put(`/api/expert/admin/update/${editingExpert._id}`, data);
      if (response.data.success) {
        toast.success("Expert updated successfully");
        setEditingExpert(null);
        fetchVerifiedExperts();
      } else {
        toast.error(response.data.message || "Failed to update expert");
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Error updating expert");
    }
  };

  const handleViewSessions = (expert: Expert) => {
    setShowSessions(expert);
  };

  const VerifiedExpertCardSkeleton = () => (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_2px_12px_-4px_rgba(0,0,0,0.04)] p-6 flex flex-col justify-between space-y-5">
      <div>
        <div className="flex justify-between items-start mb-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-slate-200/80 shimmer-shining shrink-0" />
            <div className="min-w-0 space-y-1.5 flex-1">
              <div className="h-4 w-32 rounded bg-slate-200/80 shimmer-shining" />
              <div className="h-3 w-24 rounded bg-slate-100 shimmer-shining" />
            </div>
          </div>
          <div className="h-6 w-20 rounded-full bg-[#EAF2FF] shimmer-shining shrink-0" />
        </div>

        <div className="space-y-2.5 mb-2">
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-slate-300 shimmer-shining" />
            <div className="h-3 w-32 rounded bg-slate-100 shimmer-shining" />
          </div>
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-slate-300 shimmer-shining" />
            <div className="h-3 w-24 rounded bg-slate-100 shimmer-shining" />
          </div>
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-slate-300 shimmer-shining" />
            <div className="h-3 w-28 rounded bg-slate-100 shimmer-shining" />
          </div>
        </div>
      </div>

      <div className="pt-4 border-t border-slate-100 grid grid-cols-3 gap-2">
        <div className="h-8 rounded-lg bg-slate-100 shimmer-shining" />
        <div className="h-8 rounded-lg bg-[#EAF2FF] shimmer-shining" />
        <div className="h-8 rounded-lg bg-slate-100 shimmer-shining" />
      </div>
    </div>
  );

  return (
    // MAIN PAGE CONTAINER - SINGLE CARD LAYOUT
    <div className="bg-white rounded-2xl shadow-xs border border-slate-200/80 p-4 sm:p-6 lg:p-8 min-h-[calc(100vh-8rem)]">

      {/* Header with Search and Refresh */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 sm:mb-8">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">Verified Experts</h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">Manage verified expert profiles and view their activity.</p>
        </div>
        <div className="flex items-center gap-2.5 sm:gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-72 min-w-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search experts..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/15 focus:border-emerald-500 transition-all"
            />
          </div>
          <button
            onClick={fetchVerifiedExperts}
            className="p-2 text-slate-500 hover:text-emerald-600 bg-slate-50 hover:bg-emerald-50 rounded-xl border border-slate-200 transition-colors shrink-0 cursor-pointer"
            title="Refresh List"
          >
            <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {loadError && hasLoaded && (
        <div role="alert" className="mb-4 flex flex-col gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between">
          <span>{loadError} Previously loaded experts are still shown.</span>
          <button type="button" onClick={fetchVerifiedExperts} className="font-semibold underline" disabled={loading}>Retry</button>
        </div>
      )}

      {/* Cards Container */}
      <div className="rounded-xl min-h-[400px]">
        {loading && !hasLoaded ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <VerifiedExpertCardSkeleton key={i} />
            ))}
          </div>
        ) : loadError && !hasLoaded ? (
          <AdminPageError title="Verified experts unavailable" message={loadError} onRetry={fetchVerifiedExperts} />
        ) : currentExperts.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {currentExperts.map((expert) => (
              <div key={expert._id} className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-all p-6 flex flex-col justify-between group">
                <div>
                  <div className="flex flex-wrap justify-between items-start gap-2 mb-4">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center text-green-700 font-black text-sm uppercase shrink-0">
                        {expert.personalInformation.userName.substring(0, 2)}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-gray-900 text-base sm:text-lg line-clamp-1" title={expert.personalInformation.userName}>
                          {expert.personalInformation.userName}
                        </h3>
                        <p className="text-xs sm:text-sm text-gray-500 font-medium line-clamp-1">{expert.professionalDetails.title}</p>
                      </div>
                    </div>
                    <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-bold bg-green-50 text-green-700 border border-green-200 max-w-full truncate">
                      {expert.personalInformation.category || "General"}
                    </span>
                  </div>

                  <div className="space-y-2 mb-6 text-sm text-gray-600">
                    <div className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-gray-400"></div>
                      <span className="font-medium text-gray-900">{expert.professionalDetails.company}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-gray-300"></div>
                      <span>{expert.professionalDetails.totalExperience} Years Exp.</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-gray-300"></div>
                      <span>{expert.personalInformation.city}, {expert.personalInformation.country}</span>
                    </div>
                    {Boolean(expert.verification?.aadhar?.rawNumber || expert.verification?.aadhar?.number) && (
                      <div className="flex items-center gap-1.5 text-xs text-amber-900 bg-amber-50/80 border border-amber-200/80 px-2 py-1 rounded-md font-mono">
                        <ShieldCheck className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span>Aadhaar: <strong>{expert.verification?.aadhar?.rawNumber ? expert.verification.aadhar.rawNumber.replace(/(\d{4})(\d{4})(\d{4})/, "$1 $2 $3") : expert.verification?.aadhar?.number}</strong></span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-4 border-t border-gray-100 grid grid-cols-3 gap-2">
                  <button
                    onClick={() => setSelectedExpert(expert)}
                    className="px-2 py-2 bg-gray-50 text-gray-700 border border-gray-200 hover:bg-gray-100 hover:text-gray-900 font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 text-[11px]"
                  >
                    <Eye size={14} /> View
                  </button>
                  <button
                    onClick={() => handleViewSessions(expert)}
                    className="px-2 py-2 bg-[#004fcb]/10 text-[#004fcb] border border-[#004fcb]/20 hover:bg-[#004fcb]/20 font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 text-[11px]"
                  >
                    <FileText size={14} /> Sessions
                  </button>
                  <button
                    onClick={() => setEditingExpert(expert)}
                    className="px-2 py-2 bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 hover:text-amber-900 font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 text-[11px]"
                  >
                    <Edit2 size={14} /> Edit
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center bg-white rounded-xl border border-gray-200">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
              <Search className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-bold text-gray-900">No Verified Experts</h3>
            <p className="text-gray-500 max-w-sm mt-1">There are no verified experts matching your criteria.</p>
          </div>
        )}
      </div>

      {/* Pagination Footer */}
      {!loading && filteredExperts.length > 0 && (
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <span className="text-xs sm:text-sm text-slate-500">
            Showing {startIndex + 1}-{Math.min(endIndex, filteredExperts.length)} of {filteredExperts.length}
          </span>
          <div className="flex items-center gap-1.5 flex-wrap justify-center">
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className={`p-2 rounded-lg border ${currentPage === 1 ? 'border-slate-100 text-slate-300 cursor-not-allowed' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-1">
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
              className={`p-2 rounded-lg border ${currentPage === totalPages ? 'border-slate-100 text-slate-300 cursor-not-allowed' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Profile Modal */}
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
                <p className="text-sm text-gray-500">Verified Expert Details</p>
              </div>
              <button
                onClick={() => setSelectedExpert(null)}
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Personal Information */}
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

                {/* Professional Details */}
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
                      <span className="text-sm font-medium text-gray-900">{selectedExpert.professionalDetails?.totalExperience || 0} years</span>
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
                      No LinkedIn provided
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
                  ) : null}
                </div>
              </section>
            </div>
          </div>
        </div>
      )}


      {/* Sessions Modal */}
      {showSessions && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
          <div
            className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm transition-opacity"
            onClick={() => setShowSessions(null)}
          ></div>

          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 z-10 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-gray-900">{showSessions.personalInformation.userName}</h3>
                <p className="text-sm text-gray-500">Expert Sessions</p>
              </div>
              <button
                onClick={() => setShowSessions(null)}
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
              >
                ✕
              </button>
            </div>

            <div className="p-6">
              <div className="overflow-x-auto rounded-lg border border-gray-100">
                <table className="w-full text-left">
                  <thead className="bg-gray-50/50">
                    <tr>
                      <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase">User</th>
                      <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase">Date</th>
                      <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase">Time</th>
                      <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase">Duration</th>
                      <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase">Mode</th>
                      <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase">Status</th>
                      <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {sessions.filter(s => s.expertId === showSessions._id).map((s, idx) => (
                      <tr key={idx} className="hover:bg-gray-50/50">
                        <td className="py-3 px-4">
                          <div className="flex flex-col">
                            <span className="text-sm font-medium text-gray-900">{s.candidateName || "Unknown"}</span>
                            {(s as any).candidateDetails?.email && (
                              <span className="text-xs text-gray-500">{(s as any).candidateDetails.email}</span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-600">{new Date(s.startTime).toLocaleDateString()}</td>
                        <td className="py-3 px-4 text-sm text-gray-600">
                          {new Date(s.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-600">{s.duration ? `${s.duration} min` : "60 min"}</td>
                        <td className="py-3 px-4">
                          <span className="inline-flex px-2 py-1 rounded-full text-xs font-medium bg-purple-50 text-purple-700 border border-purple-100">
                            Online
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium border ${s.status === 'Completed' ? 'bg-green-50 text-green-700 border-green-100' :
                            s.status === 'Cancelled' ? 'bg-red-50 text-red-700 border-red-100' :
                              'bg-yellow-50 text-yellow-700 border-yellow-100'
                            }`}>
                            {s.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-sm font-medium text-gray-900">₹{s.price}</td>
                      </tr>
                    ))}
                    {sessions.filter(s => s.expertId === showSessions._id).length === 0 && (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-sm text-gray-500">No sessions assigned yet</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Profile Modal */}
      {editingExpert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
          <div
            className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm transition-opacity"
            onClick={() => setEditingExpert(null)}
          ></div>

          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col">
            <div className="sticky top-0 z-10 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between rounded-t-2xl">
              <div>
                <h3 className="text-xl font-bold text-gray-900">Edit Expert Details</h3>
                <p className="text-sm text-gray-500">Modify profile and verification status</p>
              </div>
              <button
                onClick={() => setEditingExpert(null)}
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
              >
                ✕
              </button>
            </div>

            <div className="p-6 overflow-y-auto">
              <form id="edit-expert-form" onSubmit={handleEditSubmit} noValidate className="space-y-6">
                
                {/* Status Update */}
                <div className="bg-amber-50 p-4 rounded-xl border border-amber-100 mb-6">
                  <label className="block text-sm font-bold text-amber-900 mb-2">Account Status</label>
                  <select 
                    name="status" 
                    defaultValue="Active"
                    className="w-full md:w-1/2 p-2.5 rounded-lg border border-amber-200 bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="Active">Active (Verified)</option>
                    <option value="suspended">Suspended</option>
                    <option value="rejected">Rejected / Banned</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Full Name</label>
                    <input 
                      type="text" 
                      name="userName" 
                      defaultValue={editingExpert.personalInformation.userName}
                      className="w-full p-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Email Address</label>
                    <input 
                      type="email" 
                      name="email" 
                      defaultValue={editingExpert.userDetails?.email || ''}
                      className="w-full p-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Mobile</label>
                    <input 
                      type="text" 
                      name="mobile" 
                      defaultValue={editingExpert.personalInformation.mobile}
                      className="w-full p-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Category</label>
                    <input 
                      type="text" 
                      name="category" 
                      defaultValue={editingExpert.personalInformation.category}
                      className="w-full p-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Expert Level</label>
                    <select 
                      name="level" 
                      defaultValue={editingExpert.professionalDetails?.level || 'Intermediate'}
                      className="w-full p-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-green-500 bg-white"
                    >
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                      <option value="Expert">Expert</option>
                      <option value="Rising Mentor">Rising Mentor</option>
                      <option value="Professional Mentor">Professional Mentor</option>
                      <option value="Senior Mentor">Senior Mentor</option>
                      <option value="Elite Mentor">Elite Mentor</option>
                      <option value="FAANG Mentor">FAANG Mentor</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-gray-100 pt-6">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Professional Title</label>
                    <input 
                      type="text" 
                      name="title" 
                      defaultValue={editingExpert.professionalDetails.title}
                      className="w-full p-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Company</label>
                    <input 
                      type="text" 
                      name="company" 
                      defaultValue={editingExpert.professionalDetails.company}
                      className="w-full p-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Industry</label>
                    <input 
                      type="text" 
                      name="industry" 
                      defaultValue={editingExpert.professionalDetails?.industry || ''}
                      className="w-full p-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-green-500"
                      placeholder="e.g. IT, FinTech, EdTech"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Years of Experience</label>
                    <input 
                      type="number" 
                      name="totalExperience" 
                      defaultValue={editingExpert.professionalDetails.totalExperience}
                      className="w-full p-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-gray-100 pt-6">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">City</label>
                    <input 
                      type="text" 
                      name="city" 
                      defaultValue={editingExpert.personalInformation.city}
                      className="w-full p-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Country</label>
                    <input 
                      type="text" 
                      name="country" 
                      defaultValue={editingExpert.personalInformation.country}
                      className="w-full p-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-semibold text-gray-700 mb-1">LinkedIn Profile</label>
                    <input 
                      type="text" 
                      name="linkedin" 
                      defaultValue={editingExpert.verification?.linkedin || ''}
                      className="w-full p-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-green-500"
                      placeholder="e.g. www.linkedin.com/in/... or full URL"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Aadhaar Number (12 Digits)</label>
                    <input 
                      type="text" 
                      name="aadhaarNumber" 
                      defaultValue={editingExpert.verification?.aadhar?.rawNumber || editingExpert.verification?.aadhar?.number || ''}
                      className="w-full p-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-green-500 font-mono"
                      placeholder="e.g. 1234 5678 9012"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Domains / Expertise (comma-separated)</label>
                    <input 
                      type="text" 
                      name="domains" 
                      defaultValue={editingExpert.skillsAndExpertise?.domains?.join(', ') || ''}
                      className="w-full p-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-green-500"
                      placeholder="e.g. Frontend Development, React, System Design"
                    />
                  </div>
                </div>
              </form>
            </div>
            
            <div className="sticky bottom-0 bg-gray-50 border-t border-gray-200 px-6 py-4 rounded-b-2xl flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditingExpert(null)}
                className="px-5 py-2.5 font-bold rounded-lg text-gray-600 bg-white border border-gray-300 hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="edit-expert-form"
                className="px-5 py-2.5 font-bold rounded-lg text-white bg-green-600 hover:bg-green-700 shadow-sm transition-all"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VerifiedExpertsTable;