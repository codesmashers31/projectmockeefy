import { useEffect, useRef, useState } from 'react';
import axios from '../../lib/axios';
import { toast } from 'sonner';
import { useDataSync } from '../../context/SocketContext';
import { ExternalLink, FileText, Save, Upload, CheckCircle2, Check } from 'lucide-react';
import { compressImage, getProfileImageUrl } from '../../lib/imageUtils';
import ExpertPageSkeleton from '../ExpertPageSkeleton';

interface VerificationDocs {
    companyId?: { url: string; name: string };
    aadhar?: {
        number?: string;
        hash?: string;
        isVerified?: boolean;
    };
    linkedin?: string;
}

interface VerificationManagerProps {
    onUpdate?: () => void;
}

export default function VerificationManager({ onUpdate }: VerificationManagerProps) {
    const [verification, setVerification] = useState<VerificationDocs>({});
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [isEditing, setIsEditing] = useState(false);
    const [linkedinUrl, setLinkedinUrl] = useState('');
    const [companyFile, setCompanyFile] = useState<File | null>(null);
    const [aadhaarInput, setAadhaarInput] = useState('');
    const companyInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        fetchVerificationStatus();
    }, []);

    useDataSync('VERIFICATION_UPDATED', () => {
        fetchVerificationStatus();
    });

    const fetchVerificationStatus = async () => {
        try {
            setLoading(true);
            const res = await axios.get('/api/expert/profile');
            if (res.data.success) {
                const details = res.data.profile.verification || {};
                setVerification(details);
                setLinkedinUrl(details.linkedin || '');
            }
        } catch (error) {
            console.error(error);
            toast.error('Failed to load verification details');
        } finally {
            setLoading(false);
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.size > 1 * 1024 * 1024) {
            toast.error('File size must be below 1MB. Please upload a smaller file.');
            return;
        }
        setCompanyFile(file);
    };

    const handleAadhaarInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const raw = e.target.value.replace(/\D/g, '').slice(0, 12);
        setAadhaarInput(raw.replace(/(\d{4})(?=\d)/g, '$1 '));
    };

    const hasChanges = Boolean(
        companyFile ||
        linkedinUrl !== (verification.linkedin || '') ||
        aadhaarInput.trim()
    );

    const handleSubmit = async () => {
        const cleanAadhaar = aadhaarInput.replace(/\D/g, '');
        if (aadhaarInput && cleanAadhaar.length !== 12) {
            toast.error('Please enter a valid 12-digit Aadhaar number.');
            return;
        }
        if (!hasChanges) {
            toast.info('No changes to save');
            return;
        }

        try {
            setUploading(true);
            setUploadProgress(0);
            const formData = new FormData();

            if (linkedinUrl) formData.append('linkedin', linkedinUrl);
            if (cleanAadhaar) formData.append('aadhaarNumber', cleanAadhaar);
            if (companyFile) {
                const compressedCompany = await compressImage(companyFile);
                formData.append('companyIdFile', compressedCompany);
            }

            const res = await axios.put('/api/expert/verification', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
                onUploadProgress: (progressEvent) => {
                    const percentCompleted = Math.round((progressEvent.loaded * 100) / (progressEvent.total || 1));
                    setUploadProgress(percentCompleted);
                }
            });

            if (res.data.success) {
                toast.success('Verification details updated successfully');
                setVerification(res.data.verification);
                setCompanyFile(null);
                setAadhaarInput('');
                if (companyInputRef.current) companyInputRef.current.value = '';
                setIsEditing(false);
                onUpdate?.();
            }
        } catch (error: any) {
            console.error('Error saving verification details:', error);
            toast.error(error.response?.data?.message || 'Failed to save verification details');
        } finally {
            setUploading(false);
        }
    };

    if (loading) return <ExpertPageSkeleton variant="form" />;

    const isVerificationComplete = Boolean(
        verification.companyId?.url ||
        verification.aadhar?.number ||
        verification.aadhar?.hash ||
        verification.aadhar?.rawNumber ||
        verification.aadhar?.isVerified ||
        verification.aadhar?.url
    );

    return (
        <div className="w-full">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-slate-100 pb-4 mb-5">
                <div className="min-w-0">
                    <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 tracking-tight">Expert Verification</h2>
                    <p className="text-xs text-slate-500 mt-0.5">Manage your work credentials and Aadhaar identity.</p>
                </div>
                {isVerificationComplete ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 self-start sm:self-auto whitespace-nowrap">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        Verification Complete
                    </span>
                ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-blue-50 text-[#0755E8] border border-blue-200 self-start sm:self-auto whitespace-nowrap">
                        Verification In Progress
                    </span>
                )}
            </div>

            <div className="space-y-6">
                <div className="space-y-1.5">
                    <label htmlFor="expert-linkedin" className="block text-xs font-bold text-slate-700 tracking-wide">LinkedIn Profile URL</label>
                    <input
                        id="expert-linkedin"
                        type="url"
                        disabled={!isEditing}
                        value={linkedinUrl}
                        onChange={(e) => setLinkedinUrl(e.target.value)}
                        placeholder="https://linkedin.com/in/your-profile"
                        className={`w-full border rounded-xl px-3.5 sm:px-4 py-2.5 text-sm font-semibold transition-all outline-none truncate ${
                            !isEditing
                                ? 'bg-slate-50/70 text-slate-800 border-slate-200/90 shadow-2xs'
                                : 'bg-white text-slate-900 border-slate-300 focus:border-[#0755E8] focus:ring-2 focus:ring-[#0755E8]/20 shadow-2xs'
                        }`}
                    />
                    {verification.linkedin && (
                        <a href={verification.linkedin} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0755E8] hover:underline mt-1">
                            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                            View Current Profile
                        </a>
                    )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                    <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                            <label className="block text-xs font-bold text-slate-700 tracking-wide">Company ID / Offer Letter</label>
                            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border whitespace-nowrap ${verification.companyId?.url
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-300/80'
                                : 'bg-slate-100 text-slate-600 border-slate-200/90'
                                }`}>
                                {verification.companyId?.url ? 'Uploaded' : 'Optional / Not uploaded'}
                            </span>
                        </div>

                        <div className={`border rounded-2xl p-5 sm:p-6 flex flex-col items-center justify-center text-center transition-all min-h-[210px] shadow-2xs ${isEditing
                            ? companyFile
                                ? 'border-[#0755E8] bg-blue-50/30'
                                : 'border-dashed border-slate-300 hover:border-[#0755E8] bg-white cursor-pointer'
                            : 'border-slate-200/90 bg-slate-50/70'
                            }`}>
                            {isEditing && (
                                <input
                                    ref={companyInputRef}
                                    type="file"
                                    accept="image/*,.pdf"
                                    onChange={handleFileChange}
                                    className="hidden"
                                    id="company-upload"
                                />
                            )}

                            {verification.companyId?.url && !companyFile ? (
                                <div className="space-y-2.5 max-w-full">
                                    <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200/90 flex items-center justify-center mx-auto shadow-2xs">
                                        <FileText className="w-6 h-6 text-emerald-600" />
                                    </div>
                                    <p className="text-sm font-bold text-slate-900 break-all max-w-full">{verification.companyId.name || 'Document Uploaded'}</p>
                                    <a href={getProfileImageUrl(verification.companyId.url)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-[#0755E8] hover:underline font-bold">
                                        View Document <ExternalLink className="w-3 h-3" />
                                    </a>
                                    {isEditing && (
                                        <label htmlFor="company-upload" className="text-xs text-slate-500 hover:text-slate-700 cursor-pointer block mt-1 underline font-semibold">Replace File</label>
                                    )}
                                </div>
                            ) : companyFile ? (
                                <div className="space-y-2">
                                    <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center mx-auto shadow-2xs">
                                        <FileText className="w-6 h-6 text-[#0755E8]" />
                                    </div>
                                    <p className="text-sm font-bold text-slate-900 truncate max-w-[200px]">{companyFile.name}</p>
                                    {isEditing && (
                                        <button type="button" onClick={() => setCompanyFile(null)} className="text-xs text-rose-600 hover:text-rose-700 font-bold">Remove Selection</button>
                                    )}
                                </div>
                            ) : isEditing ? (
                                <label htmlFor="company-upload" className="cursor-pointer space-y-2.5 w-full h-full flex flex-col items-center justify-center py-4">
                                    <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center text-slate-500 shadow-2xs">
                                        <Upload className="w-6 h-6" />
                                    </div>
                                    <div className="space-y-1">
                                        <p className="text-sm font-bold text-slate-800">Click to upload</p>
                                        <p className="text-xs text-slate-500 font-medium">PDF, PNG, JPG up to 1MB</p>
                                    </div>
                                </label>
                            ) : (
                                <div className="space-y-2.5 py-4">
                                    <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 mx-auto shadow-2xs">
                                        <FileText className="w-6 h-6" />
                                    </div>
                                    <p className="text-xs font-bold text-slate-500">No document uploaded yet</p>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                            <label htmlFor="aadhaar-number" className="block text-xs font-bold text-slate-700 tracking-wide">Aadhaar Number</label>
                            {(verification.aadhar?.number || verification.aadhar?.hash || verification.aadhar?.rawNumber || verification.aadhar?.isVerified) && (
                                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-300/80 whitespace-nowrap">
                                    <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" /> Saved & Verified
                                </span>
                            )}
                        </div>
                        <input
                            id="aadhaar-number"
                            type="text"
                            inputMode="numeric"
                            autoComplete="off"
                            maxLength={14}
                            disabled={!isEditing}
                            value={aadhaarInput}
                            onChange={handleAadhaarInputChange}
                            placeholder={verification.aadhar?.number || 'XXXX XXXX XXXX'}
                            className={`w-full border rounded-xl px-4 py-2.5 font-display text-sm tracking-wider transition-all outline-none ${
                                !isEditing
                                    ? 'bg-slate-50/70 text-slate-800 border-slate-200/90 font-bold'
                                    : 'bg-white text-slate-900 border-slate-300 focus:border-[#0755E8] focus:ring-2 focus:ring-[#0755E8]/20 font-semibold'
                            }`}
                        />
                        <p className="text-xs text-slate-500 leading-relaxed">
                            Enter your 12-digit number and save. For your privacy, we store only a masked number and a secure one-way hash; no OTP verification is needed.
                        </p>
                        {isEditing && verification.aadhar?.number && (
                            <p className="text-xs text-slate-500 font-medium">Leave blank to keep the currently saved number.</p>
                        )}
                    </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex justify-end">
                    {isEditing ? (
                        <div className="grid grid-cols-2 sm:flex gap-2.5 w-full sm:w-auto">
                            <button
                                type="button"
                                onClick={() => {
                                    setCompanyFile(null);
                                    setAadhaarInput('');
                                    setLinkedinUrl(verification.linkedin || '');
                                    setIsEditing(false);
                                    if (companyInputRef.current) companyInputRef.current.value = '';
                                }}
                                className="px-4 sm:px-6 py-2.5 border border-slate-200/90 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer text-center whitespace-nowrap"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={handleSubmit}
                                disabled={uploading || !hasChanges}
                                className="inline-flex items-center justify-center gap-1.5 bg-[#0755E8] hover:bg-[#0645C7] text-white px-4 sm:px-6 py-2.5 rounded-xl font-semibold text-xs sm:text-sm shadow-sm transition-all disabled:opacity-60 active:scale-98 cursor-pointer whitespace-nowrap"
                            >
                                {uploading ? (
                                    <>Saving ({uploadProgress}%)...</>
                                ) : (
                                    <>
                                        <Save className="w-3.5 h-3.5 shrink-0" />
                                        <span>Save Verification</span>
                                    </>
                                )}
                            </button>
                        </div>
                    ) : (
                        <button
                            type="button"
                            onClick={() => setIsEditing(true)}
                            className="w-full sm:w-auto bg-[#0755E8] hover:bg-[#0645C7] text-white px-6 py-2.5 rounded-xl font-semibold text-xs sm:text-sm shadow-sm transition-all active:scale-98 cursor-pointer whitespace-nowrap"
                        >
                            Edit Verification Details
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
