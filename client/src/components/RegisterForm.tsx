// src/components/RegisterForm.tsx
import { useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { Mail } from "lucide-react";
import api from "../lib/axios";
import { isAxiosError } from "axios";
import AuthLayout from "./auth/AuthLayout";
import { useAuth } from "../context/AuthContext";
import { GoogleAuthButton } from "./auth/GoogleAuthButton";
import MockeefyLogo from "./MockeefyLogo";
import { getPendingBooking } from "../lib/pendingBooking";

interface FormData {
  email: string;
  otp: string;
  name: string;
  password: string;
  confirmPassword: string;
  googleId?: string;
}

export const RegisterForm = () => {
  const [step, setStep] = useState<"email" | "otp">("email");
  const [formData, setFormData] = useState<FormData>({
    email: "",
    otp: "",
    name: "",
    password: "",
    confirmPassword: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const location = useLocation();
  const { googleLogin } = useAuth();

  const searchParams = new URLSearchParams(location.search);
  const queryReturnUrl = searchParams.get("returnUrl") || searchParams.get("redirect") || (location.state as any)?.returnUrl;
  const safeReturnUrl = queryReturnUrl && queryReturnUrl.startsWith("/") && !queryReturnUrl.startsWith("//") ? queryReturnUrl : null;
  const pendingBooking = getPendingBooking();
  const effectiveReturnUrl = safeReturnUrl || (pendingBooking ? (pendingBooking.sourceUrl || `/?resumeBooking=true&expertId=${pendingBooking.expertId}`) : null);

  const handleInputChange = (field: keyof FormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleGoogleSuccess = async (accessToken: string) => {
    setError("");
    setIsLoading(true);
    try {
      const result = await googleLogin(accessToken);
      const isExisting = Boolean(result?.exists);
      const user = result?.user;

      if (isExisting && user) {
        // If already registered/logged-in user clicks Google on Create Account -> Navigate to return url or dashboard
        const role = (user.userType || user.role)?.toLowerCase();
        if (effectiveReturnUrl) {
          if (role === "expert" && effectiveReturnUrl === "/my-sessions") {
            navigate("/dashboard/sessions", { replace: true });
          } else if (role !== "expert" && effectiveReturnUrl.startsWith("/dashboard")) {
            navigate("/my-sessions", { replace: true });
          } else {
            navigate(effectiveReturnUrl, { replace: true });
          }
        } else if (role === "expert") {
          navigate("/dashboard", { replace: true });
        } else if (role === "admin") {
          navigate("/admin", { replace: true });
        } else {
          navigate("/", { replace: true });
        }
        return;
      }

      const email = result?.googleData?.email || user?.email;
      const name = result?.googleData?.name || user?.name;
      const googleId = result?.googleData?.googleId || user?.googleId;
      const userType = user?.userType || user?.role;

      if (email) {
        navigate("/complete-profile", {
          state: {
            email,
            googleId,
            name,
            userType,
            isExisting: false,
            returnUrl: effectiveReturnUrl,
          },
          replace: true,
        });
      } else {
        setError("Failed to retrieve Google profile details.");
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || "Google sign-up failed. Please try again.");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const sendOtp = async () => {
    const res = await api.post("/api/auth/send-otp", { email: formData.email, type: "register" });
    return res.data;
  };

  const startCountdown = () => {
    setCountdown(30);
    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setError("Please enter a valid email address");
      return;
    }
    setIsLoading(true);
    try {
      await sendOtp();
      setFormData((prev) => ({ ...prev, otp: "" }));
      setStep("otp");
      startCountdown();
    } catch (err) {
      setError(isAxiosError(err) ? err.response?.data?.message || "Failed to send OTP" : "Failed to send OTP");
    } finally {
      setIsLoading(false);
    }
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.otp.length !== 6) {
      setError("Please enter the 6-digit code");
      return;
    }
    setError("");
    setIsLoading(true);
    try {
      await api.post("/api/auth/verify-otp", { email: formData.email, otp: formData.otp });
      navigate("/complete-profile", { state: { email: formData.email, returnUrl: effectiveReturnUrl } });
    } catch (err) {
      setError(isAxiosError(err) ? err.response?.data?.message || "Invalid code" : "Invalid code");
    } finally {
      setIsLoading(false);
    }
  };

  const resendOtp = async () => {
    if (countdown > 0) return;
    setIsLoading(true);
    setError("");
    try {
      await sendOtp();
      startCountdown();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to resend");
    } finally {
      setIsLoading(false);
    }
  };

  const inputClass =
    "w-full h-11 pl-10 pr-3.5 rounded-xl border border-slate-200/90 bg-slate-50/50 text-slate-900 placeholder:text-slate-400 focus:border-[#0755E8] focus:ring-2 focus:ring-[#93B8FF]/35 focus:bg-white outline-none transition-all text-[13px] sm:text-sm";
  const labelClass = "block text-xs font-bold text-slate-700 mb-1.5";
  const btnPrimary =
    "w-full h-11 rounded-xl bg-gradient-to-r from-[#0755E8] via-[#0947c6] to-[#032C82] hover:from-[#0645c7] hover:to-[#022163] text-white font-bold text-sm shadow-md shadow-blue-500/25 hover:shadow-lg active:scale-[0.99] transition-all disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer";

  return (
    <AuthLayout title="Sign up">
      <div className="bg-gradient-to-b from-[#F4F8FF] via-white to-white rounded-2xl sm:rounded-3xl border border-slate-200/90 p-5 sm:p-8 shadow-[0_14px_38px_rgba(15,23,42,0.06)] relative overflow-hidden">
        <div className="absolute top-0 inset-x-8 h-[2px] bg-gradient-to-r from-transparent via-[#0755E8]/60 to-transparent pointer-events-none" />

        <div className="relative z-10 text-center">
          <div className="inline-flex items-center justify-center gap-2 mb-3">
            <MockeefyLogo className="h-10 w-10 sm:h-11 sm:w-11" variant="brand" />
            <span className="text-xl sm:text-2xl font-logo tracking-tight text-[#0755E8]">Mockeefy</span>
          </div>

          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            {step === "email" ? "Create your account" : "Verify your email"}
          </h2>
          <p className="text-slate-500 text-xs sm:text-sm mt-1">
            {step === "email"
              ? "Practice 1-on-1 with top industry mentors"
              : `We sent a 6-digit code to ${formData.email}`}
          </p>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm font-medium">
            {error}
          </div>
        )}

        {step === "email" ? (
          <>
            <form onSubmit={handleEmailSubmit} className="mt-5 space-y-3.5 sm:space-y-4">
              <div>
                <label htmlFor="email" className={labelClass}>
                  Email address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="email"
                    type="email"
                    placeholder="name@company.com"
                    value={formData.email}
                    onChange={(e) => handleInputChange("email", e.target.value)}
                    className={inputClass}
                    required
                  />
                </div>
              </div>
              <button type="submit" disabled={isLoading} className={btnPrimary}>
                {isLoading ? "Sending code..." : "Send verification code"}
              </button>
            </form>

            <div className="relative my-5">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-slate-200/80" />
              </div>
              <div className="relative flex justify-center">
                <span className="bg-white px-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  Or continue with
                </span>
              </div>
            </div>

            <GoogleAuthButton
              onSuccess={handleGoogleSuccess}
              onError={setError}
              disabled={isLoading}
              label="Continue with Google"
            />
          </>
        ) : (
          <form onSubmit={handleOtpSubmit} className="mt-5 space-y-4">
            <div>
              <label htmlFor="otp" className={`${labelClass} text-center block`}>
                Verification code
              </label>
              <input
                id="otp"
                type="text"
                inputMode="numeric"
                placeholder="000000"
                value={formData.otp}
                onChange={(e) => handleInputChange("otp", e.target.value.replace(/\D/g, "").slice(0, 6))}
                className="w-full h-11 px-4 rounded-xl border border-slate-200/90 bg-slate-50/50 text-slate-900 placeholder:text-slate-400 focus:border-[#0755E8] focus:ring-2 focus:ring-[#93B8FF]/35 focus:bg-white outline-none transition-all text-center font-display text-lg font-bold tracking-[0.4em] tabular-nums"
                required
              />
              <div className="flex justify-between items-center mt-2 px-1">
                <span className="text-xs text-slate-400">Didn't receive it?</span>
                <button
                  type="button"
                  onClick={resendOtp}
                  disabled={countdown > 0 || isLoading}
                  className="text-xs font-semibold text-[#0755E8] hover:text-[#0645C7] disabled:text-slate-400 cursor-pointer"
                >
                  {countdown > 0 ? `Resend in ${countdown}s` : "Resend code"}
                </button>
              </div>
            </div>
            <button type="submit" disabled={isLoading || formData.otp.length !== 6} className={btnPrimary}>
              {isLoading ? "Verifying..." : "Verify email"}
            </button>
            <button
              type="button"
              onClick={() => { setStep("email"); setError(""); }}
              className="w-full text-xs sm:text-sm text-slate-500 hover:text-slate-700 font-semibold cursor-pointer"
            >
              ← Use a different email
            </button>
          </form>
        )}

        <p className="text-center text-xs sm:text-sm text-slate-500 mt-5">
          Already have an account?{" "}
          <Link to={"/signin" + location.search} state={location.state} className="font-bold text-[#0755E8] hover:text-[#0645C7] hover:underline whitespace-nowrap">
            Sign in
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
};

export default RegisterForm;
