import React, { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import axios from "../lib/axios";
import { AxiosError } from "axios";
import { toast } from "sonner";
import { useNavigate, Link } from "react-router-dom";
import { Eye, EyeOff, Mail, Lock } from "lucide-react";
import AuthLayout from "./auth/AuthLayout";
import MockeefyLogo from "./MockeefyLogo";
import { useAuth } from "../context/AuthContext";

const inputClass =
  "w-full h-11 pl-10 pr-3.5 rounded-xl border border-slate-200/90 bg-slate-50/50 text-slate-900 placeholder:text-slate-400 focus:border-[#0755E8] focus:ring-2 focus:ring-[#93B8FF]/35 focus:bg-white outline-none transition-all text-[13px] sm:text-sm";
const labelClass = "block text-xs font-bold text-slate-700 mb-1.5";
const btnPrimary =
  "w-full h-11 rounded-xl bg-gradient-to-r from-[#0755E8] via-[#0947c6] to-[#032C82] hover:from-[#0645c7] hover:to-[#022163] text-white font-bold text-sm shadow-md shadow-blue-500/25 hover:shadow-lg active:scale-[0.99] transition-all disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer";

export default function ForgotPassword() {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const { setAuthSession } = useAuth();

  const startCountdown = () => {
    setCountdown(30);
    const id = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          clearInterval(id);
          return 0;
        }
        return c - 1;
      });
    }, 1000);
  };

  const sendOtpMutation = useMutation({
    mutationFn: async (emailAddress: string) => {
      const res = await axios.post("/api/auth/send-otp", { email: emailAddress, type: "reset" });
      return res.data;
    },
    onSuccess: (data, emailAddress) => {
      setEmail(emailAddress);
      setOtp("");
      setStep(2);
      setError("");
      startCountdown();
      toast.success("Code sent to your email");
    },
    onError: (err: AxiosError<{ message?: string }>) => {
      setError(err.response?.data?.message || "Failed to send code");
    },
  });

  const verifyOtpMutation = useMutation({
    mutationFn: async () => {
      const res = await axios.post("/api/auth/verify-otp", { email, otp });
      return res.data;
    },
    onSuccess: (data: { success: boolean; resetToken?: string }) => {
      if (data?.success) {
        if (data.resetToken) {
          setResetToken(data.resetToken);
        }
        setStep(3);
        setError("");
        toast.success("Code verified");
      } else {
        setError("Invalid code. Please try again.");
      }
    },
    onError: (err: AxiosError<{ message?: string }>) => {
      setError(err.response?.data?.message || "Invalid code");
    },
  });

  const resetPasswordMutation = useMutation({
    mutationFn: async () => {
      const res = await axios.post("/api/auth/reset-password", {
        email,
        otp,
        resetToken,
        newPassword: password,
      });
      return res.data;
    },
    onSuccess: (data: any) => {
      toast.success("Password reset successfully!");
      if (data?.accessToken && data?.user) {
        const loggedInUser = setAuthSession(data.accessToken, data.user);
        const role = (loggedInUser.userType || loggedInUser.role)?.toLowerCase();
        if (role === "expert") {
          navigate("/dashboard", { replace: true });
        } else if (role === "admin") {
          navigate("/admin", { replace: true });
        } else {
          navigate("/", { replace: true });
        }
      } else {
        navigate("/dashboard", { replace: true });
      }
    },
    onError: (err: AxiosError<{ message?: string }>) => {
      setError(err.response?.data?.message || "Failed to reset password");
    },
  });

  const handleEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError("Please enter a valid email address");
      return;
    }
    sendOtpMutation.mutate(trimmed);
  };

  const handleOtpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (otp.length !== 6) {
      setError("Please enter the 6-digit code");
      return;
    }
    verifyOtpMutation.mutate();
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    resetPasswordMutation.mutate();
  };

  const resendOtp = () => {
    if (countdown > 0) return;
    setError("");
    sendOtpMutation.mutate(email);
  };

  return (
    <AuthLayout title="Forgot password">
      <div className="bg-gradient-to-b from-[#F4F8FF] via-white to-white rounded-2xl sm:rounded-3xl border border-slate-200/90 p-5 sm:p-8 shadow-[0_14px_38px_rgba(15,23,42,0.06)] relative overflow-hidden">
        <div className="absolute top-0 inset-x-8 h-[2px] bg-gradient-to-r from-transparent via-[#0755E8]/60 to-transparent pointer-events-none" />

        <div className="relative z-10 text-center">
          <div className="inline-flex items-center justify-center gap-2 mb-3">
            <MockeefyLogo className="h-10 w-10 sm:h-11 sm:w-11" variant="brand" />
            <span className="text-xl sm:text-2xl font-logo tracking-tight text-[#0755E8]">Mockeefy</span>
          </div>

          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            {step === 1 && "Forgot password?"}
            {step === 2 && "Enter verification code"}
            {step === 3 && "Set new password"}
          </h2>
          <p className="text-slate-500 text-xs sm:text-sm mt-1">
            {step === 1 && "Enter your email to receive a reset code"}
            {step === 2 && `We sent a 6-digit code to ${email}`}
            {step === 3 && "Create a new secure password for your account"}
          </p>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm font-medium">
            {error}
          </div>
        )}

        {step === 1 && (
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
                  autoComplete="username"
                  placeholder="name@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputClass}
                  disabled={sendOtpMutation.isPending}
                />
              </div>
            </div>
            <button type="submit" disabled={sendOtpMutation.isPending} className={btnPrimary}>
              {sendOtpMutation.isPending ? "Sending..." : "Send reset code"}
            </button>
          </form>
        )}

        {step === 2 && (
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
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                className="w-full h-11 px-4 rounded-xl border border-slate-200/90 bg-slate-50/50 text-slate-900 placeholder:text-slate-400 focus:border-[#0755E8] focus:ring-2 focus:ring-[#93B8FF]/35 focus:bg-white outline-none transition-all text-center font-display text-lg font-bold tracking-[0.4em] tabular-nums"
              />
              <div className="flex justify-between items-center mt-2 px-1">
                <span className="text-xs text-slate-400">Didn't receive it?</span>
                <button
                  type="button"
                  onClick={resendOtp}
                  disabled={countdown > 0 || sendOtpMutation.isPending}
                  className="text-xs font-semibold text-[#0755E8] hover:text-[#0645C7] disabled:text-slate-400 cursor-pointer"
                >
                  {countdown > 0 ? `Resend in ${countdown}s` : "Resend code"}
                </button>
              </div>
            </div>
            <button type="submit" disabled={verifyOtpMutation.isPending || otp.length !== 6} className={btnPrimary}>
              {verifyOtpMutation.isPending ? "Verifying..." : "Verify code"}
            </button>
            <button
              type="button"
              onClick={() => { setStep(1); setError(""); setOtp(""); }}
              className="w-full text-xs sm:text-sm text-slate-500 hover:text-slate-700 font-semibold cursor-pointer"
            >
              ← Use a different email
            </button>
          </form>
        )}

        {step === 3 && (
          <form onSubmit={handlePasswordSubmit} className="mt-5 space-y-3.5 sm:space-y-4">
            <div>
              <label htmlFor="password" className={labelClass}>
                New password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="At least 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`${inputClass} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div>
              <label htmlFor="confirmPassword" className={labelClass}>
                Confirm password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Repeat password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={`${inputClass} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <button type="submit" disabled={resetPasswordMutation.isPending} className={btnPrimary}>
              {resetPasswordMutation.isPending ? "Resetting..." : "Reset password"}
            </button>
          </form>
        )}

        <p className="text-center text-xs sm:text-sm text-slate-500 mt-5">
          Remembered your password?{" "}
          <Link to="/signin" className="font-bold text-[#0755E8] hover:text-[#0645C7] hover:underline whitespace-nowrap">
            Sign in
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
