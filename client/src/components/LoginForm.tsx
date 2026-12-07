// src/components/LoginForm.tsx
import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Eye, EyeOff, Mail, Lock } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import AuthLayout from "./auth/AuthLayout";
import { GoogleAuthButton } from "./auth/GoogleAuthButton";
import MockeefyLogo from "./MockeefyLogo";
import { getPendingBooking } from "../lib/pendingBooking";

export const LoginForm = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const location = useLocation();
  const { login, googleLogin, user: ctxUser } = useAuth();
  const searchParams = new URLSearchParams(location.search);
  const queryReturnUrl = searchParams.get("returnUrl") || searchParams.get("redirect") || (location.state as any)?.returnUrl;
  const safeReturnUrl = queryReturnUrl && queryReturnUrl.startsWith("/") && !queryReturnUrl.startsWith("//") ? queryReturnUrl : null;
  const pendingBooking = getPendingBooking();
  const effectiveReturnUrl = safeReturnUrl || (pendingBooking ? (pendingBooking.sourceUrl || `/?resumeBooking=true&expertId=${pendingBooking.expertId}`) : null);
  const from = (location.state as any)?.from?.pathname ? (location.state as any).from : null;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!formData.email || !formData.password) {
      setError("Please fill in all fields");
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setError("Please enter a valid email address");
      return;
    }
    setIsLoading(true);
    try {
      const returnedUser = await login(formData.email, formData.password);
      const finalUser = returnedUser ?? ctxUser;
      if (!finalUser) {
        setError("Login succeeded but user data is unavailable.");
        return;
      }
      const role = finalUser.userType?.toLowerCase();
      if (effectiveReturnUrl) {
        if (role === "expert" && effectiveReturnUrl === "/my-sessions") {
          navigate("/dashboard/sessions", { replace: true });
        } else if (role !== "expert" && effectiveReturnUrl.startsWith("/dashboard")) {
          navigate("/my-sessions", { replace: true });
        } else {
          navigate(effectiveReturnUrl, { replace: true });
        }
      } else if (from?.pathname) {
        navigate(from.pathname + (from.search || ""), { replace: true });
      } else if (role === "admin") {
        navigate("/admin", { replace: true });
      } else if (role === "expert") {
        navigate("/dashboard", { replace: true });
      } else {
        navigate("/", { replace: true });
      }
    } catch (err: any) {
      setError(err?.message || "Login failed");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSuccess = async (accessToken: string) => {
    setIsLoading(true);
    setError("");
    try {
      const result = await googleLogin(accessToken);
      const isExisting = Boolean(result?.exists);
      const user = result?.user;

      if (isExisting && user) {
        const role = (user.userType || user.role)?.toLowerCase();
        if (effectiveReturnUrl) {
          if (role === "expert" && effectiveReturnUrl === "/my-sessions") {
            navigate("/dashboard/sessions", { replace: true });
          } else if (role !== "expert" && effectiveReturnUrl.startsWith("/dashboard")) {
            navigate("/my-sessions", { replace: true });
          } else {
            navigate(effectiveReturnUrl, { replace: true });
          }
        } else if (from?.pathname) {
          navigate(from.pathname + (from.search || ""), { replace: true });
        } else if (role === "admin") {
          navigate("/admin", { replace: true });
        } else if (role === "expert") {
          navigate("/dashboard", { replace: true });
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
            name,
            googleId,
            userType,
            isExisting: false,
            returnUrl: effectiveReturnUrl,
          },
          replace: true,
        });
      } else {
        setError("Failed to get Google account information.");
      }
    } catch (err: any) {
      setError(err?.message || "Google sign-in failed.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout title="Sign in">
      <div className="bg-gradient-to-b from-[#F4F8FF] via-white to-white rounded-2xl sm:rounded-3xl border border-slate-200/90 p-5 sm:p-8 shadow-[0_14px_38px_rgba(15,23,42,0.06)] relative overflow-hidden">
        <div className="absolute top-0 inset-x-8 h-[2px] bg-gradient-to-r from-transparent via-[#0755E8]/60 to-transparent pointer-events-none" />

        <div className="relative z-10 text-center">
          <div className="inline-flex items-center justify-center gap-2 mb-3">
            <MockeefyLogo className="h-10 w-10 sm:h-11 sm:w-11" variant="brand" />
            <span className="text-xl sm:text-2xl font-logo tracking-tight text-[#0755E8]">Mockeefy</span>
          </div>

          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">Welcome back</h2>
          <p className="text-slate-500 text-xs sm:text-sm mt-1">Sign in to access your interviews & feedback</p>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm font-medium">
            {error.includes("Account not found") ? (
              <span>
                Account not found. Please click{" "}
                <button
                  type="button"
                  onClick={() => navigate("/signup" + location.search, { state: location.state })}
                  className="underline font-bold text-red-800 hover:text-red-900"
                >
                  Create Account
                </button>{" "}
                to sign up first.
              </span>
            ) : (
              error
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5 sm:space-y-4">
          <div>
            <label htmlFor="email" className="block text-xs font-bold text-slate-700 mb-1.5">
              Email address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="username"
                placeholder="name@company.com"
                value={formData.email}
                onChange={handleInputChange}
                className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-slate-200/90 bg-slate-50/50 text-slate-900 placeholder:text-slate-400 focus:border-[#0755E8] focus:ring-2 focus:ring-[#93B8FF]/35 focus:bg-white outline-none transition-all text-[13px] sm:text-sm"
                required
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label htmlFor="password" className="block text-xs font-bold text-slate-700">
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-xs font-semibold text-[#0755E8] hover:text-[#0645C7] hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Enter your password"
                value={formData.password}
                onChange={handleInputChange}
                className="w-full h-11 pl-10 pr-10 rounded-xl border border-slate-200/90 bg-slate-50/50 text-slate-900 placeholder:text-slate-400 focus:border-[#0755E8] focus:ring-2 focus:ring-[#93B8FF]/35 focus:bg-white outline-none transition-all text-[13px] sm:text-sm"
                required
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

          <button
            type="submit"
            disabled={isLoading}
            className="w-full h-11 rounded-xl bg-gradient-to-r from-[#0755E8] via-[#0947c6] to-[#032C82] hover:from-[#0645c7] hover:to-[#022163] text-white font-bold text-sm shadow-md shadow-blue-500/25 hover:shadow-lg active:scale-[0.99] transition-all disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
          >
            {isLoading ? "Signing in..." : "Sign in"}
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
          label="Sign in with Google"
        />

        <p className="text-center text-xs sm:text-sm text-slate-500 mt-5">
          Don't have an account?{" "}
          <Link to={"/signup" + location.search} state={location.state} className="font-bold text-[#0755E8] hover:text-[#0645C7] hover:underline whitespace-nowrap">
            Create account
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
};

export default LoginForm;
