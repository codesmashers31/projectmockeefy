import Swal from 'sweetalert2';
import { useState, useEffect, useRef, useMemo } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSkeleton } from "../context/SkeletonContext";
import {
  Upload,
  Camera,
  Trash2,
  FileText,
  CheckCircle2,
  Star,
  Download,
  ExternalLink,
  Loader2,
  AlertCircle,
  FileCheck,
  User as UserIcon,
  X,
  ArrowRight,
  Clock,
  ChevronRight,
  ShieldCheck,
  Heart,
  Crop,
  Pencil,
  Mail,
  Check,
  BadgeCheck,
  Sparkles,
  Award,
} from "lucide-react";
import axios from "../lib/axios";
import { useAuth } from "../context/AuthContext";
import { useUserProfile } from "../hooks/useUserProfile";
import { toast } from "sonner";
import { getProfileImageUrl, compressImage, compressOriginalImage } from "../lib/imageUtils";
import { Link, Navigate } from "react-router-dom";
import { API_BASE_URL } from "../config";
import ImageCropperModal from "../components/ImageCropperModal";

interface ResumeItem {
  _id: string;
  title: string;
  template?: string;
  fileName?: string;
  fileSize?: string;
  fileUrl?: string;
  isDefault: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export default function UserProfile() {
  const { user, fetchProfile, updateUser } = useAuth();
  const { data: userProfile } = useUserProfile();
  const queryClient = useQueryClient();

  // If logged-in user is an expert, seamlessly redirect to expert dashboard profile
  if (user?.userType?.toLowerCase() === "expert") {
    return <Navigate to="/dashboard/profile" replace />;
  }

  const userId = user?.id || user?._id || user?.userId || userProfile?._id;
  const effectiveUserId = userId || (user as any)?.userId;

  // Image Upload & Cropper States
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isDeletingImage, setIsDeletingImage] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [cropperOpen, setCropperOpen] = useState(false);
  const [cropperImageSrc, setCropperImageSrc] = useState<string | null>(null);
  const [cropperFileName, setCropperFileName] = useState("profile_photo.jpg");
  const [selectedOriginalFile, setSelectedOriginalFile] = useState<File | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  // Edit Profile Modal States
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [editName, setEditName] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Resume Management States with React Query Cache for instant frame-0 navigation
  const {
    data: resumes = [],
    isLoading: isLoadingResumes,
    refetch: refetchResumes,
  } = useQuery<ResumeItem[]>({
    queryKey: ["candidateResumes", effectiveUserId],
    queryFn: async () => {
      if (!effectiveUserId && !localStorage.getItem("token")) return [];
      const res = await axios.get("/api/user/resumes", {
        headers: effectiveUserId ? { userid: String(effectiveUserId) } : {},
      });
      return res.data?.success && Array.isArray(res.data.data) ? res.data.data : [];
    },
    enabled: !!effectiveUserId || !!localStorage.getItem("token"),
    staleTime: 5 * 60 * 1000,
  });

  const [isUploadingResume, setIsUploadingResume] = useState(false);
  const [resumeTitle, setResumeTitle] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const resumeInputRef = useRef<HTMLInputElement>(null);

  // Fetch candidate sessions to calculate finished interviews and stats
  const { data: candidateSessions = [], isLoading: isLoadingSessions } = useQuery({
    queryKey: ["candidateProfileSessions", effectiveUserId],
    queryFn: async () => {
      if (!effectiveUserId) return [];
      const res = await axios.get(`/api/sessions/candidate/${effectiveUserId}`);
      return Array.isArray(res.data) ? res.data : [];
    },
    enabled: !!effectiveUserId,
    staleTime: 5 * 60 * 1000,
  });

  // Calculate Finished / Completed Interviews
  const completedSessions = useMemo(() => {
    return candidateSessions.filter((s: any) => {
      const st = (s.status || "").toLowerCase();
      if (st !== "completed") return false;
      if (st === "no-show" || st === "candidate_no_show" || st === "no_show" || st === "cancelled") return false;
      if (s.attendanceStatus === "absent" || s.attendanceStatus === "no-show") return false;
      return true;
    });
  }, [candidateSessions]);

  const completedCount = completedSessions.length;

  // Active default resume
  const defaultResume = useMemo(() => {
    return resumes.find((r) => r.isDefault) || resumes[0] || null;
  }, [resumes]);

  // Handle Profile Image Selection (Opens Cropper Modal)
  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !userId) return;

    if (file.size > 15 * 1024 * 1024) {
      toast.error("Image size must be less than 15MB");
      return;
    }

    setSelectedOriginalFile(file);
    const localUrl = URL.createObjectURL(file);
    setCropperImageSrc(localUrl);
    setCropperFileName(file.name);
    setCropperOpen(true);
    e.target.value = "";
  };

  const handleAdjustCurrentPhoto = () => {
    const rawSrc = user?.originalProfileImage || currentPhoto;
    if (!rawSrc) {
      imageInputRef.current?.click();
      return;
    }
    setSelectedOriginalFile(null); // Keep original photo already saved on server
    const resolved = getProfileImageUrl(rawSrc);
    setCropperImageSrc(resolved);
    setCropperFileName("profile_photo.jpg");
    setCropperOpen(true);
  };

  // Upload cropped image file from cropper modal
  const uploadCroppedPhoto = async (croppedFile: File) => {
    if (!userId) return;

    try {
      setIsUploadingImage(true);
      const localUrl = URL.createObjectURL(croppedFile);
      setImagePreview(localUrl);

      const compressedCrop = await compressImage(croppedFile, 600, 0.85);
      const formData = new FormData();
      formData.append("profileImage", compressedCrop);

      // If user uploaded a brand new file, include the high-resolution original file
      if (selectedOriginalFile) {
        const compressedOrig = await compressOriginalImage(selectedOriginalFile);
        formData.append("originalProfileImage", compressedOrig);
      } else if (user?.originalProfileImage) {
        formData.append("originalProfileImage", user.originalProfileImage);
      }

      const res = await axios.post("/api/user/profile/image", formData, {
        headers: {
          ...(userId ? { userid: String(userId) } : {}),
        },
      });

      if (res.data?.success) {
        toast.success("Profile photo updated successfully!");
        setSelectedOriginalFile(null);
        await fetchProfile();
      } else {
        toast.error(res.data?.message || "Failed to update profile image");
      }
    } catch (err: any) {
      console.error("Image upload error:", err);
      toast.error(err.response?.data?.message || "Error uploading image. Please try again.");
    } finally {
      setIsUploadingImage(false);
    }
  };

  // Handle Remove Profile Image
  const handleRemoveImage = async () => {
    if (!userId) return;
    try {
      setIsDeletingImage(true);
      const res = await axios.delete("/api/user/profile/image", {
        headers: { userid: userId },
      });
      if (res.data?.success) {
        setImagePreview(null);
        toast.success("Profile photo removed.");
        await fetchProfile();
      } else {
        toast.error(res.data?.message || "Failed to remove image");
      }
    } catch (err: any) {
      console.error("Failed to remove profile image:", err);
      toast.error("Error removing photo.");
    } finally {
      setIsDeletingImage(false);
    }
  };

  // Handle Escape key and prevent background scroll for Edit Profile modal
  useEffect(() => {
    if (!isEditProfileOpen) return;

    const originalBodyOverflow = document.body.style.overflow;
    const originalBodyOverscroll = document.body.style.overscrollBehavior;
    const originalHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.body.style.overscrollBehavior = "none";
    document.documentElement.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSavingProfile && !isUploadingImage) {
        setIsEditProfileOpen(false);
      }
    };

    const preventBackgroundScroll = (e: WheelEvent | TouchEvent) => {
      const modal = document.querySelector('[data-edit-profile-dialog="true"]');
      if (!modal) {
        if (e.cancelable) e.preventDefault();
        return;
      }

      if (e instanceof WheelEvent) {
        let scrollableEl: HTMLElement | null = null;
        let curr = e.target as HTMLElement | null;
        while (curr && curr !== modal) {
          const style = window.getComputedStyle(curr);
          if (
            (style.overflowY === "auto" || style.overflowY === "scroll") &&
            curr.scrollHeight > curr.clientHeight
          ) {
            scrollableEl = curr;
            break;
          }
          curr = curr.parentElement;
        }

        if (!scrollableEl) {
          if (e.cancelable) e.preventDefault();
          return;
        }

        const isScrollingDown = e.deltaY > 0;
        const isAtBottom = scrollableEl.scrollHeight - scrollableEl.scrollTop <= scrollableEl.clientHeight + 1;
        const isAtTop = scrollableEl.scrollTop <= 0;

        if ((isScrollingDown && isAtBottom) || (!isScrollingDown && isAtTop)) {
          if (e.cancelable) e.preventDefault();
        }
      } else if (e instanceof TouchEvent) {
        let scrollableEl: HTMLElement | null = null;
        let curr = e.target as HTMLElement | null;
        while (curr && curr !== modal) {
          const style = window.getComputedStyle(curr);
          if (
            (style.overflowY === "auto" || style.overflowY === "scroll") &&
            curr.scrollHeight > curr.clientHeight
          ) {
            scrollableEl = curr;
            break;
          }
          curr = curr.parentElement;
        }

        if (!scrollableEl) {
          if (e.cancelable) e.preventDefault();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("wheel", preventBackgroundScroll, { passive: false });
    window.addEventListener("touchmove", preventBackgroundScroll, { passive: false });

    return () => {
      document.body.style.overflow = originalBodyOverflow;
      document.body.style.overscrollBehavior = originalBodyOverscroll;
      document.documentElement.style.overflow = originalHtmlOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("wheel", preventBackgroundScroll);
      window.removeEventListener("touchmove", preventBackgroundScroll);
    };
  }, [isEditProfileOpen, isSavingProfile, isUploadingImage]);

  const openEditProfileModal = () => {
    setEditName(user?.name || "");
    setNameError(null);
    setIsEditProfileOpen(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = editName.trim();
    if (!trimmed) {
      setNameError("Please enter your name");
      return;
    }
    if (trimmed.length < 2) {
      setNameError("Name must be at least 2 characters");
      return;
    }

    try {
      setIsSavingProfile(true);
      setNameError(null);
      const res = await axios.put(
        "/api/user/profile/personal",
        { name: trimmed },
        { headers: userId ? { userid: String(userId) } : {} }
      );

      if (res.data?.success) {
        updateUser({ name: trimmed });
        await fetchProfile();
        toast.success("Profile updated successfully!");
        setIsEditProfileOpen(false);
      } else {
        toast.error(res.data?.message || "Failed to update profile");
      }
    } catch (err: any) {
      console.error("Failed to update profile:", err);
      toast.error(err.response?.data?.message || "Error updating profile. Please try again.");
    } finally {
      setIsSavingProfile(false);
    }
  };

  // Handle Drag & Drop for Resumes
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleSelectedResumeFile(file);
  };

  const handleResumeFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleSelectedResumeFile(file);
  };

  const handleSelectedResumeFile = (file: File) => {
    const validExtensions = [".pdf", ".doc", ".docx"];
    const ext = file.name.substring(file.name.lastIndexOf(".")).toLowerCase();
    if (!validExtensions.includes(ext)) {
      toast.error("Invalid file format. Please upload a PDF, DOC, or DOCX file.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error("File size exceeds 10MB limit.");
      return;
    }

    setSelectedFile(file);
    setUploadError(null);
    if (!resumeTitle) {
      setResumeTitle(file.name.replace(/\.[^/.]+$/, ""));
    }
  };

  // Upload Resume File
  const handleUploadResume = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploadError(null);

    if (!selectedFile) {
      const msg = "Please select a resume file to upload.";
      setUploadError(msg);
      toast.error(msg);
      return;
    }

    const effectiveUserId = userId || user?.id || user?._id || (user as any)?.userId;
    const token = localStorage.getItem("token");

    if (!effectiveUserId && !token) {
      const msg = "Please log in to upload your resume.";
      setUploadError(msg);
      toast.error(msg);
      return;
    }

    // Send debug attempt beacon
    fetch(`${API_BASE_URL}/api/debug-log`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event: "resume_upload_start",
        fileName: selectedFile.name,
        fileSize: selectedFile.size,
        hasUserId: !!effectiveUserId,
        hasToken: !!token,
      }),
    }).catch(() => {});

    try {
      setIsUploadingResume(true);
      const formData = new FormData();
      formData.append("resume", selectedFile);
      formData.append("title", resumeTitle.trim() || selectedFile.name.replace(/\.[^/.]+$/, ""));

      // Use native fetch to ensure browser constructs 100% compliant multipart boundary
      const requestHeaders: Record<string, string> = {};
      if (token) requestHeaders["Authorization"] = `Bearer ${token}`;
      if (effectiveUserId) requestHeaders["userid"] = String(effectiveUserId);

      const response = await fetch(`${API_BASE_URL}/api/user/resumes/upload`, {
        method: "POST",
        headers: requestHeaders,
        body: formData,
        credentials: "include",
      });

      const data = await response.json().catch(() => null);

      if (response.ok && data?.success) {
        toast.success("Resume uploaded successfully!");
        setSelectedFile(null);
        setResumeTitle("");
        setUploadError(null);
        if (resumeInputRef.current) resumeInputRef.current.value = "";
        await refetchResumes();
      } else {
        const msg = data?.message || `Upload failed with status ${response.status}.`;
        setUploadError(msg);
        toast.error(msg);

        fetch(`${API_BASE_URL}/api/debug-log`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            event: "resume_upload_rejected",
            status: response.status,
            message: msg,
            data,
          }),
        }).catch(() => {});
      }
    } catch (err: any) {
      console.error("Resume upload failed:", err);
      const msg = err.message || "Failed to upload resume file.";
      setUploadError(msg);
      toast.error(msg);

      fetch(`${API_BASE_URL}/api/debug-log`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event: "resume_upload_exception",
          error: err.message,
          stack: err.stack,
        }),
      }).catch(() => {});
    } finally {
      setIsUploadingResume(false);
    }
  };

  // Set Default Resume
  const handleSetDefault = async (resumeId: string) => {
    if (!effectiveUserId && !localStorage.getItem("token")) return;
    try {
      const res = await axios.patch(`/api/user/resumes/${resumeId}/default`, {}, {
        headers: effectiveUserId ? { userid: String(effectiveUserId) } : {},
      });
      if (res.data?.success) {
        toast.success("Default resume updated for mock interviews!");
        queryClient.setQueryData<ResumeItem[]>(["candidateResumes", effectiveUserId], (prev = []) =>
          prev.map((r) => ({
            ...r,
            isDefault: r._id === resumeId,
          }))
        );
      }
    } catch (err: any) {
      console.error("Failed to set default resume:", err);
      toast.error("Could not set default resume.");
    }
  };

  // Delete Resume
  const handleDeleteResume = async (resumeId: string) => {
    if (!effectiveUserId && !localStorage.getItem("token")) return;
    const confirmDelete = await Swal.fire({
      title: "Delete Resume?",
      text: "Are you sure you want to delete this resume?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#0755E8",
      cancelButtonColor: "#ef4444",
      confirmButtonText: "Yes, delete",
    });
    if (!confirmDelete.isConfirmed) return;

    try {
      const res = await axios.delete(`/api/user/resumes/${resumeId}`, {
        headers: effectiveUserId ? { userid: String(effectiveUserId) } : {},
      });
      if (res.data?.success) {
        toast.success("Resume deleted.");
        queryClient.setQueryData<ResumeItem[]>(["candidateResumes", effectiveUserId], (prev = []) =>
          prev.filter((r) => r._id !== resumeId)
        );
      }
    } catch (err: any) {
      console.error("Failed to delete resume:", err);
      toast.error("Could not delete resume.");
    }
  };

  // User display name, photo, and initials synchronized with userProfile
  const effectiveUser = userProfile || user;
  const displayName = effectiveUser?.name || user?.name || "Candidate Name";
  const initials = displayName
    .trim()
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const currentPhoto = imagePreview || (
    effectiveUser?.profileImage
      ? getProfileImageUrl(effectiveUser.profileImage)
      : (user?.profileImage ? getProfileImageUrl(user.profileImage) : null)
  );
  const hasPhoto = Boolean(
    currentPhoto &&
    !currentPhoto.includes("mockeefy.png") &&
    !currentPhoto.includes("default-avatar.png")
  );

  const location = useLocation();
  const { showSkeletons: contextShowSkeletons } = useSkeleton();
  const [initialMountLoading, setInitialMountLoading] = useState(true);

  useEffect(() => {
    setInitialMountLoading(true);
    const timer = setTimeout(() => {
      setInitialMountLoading(false);
    }, 700);
    return () => clearTimeout(timer);
  }, [location.pathname]);

  const isPageLoading = (contextShowSkeletons ?? false) || isLoadingSessions || isLoadingResumes || initialMountLoading;

  if (isPageLoading) {
    return (
      <div className="w-full space-y-6 sm:space-y-7 font-sans text-left animate-in fade-in duration-150 pb-16">
        {/* Header Skeleton */}
        <div className="bg-white rounded-2xl border border-slate-300 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.08),0_1px_3px_rgba(15,23,42,0.06)] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-slate-100 border border-slate-200/80 animate-pulse shrink-0" />
            <div className="space-y-1.5">
              <div className="h-6 w-44 rounded-lg bg-slate-200 animate-pulse" />
              <div className="h-3.5 w-64 rounded bg-slate-100 animate-pulse" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-7 w-32 rounded-full bg-slate-100 border border-slate-200 animate-pulse" />
            <div className="h-7 w-32 rounded-full bg-slate-100 border border-slate-200 animate-pulse" />
          </div>
        </div>

        {/* Profile Card Skeleton */}
        <div className="bg-white rounded-2xl border border-slate-300 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.08),0_1px_3px_rgba(15,23,42,0.06)] p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-18 h-18 rounded-[20px] bg-slate-200 animate-pulse shrink-0" />
              <div className="space-y-2">
                <div className="h-6 w-48 bg-slate-200 rounded-lg animate-pulse" />
                <div className="h-4 w-60 bg-slate-100 rounded animate-pulse" />
              </div>
            </div>
            <div className="h-10 w-28 rounded-xl bg-slate-200 animate-pulse" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-slate-100">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 rounded-xl bg-slate-50 border border-slate-200 animate-pulse" />
            ))}
          </div>
        </div>

        {/* Resumes Section Skeleton */}
        <div className="space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 animate-pulse shrink-0" />
            <div className="space-y-1">
              <div className="h-5 w-32 bg-slate-200 rounded animate-pulse" />
              <div className="h-3.5 w-64 bg-slate-100 rounded animate-pulse" />
            </div>
          </div>
          <div className="h-40 rounded-2xl bg-white border-2 border-dashed border-slate-200 animate-pulse" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2].map((i) => (
              <div key={i} className="h-36 rounded-2xl bg-white border border-slate-200 animate-pulse p-4" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-4 sm:space-y-6 font-sans text-left selection:bg-[#EAF2FF] selection:text-[#0755E8] animate-in fade-in duration-200 pb-4 sm:pb-6">

      {/* 1. Header Card */}
      <div className="relative overflow-hidden bg-gradient-to-br from-white via-[#F8FAFF] to-[#EAF2FF]/80 rounded-2xl border border-blue-200/70 shadow-[0_4px_20px_-6px_rgba(7,85,232,0.12)] p-3.5 sm:p-5.5 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 sm:gap-4 animate-saved-card">
        <div className="absolute top-0 inset-x-0 h-[2.5px] bg-gradient-to-r from-[#0755E8]/70 via-blue-400/60 to-indigo-500/60 pointer-events-none" />
        <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-gradient-to-br from-[#0755E8] to-[#032C82] text-white flex items-center justify-center shadow-[0_4px_12px_rgba(7,85,232,0.28)] shrink-0">
            <UserIcon className="w-4.5 h-4.5 sm:w-5 sm:h-5 text-white stroke-[2.2]" />
          </div>
          <div className="min-w-0">
            <h1 className="text-[16px] sm:text-2xl font-extrabold sm:font-black text-slate-900 tracking-tight leading-tight truncate">
              Profile &amp; Resumes
            </h1>
            <p className="text-[11.5px] sm:text-[13px] font-medium text-slate-500 mt-0.5 leading-snug">
              Candidate details, photo &amp; tailored resumes
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap pt-2.5 md:pt-0 border-t md:border-t-0 border-blue-100/80 shrink-0">
          <div className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/90 text-[11px] sm:text-xs font-bold shadow-2xs whitespace-nowrap">
            <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
            <span>
              {isLoadingSessions ? "..." : `${completedCount} ${completedCount === 1 ? "Interview" : "Interviews"}`}
            </span>
          </div>
          <span className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1 rounded-full bg-[#EAF2FF] text-[#0755E8] border border-[#93B8FF]/70 text-[11px] sm:text-xs font-bold shadow-2xs whitespace-nowrap">
            <ShieldCheck className="w-3.5 h-3.5 text-[#0755E8] shrink-0" />
            <span>Verified Candidate</span>
          </span>
        </div>
      </div>

      {/* 2. SECTION 1: CANDIDATE PROFILE IDENTITY & METRICS CARD */}
      <section className="relative overflow-hidden bg-gradient-to-br from-white via-[#FDFEFF] to-[#F5F8FF]/60 rounded-2xl border border-slate-200/90 shadow-[0_2px_12px_rgba(15,23,42,0.05)] p-4 sm:p-6 space-y-4 animate-saved-card [animation-delay:70ms]">
        <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#0755E8]/35 to-transparent pointer-events-none" />
        <div className="absolute top-0 right-0 w-80 h-80 bg-blue-400/[0.04] rounded-full blur-3xl pointer-events-none" />
        <div className="space-y-4">
          {/* Top row: Avatar + Info + Actions */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-4">
            
            {/* Avatar & User Details */}
            <div className="flex items-center gap-3.5 sm:gap-4 min-w-0 flex-1">
              <div className="relative group shrink-0">
                {/* 3 Blue Spark Rays (top-left) */}
                <svg
                  className="absolute -top-1.5 -left-1.5 w-4 h-4 pointer-events-none select-none z-10 text-[#0755E8]"
                  viewBox="0 0 16 16"
                  fill="none"
                >
                  <path
                    d="M2 7C2 7 2.8 7 3.8 6.5C4.8 6 5.5 5 5.5 5"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                  <path
                    d="M5 2C5 2 5.5 3 6.5 3.8C7.5 4.6 8.5 5 8.5 5"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                  <path
                    d="M1 2.5C1 2.5 2.5 3 3.5 4C4.5 5 5 6.5 5 6.5"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>

                {/* Double border wrapper */}
                <div className="p-0.5 rounded-[22px] border-2 border-[#D3E4FF] bg-white shadow-2xs">
                  <div
                    onClick={openEditProfileModal}
                    className="w-16 h-16 sm:w-18 sm:h-18 rounded-[18px] bg-white border border-slate-200 overflow-hidden shadow-xs flex items-center justify-center shrink-0 cursor-pointer hover:border-[#0755E8] transition-all group-hover:shadow-md"
                    title="Click to edit profile & photo"
                  >
                    {hasPhoto ? (
                      <img
                        src={currentPhoto!}
                        alt={displayName}
                        className="w-full h-full object-cover object-top rounded-[18px]"
                      />
                    ) : (
                      <div className="w-full h-full bg-[#EAF2FF] text-[#0755E8] font-black text-xl sm:text-2xl flex items-center justify-center select-none">
                        {initials}
                      </div>
                    )}

                    {isUploadingImage && (
                      <div className="absolute inset-0 bg-black/40 backdrop-blur-2xs flex items-center justify-center text-white rounded-[18px]">
                        <Loader2 className="w-6 h-6 animate-spin" />
                      </div>
                    )}

                    {/* Subtle hover overlay prompt */}
                    <div className="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white rounded-[18px]">
                      <Camera className="w-5 h-5 drop-shadow" />
                    </div>
                  </div>
                </div>

                {/* Camera Quick Badge */}
                <button
                  type="button"
                  onClick={openEditProfileModal}
                  disabled={isUploadingImage}
                  className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#0755E8] hover:bg-[#0645C7] text-white flex items-center justify-center shadow-xs border-2 border-white transition-all active:scale-90 cursor-pointer z-10"
                  title="Edit profile photo and name"
                >
                  <Camera className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="min-w-0 flex-1 leading-snug space-y-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h2 className="text-base sm:text-xl font-black text-slate-900 tracking-tight truncate max-w-full">
                    {displayName}
                  </h2>
                  <span title="Verified Candidate" className="inline-flex items-center shrink-0">
                    <BadgeCheck className="w-4.5 h-4.5 sm:w-5 sm:h-5 text-white fill-[#0755E8]" />
                  </span>
                </div>

                <div>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-[#0755E8] border border-blue-200/80 text-[10px] sm:text-[10.5px] font-black uppercase tracking-wider">
                    Candidate Profile
                  </span>
                </div>

                <div className="flex items-center gap-1.5 text-[11.5px] sm:text-xs text-slate-500 font-medium min-w-0 pt-0.5">
                  <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate min-w-0">{user?.email || "candidate@mockeefy.com"}</span>
                  <span className="hidden sm:inline text-slate-300 shrink-0">•</span>
                  <span className="hidden sm:inline text-slate-500 shrink-0">Visible to Interview Experts</span>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto pt-1 sm:pt-0">
              <button
                type="button"
                onClick={openEditProfileModal}
                className="w-full sm:w-auto h-9.5 sm:h-10 px-4 sm:px-5 bg-gradient-to-r from-[#0755E8] to-[#0A47B8] hover:from-[#0645C7] hover:to-[#083CA3] active:bg-[#053BA8] text-white rounded-xl text-xs font-bold transition-all shadow-[0_3px_12px_rgba(7,85,232,0.25)] hover:shadow-[0_4px_16px_rgba(7,85,232,0.32)] active:scale-98 cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap"
                title="Edit your display name and profile photo"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit Profile</span>
              </button>
            </div>
          </div>

          {/* Bottom 3-Card Metrics Ribbon */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 pt-3.5 sm:pt-4 border-t border-slate-100">
            {/* Stat 1: Interviews Finished */}
            <div className="p-3 sm:p-4 rounded-xl bg-[#F8FAFC] border border-slate-200/90 hover:border-slate-300 hover:bg-white shadow-2xs flex items-center gap-3 sm:gap-3.5 transition-all">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-200/80 shadow-2xs">
                <CheckCircle2 className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[13.5px] sm:text-sm font-black text-slate-900 leading-none truncate">
                  {isLoadingSessions ? "..." : `${completedCount} Mock ${completedCount === 1 ? "Interview" : "Interviews"}`}
                </div>
                <div className="text-[11px] text-slate-500 font-medium mt-1">Completed &amp; Evaluated</div>
              </div>
            </div>

            {/* Stat 2: Active Resume */}
            <div className="p-3 sm:p-4 rounded-xl bg-[#F8FAFC] border border-slate-200/90 hover:border-slate-300 hover:bg-white shadow-2xs flex items-center gap-3 sm:gap-3.5 transition-all">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-blue-50 text-[#0755E8] flex items-center justify-center shrink-0 border border-blue-200/80 shadow-2xs">
                <FileText className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[13.5px] sm:text-sm font-black text-slate-900 leading-none truncate">
                  {defaultResume ? (defaultResume.title || defaultResume.fileName || "Default Resume") : (resumes.length > 0 ? "1 Uploaded" : "No Resume Uploaded")}
                </div>
                <div className="text-[11px] text-slate-500 font-medium mt-1 truncate">
                  {defaultResume ? "Active for live sessions" : "Upload your resume below"}
                </div>
              </div>
            </div>

            {/* Stat 3: Candidate Verification */}
            <div className="p-3 sm:p-4 rounded-xl bg-[#F8FAFC] border border-slate-200/90 hover:border-slate-300 hover:bg-white shadow-2xs flex items-center gap-3 sm:gap-3.5 transition-all">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 border border-indigo-200/80 shadow-2xs">
                <ShieldCheck className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[13.5px] sm:text-sm font-black text-slate-900 leading-none">
                  100% Verified
                </div>
                <div className="text-[11px] text-slate-500 font-medium mt-1">
                  Certificate name verified
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

        {/* 3. SECTION 2: RESUMES & PORTFOLIO */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-[#0755E8] to-[#032C82] border border-[#0755E8]/30 flex items-center justify-center text-white shadow-[0_4px_12px_rgba(7,85,232,0.25)] shrink-0">
                <FileCheck className="w-4.5 h-4.5 sm:w-5 sm:h-5 text-white" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-base sm:text-xl font-black text-slate-900 tracking-tight leading-none">
                    Resumes
                  </h2>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-gradient-to-r from-blue-50 to-[#EAF2FF] text-[#0755E8] border border-[#93B8FF] text-[11px] font-extrabold shadow-2xs">
                    {resumes.length}
                  </span>
                </div>
                <p className="text-[11.5px] sm:text-xs text-slate-500 font-normal mt-0.5 leading-snug">
                  Upload role-specific resumes for live mock interviews.
                </p>
              </div>
            </div>
          </div>

          {/* Upload Dropzone Box & Staging Card */}
          <form
            onSubmit={handleUploadResume}
            className="relative"
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <input
              ref={resumeInputRef}
              type="file"
              accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="hidden"
              onChange={handleResumeFileSelect}
            />

            {!selectedFile ? (
              /* State 1: Fresh Clean Drag & Drop Zone */
              <div
                onClick={() => resumeInputRef.current?.click()}
                className={`w-full rounded-2xl border-2 transition-all p-5 sm:p-8 flex flex-col items-center justify-center text-center cursor-pointer group shadow-2xs ${
                  isDragging
                    ? "border-[#0755E8] bg-[#F0F5FF]/70 shadow-[0_4px_24px_-4px_rgba(7,85,232,0.18)]"
                    : "border-dashed border-slate-300 hover:border-[#0755E8] bg-white hover:bg-[#F0F5FF]/30"
                }`}
              >
                <div className="relative mb-2.5">
                  <div className="relative w-11 h-11 sm:w-13 sm:h-13 rounded-2xl bg-[#EAF2FF] border border-[#93B8FF]/60 flex items-center justify-center text-[#0755E8] shadow-2xs group-hover:scale-105 group-hover:bg-[#0755E8] group-hover:text-white transition-all duration-200">
                    <Upload className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.2]" />
                  </div>
                </div>

                <h3 className="text-[13.5px] sm:text-base font-black text-slate-900 group-hover:text-[#0755E8] transition-colors">
                  Drag &amp; drop resume, or <span className="underline decoration-[#0755E8]/40 decoration-2 underline-offset-4">browse files</span>
                </h3>
                <p className="text-[11.5px] sm:text-xs text-slate-500 font-normal mt-1 max-w-md leading-relaxed">
                  Share your latest tailored resume with technical and behavioral interviewers.
                </p>

                <div className="flex items-center gap-1.5 sm:gap-2 mt-3 flex-wrap justify-center">
                  <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200/80 text-[10px] font-black uppercase tracking-wider shadow-2xs">
                    PDF
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-blue-50 text-[#0755E8] border border-blue-200/80 text-[10px] font-black uppercase tracking-wider shadow-2xs">
                    DOC
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200/80 text-[10px] font-black uppercase tracking-wider shadow-2xs">
                    DOCX
                  </span>
                  <span className="text-[11px] text-slate-400 font-semibold">· Max 10MB</span>
                </div>
              </div>
            ) : (
              /* State 2: Selected File Staging Card */
              <div className="p-5 sm:p-6 bg-white rounded-2xl border border-slate-300 shadow-2xs space-y-5 animate-in fade-in duration-200">
                {/* Header Row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200/90 text-rose-600 flex items-center justify-center shrink-0 shadow-2xs">
                      <FileText className="w-6 h-6 stroke-[2.2]" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-black text-slate-900 truncate max-w-xs sm:max-w-md">
                          {selectedFile.name}
                        </span>
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[10.5px] font-bold text-slate-600">
                          {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                        </span>
                      </div>
                      <p className="text-[11px] text-emerald-600 font-bold inline-flex items-center gap-1.5 mt-0.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        <span>Ready to upload &amp; save to your profile</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => resumeInputRef.current?.click()}
                      className="px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all shadow-2xs cursor-pointer"
                    >
                      Change File
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedFile(null);
                        setResumeTitle("");
                        if (resumeInputRef.current) resumeInputRef.current.value = "";
                      }}
                      className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors cursor-pointer"
                      title="Discard file"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Target Role Input with Smart Suggestions */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                      Resume Label / Target Role
                    </label>
                    <span className="text-[11px] text-slate-400 font-medium">Helps interview experts identify your focus</span>
                  </div>
                  <input
                    type="text"
                    placeholder="e.g. Senior Frontend Engineer, Full Stack Resume"
                    value={resumeTitle}
                    onChange={(e) => setResumeTitle(e.target.value)}
                    className="w-full bg-white px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:border-[#0755E8] focus:ring-2 focus:ring-[#93B8FF]/20 font-bold text-slate-900 placeholder:font-normal placeholder:text-slate-400 transition-all shadow-2xs"
                  />

                  {/* Quick role suggestions */}
                  <div className="flex items-center gap-1.5 pt-1 flex-wrap text-xs">
                    <span className="text-[11px] text-slate-400 font-medium">Quick suggestions:</span>
                    {["Full Stack Developer", "Frontend Engineer", "Backend SDE", "DevOps Engineer", "Data Scientist"].map((role) => (
                      <button
                        key={role}
                        type="button"
                        onClick={() => setResumeTitle(role)}
                        className={`px-2.5 py-0.5 rounded-lg border text-[11px] font-semibold transition-all cursor-pointer ${
                          resumeTitle === role
                            ? "bg-[#0755E8] text-white border-[#0755E8]"
                            : "bg-white hover:bg-slate-50 text-slate-600 border-slate-200"
                        }`}
                      >
                        {role}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Upload Error Banner */}
                {uploadError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2 animate-in fade-in duration-150">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                    <span>{uploadError}</span>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFile(null);
                      setResumeTitle("");
                      if (resumeInputRef.current) resumeInputRef.current.value = "";
                    }}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-bold transition-all cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isUploadingResume}
                    className="px-6 py-2.5 bg-gradient-to-r from-[#0755E8] to-[#0A47B8] hover:from-[#0645C7] hover:to-[#083CA3] text-white rounded-xl text-xs font-bold transition-all shadow-[0_2px_8px_rgba(7,85,232,0.25)] hover:shadow-[0_4px_12px_rgba(7,85,232,0.32)] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 active:scale-95"
                  >
                    {isUploadingResume ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Uploading Resume...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4" />
                        <span>Upload &amp; Save Resume</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </form>

          {/* List of Uploaded Resumes */}
          <div className="space-y-4 pt-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-sm sm:text-base font-black text-slate-900 tracking-tight flex items-center gap-2">
                  <span>My Tailored Resumes</span>
                  <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#EAF2FF] text-[#0755E8] text-xs font-black">
                    {resumes.length}
                  </span>
                </h3>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  Interview experts automatically review your active default resume during live mock sessions.
                </p>
              </div>
            </div>

            {isLoadingResumes ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[1, 2].map((i) => (
                  <div key={i} className="h-36 rounded-2xl bg-slate-50 border border-slate-200/70 animate-pulse" />
                ))}
              </div>
            ) : resumes.length > 0 ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {resumes.map((resume) => {
                  const dateStr = resume.updatedAt
                    ? new Date(resume.updatedAt).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })
                    : "Recently";

                  const isPdf = Boolean(
                    (resume.fileName && resume.fileName.toLowerCase().endsWith(".pdf")) ||
                    (resume.fileUrl && resume.fileUrl.toLowerCase().includes(".pdf")) ||
                    (resume.title && resume.title.toLowerCase().endsWith(".pdf"))
                  );

                  return (
                    <div
                      key={resume._id}
                      className={`group relative rounded-2xl transition-all duration-200 p-4 sm:p-5 flex flex-col justify-between text-left hover:-translate-y-0.5 animate-saved-card ${
                        resume.isDefault
                          ? "bg-gradient-to-br from-[#F0F5FF]/70 via-white to-[#EAF2FF]/50 border-2 border-[#0755E8] shadow-[0_4px_16px_-4px_rgba(7,85,232,0.18)]"
                          : "bg-white hover:bg-slate-50/40 border border-slate-300 hover:border-slate-400 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.08),0_1px_3px_rgba(15,23,42,0.06)]"
                      }`}
                    >
                      {/* Top Row: File Icon + Title + Status Badge */}
                      <div>
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="flex items-start gap-3 min-w-0 flex-1">
                            {/* File Type Pill */}
                            <div className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl flex flex-col items-center justify-center shrink-0 border shadow-2xs ${
                              isPdf
                                ? "bg-rose-50 border-rose-200/90 text-rose-600"
                                : "bg-blue-50 border-blue-200/90 text-[#0755E8]"
                            }`}>
                              <FileText className="w-4.5 h-4.5 sm:w-5 sm:h-5 stroke-[2.2]" />
                              <span className="text-[8px] sm:text-[8.5px] font-black uppercase tracking-wider mt-0.5 leading-none">
                                {isPdf ? "PDF" : "DOC"}
                              </span>
                            </div>

                            <div className="min-w-0 flex-1 leading-tight">
                              <h4 className="text-[13.5px] sm:text-sm font-black text-slate-900 truncate">
                                {resume.title || "Untitled Resume"}
                              </h4>
                              <p className="text-[11px] sm:text-[11.5px] text-slate-500 font-medium truncate mt-0.5">
                                {resume.fileName || `${resume.title || "Resume"}.pdf`}
                              </p>
                            </div>
                          </div>

                          {resume.isDefault ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/90 text-[10px] font-black uppercase tracking-wider shrink-0 shadow-2xs whitespace-nowrap">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                              <span>Active</span>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleSetDefault(resume._id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 hover:bg-[#EAF2FF] text-slate-600 hover:text-[#0755E8] border border-slate-200 text-[10px] sm:text-[10.5px] font-bold transition-all shrink-0 cursor-pointer whitespace-nowrap"
                              title="Set as default for upcoming interviews"
                            >
                              <Star className="w-3 h-3 shrink-0" />
                              <span>Make Default</span>
                            </button>
                          )}
                        </div>

                        {/* File Details Chips (zero orphan separator bullets on wrap) */}
                        <div className="flex items-center gap-1.5 sm:gap-2 mt-3 text-[11px] font-medium flex-wrap">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-50 border border-slate-200/70 text-slate-600 whitespace-nowrap">
                            <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                            <span>{dateStr}</span>
                          </span>
                          {resume.fileSize && (
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200/80 text-slate-700 font-semibold whitespace-nowrap">
                              {resume.fileSize}
                            </span>
                          )}
                          {resume.template && (
                            <span className="px-2 py-0.5 rounded-md bg-[#EAF2FF] border border-blue-200/70 text-[#0755E8] font-bold whitespace-nowrap">
                              {resume.template} Template
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Action Bar */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-3 mt-3 border-t border-slate-100">
                        {/* Status Note or Make Default Link */}
                        <div className="min-w-0">
                          {resume.isDefault ? (
                            <span className="text-[11.5px] sm:text-xs font-bold text-emerald-700 inline-flex items-center gap-1.5 whitespace-nowrap">
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              <span>Active for Interview Experts</span>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleSetDefault(resume._id)}
                              className="text-[11.5px] sm:text-xs font-bold text-[#0755E8] hover:underline cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
                            >
                              <Star className="w-3.5 h-3.5 shrink-0" />
                              <span>Set as Primary Resume</span>
                            </button>
                          )}
                        </div>

                        {/* Preview, Download, Delete Buttons */}
                        <div className="flex items-center gap-1.5 w-full sm:w-auto">
                          {resume.fileUrl ? (
                            <>
                              <a
                                href={`${API_BASE_URL}/api/user/resumes/${resume._id}/file?mode=view`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex-1 sm:flex-initial h-8.5 px-3 rounded-xl bg-[#EAF2FF] hover:bg-[#0755E8] text-[#0755E8] hover:text-white border border-[#93B8FF]/80 text-xs font-bold transition-all shadow-2xs inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                                title="Preview Resume in New Tab"
                              >
                                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                                <span>Preview</span>
                              </a>
                              <a
                                href={`${API_BASE_URL}/api/user/resumes/${resume._id}/file?mode=download`}
                                download={resume.fileName || `${resume.title || "Resume"}.pdf`}
                                className="h-8.5 w-8.5 rounded-xl bg-white hover:bg-slate-100 text-slate-600 hover:text-[#0755E8] border border-slate-200 hover:border-slate-300 flex items-center justify-center transition-colors shadow-2xs cursor-pointer shrink-0"
                                title="Download Resume File"
                              >
                                <Download className="w-4 h-4" />
                              </a>
                            </>
                          ) : (
                            <Link
                              to="/resume-builder"
                              className="flex-1 sm:flex-initial h-8.5 px-3 rounded-xl bg-[#EAF2FF] hover:bg-[#0755E8] text-[#0755E8] hover:text-white border border-[#93B8FF]/80 text-xs font-bold transition-all shadow-2xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                              title="Edit in Resume Builder"
                            >
                              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                              <span>Edit in Builder</span>
                            </Link>
                          )}

                          <button
                            type="button"
                            onClick={() => handleDeleteResume(resume._id)}
                            className="h-8.5 w-8.5 rounded-xl bg-white text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 flex items-center justify-center transition-colors shadow-2xs cursor-pointer shrink-0"
                            title="Delete Resume"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

                {/* Pro-Tip Ribbon below the grid */}
                <div className="rounded-2xl p-3.5 sm:p-4.5 bg-gradient-to-r from-white via-[#F8FAFF] to-[#EAF2FF] border border-blue-200/70 shadow-[0_2px_10px_-2px_rgba(15,23,42,0.06)] flex items-start sm:items-center gap-3 text-left">
                  <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#EAF2FF] text-[#0755E8] flex items-center justify-center shrink-0 border border-[#93B8FF]/70 shadow-2xs">
                    <Sparkles className="w-4 h-4 text-[#0755E8]" />
                  </div>
                  <div className="flex-1 text-[11.5px] sm:text-[13px] text-slate-600 leading-relaxed min-w-0">
                    <strong className="text-slate-900 font-bold">Interview Preparation Tip:</strong> Your active default resume is automatically shared with interviewers during live mock sessions. Tailoring your resume to your target role helps experts provide more precise evaluation scores.
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border-2 border-dashed border-slate-300 p-8 text-center flex flex-col items-center">
                <div className="w-13 h-13 rounded-2xl bg-[#EAF2FF] border border-[#93B8FF]/60 flex items-center justify-center text-[#0755E8] mb-3 shadow-2xs">
                  <FileText className="w-6 h-6 stroke-[2.2]" />
                </div>
                <h4 className="text-sm font-black text-slate-900">No Resumes Uploaded Yet</h4>
                <p className="text-xs text-slate-500 max-w-sm mt-1 leading-relaxed">
                  Upload your target resume using the dropzone above.
                </p>
              </div>
            )}
          </div>
        </section>

      {/* Hidden file input for photo selection */}
      <input
        ref={imageInputRef}
        type="file"
        accept="image/png,image/jpeg,image/jpg,image/webp"
        className="hidden"
        onChange={handleImageFileChange}
      />

      {/* Edit Profile Modal */}
      {isEditProfileOpen && typeof document !== "undefined" && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[99999] flex items-end sm:items-center justify-center p-0 sm:p-5 bg-slate-950/65 backdrop-blur-sm animate-in fade-in duration-150 overflow-hidden overscroll-contain select-none"
          onClick={() => {
            if (!isSavingProfile && !isUploadingImage) setIsEditProfileOpen(false);
          }}
        >
          <div
            data-edit-profile-dialog="true"
            className="w-full max-w-lg bg-white rounded-t-3xl sm:rounded-3xl shadow-[0_-12px_40px_rgba(15,23,42,0.25)] sm:shadow-[0_25px_60px_-15px_rgba(3,44,130,0.22)] border-t sm:border border-slate-200/90 overflow-hidden flex flex-col sm:my-auto max-h-[93vh] sm:max-h-[90vh] animate-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200 relative select-text"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Mobile bottom-sheet drag indicator */}
            <div className="sm:hidden w-10 h-1 rounded-full bg-slate-200 mx-auto mt-2.5 shrink-0" />

            {/* Modal Header */}
            <div className="flex items-center justify-between gap-2.5 px-4 py-3 sm:px-6 sm:py-4 border-b border-slate-200 bg-gradient-to-r from-white via-[#F8FAFF] to-[#EFF6FF] shrink-0">
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-gradient-to-br from-[#0755E8] to-[#032C82] text-white flex items-center justify-center shadow-[0_4px_12px_rgba(7,85,232,0.28)] border border-[#0755E8]/30 shrink-0">
                  <Pencil className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-[15px] sm:text-lg font-extrabold text-slate-900 tracking-tight leading-tight truncate">
                    Edit Profile
                  </h3>
                  <p className="text-[11.5px] sm:text-xs text-slate-500 font-medium truncate">
                    Update display name and profile photo
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsEditProfileOpen(false)}
                disabled={isSavingProfile || isUploadingImage}
                className="w-8 h-8 rounded-xl bg-white hover:bg-slate-100 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-all cursor-pointer active:scale-95 border border-slate-200/90 shadow-2xs shrink-0"
                aria-label="Close edit profile modal"
              >
                <X className="w-4 h-4 stroke-[2.5]" />
              </button>
            </div>

            {/* Modal Form (scrollable body + fixed bottom action bar) */}
            <form onSubmit={handleSaveProfile} className="flex flex-col flex-1 min-h-0">
              <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-3.5 sm:px-6 sm:py-5 space-y-4 [scrollbar-width:thin] [-ms-overflow-style:none] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-slate-200 [&::-webkit-scrollbar-thumb]:rounded-full">
                {/* Profile Photo Control Section (Compact Side-by-Side) */}
                <div>
                  <label className="block text-[10.5px] sm:text-xs font-extrabold text-slate-500 uppercase tracking-wider mb-2">
                    Profile Photo
                  </label>
                  <div className="relative overflow-hidden bg-gradient-to-br from-[#F8FAFF] via-white to-[#F0F5FF]/70 border border-slate-200/90 rounded-2xl p-3.5 sm:p-4 flex items-center gap-3.5 sm:gap-4 shadow-2xs">
                    <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-[#0755E8]/30 to-transparent pointer-events-none" />

                    {/* Photo Preview Avatar */}
                    <div className="relative shrink-0">
                      <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-[#EAF2FF] via-[#DBEAFE] to-[#C7D9FE] border border-blue-200/90 overflow-hidden shadow-xs flex items-center justify-center">
                        {hasPhoto ? (
                          <img
                            src={currentPhoto!}
                            alt={user?.name || "Profile Photo"}
                            className="w-full h-full object-cover object-top rounded-2xl"
                          />
                        ) : (
                          <div className="w-full h-full text-[#0755E8] font-bold text-xl sm:text-2xl flex items-center justify-center select-none">
                            {initials}
                          </div>
                        )}

                        {isUploadingImage && (
                          <div className="absolute inset-0 bg-black/50 backdrop-blur-2xs flex items-center justify-center text-white rounded-2xl">
                            <Loader2 className="w-5 h-5 animate-spin" />
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Photo Action Buttons */}
                    <div className="flex-1 min-w-0 space-y-1.5 text-left">
                      <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={() => imageInputRef.current?.click()}
                          disabled={isUploadingImage || isSavingProfile}
                          className="h-8.5 sm:h-9 px-3 sm:px-4 bg-gradient-to-r from-[#0755E8] to-[#0A47B8] hover:from-[#0645C7] hover:to-[#083CA3] text-white rounded-xl text-[11.5px] sm:text-xs font-bold transition-all shadow-[0_2px_8px_rgba(7,85,232,0.25)] active:scale-95 cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-50 whitespace-nowrap"
                        >
                          {isUploadingImage ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Uploading...</span>
                            </>
                          ) : (
                            <>
                              <Camera className="w-3.5 h-3.5" />
                              <span>Change Photo</span>
                            </>
                          )}
                        </button>

                        {hasPhoto && (
                          <button
                            type="button"
                            onClick={handleAdjustCurrentPhoto}
                            disabled={isUploadingImage || isSavingProfile}
                            className="h-8.5 sm:h-9 px-2.5 sm:px-3.5 bg-white hover:bg-blue-50/80 text-slate-700 hover:text-[#0755E8] border border-slate-300 hover:border-blue-300 rounded-xl text-[11.5px] sm:text-xs font-bold transition-all active:scale-95 cursor-pointer inline-flex items-center gap-1.5 shadow-2xs whitespace-nowrap"
                            title="Adjust framing and re-crop"
                          >
                            <Crop className="w-3.5 h-3.5 text-[#0755E8]" />
                            <span>Crop</span>
                          </button>
                        )}

                        {hasPhoto && (
                          <button
                            type="button"
                            onClick={handleRemoveImage}
                            disabled={isDeletingImage || isUploadingImage || isSavingProfile}
                            className="h-8.5 sm:h-9 px-2.5 sm:px-3.5 bg-white hover:bg-rose-50/80 text-slate-600 hover:text-rose-600 border border-slate-300 hover:border-rose-300 rounded-xl text-[11.5px] sm:text-xs font-bold transition-all active:scale-95 cursor-pointer inline-flex items-center gap-1.5 shadow-2xs disabled:opacity-50 whitespace-nowrap"
                          >
                            {isDeletingImage ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="w-3.5 h-3.5" />
                            )}
                            <span>Remove</span>
                          </button>
                        )}
                      </div>

                      <p className="text-[11px] text-slate-500 font-medium leading-snug">
                        Square JPG, PNG or WEBP · Max 15MB
                      </p>
                    </div>
                  </div>
                </div>

                {/* Name & Account Details */}
                <div className="space-y-3.5 sm:space-y-4">
                  {/* Full Name */}
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <label htmlFor="edit-name-input" className="text-[10.5px] sm:text-xs font-extrabold text-slate-600 uppercase tracking-wider whitespace-nowrap shrink-0">
                        Full Name <span className="text-red-500">*</span>
                      </label>
                      <span className="text-[10.5px] sm:text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200/80 whitespace-nowrap truncate">
                        <span className="sm:hidden">Experts &amp; Certificates</span>
                        <span className="hidden sm:inline">Visible to experts &amp; certificates</span>
                      </span>
                    </div>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                        <UserIcon className="w-4 h-4" />
                      </div>
                      <input
                        id="edit-name-input"
                        type="text"
                        value={editName}
                        onChange={(e) => {
                          setEditName(e.target.value);
                          if (nameError) setNameError(null);
                        }}
                        placeholder="Enter your full name"
                        maxLength={70}
                        className={`w-full h-10 sm:h-11 pl-10 pr-4 rounded-xl border ${
                          nameError
                            ? "border-red-300 focus:border-red-500 focus:ring-red-100"
                            : "border-slate-300 bg-white hover:border-slate-400 focus:border-[#0755E8] focus:ring-2 focus:ring-[#0755E8]/20"
                        } text-slate-900 placeholder:text-slate-400 text-xs sm:text-sm font-semibold transition-all outline-none shadow-2xs`}
                        disabled={isSavingProfile}
                      />
                    </div>
                    {nameError ? (
                      <p className="text-xs text-red-600 font-medium mt-1.5 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{nameError}</span>
                      </p>
                    ) : (
                      <p className="text-[11px] sm:text-[11.5px] text-slate-500 mt-1.5 font-normal leading-snug">
                        Shown on mock interview evaluations and completion certificates.
                      </p>
                    )}
                  </div>

                  {/* Email Address (Read-only) */}
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <label className="text-[10.5px] sm:text-xs font-extrabold text-slate-600 uppercase tracking-wider whitespace-nowrap">
                        Email Address
                      </label>
                      <span className="inline-flex items-center gap-1 text-[10.5px] sm:text-[11px] font-bold text-emerald-700 bg-gradient-to-r from-emerald-50 to-teal-50 px-2.5 py-0.5 rounded-full border border-emerald-200 shadow-2xs whitespace-nowrap shrink-0">
                        <CheckCircle2 className="w-3 h-3 shrink-0" />
                        <span>Verified Account</span>
                      </span>
                    </div>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                        <Mail className="w-4 h-4" />
                      </div>
                      <input
                        type="email"
                        value={user?.email || ""}
                        disabled
                        className="w-full h-10 sm:h-11 pl-10 pr-4 rounded-xl border border-slate-200 bg-slate-100/70 text-slate-500 text-xs sm:text-sm font-medium cursor-not-allowed select-none shadow-inner truncate"
                      />
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                      Linked to your login account. Contact support to change.
                    </p>
                  </div>
                </div>
              </div>

              {/* Sticky Modal Actions Footer */}
              <div className="px-4 py-3 sm:px-6 sm:py-3.5 bg-white border-t border-slate-200 flex items-center justify-end gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsEditProfileOpen(false)}
                  disabled={isSavingProfile}
                  className="px-4 sm:px-4.5 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold transition-all cursor-pointer shadow-2xs active:scale-95 disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingProfile || isUploadingImage}
                  className="flex-1 sm:flex-initial px-5 sm:px-5.5 py-2.5 rounded-xl bg-gradient-to-r from-[#0755E8] to-[#0A47B8] hover:from-[#0645C7] hover:to-[#083CA3] text-white text-xs font-bold shadow-[0_3px_12px_rgba(7,85,232,0.3)] hover:shadow-[0_4px_16px_rgba(7,85,232,0.38)] active:scale-98 transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  {isSavingProfile ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                      <span>Save Changes</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Image Cropper Modal */}
      <ImageCropperModal
        isOpen={cropperOpen}
        imageSrc={cropperImageSrc}
        fileName={cropperFileName}
        title="Adjust & Crop Profile Photo"
        onClose={() => setCropperOpen(false)}
        onCropComplete={(croppedFile) => {
          uploadCroppedPhoto(croppedFile);
        }}
      />
    </div>
  );
}
