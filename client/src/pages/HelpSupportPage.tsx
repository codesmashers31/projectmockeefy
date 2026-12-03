import { useState, useMemo, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation } from "react-router-dom";
import { useSkeleton } from "../context/SkeletonContext";
import {
  HelpCircle,
  Search,
  Users,
  Award,
  Calendar,
  Video,
  Send,
  CheckCircle2,
  ChevronDown,
  Mail,
  ArrowRight,
  X,
  MessageSquare,
  Sparkles,
  Ticket,
  Mic,
  Camera,
  RefreshCw,
  Lock,
  AlertCircle,
  ExternalLink,
  Check,
  Volume2,
  Monitor,
  ShieldCheck,
  Radio,
  Wallet,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import axios from "../lib/axios";
import { toast } from "sonner";

interface FAQ {
  id: string;
  category: "all" | "interviews" | "certificates" | "wallet" | "tech";
  question: string;
  answer: string;
  actionText?: string;
  actionUrl?: string;
}

const CANDIDATE_FAQS: FAQ[] = [
  {
    id: "faq-1",
    category: "interviews",
    question: "What if the interviewer didn't join or was late?",
    answer:
      "Please wait up to 10 minutes in the meeting. If your interviewer does not join within 10 minutes, the session is automatically marked as an Expert No-Show and your money is 100% refunded to your wallet immediately so you can book another expert.",
    actionText: "View My Sessions & Bookings →",
    actionUrl: "/my-sessions",
  },
  {
    id: "faq-2",
    category: "certificates",
    question: "Why didn't I get a certificate after my interview?",
    answer:
      "Mockeefy certificates are awarded for completing 3 mock interviews in the same category (for example, 3 in Full Stack or 3 in AI). One completed interview counts as 1 of 3 towards your official certificate. Once you finish all 3, your certificate is generated automatically!",
    actionText: "Check Certificate Progress →",
    actionUrl: "/certificates",
  },
  {
    id: "faq-3",
    category: "interviews",
    question: "What if I have a conflict or problem with the interviewer?",
    answer:
      "If the interviewer was unprofessional, ended the session early, or did not conduct a proper interview, please send us a quick message using the form below. We will review the session and issue a full refund or a free re-booking.",
  },
  {
    id: "faq-4",
    category: "wallet",
    question: "How do refunds and wallet balance work?",
    answer:
      "Whenever a session is cancelled or an expert misses an appointment, the full amount is added to your Mockeefy Wallet in seconds. You can use your wallet balance to book any interview expert anytime, or withdraw it to your bank account.",
    actionText: "View Wallet Balance →",
    actionUrl: "/wallet",
  },
  {
    id: "faq-5",
    category: "interviews",
    question: "How do I reschedule or cancel my interview?",
    answer:
      "Go to 'My Sessions', find your upcoming booking, and click 'Reschedule' or 'Cancel'. You can reschedule or cancel for free anytime up to 4 hours before your session start time.",
    actionText: "Manage Bookings →",
    actionUrl: "/my-sessions",
  },
  {
    id: "faq-6",
    category: "tech",
    question: "Camera or microphone not working in the meeting?",
    answer:
      "Click the lock/padlock icon on the left side of your browser's address bar and make sure Camera and Microphone permissions are set to 'Allow'. Also make sure Zoom, Teams, or other video apps are closed, then refresh the page.",
  },
  {
    id: "faq-7",
    category: "certificates",
    question: "How do I download my certificate or share it on LinkedIn?",
    answer:
      "Go to the Certificates page, click on your certificate, and click 'Download PDF' to save your official certificate, or copy your credential link to share on LinkedIn or with recruiters.",
    actionText: "Go to Certificates →",
    actionUrl: "/certificates",
  },
];

const EXPERT_FAQS: FAQ[] = [
  {
    id: "efaq-1",
    category: "interviews",
    question: "What if the candidate doesn't join or is late?",
    answer:
      "Please wait at least 10 minutes inside the live meeting room if a candidate is delayed. If the candidate does not show up, submit a ticket below with the Session ID so our team can verify attendance logs and process your session compensation.",
    actionText: "View Expert Sessions →",
    actionUrl: "/dashboard/sessions",
  },
  {
    id: "efaq-2",
    category: "wallet",
    question: "How do weekly Wednesday payouts and wallet balance work?",
    answer:
      "Earnings are credited to your mentor wallet once the session is completed and scorecard feedback is submitted. Withdrawal requests submitted before Wednesday 10:00 AM IST are audited and paid out in that week's payout batch.",
    actionText: "Manage Payouts & Bank →",
    actionUrl: "/dashboard/withdraw",
  },
  {
    id: "efaq-3",
    category: "certificates",
    question: "When should I submit the candidate feedback scorecard?",
    answer:
      "Submit competency ratings and written feedback within 2 hours (at most 24 hours) after concluding your mock interview. Submitting the scorecard notifies the candidate and unlocks your payout balance cleanly.",
    actionText: "Open Interview Reports →",
    actionUrl: "/dashboard/reports",
  },
  {
    id: "efaq-4",
    category: "interviews",
    question: "How do availability slots and the 11:30 PM cutoff work?",
    answer:
      "You can publish 30-min or 60-min recurring availability slots. Slots cannot start after 11:30 PM IST (or 11:00 PM for 60m sessions), and active recurring slots automatically roll forward daily. Please reschedule at least 6 hours in advance for emergencies.",
    actionText: "Manage Availability Slots →",
    actionUrl: "/dashboard/availability",
  },
  {
    id: "efaq-5",
    category: "tech",
    question: "Camera, microphone, or Google Meet link issues?",
    answer:
      "Check the lock/padlock icon next to the URL bar to ensure Camera and Mic permissions are Allowed, close competing video apps like Zoom/Teams, and confirm your valid Google Meet URL is saved on the session or default schedule.",
  },
  {
    id: "efaq-6",
    category: "certificates",
    question: "How do I update my skills, pricing, or verification profile?",
    answer:
      "Visit Profile & Credentials to update your bio, work history, seniority, or hourly pricing, and open Skills & Experience to manage your interview tracks. Verified updates reflect immediately on your public profile.",
    actionText: "Update Mentor Profile →",
    actionUrl: "/dashboard/profile",
  },
];

export default function HelpSupportPage() {
  const { user } = useAuth();
  const location = useLocation();
  const isExpert =
    user?.userType?.toLowerCase() === "expert" ||
    location.pathname.startsWith("/dashboard");

  const activeFaqList = isExpert ? EXPERT_FAQS : CANDIDATE_FAQS;

  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [openFaq, setOpenFaq] = useState<string | null>(() =>
    isExpert ? "efaq-1" : "faq-1"
  );

  // Simple Contact Form State
  const [topic, setTopic] = useState(() =>
    isExpert ? "Candidate No-Show or Session Issue" : "Interviewer Issue or No-Show"
  );
  const [sessionId, setSessionId] = useState("");
  const [message, setMessage] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [submittedTicketId, setSubmittedTicketId] = useState<string | null>(null);
  const [isSent, setIsSent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { showSkeletons: contextShowSkeletons } = useSkeleton();
  const [initialMountLoading, setInitialMountLoading] = useState(true);

  useEffect(() => {
    setOpenFaq(isExpert ? "efaq-1" : "faq-1");
    setTopic(isExpert ? "Candidate No-Show or Session Issue" : "Interviewer Issue or No-Show");
    setActiveCategory("all");
  }, [isExpert]);

  useEffect(() => {
    setInitialMountLoading(true);
    const timer = setTimeout(() => {
      setInitialMountLoading(false);
    }, 450);
    return () => clearTimeout(timer);
  }, [location.pathname]);

  // Filter FAQs based on search and category
  const filteredFaqs = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return activeFaqList.filter((item) => {
      const matchesCategory =
        activeCategory === "all" || item.category === activeCategory;
      if (!matchesCategory) return false;
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, activeCategory, activeFaqList]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) {
      toast.error("Please enter a short message describing your issue.");
      return;
    }

    const emailToSend = user?.email || guestEmail.trim();
    if (!emailToSend) {
      toast.error("Please provide your email address so our support team can reply to you.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await axios.post("/api/support/ticket", {
        topic,
        sessionId: sessionId.trim(),
        message: message.trim(),
        email: emailToSend,
        name: user?.name,
      });

      if (res.data?.success) {
        const ticketId = res.data?.data?.ticketId;
        setSubmittedTicketId(ticketId);
        setIsSent(true);
        toast.success(`Ticket #${ticketId || ""} sent to Admin Support!`);
        setMessage("");
        setSessionId("");
      } else {
        toast.error(res.data?.message || "Failed to submit support ticket.");
      }
    } catch (err: any) {
      console.error("Support ticket error:", err);
      toast.error(
        err.response?.data?.message || "Failed to connect to support server. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickTopic = (newTopic: string, targetFaqId?: string) => {
    setTopic(newTopic);
    if (targetFaqId) {
      setOpenFaq(targetFaqId);
    }
    const formElement = document.getElementById("contact-support-box");
    if (formElement) {
      formElement.scrollIntoView({ behavior: "smooth" });
    }
  };

  // Camera & Mic Tips / Diagnostic Modal States
  const [isCameraModalOpen, setIsCameraModalOpen] = useState(false);
  const [cameraTestState, setCameraTestState] = useState<"idle" | "testing" | "success" | "error">("idle");
  const [cameraErrorMessage, setCameraErrorMessage] = useState("");
  const [activeBrowserTab, setActiveBrowserTab] = useState<"chrome" | "edge" | "safari" | "firefox">("chrome");
  const activeStreamRef = useRef<MediaStream | null>(null);
  const videoPreviewRef = useRef<HTMLVideoElement | null>(null);

  const openCameraTipsModal = () => {
    setIsCameraModalOpen(true);
    setCameraTestState("idle");
    setCameraErrorMessage("");
  };

  const closeCameraTipsModal = () => {
    if (activeStreamRef.current) {
      activeStreamRef.current.getTracks().forEach((track) => track.stop());
      activeStreamRef.current = null;
    }
    setCameraTestState("idle");
    setIsCameraModalOpen(false);
  };

  const handleTestCameraAndMic = async () => {
    setCameraTestState("testing");
    setCameraErrorMessage("");
    if (activeStreamRef.current) {
      activeStreamRef.current.getTracks().forEach((track) => track.stop());
      activeStreamRef.current = null;
    }

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("MediaDevices API is not supported in this browser context.");
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 360 } },
        audio: true,
      });
      activeStreamRef.current = stream;
      setCameraTestState("success");
      setTimeout(() => {
        if (videoPreviewRef.current) {
          videoPreviewRef.current.srcObject = stream;
          videoPreviewRef.current.play().catch(() => {});
        }
      }, 100);
      toast.success("Camera & Microphone accessed successfully!");
    } catch (err: any) {
      console.warn("Camera/Mic test error:", err);
      setCameraTestState("error");
      const name = err.name || "DeviceError";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        setCameraErrorMessage("Permission Denied: Camera or microphone access was blocked by your browser. Follow the unlock instructions below.");
      } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
        setCameraErrorMessage("No Camera/Microphone Found: Make sure your webcam or headset is plugged in and recognized.");
      } else if (name === "NotReadableError" || name === "TrackStartError") {
        setCameraErrorMessage("Device in Use: Another app (Zoom, Teams, Meet) is using your webcam. Please close it and test again.");
      } else {
        setCameraErrorMessage(err.message || "Failed to access camera or microphone.");
      }
    }
  };

  useEffect(() => {
    if (!isCameraModalOpen) return;
    const origBody = document.body.style.overflow;
    const origHtml = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeCameraTipsModal();
    };
    window.addEventListener("keydown", handleEsc);

    return () => {
      document.body.style.overflow = origBody;
      document.documentElement.style.overflow = origHtml;
      window.removeEventListener("keydown", handleEsc);
      if (activeStreamRef.current) {
        activeStreamRef.current.getTracks().forEach((t) => t.stop());
        activeStreamRef.current = null;
      }
    };
  }, [isCameraModalOpen]);

  if (initialMountLoading || contextShowSkeletons) {
    return (
      <div className="w-full max-w-4xl mx-auto space-y-6 pb-12 font-sans text-left animate-in fade-in duration-150">
        {/* Header & Search Bar Skeleton */}
        <div className="bg-white rounded-3xl border border-slate-300/80 p-6 sm:p-8 space-y-4 shadow-xs">
          <div className="space-y-2">
            <div className="h-7 w-56 rounded-lg bg-slate-200 animate-pulse" />
            <div className="h-4 w-80 max-w-full rounded bg-slate-100 animate-pulse" />
          </div>
          <div className="h-11 w-full rounded-2xl bg-slate-50 border border-slate-200/80 animate-pulse" />
        </div>

        {/* 4 Quick Help Cards Grid Skeleton */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-white rounded-2xl border border-slate-300/80 p-5 space-y-3 shadow-xs">
              <div className="w-9 h-9 rounded-xl bg-slate-200 animate-pulse" />
              <div className="space-y-1.5">
                <div className="h-4 w-32 rounded bg-slate-200 animate-pulse" />
                <div className="h-3 w-40 rounded bg-slate-100 animate-pulse" />
              </div>
              <div className="pt-2 border-t border-slate-100">
                <div className="h-3.5 w-24 rounded bg-slate-200 animate-pulse" />
              </div>
            </div>
          ))}
        </div>

        {/* FAQ Accordion Skeleton Card */}
        <div className="bg-white rounded-3xl border border-slate-300/80 p-6 space-y-4 shadow-xs">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="h-5 w-48 rounded bg-slate-200 animate-pulse" />
            <div className="h-7 w-28 rounded-lg bg-slate-100 animate-pulse" />
          </div>
          <div className="divide-y divide-slate-100">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="py-4 flex items-center justify-between">
                <div className="h-4 w-3/4 rounded bg-slate-200 animate-pulse" />
                <div className="w-5 h-5 rounded-md bg-slate-100 animate-pulse" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const quickHelpCards = isExpert
    ? [
        {
          title: "Candidate didn't join or left early?",
          desc: "Wait 10 mins in the room, then report candidate no-show with your Session ID for attendance credit.",
          icon: <Users size={16} />,
          iconClass: "from-rose-50 to-pink-100/70 text-rose-600 border-rose-200/80",
          hoverBorder: "hover:border-rose-300",
          actionType: "button" as const,
          actionLabel: "Report no-show & get help",
          onClick: () => handleQuickTopic("Candidate No-Show or Session Issue", "efaq-1"),
        },
        {
          title: "Weekly Wednesday payouts & wallet",
          desc: "Withdrawal requests submitted before Wednesday 10:00 AM IST are verified and paid weekly.",
          icon: <Wallet size={16} />,
          iconClass: "from-blue-50 to-indigo-100/70 text-[#0755E8] border-blue-200/80",
          hoverBorder: "hover:border-blue-300",
          actionType: "link" as const,
          actionLabel: "Go to Payouts & Banking",
          to: "/dashboard/withdraw",
        },
        {
          title: "Need to manage or open slots?",
          desc: "Publish 30-min or 60-min recurring slots before the 11:30 PM cutoff to accept bookings.",
          icon: <Calendar size={16} />,
          iconClass: "from-emerald-50 to-teal-100/70 text-emerald-600 border-emerald-200/80",
          hoverBorder: "hover:border-emerald-300",
          actionType: "link" as const,
          actionLabel: "Manage Availability Slots",
          to: "/dashboard/availability",
        },
        {
          title: "Camera or mic not working?",
          desc: "Click the lock icon in your browser bar and verify Camera & Microphone permissions are Allowed.",
          icon: <Video size={16} />,
          iconClass: "from-purple-50 to-indigo-100/70 text-purple-600 border-purple-200/80",
          hoverBorder: "hover:border-purple-300",
          actionType: "button" as const,
          actionLabel: "See quick camera tips",
          onClick: openCameraTipsModal,
        },
      ]
    : [
        {
          title: "Interviewer didn't join or left early?",
          desc: "If an interviewer is 10 minutes late, you automatically receive a 100% wallet refund to re-book anytime.",
          icon: <Users size={16} />,
          iconClass: "from-rose-50 to-pink-100/70 text-rose-600 border-rose-200/80",
          hoverBorder: "hover:border-rose-300",
          actionType: "button" as const,
          actionLabel: "Report interviewer & get help",
          onClick: () => handleQuickTopic("Interviewer Issue or No-Show", "faq-1"),
        },
        {
          title: "Where is my certificate?",
          desc: "You receive an official certificate after completing 3 mock interviews in the same category.",
          icon: <Award size={16} />,
          iconClass: "from-blue-50 to-indigo-100/70 text-[#0755E8] border-blue-200/80",
          hoverBorder: "hover:border-blue-300",
          actionType: "link" as const,
          actionLabel: "Check certificate progress",
          to: "/certificates",
        },
        {
          title: "Need to reschedule or cancel?",
          desc: "Reschedule or cancel your session for free up to 4 hours before your start time.",
          icon: <Calendar size={16} />,
          iconClass: "from-emerald-50 to-teal-100/70 text-emerald-600 border-emerald-200/80",
          hoverBorder: "hover:border-emerald-300",
          actionType: "link" as const,
          actionLabel: "Go to My Bookings",
          to: "/my-sessions",
        },
        {
          title: "Camera or mic not working?",
          desc: "Click the lock icon in your address bar and make sure Camera & Mic permissions are set to 'Allow'.",
          icon: <Video size={16} />,
          iconClass: "from-purple-50 to-indigo-100/70 text-purple-600 border-purple-200/80",
          hoverBorder: "hover:border-purple-300",
          actionType: "button" as const,
          actionLabel: "See quick camera tips",
          onClick: openCameraTipsModal,
        },
      ];

  const popularChips = isExpert
    ? [
        { label: "Payouts", q: "payout" },
        { label: "Scorecards", q: "scorecard" },
        { label: "Availability", q: "slot" },
        { label: "Camera", q: "camera" },
      ]
    : [
        { label: "Refunds", q: "refund" },
        { label: "Certificate", q: "certificate" },
        { label: "Reschedule", q: "reschedule" },
        { label: "Camera", q: "camera" },
      ];

  const categoryTabs = isExpert
    ? [
        { id: "all", label: "All" },
        { id: "interviews", label: "Sessions" },
        { id: "wallet", label: "Payouts" },
        { id: "certificates", label: "Reports" },
        { id: "tech", label: "Camera/Mic" },
      ]
    : [
        { id: "all", label: "All" },
        { id: "interviews", label: "Interviews" },
        { id: "certificates", label: "Certificates" },
        { id: "wallet", label: "Refunds" },
        { id: "tech", label: "Camera/Mic" },
      ];

  const ticketTopics = isExpert
    ? [
        "Candidate No-Show or Session Issue",
        "Payout or Wallet Balance Question",
        "Availability or Scheduling Issue",
        "Scorecard or Profile Verification Help",
        "Audio or Video Problem",
        "Other Question",
      ]
    : [
        "Interviewer Issue or No-Show",
        "Certificate Did Not Come",
        "Wallet or Refund Issue",
        "Audio or Video Problem",
        "Other Question",
      ];

  return (
    <div className="w-full max-w-4xl mx-auto space-y-4 sm:space-y-5 pb-4 sm:pb-6 font-sans text-left">
      {/* ========================================================= */}
      {/* 1. FRIENDLY HEADER & SEARCH                               */}
      {/* ========================================================= */}
      <section className="relative overflow-hidden bg-gradient-to-br from-white via-[#F8FAFF] to-[#EAF2FF]/80 border border-blue-200/70 rounded-2xl p-3.5 sm:p-7 space-y-3.5 sm:space-y-4 shadow-[0_4px_20px_-6px_rgba(7,85,232,0.12)] animate-saved-card">
        <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#0755E8]/45 to-transparent pointer-events-none" />

        <div className="space-y-1.5 relative z-10">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-gradient-to-br from-[#0755E8] via-[#0947c6] to-[#032C82] text-white flex items-center justify-center shadow-md shadow-blue-500/25 shrink-0 ring-2 sm:ring-4 ring-blue-50">
              <HelpCircle className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="font-display text-[19px] sm:text-3xl font-bold text-slate-900 tracking-tight leading-tight">
                  How can we{" "}
                  <span className="bg-gradient-to-r from-[#0755E8] via-[#0A47B8] to-[#032C82] bg-clip-text text-transparent">
                    help you?
                  </span>
                </h1>
                {isExpert && (
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#EAF2FF] text-[#0755E8] border border-blue-200/80 whitespace-nowrap">
                    Mentor Desk
                  </span>
                )}
              </div>
              <p className="hidden sm:block text-sm text-slate-500 font-normal mt-0.5 leading-snug">
                {isExpert
                  ? "Quick answers & direct support for mentor sessions, payouts, and availability."
                  : "Quick answers & instant support for mock interviews, certificates, and refunds."}
              </p>
            </div>
          </div>
          <p className="sm:hidden text-[12px] text-slate-500 font-normal leading-relaxed">
            {isExpert
              ? "Quick answers & direct support for mentor sessions, payouts, and availability."
              : "Quick answers & instant support for mock interviews, certificates, and refunds."}
          </p>
        </div>

        {/* Search Input + Quick Topic Chips */}
        <div className="space-y-2.5 relative z-10 max-w-xl">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isExpert
                  ? "Search FAQs, payouts, slots..."
                  : "Search refunds, certificates, FAQs..."
              }
              className="w-full h-10 sm:h-11 pl-10 pr-9 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl sm:rounded-2xl text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#0755E8] focus:ring-4 focus:ring-[#0755E8]/10 shadow-2xs transition-all font-medium"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X size={15} />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[10.5px] font-bold text-slate-400 uppercase tracking-wider mr-0.5">
              Popular:
            </span>
            {popularChips.map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => setSearchQuery(chip.q)}
                className={`px-2.5 py-0.5 rounded-lg text-[11px] font-semibold transition-all cursor-pointer border active:scale-95 ${
                  searchQuery.toLowerCase() === chip.q
                    ? "bg-[#0755E8] text-white border-[#0755E8]"
                    : "bg-white/90 hover:bg-blue-50 text-slate-600 hover:text-[#0755E8] border-slate-200/90"
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* 2. FOUR EASY 1-CLICK RESOLUTION CARDS                     */}
      {/* ========================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
        {quickHelpCards.map((card) => (
          <div
            key={card.title}
            className={`relative overflow-hidden bg-white border border-slate-200/90 ${card.hoverBorder} rounded-2xl p-3.5 sm:p-5 space-y-2.5 sm:space-y-3 shadow-2xs hover:shadow-md transition-all duration-200 flex flex-col justify-between group`}
          >
            <div className="space-y-2">
              <div className="flex items-center gap-2.5 sm:block sm:space-y-2">
                <div className={`w-8.5 h-8.5 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br ${card.iconClass} border flex items-center justify-center shrink-0 shadow-2xs group-hover:scale-105 transition-transform`}>
                  {card.icon}
                </div>
                <h2 className="font-display text-[13.5px] sm:text-sm font-bold text-slate-900 tracking-tight leading-snug">
                  {card.title}
                </h2>
              </div>
              <p className="text-[12px] text-slate-500 leading-relaxed font-normal">
                {card.desc}
              </p>
            </div>
            {card.actionType === "link" ? (
              <Link
                to={card.to!}
                className="text-xs font-semibold text-[#0755E8] group-hover:text-[#032C82] inline-flex items-center gap-1.5 pt-1 transition-colors"
              >
                <span>{card.actionLabel}</span>
                <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
              </Link>
            ) : (
              <button
                type="button"
                onClick={card.onClick}
                className="text-xs font-semibold text-[#0755E8] group-hover:text-[#032C82] inline-flex items-center gap-1.5 pt-1 text-left cursor-pointer transition-colors"
              >
                <span>{card.actionLabel}</span>
                <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
              </button>
            )}
          </div>
        ))}
      </div>

      {/* ========================================================= */}
      {/* 3. SIMPLE, EXPANDABLE QUESTIONS                           */}
      {/* ========================================================= */}
      <section className="relative overflow-hidden bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-3.5 sm:p-7 space-y-4 sm:space-y-5 shadow-xs">
        <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#0755E8]/35 to-transparent pointer-events-none" />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
          <div className="flex items-start sm:items-center justify-between sm:justify-start gap-2 min-w-0">
            <h2 className="font-display text-[15px] sm:text-lg font-bold text-slate-900 tracking-tight leading-snug">
              Frequently Asked Questions
            </h2>
            <span className="text-[10.5px] font-semibold text-[#0755E8] bg-[#EAF2FF] border border-blue-200/70 px-2.5 py-0.5 rounded-full whitespace-nowrap shrink-0">
              {filteredFaqs.length} {filteredFaqs.length === 1 ? "Guide" : "Guides"}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {categoryTabs.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`px-2.5 sm:px-3 py-1.5 rounded-xl text-[11.5px] sm:text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 active:scale-95 ${
                  activeCategory === cat.id
                    ? "bg-[#0755E8] text-white shadow-xs"
                    : "bg-slate-100/80 text-slate-600 hover:bg-slate-200/80 border border-slate-200/70"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* FAQs list */}
        {filteredFaqs.length > 0 ? (
          <div className="space-y-2.5">
            {filteredFaqs.map((faq) => {
              const isOpen = openFaq === faq.id;
              return (
                <div
                  key={faq.id}
                  id={`${faq.id}-container`}
                  className={`border rounded-2xl transition-all duration-150 overflow-hidden ${
                    isOpen
                      ? "border-blue-200 bg-gradient-to-b from-blue-50/40 via-white to-white shadow-xs"
                      : "border-slate-200/90 hover:border-slate-300 bg-white"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : faq.id)}
                    className="w-full px-3.5 py-3 sm:px-5 sm:py-4 flex items-center justify-between gap-3 text-left cursor-pointer"
                  >
                    <span className={`font-display text-[13px] sm:text-sm font-bold leading-snug transition-colors ${
                      isOpen ? "text-[#0755E8]" : "text-slate-800"
                    }`}>
                      {faq.question}
                    </span>
                    <div className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 transition-all ${
                      isOpen ? "bg-blue-100/70 text-[#0755E8] rotate-180" : "bg-slate-100 text-slate-400"
                    }`}>
                      <ChevronDown size={15} />
                    </div>
                  </button>

                  {isOpen && (
                    <div className="px-3.5 pb-4 pt-2 sm:px-5 sm:pb-5 sm:pt-2 text-[12px] sm:text-[13px] text-slate-600 leading-relaxed border-t border-slate-100/90 space-y-2.5 animate-in fade-in duration-150 font-normal">
                      <p>{faq.answer}</p>
                      {faq.actionUrl && (
                        <div>
                          <Link
                            to={faq.actionUrl}
                            className="inline-flex items-center gap-1 font-semibold text-[#0755E8] hover:text-[#032C82] hover:underline"
                          >
                            <span>{faq.actionText}</span>
                          </Link>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-8 space-y-1.5 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
            <p className="font-display text-xs font-bold text-slate-700">No matching answers found</p>
            <p className="text-xs text-slate-400">
              Send us a message below and our support team will help you immediately!
            </p>
          </div>
        )}
      </section>

      {/* ========================================================= */}
      {/* 4. SIMPLE "SEND US A MESSAGE" BOX (DIRECT & EASY)         */}
      {/* ========================================================= */}
      <section
        id="contact-support-box"
        className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-3.5 sm:p-7 space-y-4 sm:space-y-5 shadow-xs relative overflow-hidden"
      >
        <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#0755E8]/35 to-transparent pointer-events-none" />
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-100/70 border border-blue-200/80 text-[#0755E8] flex items-center justify-center shrink-0 shadow-xs">
            <MessageSquare size={17} />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-[15px] sm:text-lg font-bold text-slate-900 tracking-tight leading-tight">
              Still need help? Send us a message
            </h2>
            <p className="text-[11.5px] sm:text-xs text-slate-500 font-normal mt-0.5 leading-snug">
              Tell us what happened and our team will reply within 2 hours.
            </p>
          </div>
        </div>

        {isSent ? (
          <div className="bg-gradient-to-b from-emerald-50/70 via-emerald-50/40 to-white border border-emerald-300 rounded-2xl p-6 text-center space-y-3.5 animate-in fade-in duration-200 shadow-xs">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center mx-auto shadow-md shadow-emerald-500/25">
              <CheckCircle2 size={28} />
            </div>
            <h3 className="font-display text-base font-bold text-emerald-950">
              Message Delivered to Admin!
            </h3>
            {submittedTicketId && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white border border-emerald-300 rounded-xl text-xs font-mono font-bold text-emerald-800 shadow-2xs">
                <Ticket size={14} className="text-emerald-600" />
                Ticket #{submittedTicketId}
              </div>
            )}
            <p className="text-xs text-emerald-800 max-w-md mx-auto leading-relaxed font-normal">
              Our support team has logged your ticket and is actively reviewing it. We will reach out to{" "}
              <strong>{user?.email || guestEmail || "your email"}</strong> shortly.
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={() => {
                  setIsSent(false);
                  setSubmittedTicketId(null);
                }}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-900 underline cursor-pointer"
              >
                Send another message
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSendMessage} className="space-y-3.5 sm:space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-3.5">
              <div className="space-y-1.5">
                <label className="text-[11.5px] font-semibold text-slate-700">What is your issue about?</label>
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full h-10 px-3 text-xs bg-slate-50/80 border border-slate-200 rounded-xl text-slate-800 font-medium focus:outline-none focus:border-[#0755E8] focus:bg-white focus:ring-4 focus:ring-[#0755E8]/10 transition-all"
                >
                  {ticketTopics.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11.5px] font-semibold text-slate-700">
                  Session ID <span className="text-slate-400 font-normal">(optional)</span>
                </label>
                <input
                  type="text"
                  placeholder="Paste session ID if applicable"
                  value={sessionId}
                  onChange={(e) => setSessionId(e.target.value)}
                  className="w-full h-10 px-3 text-xs bg-slate-50/80 border border-slate-200 rounded-xl text-slate-800 font-medium placeholder:text-slate-400 focus:outline-none focus:border-[#0755E8] focus:bg-white focus:ring-4 focus:ring-[#0755E8]/10 transition-all"
                />
              </div>
            </div>

            {!user && (
              <div className="space-y-1.5">
                <label className="text-[11.5px] font-semibold text-slate-700">Your Email Address *</label>
                <input
                  type="email"
                  required
                  placeholder="Enter your email to receive our reply"
                  value={guestEmail}
                  onChange={(e) => setGuestEmail(e.target.value)}
                  className="w-full h-10 px-3 text-xs bg-slate-50/80 border border-slate-200 rounded-xl text-slate-800 font-medium placeholder:text-slate-400 focus:outline-none focus:border-[#0755E8] focus:bg-white focus:ring-4 focus:ring-[#0755E8]/10 transition-all"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-[11.5px] font-semibold text-slate-700">How can we help? *</label>
              <textarea
                required
                rows={3}
                placeholder={
                  isExpert
                    ? "Briefly describe what happened (e.g. candidate no-show, payout question, or scheduling issue)..."
                    : "Briefly describe what happened (e.g. mentor did not join, or certificate request)..."
                }
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full p-3 text-xs bg-slate-50/80 border border-slate-200 rounded-xl text-slate-800 font-medium placeholder:text-slate-400 focus:outline-none focus:border-[#0755E8] focus:bg-white focus:ring-4 focus:ring-[#0755E8]/10 leading-relaxed transition-all"
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 pt-1">
              <p className="text-[11px] text-slate-500 font-normal truncate">
                Replying to: <span className="font-semibold text-slate-700">{user?.email || guestEmail || "your email"}</span>
              </p>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full sm:w-auto px-5 py-2.5 bg-gradient-to-r from-[#0755E8] via-[#0947c6] to-[#032C82] hover:from-[#0645c7] hover:to-[#022163] text-white rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-2 shadow-md shadow-blue-500/25 active:scale-98 disabled:opacity-50 whitespace-nowrap"
              >
                {isSubmitting ? (
                  <span>Sending message...</span>
                ) : (
                  <>
                    <Send size={13} />
                    <span>Send Message</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* ========================================================= */}
      {/* 5. QUICK DIRECT EMAIL CONTACT                             */}
      {/* ========================================================= */}
      <div className="bg-gradient-to-r from-white via-[#F8FAFF] to-[#EAF2FF]/80 border border-blue-200/70 rounded-2xl p-3.5 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 text-left shadow-2xs">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#EAF2FF] border border-blue-200/80 text-[#0755E8] flex items-center justify-center shrink-0 shadow-2xs">
            <Mail size={16} />
          </div>
          <div className="text-xs text-slate-600 font-medium leading-snug min-w-0">
            <span>Prefer direct email? Reach us at </span>
            <a
              href="mailto:support@mockeefy.com"
              className="font-bold text-[#0755E8] hover:text-[#032C82] hover:underline inline-block whitespace-nowrap"
            >
              support@mockeefy.com
            </a>
          </div>
        </div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white border border-slate-200/90 rounded-full text-[11px] font-bold text-slate-700 shadow-2xs self-start sm:self-center whitespace-nowrap shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
          <span>Response: &lt; 2 hrs</span>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 6. CAMERA & MICROPHONE QUICK DIAGNOSTIC & SETUP MODAL     */}
      {/* ========================================================= */}
      {isCameraModalOpen && typeof document !== "undefined" && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-5 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-150 overflow-y-auto overscroll-contain select-none"
          onClick={closeCameraTipsModal}
        >
          <div
            className="w-full max-w-xl bg-white rounded-3xl shadow-[0_25px_60px_-15px_rgba(15,23,42,0.3)] border border-slate-300 overflow-hidden flex flex-col my-auto max-h-[92vh] animate-in zoom-in-95 duration-200 relative select-text"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4.5 border-b border-slate-200 bg-gradient-to-r from-purple-50/70 via-white to-blue-50/50 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-purple-600 to-indigo-700 text-white flex items-center justify-center shadow-[0_4px_12px_rgba(147,51,234,0.28)] border border-purple-500/30 shrink-0">
                  <Video className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
                    <span>Camera &amp; Microphone Tips</span>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-purple-700 bg-purple-100/70 border border-purple-200 px-2 py-0.5 rounded-full">
                      Troubleshooter
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Test hardware access and fix browser permissions for mock interviews
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeCameraTipsModal}
                className="w-8 h-8 rounded-full hover:bg-slate-200/80 text-slate-400 hover:text-slate-700 flex items-center justify-center transition-all cursor-pointer hover:scale-105 active:scale-95 border border-transparent hover:border-slate-300"
                aria-label="Close camera tips modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-6 space-y-5 overflow-y-auto overscroll-contain [scrollbar-width:thin]">
              {/* 1. Interactive Device Test Card */}
              <div className="bg-gradient-to-br from-slate-50 via-white to-purple-50/30 border border-slate-200/90 rounded-2xl p-4.5 space-y-3.5 shadow-2xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div>
                    <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                      <Radio className="w-3.5 h-3.5 text-purple-600 animate-pulse" />
                      <span>Live Hardware Diagnostic</span>
                    </h4>
                    <p className="text-xs text-slate-500 font-medium mt-0.5">
                      Verify that your browser can stream video and audio before your session
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={cameraTestState === "success" ? closeCameraTipsModal : handleTestCameraAndMic}
                    disabled={cameraTestState === "testing"}
                    className="h-9 px-4 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 shadow-xs active:scale-95 transition-all cursor-pointer inline-flex items-center justify-center gap-2 shrink-0 disabled:opacity-60"
                  >
                    {cameraTestState === "testing" ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Requesting Access...</span>
                      </>
                    ) : cameraTestState === "success" ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Stop Camera Test</span>
                      </>
                    ) : (
                      <>
                        <Camera className="w-3.5 h-3.5" />
                        <span>Test Camera &amp; Mic Now</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Video Preview or Diagnostic Output */}
                {cameraTestState === "success" && (
                  <div className="space-y-2 pt-1 animate-in fade-in duration-200">
                    <div className="relative aspect-video max-h-48 w-full bg-slate-900 rounded-xl overflow-hidden shadow-inner border border-slate-800 flex items-center justify-center">
                      <video
                        ref={videoPreviewRef}
                        autoPlay
                        playsInline
                        muted
                        className="w-full h-full object-cover scale-x-[-1]"
                      />
                      <div className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-emerald-500/90 text-white text-[11px] font-bold flex items-center gap-1.5 backdrop-blur-xs shadow-xs">
                        <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                        <span>Camera Active</span>
                      </div>
                      <div className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-lg bg-black/60 text-white text-[11px] font-bold flex items-center gap-1.5 backdrop-blur-xs">
                        <Mic className="w-3 h-3 text-emerald-400" />
                        <span>Mic Connected</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-semibold text-emerald-800">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Success! Both your webcam and microphone are working and authorized.</span>
                    </div>
                  </div>
                )}

                {cameraTestState === "error" && (
                  <div className="p-3.5 bg-amber-50 border border-amber-200/90 rounded-xl space-y-1.5 text-xs text-amber-900 animate-in fade-in duration-150">
                    <div className="flex items-center gap-2 font-bold text-amber-800">
                      <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>Device Access Blocked</span>
                    </div>
                    <p className="font-medium text-amber-950 leading-relaxed">
                      {cameraErrorMessage}
                    </p>
                  </div>
                )}
              </div>

              {/* 2. Step-by-Step Browser Permissions Guide */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-[#0755E8]" />
                    <span>How to Allow Camera &amp; Mic in Your Browser</span>
                  </h4>
                </div>

                {/* Browser Select Tabs */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200/80">
                  {[
                    { id: "chrome", label: "Chrome / Brave" },
                    { id: "edge", label: "MS Edge" },
                    { id: "safari", label: "Safari" },
                    { id: "firefox", label: "Firefox" },
                  ].map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setActiveBrowserTab(b.id as any)}
                      className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer text-center ${
                        activeBrowserTab === b.id
                          ? "bg-white text-[#0755E8] shadow-xs border border-slate-200/60"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {b.label}
                    </button>
                  ))}
                </div>

                {/* Instructions Box per Browser */}
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2.5 text-xs text-slate-700">
                  {activeBrowserTab === "chrome" && (
                    <ol className="space-y-2 list-decimal list-inside font-medium leading-relaxed">
                      <li>
                        Look at the <strong className="text-slate-900">address bar</strong> at the top of your browser (next to <code className="bg-slate-200/70 px-1 rounded text-[11px]">localhost</code> or <code className="bg-slate-200/70 px-1 rounded text-[11px]">mockeefy.com</code>).
                      </li>
                      <li>
                        Click the <strong className="text-slate-900">Tune / Padlock icon</strong> (<Lock className="inline w-3 h-3 text-[#0755E8]" />) to open site settings.
                      </li>
                      <li>
                        Toggle <strong className="text-slate-900">Camera</strong> and <strong className="text-slate-900">Microphone</strong> switches to <strong className="text-emerald-700">Allow / On</strong>.
                      </li>
                      <li>
                        Click the <strong className="text-[#0755E8]">Reload Page</strong> button below to apply changes.
                      </li>
                    </ol>
                  )}

                  {activeBrowserTab === "edge" && (
                    <ol className="space-y-2 list-decimal list-inside font-medium leading-relaxed">
                      <li>
                        Click the <strong className="text-slate-900">Lock icon</strong> (<Lock className="inline w-3 h-3 text-[#0755E8]" />) immediately to the left of the URL address bar.
                      </li>
                      <li>
                        In the dropdown panel, find <strong className="text-slate-900">Permissions for this site</strong>.
                      </li>
                      <li>
                        Change both <strong className="text-slate-900">Camera</strong> and <strong className="text-slate-900">Microphone</strong> to <strong className="text-emerald-700">Allow</strong>.
                      </li>
                      <li>
                        Refresh this tab to activate your video stream.
                      </li>
                    </ol>
                  )}

                  {activeBrowserTab === "safari" && (
                    <ol className="space-y-2 list-decimal list-inside font-medium leading-relaxed">
                      <li>
                        In the top macOS menu bar, click <strong className="text-slate-900">Safari</strong> and select <strong className="text-slate-900">Settings for This Website...</strong>
                      </li>
                      <li>
                        Find <strong className="text-slate-900">Camera</strong> and <strong className="text-slate-900">Microphone</strong> and select <strong className="text-emerald-700">Allow</strong>.
                      </li>
                      <li>
                        If prompted with a permission popup on page refresh, click <strong className="text-slate-900">Allow</strong>.
                      </li>
                    </ol>
                  )}

                  {activeBrowserTab === "firefox" && (
                    <ol className="space-y-2 list-decimal list-inside font-medium leading-relaxed">
                      <li>
                        Click the <strong className="text-slate-900">permissions shield / camera icon</strong> next to the address bar.
                      </li>
                      <li>
                        Click the <strong className="text-rose-600">X</strong> icon next to &quot;Blocked Temporarily&quot; or &quot;Blocked&quot;.
                      </li>
                      <li>
                        Reload the page and select &quot;Remember this decision&quot; when the browser prompts you.
                      </li>
                    </ol>
                  )}
                </div>
              </div>

              {/* 3. Quick Checklist Box */}
              <div className="p-3.5 bg-blue-50/60 border border-blue-200/70 rounded-2xl space-y-1.5 text-xs text-slate-700">
                <p className="font-bold text-[#0755E8] flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Important System Checklist:</span>
                </p>
                <ul className="space-y-1 text-slate-600 font-medium pl-4 list-disc">
                  <li>Close Zoom, Microsoft Teams, Skype, or Discord so they do not hold an exclusive lock on your webcam.</li>
                  <li>In Windows Settings: go to <em>Privacy &amp; security &rarr; Camera</em> and ensure &quot;Let desktop apps access your camera&quot; is turned On.</li>
                </ul>
              </div>
            </div>

            {/* Modal Footer Actions */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => {
                    closeCameraTipsModal();
                    setActiveCategory("tech");
                    const techFaqId = isExpert ? "efaq-5" : "faq-6";
                    setOpenFaq(techFaqId);
                    setTimeout(() => {
                      const el = document.getElementById(`${techFaqId}-container`);
                      if (el) el.scrollIntoView({ behavior: "smooth" });
                    }, 150);
                  }}
                  className="text-xs font-bold text-[#0755E8] hover:text-[#032C82] underline cursor-pointer"
                >
                  View FAQ Guide
                </button>
                <span className="text-slate-300">•</span>
                <button
                  type="button"
                  onClick={() => {
                    closeCameraTipsModal();
                    handleQuickTopic("Technical Issue - Camera or Microphone", "faq-6");
                  }}
                  className="text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Message Support
                </button>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="h-9 px-3.5 rounded-xl border border-slate-300 hover:border-slate-400 bg-white text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs hover:bg-slate-50 transition-all cursor-pointer active:scale-95"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
                  <span>Reload Page</span>
                </button>
                <button
                  type="button"
                  onClick={closeCameraTipsModal}
                  className="h-9 px-4 rounded-xl bg-gradient-to-r from-[#0755E8] to-[#0A47B8] hover:from-[#0645C7] hover:to-[#083CA3] text-white text-xs font-bold shadow-xs active:scale-95 transition-all cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
