import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Youtube, 
  Instagram, 
  Linkedin, 
  Mail, 
  ArrowRight, 
  Sparkles,
  Users,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Calendar,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import MockeefyLogo from './MockeefyLogo';
import { useAuth } from '../context/AuthContext';

interface FooterProps {
  minimal?: boolean;
  showSkeletons?: boolean;
  showAppBanner?: boolean;
  maxWidth?: string;
}

// ============================================================================
// Minimalist Vector Illustration for 1-on-1 Mock Interviews Banner
// ============================================================================
const BANNER_ILLUSTRATION = {
  src: '/media/illustrations/Friendly%20Headset%20Support%20Guide.png',
  alt: 'Friendly Interview Expert & 1-on-1 Mock Interview Guide',
};

// ============================================================================
// Pre-Footer Promo Banner (1-on-1 Mock Interviews Mentorship)
// ============================================================================
const PreFooterExpertsBanner = () => {
  const navigate = useNavigate();

  return (
    <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-300/90 bg-gradient-to-br from-white via-blue-50/25 to-indigo-50/35 p-4 sm:p-8 lg:p-10 mb-6 sm:mb-12 shadow-[0_12px_40px_-12px_rgba(7,85,232,0.1)]">
      {/* Subtle top hairline highlight */}
      <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#0755E8]/30 to-transparent pointer-events-none" />

      {/* Decorative subtle ambient glows */}
      <div className="absolute -top-16 -left-16 w-60 h-60 bg-blue-400/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-16 -right-16 w-60 h-60 bg-indigo-400/15 rounded-full blur-3xl pointer-events-none" />

      <style>{`
        @keyframes playfulFloat {
          0%, 100% {
            transform: translateY(0px) rotate(0deg);
          }
          33% {
            transform: translateY(-6px) rotate(-0.8deg);
          }
          66% {
            transform: translateY(4px) rotate(0.6deg);
          }
        }
        .animate-playful-float {
          animation: playfulFloat 5s ease-in-out infinite;
        }
      `}</style>

      {/* Split Hero Grid with Left Content & Right Floating Illustration */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-10 items-center">
        {/* Left: Headline, Tagline, Highlights & Direct Actions (7 cols) */}
        <div className="lg:col-span-7 space-y-3.5 sm:space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-blue-50 to-indigo-50/80 border border-blue-200/80 text-[#0755E8] text-[10px] sm:text-[10.5px] font-black uppercase tracking-wider shadow-2xs">
            <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#0755E8]" />
            <span>1-ON-1 MOCK INTERVIEWS</span>
          </div>

          {/* Clean Headline with Brand Gradient on 1-on-1 mock interviews */}
          <h2 className="text-[21px] sm:text-3xl lg:text-[34px] font-heading font-black text-slate-900 tracking-tight leading-[1.22]">
            Stand out among candidates with{" "}
            <span className="bg-gradient-to-r from-[#0755E8] via-[#0A47B8] to-[#032C82] bg-clip-text text-transparent">
              <span className="whitespace-nowrap">1-on-1</span> mock interviews
            </span>
          </h2>

          <p className="text-slate-600 text-xs sm:text-[13.5px] font-medium leading-relaxed max-w-lg">
            Practice live technical, system design, and behavioral rounds with verified interview experts from <strong className="text-slate-800 font-bold">Google</strong>, <strong className="text-slate-800 font-bold">Amazon</strong>, <strong className="text-slate-800 font-bold">Microsoft</strong>, and tier-1 tech startups. Receive actionable feedback and rubrics to land top offers.
          </p>

          {/* Value Feature Chips with Emerald Badges */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 pt-0.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl bg-white/95 backdrop-blur-sm border border-slate-300/80 shadow-2xs text-[11px] sm:text-xs font-bold text-slate-700">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>FAANG Interview Mentors</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl bg-white/95 backdrop-blur-sm border border-slate-300/80 shadow-2xs text-[11px] sm:text-xs font-bold text-slate-700">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>Real-Time Code & Architecture</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl bg-white/95 backdrop-blur-sm border border-slate-300/80 shadow-2xs text-[11px] sm:text-xs font-bold text-slate-700">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>Actionable Rubrics & Report</span>
            </span>
          </div>

          {/* Action Buttons: Find Mentors & Become a Mentor */}
          <div className="grid grid-cols-1 min-[420px]:grid-cols-2 sm:flex sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1">
            <Link
              to="/mentors"
              className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-4 sm:px-6 py-2.5 rounded-xl text-white text-xs sm:text-sm font-extrabold bg-gradient-to-r from-[#0755E8] via-[#0947c6] to-[#032C82] hover:from-[#0645c7] hover:to-[#022163] shadow-md shadow-blue-500/25 hover:shadow-lg hover:shadow-blue-500/35 transition-all active:scale-95 text-center cursor-pointer whitespace-nowrap"
            >
              <span>Find Interview Experts</span>
              <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            </Link>

            <Link
              to="/signup?role=expert"
              className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-4 sm:px-5 py-2.5 bg-white border border-slate-300 text-slate-800 hover:text-[#0755E8] hover:border-blue-400 text-xs sm:text-sm font-bold rounded-xl shadow-2xs hover:shadow-xs transition-all active:scale-95 text-center cursor-pointer whitespace-nowrap"
            >
              <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-500 shrink-0" />
              <span>Become an Expert</span>
            </Link>
          </div>

          {/* Social Proof with Colored Company Avatars */}
          <div className="flex items-center gap-2.5 pt-1">
            <div className="flex -space-x-1.5 overflow-hidden shrink-0">
              <span className="inline-flex items-center justify-center w-5.5 h-5.5 rounded-full bg-[#4285F4] text-white text-[9px] font-black ring-2 ring-white">
                G
              </span>
              <span className="inline-flex items-center justify-center w-5.5 h-5.5 rounded-full bg-[#0668E1] text-white text-[9px] font-black ring-2 ring-white">
                M
              </span>
              <span className="inline-flex items-center justify-center w-5.5 h-5.5 rounded-full bg-[#FF9900] text-slate-900 text-[9px] font-black ring-2 ring-white">
                A
              </span>
              <span className="inline-flex items-center justify-center w-5.5 h-5.5 rounded-full bg-[#00A4EF] text-white text-[8px] font-black ring-2 ring-white">
                MS
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-slate-500 font-medium leading-snug">
              Trusted by <strong className="text-slate-800 font-bold">10,000+ candidates</strong> across Google, Meta, Amazon & Microsoft
            </p>
          </div>
        </div>

        {/* Right: Illustration with 3 Floating Badge Cards */}
        <div className="lg:col-span-5 relative flex items-center justify-center pt-2 lg:pt-0">
          <div className="relative w-full max-w-[280px] sm:max-w-[340px] h-[250px] sm:h-auto sm:aspect-square flex items-center justify-center select-none mx-auto">
            {/* Concentric rings background */}
            <div className="absolute inset-0 m-auto w-[225px] h-[225px] sm:w-[310px] sm:h-[310px] rounded-full border border-blue-200/70 bg-gradient-to-b from-blue-50/60 via-white/80 to-transparent flex items-center justify-center">
              <div className="w-[160px] h-[160px] sm:w-[220px] sm:h-[220px] rounded-full border border-blue-200/50" />
            </div>

            {/* Floating Card 1: Top-Right Rating */}
            <div className="absolute top-0 right-0 sm:top-2 sm:right-2 bg-white/95 backdrop-blur-md rounded-xl sm:rounded-2xl px-2.5 py-1.5 sm:px-3.5 sm:py-2 border border-slate-300/80 shadow-[0_8px_24px_rgba(15,23,42,0.08)] flex items-center gap-1.5 sm:gap-2 z-20">
              <span className="text-amber-400 text-xs sm:text-sm">⭐</span>
              <div>
                <div className="text-[11px] sm:text-xs font-black text-slate-900 leading-tight">4.9/5 Rating</div>
                <div className="text-[9px] sm:text-[10px] text-slate-400 font-semibold leading-tight">2,400+ reviews</div>
              </div>
            </div>

            {/* Floating Pill 2: Top-Left Live Code Sandbox */}
            <div className="absolute top-2 left-0 sm:top-12 sm:left-0 bg-white/95 backdrop-blur-md rounded-full px-2.5 py-1 sm:px-3.5 sm:py-1.5 border border-slate-300/80 shadow-[0_8px_24px_rgba(15,23,42,0.08)] flex items-center gap-1.5 sm:gap-2 z-20">
              <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[10px] sm:text-[11px] font-bold text-slate-800 whitespace-nowrap">Live Code Sandbox</span>
            </div>

            {/* Floating Card 3: Bottom-Center (Mobile) / Bottom-Left (Desktop) Success Rate */}
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 sm:left-0 sm:translate-x-0 sm:bottom-4 bg-white/95 backdrop-blur-md rounded-xl sm:rounded-2xl px-3 py-1.5 sm:px-3.5 sm:py-2 border border-slate-300/80 shadow-[0_8px_24px_rgba(15,23,42,0.08)] flex items-center gap-1.5 sm:gap-2 z-20 whitespace-nowrap">
              <span className="text-sm sm:text-base">🎯</span>
              <div>
                <div className="text-[11px] sm:text-xs font-black text-slate-900 leading-tight">92% Success</div>
                <div className="text-[9px] sm:text-[10px] text-slate-400 font-semibold leading-tight">Offer within 60 days</div>
              </div>
            </div>

            {/* Center Floating Illustration */}
            <div
              onClick={() => navigate('/mentors')}
              className="relative z-10 animate-playful-float cursor-pointer transition-transform duration-300 hover:scale-105 mt-4 sm:mt-0"
              title="Click to Find Verified Interview Experts"
            >
              <img
                src={BANNER_ILLUSTRATION.src}
                alt={BANNER_ILLUSTRATION.alt}
                className="w-full h-auto max-h-[155px] sm:max-h-[220px] md:max-h-[235px] object-contain drop-shadow-md pointer-events-none"
                loading="lazy"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// Footer Links Data (Only Real Mockeefy Routes)
// ============================================================================
const platformLinks = [
  { name: 'About Mockeefy', href: '/' },
  { name: 'Find Interview Experts', href: '/mentors' },
  { name: 'Pricing & Plans', href: '/plans' },
  { name: 'My Sessions', href: '/my-sessions' },
  { name: 'Interview Tips', href: '/tips' },
];

const mentorLinks = [
  { name: 'Become an Interview Expert', href: '/signup?role=expert' },
  { name: 'Interview Expert Sign In', href: '/signin' },
  { name: 'Verify Credentials', href: '/certificates' },
  { name: 'Watch Mock Interviews', href: '/watch-mock' },
  { name: 'Help & Support', href: '/help' },
];

const legalLinks = [
  { name: 'Privacy Policy', href: '/privacy' },
  { name: 'Terms & Conditions', href: '/terms' },
  { name: 'Refund & Cancellation', href: '/refund-cancellation' },
  { name: 'Return Policy', href: '/return-policy' },
  { name: 'Shipping Policy', href: '/shipping-policy' },
];

// ============================================================================
// Skeleton Loading Footer
// ============================================================================
const SkeletonFooter = ({ minimal }: { minimal: boolean }) => (
  <footer className="w-full border-t border-slate-200/80 bg-white">
    <div className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 ${minimal ? 'py-4' : 'pt-8 pb-16 lg:pt-10 lg:pb-10'}`}>
      {!minimal && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-[1.1fr_0.75fr_0.9fr_0.9fr_1.65fr] gap-8 lg:gap-5 xl:gap-8 items-start mb-10">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="h-8.5 w-8.5 rounded-xl bg-slate-100 shimmer-shining border border-slate-200/50" />
              <div className="h-6 w-24 rounded-lg bg-slate-100 shimmer-shining border border-slate-200/50" />
            </div>
            <div className="h-3 w-32 bg-slate-100 rounded shimmer-shining" />
            <div className="flex gap-3 pt-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="w-6 h-6 rounded-full bg-slate-100 shimmer-shining" />
              ))}
            </div>
          </div>

          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="space-y-3">
              <div className="h-4 w-20 rounded bg-slate-100 shimmer-shining" />
              {Array.from({ length: 5 }).map((_, j) => (
                <div key={j} className="h-3 w-28 rounded bg-slate-100 shimmer-shining" />
              ))}
            </div>
          ))}

          <div className="h-36 rounded-2xl bg-slate-100 shimmer-shining md:col-span-2 lg:col-auto" />
        </div>
      )}

      <div className="border-t border-slate-100 pt-6">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="h-3.5 w-60 rounded bg-slate-100 shimmer-shining" />
          <div className="h-3.5 w-72 rounded bg-slate-100 shimmer-shining" />
        </div>
      </div>
    </div>
  </footer>
);

// ============================================================================
// Top MNCs & Chennai-Based Companies Data (Names only, no logos as requested)
// ============================================================================
const COMPANY_PAGES = [
  // Page 1: Google, Microsoft, Zoho, HCL
  [
    { name: 'Google', search: 'Google' },
    { name: 'Microsoft', search: 'Microsoft' },
    { name: 'Zoho', search: 'Zoho' },
    { name: 'HCL', search: 'HCL' },
  ],
  // Page 2: Amazon, Freshworks, Cognizant, TCS
  [
    { name: 'Amazon', search: 'Amazon' },
    { name: 'Freshworks', search: 'Freshworks' },
    { name: 'Cognizant', search: 'Cognizant' },
    { name: 'TCS', search: 'TCS' },
  ],
  // Page 3: PayPal, Meta, Infosys, Wipro
  [
    { name: 'PayPal', search: 'PayPal' },
    { name: 'Meta', search: 'Meta' },
    { name: 'Infosys', search: 'Infosys' },
    { name: 'Wipro', search: 'Wipro' },
  ],
];

// ============================================================================
// Top Mentors Company Slider with Automatic Horizontal Page-by-Page Scrolling
// ============================================================================
const TopMentorsCompanySlider = () => {
  const [currentPage, setCurrentPage] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused) return;

    const timer = setInterval(() => {
      setCurrentPage((prev) => (prev + 1) % COMPANY_PAGES.length);
    }, 3200);

    return () => clearInterval(timer);
  }, [isPaused]);

  return (
    <div
      className="w-full flex flex-col sm:flex-row items-center justify-between gap-3 text-xs"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="font-black text-slate-900 tracking-wider text-xs uppercase shrink-0 flex items-center gap-2">
        <div className="w-5 h-5 rounded-lg bg-blue-50 border border-blue-200/70 text-[#0755E8] flex items-center justify-center shadow-2xs">
          <TrendingUp className="w-3 h-3" />
        </div>
        <span>GET HIRED AT TOP MNCS:</span>
      </div>

      <div className="flex items-center gap-2 justify-center sm:justify-end flex-wrap sm:flex-nowrap w-full sm:w-auto">
        {/* Horizontal Page-to-Page Sliding Viewport */}
        <div className="relative overflow-hidden w-full max-w-[300px] sm:max-w-none sm:w-[350px] md:w-[420px] py-1">
          <div
            className="flex transition-transform duration-600 ease-in-out"
            style={{ transform: `translateX(-${currentPage * 100}%)` }}
          >
            {COMPANY_PAGES.map((page, pageIdx) => (
              <div
                key={pageIdx}
                className="w-full shrink-0 flex items-center justify-center sm:justify-end gap-1.5 sm:gap-2 px-0.5 flex-wrap sm:flex-nowrap"
              >
                {page.map((company) => (
                  <Link
                    key={company.name}
                    to={`/mentors?search=${encodeURIComponent(company.search)}`}
                    title={`Explore ${company.name} Interview Experts`}
                    className="inline-flex items-center px-2.5 py-1 sm:px-3.5 sm:py-1.5 bg-white hover:bg-gradient-to-r hover:from-[#0755E8] hover:to-[#0A47B8] border border-slate-300 hover:border-transparent rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-bold text-slate-700 hover:text-white shadow-2xs hover:shadow-xs hover:-translate-y-0.5 active:scale-95 transition-all duration-150 cursor-pointer shrink-0"
                  >
                    <span>{company.name}</span>
                  </Link>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Interactive Controls: Previous / Pagination Dots / Next */}
        <div className="flex items-center gap-1.5 pl-1 shrink-0">
          <button
            type="button"
            onClick={() => setCurrentPage((prev) => (prev - 1 + COMPANY_PAGES.length) % COMPANY_PAGES.length)}
            aria-label="Previous companies"
            title="Previous companies"
            className="w-6.5 h-6.5 rounded-lg flex items-center justify-center text-slate-500 hover:text-[#0755E8] hover:bg-blue-50 border border-slate-300 hover:border-blue-300 transition-all cursor-pointer shadow-2xs"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>

          <div className="flex items-center gap-1">
            {COMPANY_PAGES.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setCurrentPage(idx)}
                aria-label={`Go to page ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                  currentPage === idx
                    ? 'w-4 bg-gradient-to-r from-[#0755E8] to-[#0A47B8]'
                    : 'w-1.5 bg-slate-300 hover:bg-slate-400'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => setCurrentPage((prev) => (prev + 1) % COMPANY_PAGES.length)}
            aria-label="Next companies"
            title="Next companies"
            className="w-6.5 h-6.5 rounded-lg flex items-center justify-center text-slate-500 hover:text-[#0755E8] hover:bg-blue-50 border border-slate-300 hover:border-blue-300 transition-all cursor-pointer shadow-2xs"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// Main Footer Component (Naukri Alignment + Mockeefy Web Identity)
// ============================================================================
const Footer = ({ minimal = false, showSkeletons = false, showAppBanner = true, maxWidth = "max-w-7xl" }: FooterProps) => {
  const { user } = useAuth();

  if (user?.userType?.toLowerCase() === 'expert') {
    return null;
  }

  if (showSkeletons) {
    return <SkeletonFooter minimal={minimal} />;
  }

  return (
    <footer className="w-full border-t border-slate-300/80 bg-gradient-to-b from-white via-slate-50/30 to-slate-50/60 relative overflow-hidden">
      {/* Decorative subtle ambient backdrop glow */}
      <div className="absolute top-0 left-1/3 w-96 h-96 bg-blue-100/20 rounded-full blur-3xl pointer-events-none" />

      <div className={`relative z-10 ${maxWidth} mx-auto px-3.5 sm:px-6 lg:px-8 ${minimal ? 'py-4 pb-24 lg:pb-4' : 'pt-6 pb-28 lg:pt-10 lg:pb-10'}`}>
        
        {/* Pre-Footer Banner Card with Real Verified Scrolling Experts */}
        {!minimal && showAppBanner && <PreFooterExpertsBanner />}

        {/* Main Footer Links & Connect Section */}
        {!minimal && (
          <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_1.65fr_0.9fr_1.65fr] gap-y-6 lg:gap-5 xl:gap-8 items-start mb-7 sm:mb-10">
            {/* Column 1: Logo & Connect With Us */}
            <div className="flex flex-col items-center text-center lg:items-start lg:text-left space-y-3 sm:space-y-4">
              <Link to="/" className="inline-flex items-center gap-2.5 group">
                <MockeefyLogo className="h-8.5 w-8.5 sm:h-9 sm:w-9 rounded-xl shadow-2xs" variant="brand" />
                <span className="text-[20px] sm:text-[21px] font-logo font-black tracking-tight text-[#0755E8] group-hover:text-[#0645C7] transition-colors">
                  Mockeefy
                </span>
              </Link>

              <p className="text-xs text-slate-500 font-medium leading-relaxed max-w-xs lg:max-w-[240px]">
                Accelerate your tech career with verified interview coaching, real-time code execution, and personalized system design rubrics.
              </p>

              <div className="pt-0.5 flex flex-col items-center lg:items-start gap-2.5">
                <p className="text-[11px] sm:text-xs font-black uppercase tracking-wider text-slate-900">
                  CONNECT WITH US
                </p>
                <div className="flex items-center justify-center lg:justify-start gap-2.5 text-slate-500">
                  {/* YouTube */}
                  <a
                    href="https://www.youtube.com/@mockeefy"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="YouTube"
                    title="YouTube"
                    className="w-9 h-9 rounded-xl bg-white hover:bg-[#FF0000]/10 text-slate-600 hover:text-[#FF0000] hover:border-[#FF0000]/30 flex items-center justify-center transition-all hover:-translate-y-0.5 active:scale-95 border border-slate-300/80 shadow-2xs"
                  >
                    <Youtube className="w-4 h-4 stroke-[2]" />
                  </a>

                  {/* Instagram */}
                  <a
                    href="https://www.instagram.com/mockeefy"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Instagram"
                    title="Instagram"
                    className="w-9 h-9 rounded-xl bg-white hover:bg-[#E4405F]/10 text-slate-600 hover:text-[#E4405F] hover:border-[#E4405F]/30 flex items-center justify-center transition-all hover:-translate-y-0.5 active:scale-95 border border-slate-300/80 shadow-2xs"
                  >
                    <Instagram className="w-4 h-4 stroke-[2]" />
                  </a>

                  {/* LinkedIn */}
                  <a
                    href="https://www.linkedin.com/company/mockeefy"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="LinkedIn"
                    title="LinkedIn"
                    className="w-9 h-9 rounded-xl bg-white hover:bg-[#0A66C2]/10 text-slate-600 hover:text-[#0A66C2] hover:border-[#0A66C2]/30 flex items-center justify-center transition-all hover:-translate-y-0.5 active:scale-95 border border-slate-300/80 shadow-2xs"
                  >
                    <Linkedin className="w-4 h-4 stroke-[2]" />
                  </a>

                  {/* Email */}
                  <a
                    href="mailto:support@mockeefy.com"
                    aria-label="Email support@mockeefy.com"
                    title="Email Us"
                    className="w-9 h-9 rounded-xl bg-white hover:bg-blue-50 text-slate-600 hover:text-[#0755E8] hover:border-blue-300 flex items-center justify-center transition-all hover:-translate-y-0.5 active:scale-95 border border-slate-300/80 shadow-2xs"
                  >
                    <Mail className="w-4 h-4 stroke-[2]" />
                  </a>
                </div>
              </div>
            </div>

            {/* Columns 2 & 3 Combined Wrapper: Clean 2-Col Card on Mobile, Seamless Columns on Desktop */}
            <div className="bg-white/90 lg:bg-transparent border border-slate-200/80 lg:border-0 rounded-2xl lg:rounded-none p-3.5 sm:p-4 lg:p-0 shadow-2xs lg:shadow-none grid grid-cols-[0.82fr_1.18fr] lg:grid-cols-[0.75fr_0.9fr] gap-2.5 sm:gap-5 xl:gap-8">
              {/* Column 2: Platform Links */}
              <div className="min-w-0">
                <p className="text-[11px] sm:text-xs font-black uppercase tracking-wider text-slate-900 mb-2.5 sm:mb-3.5 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#0755E8] shadow-xs" />
                  <span>Platform</span>
                </p>
                <ul className="space-y-1.5 sm:space-y-2">
                  {platformLinks.map((link) => (
                    <li key={link.name}>
                      <Link
                        to={link.href}
                        className="text-[11.5px] sm:text-[13px] font-medium text-slate-600 hover:text-[#0755E8] hover:translate-x-1 transition-all inline-block py-0.5 leading-snug whitespace-nowrap"
                      >
                        {link.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Column 3: For Mentors */}
              <div className="min-w-0 border-l border-slate-100 pl-3 sm:pl-4 lg:border-l-0 lg:pl-0">
                <p className="text-[11px] sm:text-xs font-black uppercase tracking-wider text-slate-900 mb-2.5 sm:mb-3.5 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#0755E8] shadow-xs" />
                  <span>For Experts</span>
                </p>
                <ul className="space-y-1.5 sm:space-y-2">
                  {mentorLinks.map((link) => (
                    <li key={link.name}>
                      <Link
                        to={link.href}
                        className="text-[11.5px] sm:text-[13px] font-medium text-slate-600 hover:text-[#0755E8] hover:translate-x-1 transition-all inline-block py-0.5 leading-snug whitespace-nowrap"
                      >
                        {link.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Column 4: Legal & Policies */}
            <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
              <p className="text-[11px] sm:text-xs font-black uppercase tracking-wider text-slate-900 mb-2.5 sm:mb-3.5 flex items-center justify-center lg:justify-start gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#0755E8] shadow-xs" />
                <span>Legal & Trust</span>
              </p>
              <ul className="flex flex-wrap items-center justify-center lg:block gap-x-4 gap-y-1.5 lg:space-y-2">
                {legalLinks.map((link) => (
                  <li key={link.name}>
                    <Link
                      to={link.href}
                      className="text-[12px] sm:text-[13px] font-medium text-slate-600 hover:text-[#0755E8] lg:hover:translate-x-1 transition-all inline-block py-0.5 leading-snug whitespace-nowrap"
                    >
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 5: Right "Book a Mock Session" Action Card */}
            <div className="relative rounded-2xl sm:rounded-3xl border border-blue-200/90 bg-gradient-to-b from-blue-50/70 via-white to-white p-4 sm:p-6 shadow-[0_4px_24px_rgba(7,85,232,0.06)] overflow-hidden flex flex-col justify-between group/card hover:border-blue-300 transition-all duration-200">
              {/* Decorative ambient lighting */}
              <div className="absolute -top-10 -right-10 w-32 h-32 bg-gradient-to-br from-blue-300/35 via-indigo-200/25 to-transparent rounded-full blur-xl pointer-events-none" />

              <div className="relative z-10 space-y-2.5">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-100 to-indigo-100/80 text-[#0755E8] border border-blue-200/80 flex items-center justify-center shrink-0 shadow-2xs">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <h4 className="text-sm font-black text-slate-900 tracking-tight">Book a Mock Session</h4>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed font-medium pt-0.5">
                  Practice 1-on-1 with verified tech leaders and get real-time actionable feedback.
                </p>
                <div className="pt-1.5">
                  <Link
                    to="/mentors"
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#0755E8] via-[#0947c6] to-[#032C82] hover:from-[#0645c7] hover:to-[#022163] text-white rounded-xl text-xs font-extrabold shadow-md shadow-blue-500/25 hover:shadow-lg hover:shadow-blue-500/35 transition-all active:scale-[0.98] whitespace-nowrap"
                  >
                    <span>Find Interview Experts</span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0 transition-transform group-hover/card:translate-x-0.5" />
                  </Link>
                </div>
              </div>

              <div className="relative z-10 mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-[10.5px] sm:text-[11px] text-slate-500 font-semibold">
                <span className="whitespace-nowrap font-bold text-slate-600">Verified Interview Experts</span>
                <span className="text-emerald-600 font-black flex items-center gap-1.5 shrink-0 whitespace-nowrap">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                  <span>Live Now</span>
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Bottom Horizontal Bar: Top MNCs Strip */}
        <hr className="border-slate-200/90 my-5 sm:my-7" />

        <div className="py-1">
          <TopMentorsCompanySlider />
        </div>

        {/* Legal Disclaimer & Copyright */}
        <div className="pt-4 mt-4 sm:pt-6 sm:mt-6 border-t border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-3 text-[11px] sm:text-[11.5px] text-slate-400 text-center sm:text-left">
          <p>
            All trademarks are the property of their respective owners. <span className="mx-1">•</span> © {new Date().getFullYear()} Mockeefy Technologies Pvt. Ltd. All rights reserved.
          </p>
          <p className="font-semibold text-slate-500">
            Made with excellence for engineers worldwide
          </p>
        </div>

      </div>
    </footer>
  );
};

export default Footer;