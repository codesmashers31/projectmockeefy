import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Crown, Zap, Sparkles, Award, Briefcase, UserCheck, ShieldCheck, ArrowRight, Loader2 } from "lucide-react";
import Swal from "sweetalert2";
import Navigation from "../components/Navigation";
import Footer from "../components/Footer";
import { Button } from "../components/ui/button";
import { useAuth } from "../context/AuthContext";
import axios from "../lib/axios";

declare global {
  interface Window {
    Razorpay: any;
  }
}

interface Plan {
  id: "free" | "pro-219" | "ultimate-419";
  name: string;
  tagline: string;
  price: string;
  priceNumber: number;
  period: string;
  badge?: string;
  creditChip: string;
  icon: any;
  description: string;
  freeInterviews: number;
  features: string[];
  highlighted: boolean;
}

const PLANS: Plan[] = [
  {
    id: "free",
    name: "Free",
    tagline: "Starter",
    price: "₹0",
    priceNumber: 0,
    period: "forever",
    creditChip: "Starter Access",
    icon: Zap,
    description: "Explore the platform & prepare with community guides.",
    freeInterviews: 0,
    features: [
      "Full platform & mock test access",
      "Browse verified industry experts",
      "Basic interview prep materials",
      "Standard performance evaluation",
      "Community & email support",
    ],
    highlighted: false,
  },
  {
    id: "pro-219",
    name: "Pro",
    tagline: "Popular",
    price: "₹1",
    priceNumber: 1,
    period: "/ month",
    creditChip: "3 Mock Credits",
    icon: Crown,
    description: "Ideal for candidates targeting immediate mock practice.",
    freeInterviews: 3,
    features: [
      "3 Free interview bookings",
      "1 Certificate free",
      "Job referral assistance",
      "Detailed mentor scorecards",
      "Priority expert matching",
      "Priority email support",
    ],
    highlighted: false,
  },
  {
    id: "ultimate-419",
    name: "Ultimate Career",
    tagline: "Best Value",
    price: "₹2",
    priceNumber: 2,
    period: "/ month",
    badge: "All-in-One",
    creditChip: "6 Mock Credits",
    icon: Sparkles,
    description: "Complete preparation with HR connect & placement support.",
    freeInterviews: 6,
    features: [
      "6 Free mock interviews",
      "2 Certificates free",
      "Job referral guaranteed access",
      "HR real connect (30 min)",
      "Dedicated job support",
      "Full analytics & scorecards",
      "24/7 Priority support",
    ],
    highlighted: true,
  },
];

export default function SubscriptionPlans() {
  const navigate = useNavigate();
  const { user, fetchProfile } = useAuth();
  const [processingPlanId, setProcessingPlanId] = useState<string | null>(null);

  // Determine current active plan
  const currentPlanId: "free" | "pro-219" | "ultimate-419" = !user
    ? "free"
    : user.isPremium
    ? user.premiumPlan === "ultimate-419"
      ? "ultimate-419"
      : "pro-219"
    : "free";

  const loadRazorpayScript = () => {
    return new Promise<boolean>((resolve) => {
      if (window.Razorpay) return resolve(true);
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handleSubscribe = async (plan: Plan) => {
    // If clicking Free plan
    if (plan.id === "free") {
      navigate("/browse-experts");
      return;
    }

    // Require authentication
    if (!user) {
      Swal.fire({
        title: "Sign in required",
        text: "Please sign in or create an account to activate your subscription.",
        icon: "info",
        showCancelButton: true,
        confirmButtonColor: "#0755E8",
        confirmButtonText: "Sign in now",
      }).then((res) => {
        if (res.isConfirmed) {
          navigate("/signin?redirect=/plans");
        }
      });
      return;
    }

    // If clicking current plan
    if (plan.id === currentPlanId) {
      navigate("/browse-experts");
      return;
    }

    setProcessingPlanId(plan.id);

    try {
      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded) {
        throw new Error("Razorpay checkout failed to load. Please check your internet connection.");
      }

      // 1. Create order on backend
      const orderRes = await axios.post("/api/payment/create-order", {
        amount: plan.priceNumber,
        currency: "INR",
        receipt: `sub_${plan.id}_${Date.now()}`,
      });

      const { order } = orderRes.data;
      const razorpayKey = import.meta.env.VITE_RAZORPAY_KEY_ID || "rzp_live_SqNEn1MzouLlsg";

      // 2. Open Razorpay Checkout Modal
      const options = {
        key: razorpayKey,
        amount: order.amount,
        currency: order.currency,
        name: "Mockeefy",
        description: `${plan.name} Subscription (₹${plan.priceNumber})`,
        order_id: order.id,
        prefill: {
          name: user.name || "",
          email: user.email || "",
          contact: user.phone || user.personalInfo?.phone || "",
        },
        theme: {
          color: "#0755E8",
        },
        handler: async (response: any) => {
          try {
            setProcessingPlanId(plan.id);

            // 3. Verify Payment on Backend
            const verifyRes = await axios.post("/api/payment/verify-payment", {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              paymentType: "subscription",
              planId: plan.id,
              freeInterviews: plan.freeInterviews,
              price: plan.priceNumber,
              user: user,
            });

            if (verifyRes.data.success) {
              // 4. Refresh auth state so Navbar and Page update immediately
              if (fetchProfile) {
                await fetchProfile();
              }

              Swal.fire({
                title: `Welcome to ${plan.name}! 🎉`,
                html: `
                  <div style="text-align: left; font-size: 14px; line-height: 1.6; color: #334155;">
                    <p style="margin-bottom: 8px;">Your <strong>${plan.name}</strong> is now officially active!</p>
                    <p style="color: #059669; font-weight: 700;">✓ ${plan.freeInterviews} Free mock interview credits added to your account</p>
                    <p style="color: #059669; font-weight: 500;">✓ Verified certification access granted</p>
                    <p style="color: #059669; font-weight: 500;">✓ Job referral pipeline enabled</p>
                    ${plan.id === "ultimate-419" ? '<p style="color: #059669; font-weight: 500;">✓ 30-min HR real connect & job support unlocked</p>' : ''}
                  </div>
                `,
                icon: "success",
                confirmButtonColor: "#0755E8",
                confirmButtonText: "Explore Experts & Book Now",
              }).then(() => {
                navigate("/browse-experts");
              });
            } else {
              throw new Error("Payment verification failed on the server.");
            }
          } catch (verifyError: any) {
            console.error("Payment Verification Error:", verifyError);
            Swal.fire({
              title: "Payment Error",
              text: verifyError.response?.data?.message || verifyError.message || "Could not verify payment.",
              icon: "error",
            });
          } finally {
            setProcessingPlanId(null);
          }
        },
        modal: {
          ondismiss: () => {
            setProcessingPlanId(null);
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", (resp: any) => {
        setProcessingPlanId(null);
        Swal.fire({
          title: "Payment Failed",
          text: resp.error?.description || "Payment could not be completed.",
          icon: "error",
        });
      });
      rzp.open();
    } catch (err: any) {
      console.error("Razorpay Checkout Error:", err);
      setProcessingPlanId(null);
      Swal.fire({
        title: "Checkout Error",
        text: err.response?.data?.message || err.message || "Failed to start checkout.",
        icon: "error",
      });
    }
  };

  const scrollToPlan = (planId: string) => {
    const el = document.getElementById(`plan-${planId}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F8FD] flex flex-col font-sans relative selection:bg-[#0755E8]/10 selection:text-[#0755E8]">
      {/* Ambient background glow behind header */}
      <div
        className="absolute top-0 inset-x-0 h-[420px] pointer-events-none"
        style={{
          background: "radial-gradient(ellipse 70% 55% at 50% 0%, rgba(7, 85, 232, 0.09), transparent 75%)",
        }}
      />

      <div className="sticky top-0 z-50">
        <Navigation />
      </div>

      <main className="flex-1 w-full max-w-5xl mx-auto px-3.5 sm:px-6 pt-5 pb-12 sm:py-10 lg:py-12 relative z-10">
        {/* Active Membership Banner (if user is premium) */}
        {user?.isPremium && (
          <div className="animate-saved-card mb-6 sm:mb-8 p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-blue-50/95 via-white to-indigo-50/85 border border-blue-200/90 shadow-[0_6px_24px_rgba(7,85,232,0.08)] flex flex-col sm:flex-row items-center justify-between gap-3.5 text-center sm:text-left relative overflow-hidden">
            <div className="flex flex-col sm:flex-row items-center gap-3">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br from-[#0755E8] to-[#032C82] text-white flex items-center justify-center shrink-0 shadow-md shadow-blue-500/25">
                <Crown size={20} className="fill-current" />
              </div>
              <div>
                <div className="flex items-center justify-center sm:justify-start gap-2">
                  <span className="text-[10px] uppercase font-black tracking-widest text-[#0755E8] bg-blue-100/80 px-2 py-0.5 rounded-md border border-blue-200/60">
                    Current Active Plan
                  </span>
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse ring-2 ring-emerald-200" />
                </div>
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 mt-1">
                  Subscribed to{" "}
                  <span className="text-[#0755E8]">
                    {currentPlanId === "ultimate-419" ? "Ultimate Career Plan" : "Pro Plan"}
                  </span>
                </h3>
              </div>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto justify-center sm:justify-end">
              <div className="text-left sm:text-right bg-blue-50/70 sm:bg-transparent px-3 py-1 sm:p-0 rounded-lg border border-blue-100 sm:border-0">
                <p className="text-[9px] sm:text-[10px] uppercase font-bold text-slate-500 tracking-wider">Mock Credits</p>
                <p className="text-xs sm:text-sm font-black text-[#0755E8]">
                  {user.freeInterviewsCount || 0} Free Left
                </p>
              </div>
              <Button
                onClick={() => navigate("/browse-experts")}
                className="bg-gradient-to-r from-[#0755E8] to-[#0A47B8] hover:from-[#0645c7] hover:to-[#093e9e] text-white text-xs font-bold h-9 px-4 rounded-xl shadow-md shadow-blue-500/20 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
              >
                Book Free Credit
              </Button>
            </div>
          </div>
        )}

        {/* Executive Hero Header */}
        <div className="animate-saved-card text-center max-w-2xl mx-auto mb-7 sm:mb-11">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-blue-200/80 shadow-[0_2px_10px_rgba(7,85,232,0.06)] text-[#0755E8] text-[10px] sm:text-[11px] font-black uppercase tracking-widest mb-3">
            <Sparkles className="w-3 h-3 text-[#0755E8]" />
            <span>Transparent Pricing</span>
          </div>
          <h1 className="text-2xl sm:text-3xl md:text-[38px] font-black text-slate-900 tracking-tight leading-[1.15]">
            Flexible plans for every{" "}
            <span className="bg-gradient-to-r from-[#0755E8] via-[#0A47B8] to-[#032C82] bg-clip-text text-transparent">
              career stage
            </span>
          </h1>
          <p className="mt-2.5 text-slate-600 text-xs sm:text-sm font-medium leading-relaxed max-w-lg mx-auto">
            Instant Razorpay activation. Unlock mock interviews, verified certificates, and direct recruiter connect.
          </p>

          {/* Compact Trust Pill Row (Desktop + Mobile) */}
          <div className="mt-4 inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-[11px] font-semibold text-slate-600 bg-white/80 border border-slate-200/80 rounded-full px-3.5 py-1.5 shadow-2xs">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              Instant Activation
            </span>
            <span className="text-slate-300">•</span>
            <span>No Hidden Fees</span>
            <span className="text-slate-300 hidden sm:inline">•</span>
            <span className="hidden sm:inline">Cancel Anytime</span>
          </div>

          {/* Mobile Plan Quick-Jump Strip */}
          <div className="md:hidden mt-4 grid grid-cols-3 gap-2 max-w-xs mx-auto">
            {PLANS.map((p) => {
              const isActive = p.id === currentPlanId;
              const isUlt = p.id === "ultimate-419";
              return (
                <button
                  key={`jump-${p.id}`}
                  type="button"
                  onClick={() => scrollToPlan(p.id)}
                  className={`px-2 py-2 rounded-xl border text-center transition-all cursor-pointer ${
                    isUlt
                      ? "bg-[#0755E8] text-white border-[#0755E8] shadow-sm shadow-blue-500/25"
                      : isActive
                      ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                      : "bg-white text-slate-800 border-slate-200 hover:border-blue-300"
                  }`}
                >
                  <div className="text-[10px] font-extrabold leading-tight truncate">
                    {p.id === "ultimate-419" ? "Ultimate" : p.name}
                  </div>
                  <div className={`text-xs font-black mt-0.5 ${isUlt ? "text-blue-100" : "text-[#0755E8]"}`}>
                    {p.price}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Plans Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 md:gap-6 lg:gap-7 items-stretch pt-2">
          {PLANS.map((plan, idx) => {
            const Icon = plan.icon;
            const isCurrent = plan.id === currentPlanId;
            const isProcessing = processingPlanId === plan.id;
            const isUltimate = plan.id === "ultimate-419";
            const isPro = plan.id === "pro-219";

            return (
              <div
                key={plan.id}
                id={`plan-${plan.id}`}
                style={{ animationDelay: `${idx * 70}ms` }}
                className={`animate-saved-card relative rounded-[22px] sm:rounded-3xl p-4 sm:p-6 flex flex-col justify-between transition-all duration-200 ${
                  isUltimate ? "md:col-span-2 lg:col-span-1" : ""
                } ${
                  isCurrent
                    ? "bg-gradient-to-b from-emerald-50/50 via-white to-white border-2 border-emerald-500 shadow-[0_10px_28px_rgba(16,185,129,0.12)] ring-4 ring-emerald-500/10"
                    : isUltimate
                    ? "bg-gradient-to-b from-[#EFF5FF] via-white to-white border-2 border-[#0755E8] shadow-[0_14px_34px_rgba(7,85,232,0.15)] ring-4 ring-[#0755E8]/10 lg:-translate-y-1.5"
                    : isPro
                    ? "bg-gradient-to-b from-slate-50/50 via-white to-white border border-slate-300 hover:border-blue-400 shadow-[0_6px_22px_rgba(15,23,42,0.05)] hover:shadow-[0_10px_28px_rgba(7,85,232,0.09)]"
                    : "bg-white border border-slate-200/95 hover:border-slate-300 shadow-[0_4px_18px_rgba(15,23,42,0.04)]"
                }`}
              >
                {/* Floating Top Status Ribbon */}
                {isCurrent ? (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-[0_3px_10px_rgba(16,185,129,0.35)] flex items-center gap-1.5 ring-2 ring-white whitespace-nowrap">
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                    Current Plan
                  </span>
                ) : plan.tagline ? (
                  <span
                    className={`absolute -top-3 left-1/2 -translate-x-1/2 px-3.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ring-2 ring-white whitespace-nowrap ${
                      plan.highlighted
                        ? "bg-gradient-to-r from-[#0755E8] to-[#032C82] text-white shadow-[0_4px_12px_rgba(7,85,232,0.35)]"
                        : "bg-gradient-to-r from-slate-800 to-slate-900 text-white shadow-[0_2px_8px_rgba(15,23,42,0.22)]"
                    }`}
                  >
                    {plan.tagline}
                  </span>
                ) : null}

                <div>
                  {/* Card Header */}
                  <div className="flex items-center justify-between gap-2 mb-2.5 sm:mb-3 pt-1.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0 transition-transform ${
                          isCurrent
                            ? "bg-gradient-to-br from-emerald-50 to-teal-100/70 border border-emerald-200/90 text-emerald-600 shadow-xs"
                            : isUltimate
                            ? "bg-gradient-to-br from-[#0755E8] to-[#032C82] text-white shadow-md shadow-blue-500/30"
                            : "bg-gradient-to-br from-blue-50 to-indigo-100/70 border border-blue-200/80 text-[#0755E8] shadow-xs"
                        }`}
                      >
                        <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                      </div>
                      <h2 className="text-[16px] sm:text-lg font-black text-slate-900 tracking-tight leading-tight">
                        {plan.name}
                      </h2>
                    </div>
                    {plan.badge && (
                      <span className="shrink-0 whitespace-nowrap text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 px-2 py-0.5 rounded-full shadow-2xs">
                        {plan.badge}
                      </span>
                    )}
                  </div>

                  <p className="text-[12px] text-slate-500 leading-snug mb-3 sm:mb-3.5 font-medium min-h-[32px]">
                    {plan.description}
                  </p>

                  {/* Price Row + Value Credit Pill */}
                  <div className="flex items-center justify-between gap-2 py-2.5 sm:py-3 my-1.5 border-y border-slate-100">
                    <div className="flex items-baseline gap-1.5 whitespace-nowrap">
                      <span className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
                        {plan.price}
                      </span>
                      <span className="text-slate-400 text-xs font-semibold whitespace-nowrap">{plan.period}</span>
                    </div>
                    <span
                      className={`text-[10px] font-bold px-2.5 py-1 rounded-full whitespace-nowrap shrink-0 border ${
                        isCurrent
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : isUltimate
                          ? "bg-blue-50 text-[#0755E8] border-blue-200"
                          : isPro
                          ? "bg-slate-100 text-slate-700 border-slate-200"
                          : "bg-slate-50 text-slate-600 border-slate-200/80"
                      }`}
                    >
                      {plan.creditChip}
                    </span>
                  </div>

                  {/* Features List */}
                  <ul className="space-y-2 sm:space-y-2.5 mt-3 sm:mt-4 mb-1">
                    {plan.features.map((feature, i) => (
                      <li key={i} className="flex items-start gap-2 text-[12px] text-slate-700 font-medium leading-snug">
                        <div
                          className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                            isCurrent
                              ? "bg-emerald-100 text-emerald-700 border border-emerald-200/80"
                              : isUltimate
                              ? "bg-blue-100 text-[#0755E8] border border-blue-200/80"
                              : isPro
                              ? "bg-blue-50 text-[#0755E8] border border-blue-200/70"
                              : "bg-slate-100 text-slate-600 border border-slate-200/80"
                          }`}
                        >
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </div>
                        <span className="text-slate-700">{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Card CTA with Razorpay */}
                <div className="mt-4 sm:mt-5 pt-3.5 sm:pt-4 border-t border-slate-100">
                  <Button
                    onClick={() => handleSubscribe(plan)}
                    disabled={isProcessing}
                    className={`w-full h-10 sm:h-11 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center justify-center gap-2 ${
                      isCurrent
                        ? "bg-emerald-50/90 text-emerald-700 border border-emerald-300 hover:bg-emerald-100 shadow-none font-black"
                        : isUltimate
                        ? "bg-gradient-to-r from-[#0755E8] via-[#0947c6] to-[#032C82] hover:from-[#0645c7] hover:to-[#022163] text-white shadow-md shadow-blue-500/30 hover:shadow-lg hover:shadow-blue-500/40 active:scale-[0.98]"
                        : plan.id === "free"
                        ? "bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 shadow-none"
                        : "bg-blue-50/70 hover:bg-[#0755E8] text-[#0755E8] hover:text-white border-2 border-[#0755E8] shadow-xs hover:shadow-md hover:shadow-blue-500/20 active:scale-[0.98]"
                    }`}
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Connecting Razorpay...</span>
                      </>
                    ) : isCurrent ? (
                      <>
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                        <span>Current Active Plan</span>
                      </>
                    ) : plan.id === "free" ? (
                      <span>Explore Free Tier</span>
                    ) : (
                      <>
                        <span>Pay {plan.price} & Activate</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Executive Guarantee & Trust Bar */}
        <div className="animate-saved-card mt-8 sm:mt-12 bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200/90 p-2.5 sm:px-5 sm:py-4 shadow-[0_6px_20px_rgba(15,23,42,0.04)]">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
            <div className="flex items-center gap-2 sm:gap-2.5 bg-slate-50/80 lg:bg-transparent border border-slate-100 lg:border-0 rounded-xl p-2 sm:p-2.5 lg:p-1 text-left">
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-blue-50 border border-blue-200/70 text-[#0755E8] flex items-center justify-center shrink-0">
                <Award className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[10.5px] sm:text-xs font-bold text-slate-800 leading-snug">Verified Certifications</p>
                <p className="text-[10px] text-slate-500 hidden sm:block">Shareable credentials</p>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-2.5 bg-slate-50/80 lg:bg-transparent border border-slate-100 lg:border-0 rounded-xl p-2 sm:p-2.5 lg:p-1 text-left">
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-purple-50 border border-purple-200/70 text-purple-600 flex items-center justify-center shrink-0">
                <Briefcase className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[10.5px] sm:text-xs font-bold text-slate-800 leading-snug">Job Referrals</p>
                <p className="text-[10px] text-slate-500 hidden sm:block">Curated hiring network</p>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-2.5 bg-slate-50/80 lg:bg-transparent border border-slate-100 lg:border-0 rounded-xl p-2 sm:p-2.5 lg:p-1 text-left">
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-emerald-50 border border-emerald-200/70 text-emerald-600 flex items-center justify-center shrink-0">
                <UserCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[10.5px] sm:text-xs font-bold text-slate-800 leading-snug">30m HR Connect</p>
                <p className="text-[10px] text-slate-500 hidden sm:block">1-on-1 recruiter call</p>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-2.5 bg-slate-50/80 lg:bg-transparent border border-slate-100 lg:border-0 rounded-xl p-2 sm:p-2.5 lg:p-1 text-left">
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-amber-50 border border-amber-200/70 text-amber-600 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[10.5px] sm:text-xs font-bold text-slate-800 leading-snug">Dedicated Support</p>
                <p className="text-[10px] text-slate-500 hidden sm:block">Priority candidate care</p>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
