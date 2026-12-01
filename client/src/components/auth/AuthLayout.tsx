/**
 * Shared layout for Sign In and Sign Up.
 * Executive sapphire ambient backdrop with centered form shell.
 */
import { Link } from "react-router-dom";
import { ArrowLeft, ShieldCheck } from "lucide-react";

interface AuthLayoutProps {
  children: React.ReactNode;
  title?: "Sign in" | "Sign up" | "Complete profile" | "Forgot password";
}

export default function AuthLayout({ children, title }: AuthLayoutProps) {
  const isWide = title === "Complete profile";
  return (
    <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-[#F5F8FD] px-3 sm:px-4 py-5 sm:py-10 font-sans relative overflow-hidden">
      {/* Subtle sapphire ambient lighting */}
      <div
        className="absolute inset-x-0 top-0 h-[420px] pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 75% 55% at 50% 0%, rgba(7, 85, 232, 0.11), transparent 72%)",
        }}
      />

      <div
        className={`w-full ${
          isWide ? "max-w-[560px]" : "max-w-[430px]"
        } relative z-10 transition-all duration-200`}
      >
        <div className="flex items-center justify-between mb-3 px-1">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#0755E8] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to home</span>
          </Link>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>Secure Portal</span>
          </span>
        </div>

        <div className="animate-saved-card">{children}</div>
      </div>
    </div>
  );
}
