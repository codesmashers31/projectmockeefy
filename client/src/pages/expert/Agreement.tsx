import React, { useState, useEffect, useRef } from 'react';
import axios from '../../lib/axios';
import { toast } from 'sonner';
import { useDataSync } from '../../context/SocketContext';
import { 
  FileText, 
  CheckCircle, 
  Upload, 
  PenTool, 
  Download, 
  ShieldCheck, 
  RotateCcw, 
  ExternalLink,
  Lock,
  Building2,
  Briefcase,
  User,
  AlertCircle,
  FileCheck2,
  Calendar,
  Sparkles,
  Eye,
  X
} from 'lucide-react';
import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';
import { convertPdfPageToImage } from '../../lib/pdfSignatureHelper';
import MockeefyLogo from '../../components/MockeefyLogo';
import PdfViewer from '../../components/PdfViewer';
import { getProfileImageUrl } from '../../lib/imageUtils';
import ExpertPageSkeleton from '../../components/ExpertPageSkeleton';

interface AgreementData {
  isSigned?: boolean;
  signedAt?: string;
  signedBy?: string;
  companyName?: string;
  jobTitle?: string;
  signatureFile?: { url: string; name: string };
  agreementPdf?: { url: string; name: string };
  agreedTerms?: boolean;
}

export default function AgreementPage({ onUpdate }: { onUpdate?: () => void } = {}) {
  const [loading, setLoading] = useState(true);
  const [agreement, setAgreement] = useState<AgreementData>({});
  const [expertDetails, setExpertDetails] = useState({
    name: '',
    email: '',
    company: '',
    title: ''
  });

  // Form states
  const [companyName, setCompanyName] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [signatureMode, setSignatureMode] = useState<'upload' | 'draw'>('upload');
  const [signatureImage, setSignatureImage] = useState<string | null>(null);
  const [signatureFile, setSignatureFile] = useState<File | null>(null);
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRevising, setIsRevising] = useState(false);
  const [pdfModalOpen, setPdfModalOpen] = useState(false);

  const handleDownloadPdf = async () => {
    try {
      const docId = expertDetails._id || expertDetails.id || agreement._id;
      const downloadUrl = docId
        ? `/api/expert/company-doc/${docId}?type=agreement&mode=download`
        : (agreement.agreementPdf?.url ? getProfileImageUrl(agreement.agreementPdf.url) : '');
      if (!downloadUrl) return;
      const res = await fetch(downloadUrl);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = agreement.agreementPdf?.name || `Mockeefy_Agreement_${expertDetails.name || 'Expert'}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    } catch (e) {
      if (agreement.agreementPdf?.url) window.open(getProfileImageUrl(agreement.agreementPdf.url), '_blank');
    }
  };

  // Drawing canvas states & refs
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasDrawn, setHasDrawn] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    fetchAgreement();
  }, []);

  // Real-time synchronization when agreement is signed/updated in another session or admin
  useDataSync(['AGREEMENT_UPDATED', 'RECONNECTED'], () => {
    console.log('[Agreement] Received real-time AGREEMENT_UPDATED event');
    fetchAgreement();
  });

  const fetchAgreement = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/api/expert/agreement');
      if (res.data.success) {
        const ag = res.data.agreement || {};
        const det = res.data.expertDetails || {};
        setAgreement(ag);
        setExpertDetails(det);
        setCompanyName(ag.companyName || det.company || '');
        setJobTitle(ag.jobTitle || det.title || '');
        if (ag.signatureFile?.url) {
          setSignatureImage(getProfileImageUrl(ag.signatureFile.url));
        }
        if (ag.isSigned) {
          setAgreedTerms(true);
        }
      }
    } catch (error) {
      console.error('Error fetching agreement:', error);
      toast.error('Failed to load agreement details');
    } finally {
      setLoading(false);
    }
  };

  // Drawing Canvas Handlers
  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setIsDrawing(true);
    setHasDrawn(true);
    const rect = canvas.getBoundingClientRect();
    const x = 'clientX' in e ? e.clientX - rect.left : e.touches[0].clientX - rect.left;
    const y = 'clientY' in e ? e.clientY - rect.top : e.touches[0].clientY - rect.top;
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = 'clientX' in e ? e.clientX - rect.left : e.touches[0].clientX - rect.left;
    const y = 'clientY' in e ? e.clientY - rect.top : e.touches[0].clientY - rect.top;

    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#002f87';
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    const canvas = canvasRef.current;
    if (canvas) {
      const dataUrl = canvas.toDataURL('image/png');
      setSignatureImage(dataUrl);
    }
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawn(false);
    setSignatureImage(null);
  };

  // File Upload Handler (PDF or Image)
  const handleSignatureFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Signature file must be smaller than 5MB');
      return;
    }

    try {
      setSignatureFile(file);
      if (file.type === 'application/pdf') {
        toast.info('Rendering signature from PDF...');
        const imageUrl = await convertPdfPageToImage(file);
        setSignatureImage(imageUrl);
        toast.success('Signature PDF loaded successfully!');
      } else if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (event) => {
          setSignatureImage(event.target?.result as string);
          toast.success('Signature image loaded!');
        };
        reader.readAsDataURL(file);
      } else {
        toast.error('Please upload a PDF or an Image file (PNG/JPG)');
      }
    } catch (err: any) {
      console.error('Failed to process signature file:', err);
      toast.error('Failed to process signature file: ' + (err.message || ''));
    }
  };

  // Compile and Generate Signed PDF
  const handleSignAndGeneratePdf = async () => {
    const finalCompanyName = companyName.trim() || agreement.companyName || expertDetails.company || '';
    const finalJobTitle = jobTitle.trim() || agreement.jobTitle || expertDetails.title || '';
    const finalSignature = signatureImage || (agreement.signatureFile?.url ? getProfileImageUrl(agreement.signatureFile.url) : null);

    if (!finalCompanyName) {
      toast.error('Please enter your current working company name.');
      return;
    }
    if (!finalJobTitle) {
      toast.error('Please enter your current job title/designation.');
      return;
    }
    if (!finalSignature) {
      toast.error('Please provide your signature (upload PDF/image or draw).');
      return;
    }
    if (!agreedTerms && !agreement.isSigned) {
      toast.error('Please accept the agreement terms and declarations.');
      return;
    }

    try {
      setIsSubmitting(true);
      toast.info('Compiling perfectly centered agreement PDF...');

      const element = document.getElementById('printable-agreement-document');
      if (!element) throw new Error('Agreement template not found in DOM');

      const expertNameClean = (expertDetails.name || 'Expert').replace(/\s+/g, '_');
      const filename = `Mockeefy_Expert_Agreement_${expertNameClean}.pdf`;

      // 1. Capture pristine, high-resolution canvas with exact dimensions
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        logging: false,
        backgroundColor: '#ffffff',
        width: 740,
        windowWidth: 740,
        x: 0,
        y: 0,
        scrollX: 0,
        scrollY: 0,
        onclone: (clonedDoc) => {
          const el = clonedDoc.getElementById('printable-agreement-document');
          if (el) {
            // Isolate el completely by clearing body
            clonedDoc.body.innerHTML = '';
            clonedDoc.body.style.margin = '0px';
            clonedDoc.body.style.padding = '0px';
            clonedDoc.body.style.backgroundColor = '#ffffff';
            clonedDoc.body.style.width = '740px';
            clonedDoc.body.style.minWidth = '740px';
            clonedDoc.body.style.overflow = 'visible';

            clonedDoc.documentElement.style.margin = '0px';
            clonedDoc.documentElement.style.padding = '0px';
            clonedDoc.documentElement.style.width = '740px';
            clonedDoc.documentElement.style.overflow = 'visible';

            clonedDoc.body.appendChild(el);

            el.style.position = 'static';
            el.style.left = '0px';
            el.style.top = '0px';
            el.style.margin = '0px';
            el.style.padding = '24px 28px';
            el.style.boxSizing = 'border-box';
            el.style.width = '740px';
            el.style.maxWidth = '740px';
            el.style.display = 'block';
            el.style.visibility = 'visible';
          }
        }
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.98);

      // 2. Build standard A4 Portrait PDF (210mm x 297mm) with mathematically centered margins
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
        compress: true
      });

      const pageWidth = 210;
      const pageHeight = 297;
      const margin = 10; // Exactly 10mm margins on all sides
      const usableWidth = pageWidth - margin * 2; // Exactly 190mm
      const usableHeight = pageHeight - margin * 2; // Exactly 277mm
      const contentHeight = (canvas.height * usableWidth) / canvas.width;

      if (contentHeight <= usableHeight) {
        // Fits on single page - perfectly centered horizontally
        const xOffset = (pageWidth - usableWidth) / 2; // Exactly 10mm
        pdf.addImage(imgData, 'JPEG', xOffset, margin, usableWidth, contentHeight, undefined, 'FAST');
      } else {
        // If content height is slightly larger, scale down gracefully to fit onto 1 clean page
        const scale = usableHeight / contentHeight;
        const scaledWidth = usableWidth * scale;
        const scaledHeight = contentHeight * scale;
        const xOffset = (pageWidth - scaledWidth) / 2;
        const yOffset = (pageHeight - scaledHeight) / 2;
        pdf.addImage(imgData, 'JPEG', xOffset, yOffset, scaledWidth, scaledHeight, undefined, 'FAST');
      }

      // 3. Save locally to device
      pdf.save(filename);
      toast.success('Signed agreement PDF downloaded!');

      // 4. Also get PDF as blob to save on the server
      const pdfBlob = pdf.output('blob');
      const generatedPdfFile = new File([pdfBlob], filename, { type: 'application/pdf' });

      const formData = new FormData();
      formData.append('companyName', finalCompanyName);
      formData.append('jobTitle', finalJobTitle);
      formData.append('signedBy', expertDetails.name || 'Expert');
      formData.append('agreedTerms', 'true');
      formData.append('agreementPdf', generatedPdfFile);

      if (signatureFile) {
        formData.append('signatureFile', signatureFile);
      } else if (signatureImage && signatureImage.startsWith('data:')) {
        const blob = await (await fetch(signatureImage)).blob();
        formData.append('signatureFile', new File([blob], 'signature.png', { type: 'image/png' }));
      }

      const res = await axios.post('/api/expert/agreement', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (res.data.success) {
        toast.success('Agreement successfully recorded and verified!');
        setAgreement(res.data.agreement);
        setIsRevising(false);
        onUpdate?.();
      }
    } catch (error: any) {
      console.error('Failed to sign agreement:', error);
      toast.error(error.response?.data?.message || 'Failed to complete agreement signing');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return <ExpertPageSkeleton variant="agreement" />;
  }

  const isSigned = Boolean(agreement.isSigned);
  const formattedSignedDate = agreement.signedAt
    ? new Date(agreement.signedAt).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })
    : new Date().toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <div className="w-full space-y-6 animate-in fade-in duration-200">
      {/* Top Banner / Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div className="min-w-0">
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 sm:gap-2.5">
            <h1 className="font-display text-base sm:text-lg font-bold tracking-[-0.015em] text-slate-900 leading-snug">
              Expert Service & Compliance Agreement
            </h1>
            <span className={`inline-flex self-start items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 border ${
              isSigned && !isRevising
                ? 'bg-emerald-50 text-emerald-700 border-emerald-300/80 shadow-2xs'
                : 'bg-slate-100 text-slate-700 border-slate-200 shadow-2xs'
            }`}>
              {isSigned && !isRevising ? <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" /> : <FileText className="w-3.5 h-3.5 text-slate-500 shrink-0" />}
              {isSigned && !isRevising ? 'Signed & Active' : 'Signature Required'}
            </span>
          </div>
          <p className="text-xs text-slate-500 font-medium mt-1.5 leading-relaxed">
            Official platform terms, moonlighting declaration, employer non-conflict warranty, and digital signature execution.
          </p>
        </div>

        {isSigned && !isRevising && (
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full md:w-auto">
            {agreement.agreementPdf?.url && (
              <>
                <button
                  type="button"
                  onClick={() => setPdfModalOpen(true)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 bg-[#0755E8] hover:bg-[#0645C7] text-white rounded-xl text-xs font-bold whitespace-nowrap transition-all shadow-[0_2px_8px_rgba(7,85,232,0.28)] active:scale-95 cursor-pointer"
                  title="View signed agreement"
                >
                  <Eye className="w-3.5 h-3.5 shrink-0" /> View PDF
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold whitespace-nowrap transition-all shadow-2xs active:scale-95 cursor-pointer"
                  title="Download agreement PDF"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" /> Download
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setIsRevising(true)}
              className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold whitespace-nowrap transition-all shadow-2xs active:scale-95 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" /> Update / Re-sign
            </button>
          </div>
        )}
      </div>

      {/* Case 1: Already Signed Card */}
      {isSigned && !isRevising ? (
        <div className="bg-gradient-to-br from-emerald-50/80 via-white to-emerald-50/40 border border-emerald-300/80 rounded-2xl p-4 sm:p-7 shadow-2xs space-y-4 sm:space-y-5 relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-emerald-400 to-transparent opacity-80" />
          <div className="flex items-start gap-3 sm:gap-4">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-emerald-100/90 border border-emerald-300/60 text-emerald-700 flex items-center justify-center shrink-0 shadow-2xs">
              <ShieldCheck className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-700" />
            </div>
            <div className="space-y-1 min-w-0">
              <h3 className="font-display text-base sm:text-lg font-bold tracking-[-0.015em] text-slate-900 leading-snug">
                Your Agreement is Legally Executed
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 font-medium leading-relaxed">
                You executed the Mockeefy Expert Service & Compliance Agreement on <span className="font-semibold text-slate-900">{formattedSignedDate}</span>.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4 pt-1">
            <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-emerald-200/90 shadow-2xs space-y-1">
              <p className="font-display text-[10px] font-bold uppercase tracking-wider text-slate-400">Signed By</p>
              <p className="text-sm font-semibold text-slate-900 break-words">{agreement.signedBy || expertDetails.name}</p>
            </div>
            <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-emerald-200/90 shadow-2xs space-y-1">
              <p className="font-display text-[10px] font-bold uppercase tracking-wider text-slate-400">Associated Company</p>
              <p className="text-sm font-semibold text-slate-900 break-words">{agreement.companyName || 'Not Specified'}</p>
            </div>
            <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-emerald-200/90 shadow-2xs space-y-1">
              <p className="font-display text-[10px] font-bold uppercase tracking-wider text-slate-400">Designation / Role</p>
              <p className="text-sm font-semibold text-slate-900 break-words">{agreement.jobTitle || 'Expert Mentor'}</p>
            </div>
          </div>

          {/* Signature Preview */}
          {agreement.signatureFile?.url && (
            <div className="pt-1">
              <p className="text-xs font-bold text-slate-700 tracking-wide mb-2">Verified Digital Signature</p>
              <div className="inline-block bg-white p-3 border border-slate-200/90 rounded-xl shadow-2xs">
                {agreement.signatureFile.url.endsWith('.pdf') ? (
                  <div className="flex items-center gap-2 text-xs text-[#0755E8]">
                    <FileText className="w-5 h-5 text-emerald-600" />
                    <span className="font-bold">Signature Document (PDF)</span>
                    <a href={agreement.signatureFile.url} target="_blank" rel="noreferrer" className="underline ml-1 font-semibold">View File</a>
                  </div>
                ) : (
                  <img src={agreement.signatureFile.url} alt="Signature" className="h-14 object-contain max-w-[200px]" />
                )}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-emerald-200/60 text-xs text-slate-500 font-medium">
            <span className="font-display font-semibold text-[11px] text-slate-600 break-all">
              Official Ref: MCK-AGR-{Date.parse(agreement.signedAt || '').toString().slice(-8)}
            </span>
            <div className="flex flex-wrap items-center gap-3 sm:gap-4">
              {agreement.agreementPdf?.url && (
                <button
                  type="button"
                  onClick={() => setPdfModalOpen(true)}
                  className="inline-flex items-center gap-1 font-bold text-[#0755E8] hover:text-[#0645C7] hover:underline cursor-pointer whitespace-nowrap"
                >
                  <Eye className="w-3.5 h-3.5 shrink-0" /> Preview Document
                </button>
              )}
              <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                <CheckCircle className="w-3.5 h-3.5 shrink-0" /> Working proof confirmed
              </span>
            </div>
          </div>
        </div>
      ) : (
        /* Case 2: Agreement Form (To Sign or Re-sign) */
        <div className="space-y-6">
          {/* Section 1: Working Proof & Current Affiliation */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-6 shadow-2xs space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Building2 className="w-4 h-4 sm:w-5 sm:h-5 text-[#0755E8] shrink-0" />
              <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 leading-snug">
                Current Employment & Organization Information
              </h3>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Provide your current organization details for the agreement covenant. You declare that mentoring on Mockeefy complies with your working company's policies.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 pt-1">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 tracking-wide">Current Working Company *</label>
                <div className="relative">
                  <input
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="e.g. Google, Microsoft, TCS, Infosys"
                    className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:ring-2 focus:ring-[#0755E8]/20 focus:border-[#0755E8] outline-none transition-all pl-10 shadow-2xs"
                  />
                  <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 tracking-wide">Current Job Title / Designation *</label>
                <div className="relative">
                  <input
                    type="text"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="e.g. Senior Software Engineer, Engineering Manager"
                    className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:ring-2 focus:ring-[#0755E8]/20 focus:border-[#0755E8] outline-none transition-all pl-10 shadow-2xs"
                  />
                  <Briefcase className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Terms & Conditions Agreement Reader */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-6 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 min-w-0">
                <FileCheck2 className="w-4 h-4 sm:w-5 sm:h-5 text-[#0755E8] shrink-0" />
                <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 leading-snug">
                  Agreement Terms & Declarations
                </h3>
              </div>
              <span className="self-start sm:self-auto text-[10.5px] font-semibold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full uppercase tracking-wider whitespace-nowrap">
                Please read carefully
              </span>
            </div>

            <div className="border border-slate-200 rounded-xl p-3.5 sm:p-5 bg-slate-50/60 max-h-72 sm:max-h-80 overflow-y-auto space-y-4 text-xs text-slate-700 leading-relaxed custom-scrollbar">
              <div className="border-b border-slate-200 pb-2">
                <h4 className="font-display font-bold text-slate-900 text-xs sm:text-sm leading-snug">
                  MOCKEEFY EXPERT SERVICE & EMPLOYMENT COMPLIANCE AGREEMENT
                </h4>
                <p className="text-[11px] text-slate-500 mt-0.5">Effective between Mockeefy Technologies ("Platform") and the undersigned Expert ("Expert").</p>
              </div>

              <div>
                <h5 className="font-bold text-slate-900 mb-1">1. Employer Non-Conflict & Moonlighting Warranty</h5>
                <p>
                  The Expert explicitly declares, warrants, and agrees that offering mock interview training, career mentorship, and advisory services on Mockeefy is conducted strictly in their personal capacity during off-work hours and does NOT violate any employment contract, company handbook policy, non-compete clause, or dual-employment/moonlighting regulation of their current employer ({companyName || 'your working company'}).
                </p>
              </div>

              <div>
                <h5 className="font-bold text-slate-900 mb-1">2. Undertaking to Submit Proof of Working Employment</h5>
                <p>
                  The Expert hereby irrevocably agrees and undertakes to furnish legitimate proof of current or past employment (including but not limited to company identity card, official offer letter, work email confirmation, or recent verification records) whenever requested by Mockeefy's compliance or verification audit team.
                </p>
              </div>

              <div>
                <h5 className="font-bold text-slate-900 mb-1">3. Confidentiality & Protection of Employer Proprietary Information</h5>
                <p>
                  The Expert guarantees that under no circumstances will they share, disclose, or utilize confidential intellectual property, internal code repositories, client data, trade secrets, or non-public proprietary interview question pools belonging to their working employer. All mock scenarios must be educational and public-domain.
                </p>
              </div>

              <div>
                <h5 className="font-bold text-slate-900 mb-1">4. Professional Ethics & Candidate Safety</h5>
                <p>
                  The Expert commits to absolute punctuality, respectful communication, constructive and unbiased feedback, and strict adherence to scheduled session timings. Solicitation of candidates for private off-platform payments or side contracts is strictly prohibited and subject to immediate account termination.
                </p>
              </div>

              <div>
                <h5 className="font-bold text-slate-900 mb-1">5. Commercial Terms & Independent Contractor Status</h5>
                <p>
                  The Expert acts solely as an independent professional consultant and not an employee or agent of Mockeefy. Payouts are remitted in accordance with Mockeefy's transparent pricing engine, less statutory deductions and platform service fees.
                </p>
              </div>

              <div>
                <h5 className="font-bold text-slate-900 mb-1">6. Legally Binding Electronic Signature</h5>
                <p>
                  The Expert acknowledges that uploading a signature document (PDF or Image) or affixing an electronic digital signature constitutes an authorized, legally binding signature under the Information Technology Act.
                </p>
              </div>
            </div>

            {/* Checkbox */}
            <label className="flex items-start gap-3 p-3.5 bg-blue-50/50 border border-blue-100 rounded-xl cursor-pointer hover:bg-blue-50/80 transition-colors">
              <input
                type="checkbox"
                checked={agreedTerms}
                onChange={(e) => setAgreedTerms(e.target.checked)}
                className="mt-0.5 w-4 h-4 text-[#004fcb] rounded border-slate-300 focus:ring-[#004fcb]"
              />
              <span className="text-xs text-slate-700 font-medium leading-relaxed">
                I hereby declare that I have read, understood, and accept all terms of this Agreement. I confirm there is <span className="font-bold text-slate-900">no conflict of interest with my current employer ({companyName || 'Working Company'})</span>, and I undertake to submit my working proof whenever requested.
              </span>
            </label>
          </div>

          {/* Section 3: Signature Section (Upload PDF/Image OR Draw) */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-6 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <PenTool className="w-4 h-4 sm:w-5 sm:h-5 text-[#0755E8] shrink-0" />
                <h3 className="font-display text-sm sm:text-base font-bold text-slate-900">Affix Your Signature</h3>
              </div>
              <div className="grid grid-cols-2 sm:inline-flex items-center bg-slate-100 p-1 rounded-xl w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => setSignatureMode('upload')}
                  className={`px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer text-center whitespace-nowrap ${
                    signatureMode === 'upload' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  Upload File
                </button>
                <button
                  type="button"
                  onClick={() => setSignatureMode('draw')}
                  className={`px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer text-center whitespace-nowrap ${
                    signatureMode === 'draw' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  Draw Signature
                </button>
              </div>
            </div>

            {signatureMode === 'upload' ? (
              /* Signature Upload Mode */
              <div className="space-y-4">
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-slate-300 hover:border-[#0755E8] bg-slate-50/50 hover:bg-blue-50/20 rounded-xl p-5 sm:p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,image/png,image/jpeg,image/jpg"
                    onChange={handleSignatureFileUpload}
                    className="hidden"
                  />
                  <Upload className="w-9 h-9 text-slate-400 mb-2" />
                  <p className="text-sm font-bold text-slate-800">Click to upload signature</p>
                  <p className="text-xs text-slate-500 mt-1">PDF, PNG, JPG up to 5MB</p>
                  {signatureFile && (
                    <span className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 bg-blue-100 text-[#0755E8] text-xs font-semibold rounded-full max-w-full truncate">
                      <FileCheck2 className="w-3.5 h-3.5 shrink-0" /> {signatureFile.name}
                    </span>
                  )}
                </div>
              </div>
            ) : (
              /* Drawing Canvas Mode */
              <div className="space-y-3">
                <p className="text-xs text-slate-500">Sign with your mouse, trackpad, or touchscreen inside the box below:</p>
                <div className="border border-slate-300 rounded-xl overflow-hidden bg-white shadow-inner flex flex-col items-center justify-center">
                  <canvas
                    ref={canvasRef}
                    width={500}
                    height={160}
                    onMouseDown={startDrawing}
                    onMouseMove={draw}
                    onMouseUp={stopDrawing}
                    onMouseLeave={stopDrawing}
                    onTouchStart={startDrawing}
                    onTouchMove={draw}
                    onTouchEnd={stopDrawing}
                    className="w-full h-36 sm:h-40 cursor-crosshair touch-none"
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={clearCanvas}
                    className="text-xs text-red-500 hover:text-red-700 font-semibold hover:underline cursor-pointer"
                  >
                    Clear Signature
                  </button>
                </div>
              </div>
            )}

            {/* Live Signature Preview Box */}
            {signatureImage && (
              <div className="mt-4 p-3.5 sm:p-4 border border-slate-200 bg-slate-50/60 rounded-xl space-y-2">
                <p className="font-display text-[11px] font-bold text-slate-700 uppercase tracking-wider">Preview of Embedded Signature</p>
                <div className="bg-white p-3 rounded-lg border border-slate-200 inline-block">
                  <img src={signatureImage} alt="Signature Preview" className="h-14 sm:h-16 object-contain max-w-[200px]" />
                </div>
                <p className="text-[11px] text-slate-400">This signature will be embedded into your official generated Agreement PDF.</p>
              </div>
            )}
          </div>

          {/* Action Bar */}
          <div className="pt-4 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2.5 border-t border-slate-100">
            {isRevising ? (
              <button
                type="button"
                onClick={() => setIsRevising(false)}
                className="w-full sm:w-auto px-5 sm:px-6 py-2.5 border border-slate-300 text-slate-700 rounded-xl text-xs sm:text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer text-center whitespace-nowrap"
              >
                Cancel
              </button>
            ) : (
              <span className="hidden sm:block" />
            )}

            <button
              type="button"
              onClick={handleSignAndGeneratePdf}
              disabled={isSubmitting || !agreedTerms || !signatureImage || !companyName.trim()}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#0755E8] hover:bg-[#0645C7] text-white px-5 sm:px-7 py-2.5 sm:py-3 rounded-xl font-bold text-xs sm:text-sm shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer active:scale-95 whitespace-nowrap"
            >
              {isSubmitting ? (
                <>
                  <RotateCcw className="w-4 h-4 animate-spin shrink-0" />
                  <span>Generating PDF...</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 shrink-0" />
                  <span>Sign & Generate PDF</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* HIDDEN PRINTABLE AGREEMENT TEMPLATE CAPTURED BY HTML2CANVAS & JSPDF */}
      {/* ========================================================================= */}
      <div
        id="printable-agreement-wrapper"
        style={{
          position: 'fixed',
          left: '-9999px',
          top: '0',
          width: '740px',
          zIndex: -1000,
          pointerEvents: 'none',
        }}
      >
        <div
          id="printable-agreement-document"
          style={{
            boxSizing: 'border-box',
            width: '740px',
            maxWidth: '740px',
            margin: '0',
            padding: '24px 30px',
            backgroundColor: '#ffffff',
            color: '#1e293b',
            fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
            fontSize: '11px',
            lineHeight: '1.45',
            wordWrap: 'break-word',
            overflow: 'hidden',
          }}
        >
          {/* Header */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              borderBottom: '2px solid #004fcb',
              paddingBottom: '12px',
              marginBottom: '12px',
              boxSizing: 'border-box',
              width: '100%',
            }}
          >
            <div style={{ width: '50%', minWidth: 0 }}>
              <div style={{ fontSize: '22px', fontWeight: '800', color: '#004fcb', letterSpacing: '-0.5px' }}>
                Mockeefy
              </div>
              <div
                style={{
                  fontSize: '9px',
                  color: '#64748b',
                  textTransform: 'uppercase',
                  letterSpacing: '0.8px',
                  fontWeight: 'bold',
                }}
              >
                Professional Interview Training Platform
              </div>
            </div>
            <div style={{ width: '50%', minWidth: 0, textAlign: 'right' }}>
              <div style={{ fontSize: '11px', fontWeight: 'bold', color: '#0f172a' }}>
                EXPERT SERVICE & COMPLIANCE AGREEMENT
              </div>
              <div style={{ fontSize: '9px', color: '#64748b' }}>
                Doc Ref: MCK-AGR-{Date.now().toString().slice(-8)}
              </div>
              <div style={{ fontSize: '9px', color: '#64748b' }}>Date: {formattedSignedDate}</div>
            </div>
          </div>

          {/* Contracting Parties */}
          <div
            style={{
              backgroundColor: '#f8fafc',
              padding: '10px 14px',
              borderRadius: '6px',
              marginBottom: '12px',
              border: '1px solid #e2e8f0',
              boxSizing: 'border-box',
              width: '100%',
            }}
          >
            <div
              style={{
                fontSize: '10px',
                fontWeight: 'bold',
                color: '#004fcb',
                textTransform: 'uppercase',
                marginBottom: '4px',
              }}
            >
              Contracting Parties
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px', boxSizing: 'border-box', width: '100%' }}>
              <div style={{ width: '50%', minWidth: 0 }}>
                <strong>Platform Operator:</strong> Mockeefy Technologies Inc.<br />
                <strong>Role:</strong> Skill Assessment & Interview Training Platform
              </div>
              <div style={{ width: '50%', minWidth: 0, textAlign: 'right' }}>
                <strong>Expert Name:</strong> {expertDetails.name || 'Expert'}<br />
                <strong>Current Employer:</strong> {companyName || 'Declared Employer'}<br />
                <strong>Designation:</strong> {jobTitle || 'Expert Consultant'}
              </div>
            </div>
          </div>

          {/* Legal Clauses */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '7px', boxSizing: 'border-box', width: '100%' }}>
            <div style={{ marginBottom: '5px' }}>
              <div style={{ fontWeight: 'bold', color: '#0f172a', marginBottom: '2px', fontSize: '11px' }}>
                1. Employer Non-Conflict & Moonlighting Warranty
              </div>
              <div style={{ color: '#334155', textAlign: 'justify', fontSize: '10.5px', lineHeight: '1.4', wordBreak: 'break-word' }}>
                The Expert explicitly declares, covenants, and warrants that their enrollment and delivery of advisory, mentoring, and mock interview services on the Mockeefy platform are performed strictly in an individual personal capacity during personal off-hours, and do NOT breach or conflict with any employment contract, company policy, non-compete covenant, or moonlighting restrictions enforced by their current employer (<strong>{companyName || 'Current Employer'}</strong>).
              </div>
            </div>

            <div style={{ marginBottom: '5px' }}>
              <div style={{ fontWeight: 'bold', color: '#0f172a', marginBottom: '2px', fontSize: '11px' }}>
                2. Undertaking to Submit Proof of Employment
              </div>
              <div style={{ color: '#334155', textAlign: 'justify', fontSize: '10.5px', lineHeight: '1.4', wordBreak: 'break-word' }}>
                The Expert hereby undertakes, covenants, and agrees to furnish authentic, verifiable proof of current or past employment (such as official employee photo ID card, offer letter, work email verification, or relevant professional documentation) whenever requested by Mockeefy's compliance, security, or audit team. The Expert agrees that falsifying employment affiliations constitutes grounds for immediate termination and permanent forfeiture of platform privileges.
              </div>
            </div>

            <div style={{ marginBottom: '5px' }}>
              <div style={{ fontWeight: 'bold', color: '#0f172a', marginBottom: '2px', fontSize: '11px' }}>
                3. Confidentiality & Non-Disclosure of Proprietary Company Assets
              </div>
              <div style={{ color: '#334155', textAlign: 'justify', fontSize: '10.5px', lineHeight: '1.4', wordBreak: 'break-word' }}>
                The Expert guarantees that under no circumstances will they share, reproduce, disclose, or utilize confidential intellectual property, proprietary code, live client questions, trade secrets, or internal non-public information belonging to their primary employer. All mock interview guidance shall strictly be restricted to industry-standard educational frameworks.
              </div>
            </div>

            <div style={{ marginBottom: '5px' }}>
              <div style={{ fontWeight: 'bold', color: '#0f172a', marginBottom: '2px', fontSize: '11px' }}>
                4. Professional Code of Conduct & Candidate Welfare
              </div>
              <div style={{ color: '#334155', textAlign: 'justify', fontSize: '10.5px', lineHeight: '1.4', wordBreak: 'break-word' }}>
                The Expert agrees to maintain exemplary punctuality, respectful communication, unbiased feedback, and high pedagogical standards. Under no circumstances may an Expert solicit candidates for external private commercial arrangements or off-platform interactions.
              </div>
            </div>

            <div style={{ marginBottom: '5px' }}>
              <div style={{ fontWeight: 'bold', color: '#0f172a', marginBottom: '2px', fontSize: '11px' }}>
                5. Independent Contractor Relationship & Compensation
              </div>
              <div style={{ color: '#334155', textAlign: 'justify', fontSize: '10.5px', lineHeight: '1.4', wordBreak: 'break-word' }}>
                The Expert serves strictly as an independent contractor and not as an employee, partner, or agent of Mockeefy. Payouts are remitted in accordance with Mockeefy's pricing and payout schedules, subject to applicable platform fee deductions and statutory tax withholding.
              </div>
            </div>

            <div style={{ marginBottom: '6px' }}>
              <div style={{ fontWeight: 'bold', color: '#0f172a', marginBottom: '2px', fontSize: '11px' }}>
                6. Legal Validity of Digital Execution
              </div>
              <div style={{ color: '#334155', textAlign: 'justify', fontSize: '10.5px', lineHeight: '1.4', wordBreak: 'break-word' }}>
                This agreement has been electronically acknowledged and executed by the Expert through an authorized signature attachment, carrying full legal enforceability under applicable digital commerce and electronic record legislation.
              </div>
            </div>
          </div>

          {/* Signatures Footer */}
          <div
            style={{
              borderTop: '2px solid #e2e8f0',
              paddingTop: '10px',
              marginTop: '12px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              boxSizing: 'border-box',
              width: '100%',
            }}
          >
            {/* Expert Signature */}
            <div style={{ width: '48%', minWidth: 0 }}>
              <div style={{ fontSize: '9.5px', color: '#64748b', textTransform: 'uppercase', fontWeight: 'bold', marginBottom: '4px' }}>
                Expert Digital Signature
              </div>
              <div style={{ height: '46px', borderBottom: '1px solid #cbd5e1', display: 'flex', alignItems: 'center' }}>
                {signatureImage ? (
                  <img
                    src={signatureImage}
                    alt="Expert Signature"
                    crossOrigin="anonymous"
                    style={{ maxHeight: '42px', maxWidth: '160px', objectFit: 'contain' }}
                  />
                ) : (
                  <span style={{ color: '#94a3b8', fontStyle: 'italic', fontSize: '10px' }}>Signature Affixed</span>
                )}
              </div>
              <div style={{ fontSize: '10.5px', fontWeight: 'bold', color: '#0f172a', marginTop: '3px' }}>
                {expertDetails.name || 'Expert'}
              </div>
              <div style={{ fontSize: '9.5px', color: '#64748b' }}>Designation: {jobTitle || 'Expert Consultant'}</div>
              <div style={{ fontSize: '9.5px', color: '#64748b' }}>Date: {formattedSignedDate}</div>
            </div>

            {/* Mockeefy Seal */}
            <div style={{ width: '48%', minWidth: 0, textAlign: 'right' }}>
              <div style={{ fontSize: '9.5px', color: '#64748b', textTransform: 'uppercase', fontWeight: 'bold', marginBottom: '4px' }}>
                Authorized Platform Seal
              </div>
              <div style={{ height: '46px', display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                <div
                  style={{
                    border: '2px solid #004fcb',
                    borderRadius: '50%',
                    width: '44px',
                    height: '44px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#004fcb',
                    fontSize: '7.5px',
                    fontWeight: 'bold',
                    textAlign: 'center',
                    textTransform: 'uppercase',
                  }}
                >
                  Mockeefy<br />Verified
                </div>
              </div>
              <div style={{ fontSize: '10.5px', fontWeight: 'bold', color: '#0f172a', marginTop: '3px' }}>
                Mockeefy Compliance Team
              </div>
              <div style={{ fontSize: '9.5px', color: '#64748b' }}>Verified Digital Execution</div>
              <div style={{ fontSize: '9.5px', color: '#64748b' }}>Valid Worldwide</div>
            </div>
          </div>
        </div>
      </div>

      {/* PDF VIEWER MODAL */}
      {pdfModalOpen && agreement.agreementPdf?.url && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl w-full max-w-5xl h-[92vh] sm:h-[90vh] flex flex-col shadow-2xl overflow-hidden border border-slate-200">
            {/* Modal Header */}
            <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-slate-200 bg-slate-50/80 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-blue-100 text-[#0755E8] flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-display font-bold text-slate-900 text-sm sm:text-base truncate">
                    Your Signed Agreement
                  </h3>
                  <p className="text-[11px] sm:text-xs text-slate-500 truncate">
                    {agreement.signedBy || expertDetails.name} • {formattedSignedDate} • {agreement.companyName || expertDetails.company || 'Mockeefy'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => setPdfModalOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                  title="Close viewer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Body / Dedicated PDF Viewer without auto-download */}
            <div className="flex-1 overflow-hidden relative bg-slate-100">
              <PdfViewer
                url={expertDetails._id || expertDetails.id || agreement._id ? `/api/expert/company-doc/${expertDetails._id || expertDetails.id || agreement._id}?type=agreement` : getProfileImageUrl(agreement.agreementPdf.url)}
                fileName={agreement.agreementPdf.name || `Mockeefy_Agreement_${expertDetails.name || 'Expert'}.pdf`}
                className="h-full border-0 rounded-none shadow-none"
              />
            </div>

            {/* Modal Footer */}
            <div className="px-4 sm:px-6 py-2.5 border-t border-slate-200 bg-white flex flex-col sm:flex-row items-start sm:items-center justify-between text-[11px] sm:text-xs text-slate-500 gap-1.5 sm:gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Legally executed platform agreement on Mockeefy.</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span>Signer: <strong className="text-slate-700">{agreement.signedBy || expertDetails.name}</strong></span>
                <span>•</span>
                <span>Company: <strong className="text-slate-700">{agreement.companyName || expertDetails.company || 'Mockeefy'}</strong></span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
