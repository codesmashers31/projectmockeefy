import React, { useState, useEffect, useCallback } from "react";
import { Link, useNavigate, useLocation, Navigate } from "react-router-dom";
import axios from "../lib/axios";
import { useAuth } from "../context/AuthContext";
import { useDataSync } from "../context/SocketContext";
import { useSkeleton } from "../context/SkeletonContext";
import { toast } from "sonner";
import {
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  RefreshCw,
  Calendar,
  CreditCard,
  ShieldCheck,
  AlertCircle,
  HelpCircle,
  Clock,
  Sparkles,
  ExternalLink,
  ChevronRight,
  DollarSign,
  Undo2,
  CheckCircle2,
  XCircle,
  Info
} from "lucide-react";

interface WalletData {
  availableBalance: number;
  frozenBalance: number;
  currency: string;
  totalCredited: number;
  totalSpent: number;
  totalRefunded: number;
  pendingCredits: number;
  transactionCount: number;
}

interface WalletTxn {
  _id: string;
  type: "CREDIT" | "DEBIT" | "FREEZE" | "UNFREEZE";
  amount: number;
  paymentId?: string;
  orderId?: string;
  sessionId?: string;
  reason?: string;
  currency: string;
  status: "PENDING" | "COMPLETED" | "FAILED" | "REVERSED";
  description: string;
  balanceAfter: number;
  createdAt: string;
}

export default function CandidateWalletPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  // If logged-in user is an expert, redirect to expert earnings
  if (user?.userType?.toLowerCase() === "expert") {
    return <Navigate to="/dashboard/withdraw" replace />;
  }

  const [wallet, setWallet] = useState<WalletData>({
    availableBalance: 0,
    frozenBalance: 0,
    currency: "INR",
    totalCredited: 0,
    totalSpent: 0,
    totalRefunded: 0,
    pendingCredits: 0,
    transactionCount: 0,
  });

  const location = useLocation();
  const { showSkeletons: contextShowSkeletons } = useSkeleton();
  const [transactions, setTransactions] = useState<WalletTxn[]>([]);
  const [loading, setLoading] = useState(true);
  const [initialMountLoading, setInitialMountLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filterType, setFilterType] = useState<"ALL" | "CREDIT" | "DEBIT">("ALL");

  useEffect(() => {
    setInitialMountLoading(true);
    const timer = setTimeout(() => {
      setInitialMountLoading(false);
    }, 700);
    return () => clearTimeout(timer);
  }, [location.pathname]);

  const formatCurrency = (val: number) => {
    const rounded = Math.round((Number(val || 0) + Number.EPSILON) * 100) / 100;
    return rounded.toLocaleString("en-IN", { maximumFractionDigits: 2 });
  };

  const fetchWalletDetails = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      const [balanceRes, txnsRes] = await Promise.all([
        axios.get("/api/wallet/balance"),
        axios.get("/api/wallet/transactions?limit=50"),
      ]);

      if (balanceRes.data?.success && balanceRes.data.data) {
        setWallet(balanceRes.data.data);
      }

      if (txnsRes.data?.success && Array.isArray(txnsRes.data.data)) {
        setTransactions(txnsRes.data.data);
      }
    } catch (err: any) {
      console.error("[CandidateWalletPage] Error fetching wallet data:", err);
      toast.error("Failed to load wallet data. Please try again.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchWalletDetails();
  }, [fetchWalletDetails]);

  // Real-time synchronization for wallet balance and transactions
  useDataSync(["WALLET_UPDATED", "RECONNECTED"], (payload) => {
    if (payload.data && typeof payload.data.availableBalance === "number") {
      setWallet(prev => ({ ...prev, availableBalance: payload.data.availableBalance }));
    }
    fetchWalletDetails(true);
  });

  const filteredTxns = transactions.filter((t) => {
    if (filterType === "ALL") return true;
    return t.type === filterType;
  });

  if (loading || initialMountLoading || contextShowSkeletons) {
    return (
      <div className="w-full space-y-5 font-sans text-left animate-in fade-in duration-150">
        {/* Header Skeleton */}
        <div className="relative overflow-hidden bg-white rounded-2xl border border-slate-300 p-5 sm:p-6 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.08),0_1px_3px_rgba(15,23,42,0.06)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-slate-100 border border-slate-200/80 animate-pulse shrink-0" />
            <div className="space-y-2">
              <div className="h-6 w-44 rounded-lg bg-slate-200 animate-pulse" />
              <div className="h-3.5 w-72 rounded bg-slate-100 animate-pulse" />
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-24 rounded-xl bg-slate-100 animate-pulse" />
            <div className="h-9 w-36 rounded-xl bg-slate-100 animate-pulse" />
          </div>
        </div>

        {/* 3 Stats Cards Skeleton */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-2xl p-5.5 border border-slate-300 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.08),0_1px_3px_rgba(15,23,42,0.06)] min-h-[165px] flex flex-col justify-between space-y-3">
              <div className="flex items-center justify-between">
                <div className="h-4 w-28 bg-slate-100 rounded animate-pulse" />
                <div className="h-4 w-12 bg-slate-100 rounded-full animate-pulse" />
              </div>
              <div className="h-8 w-36 bg-slate-200 rounded-lg animate-pulse" />
              <div className="h-3.5 w-44 bg-slate-100 rounded animate-pulse pt-2 border-t border-slate-100" />
            </div>
          ))}
        </div>

        {/* Table Card Skeleton */}
        <div className="bg-white rounded-2xl border border-slate-300 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.08),0_1px_3px_rgba(15,23,42,0.06)] overflow-hidden p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="h-5 w-40 bg-slate-200 rounded animate-pulse" />
            <div className="h-8 w-48 bg-slate-100 rounded-xl animate-pulse" />
          </div>
          <div className="space-y-3 pt-1">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-12 rounded-xl bg-slate-50 border border-slate-100 animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-4 sm:space-y-5 font-sans text-left animate-in fade-in duration-200 pb-4 sm:pb-6">
      {/* 1. Header Banner Card */}
      <div className="relative overflow-hidden bg-gradient-to-br from-white via-[#F8FAFF] to-[#EAF2FF]/80 border border-blue-200/70 rounded-2xl p-3.5 sm:p-5.5 shadow-[0_4px_20px_-6px_rgba(7,85,232,0.12)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 animate-saved-card">
        {/* Top Hairline Accent */}
        <div className="absolute top-0 inset-x-0 h-[2.5px] bg-gradient-to-r from-[#0755E8]/70 via-blue-400/60 to-indigo-500/60 pointer-events-none" />

        <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-gradient-to-br from-[#0755E8] to-[#032C82] text-white flex items-center justify-center shadow-[0_4px_12px_rgba(7,85,232,0.28)] border border-[#0755E8]/30 shrink-0">
            <Wallet size={19} className="stroke-[2.2]" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-[16px] sm:text-2xl font-extrabold sm:font-black text-slate-900 tracking-tight m-0 whitespace-nowrap">
                Candidate Wallet
              </h1>
              <span className="px-2 py-0.5 rounded-full text-[9.5px] sm:text-[10px] font-extrabold uppercase tracking-wider bg-gradient-to-r from-blue-50 to-[#EAF2FF] text-[#0755E8] border border-[#93B8FF] shadow-2xs whitespace-nowrap">
                Credits
              </span>
            </div>
            <p className="text-[11.5px] sm:text-xs text-slate-500 font-medium mt-0.5 leading-snug">
              Platform credits &amp; interview booking transaction ledger
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:flex items-center gap-2 sm:gap-2.5 w-full sm:w-auto pt-2.5 sm:pt-0 border-t sm:border-t-0 border-blue-100/80 shrink-0">
          <button
            onClick={() => fetchWalletDetails(true)}
            disabled={refreshing}
            className="px-3 sm:px-3.5 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 hover:border-slate-400 transition-all flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer active:scale-95 disabled:opacity-50 whitespace-nowrap"
          >
            <RefreshCw size={13.5} className={refreshing ? "animate-spin text-[#0755E8]" : "text-slate-500"} />
            <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
          </button>

          <Link
            to="/find-mentor"
            className="px-3 sm:px-4.5 py-2 text-xs font-bold text-white bg-gradient-to-r from-[#0755E8] to-[#0A47B8] hover:from-[#0645C7] hover:to-[#083CA3] rounded-xl transition-all shadow-[0_2px_8px_rgba(7,85,232,0.25)] hover:shadow-[0_4px_12px_rgba(7,85,232,0.32)] flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap active:scale-95"
          >
            <Sparkles size={13.5} className="shrink-0" />
            <span className="sm:hidden">Book Interview</span>
            <span className="hidden sm:inline">Book an Interview</span>
          </Link>
        </div>
      </div>

      {/* 2. Balance & Statistics Cards (2-col mobile/tablet + 3-col desktop) */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-4.5">
        {/* Main Available Balance Card */}
        <div className="col-span-2 lg:col-span-1 relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0755E8] via-[#094ECC] to-[#032C82] p-4 sm:p-5.5 text-white shadow-[0_4px_20px_-4px_rgba(7,85,232,0.35)] border border-blue-400/30 flex flex-col justify-between min-h-[135px] sm:min-h-[165px] animate-saved-card [animation-delay:60ms]">
          {/* Ambient glow highlight */}
          <div className="absolute -right-8 -bottom-8 w-36 h-36 bg-white/10 rounded-full blur-2xl pointer-events-none" />
          <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent pointer-events-none" />

          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10.5px] sm:text-[11px] font-bold uppercase tracking-wider text-blue-100/90">
                Available Balance
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-white/20 text-white backdrop-blur-xs border border-white/25 shadow-2xs">
                Active
              </span>
            </div>
            <div className="mt-2 sm:mt-3 flex items-baseline gap-1.5">
              <span className="text-2xl sm:text-3xl font-black tracking-tight text-white tabular-nums">
                ₹{formatCurrency(wallet.availableBalance)}
              </span>
              <span className="text-[11px] sm:text-xs font-bold text-blue-200 uppercase tracking-wide">INR</span>
            </div>
          </div>

          <div className="mt-3 sm:mt-4 pt-2.5 sm:pt-3 border-t border-white/15 flex items-center justify-between text-[11px] text-blue-100 font-medium">
            <span>Ready for bookings</span>
            <Link to="/find-mentor" className="underline underline-offset-2 hover:text-white font-bold transition-colors whitespace-nowrap">
              Use now →
            </Link>
          </div>
        </div>

        {/* Total Credited */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-white via-[#FDFEFF] to-[#F0FDF4]/60 p-3.5 sm:p-5.5 border border-slate-200/90 shadow-[0_2px_10px_-2px_rgba(15,23,42,0.06)] flex flex-col justify-between min-h-[120px] sm:min-h-[165px] animate-saved-card [animation-delay:120ms]">
          <div className="absolute top-0 inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-emerald-500/35 to-transparent pointer-events-none" />
          <div>
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500 leading-tight">
                Credited
              </span>
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-[0_2px_8px_rgba(16,185,129,0.25)] shrink-0">
                <ArrowDownLeft size={14} className="stroke-[2.5]" />
              </div>
            </div>
            <div className="mt-2 sm:mt-3 flex items-baseline gap-1">
              <span className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight tabular-nums">
                ₹{formatCurrency(wallet.totalCredited)}
              </span>
            </div>
          </div>
          <p className="mt-2.5 sm:mt-4 text-[10.5px] sm:text-[11.5px] text-slate-500 font-medium border-t border-slate-100 pt-2 sm:pt-3 leading-snug">
            Refunds &amp; safety credits
          </p>
        </div>

        {/* Total Spent */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-white via-[#FDFEFF] to-[#EFF6FF]/60 p-3.5 sm:p-5.5 border border-slate-200/90 shadow-[0_2px_10px_-2px_rgba(15,23,42,0.06)] flex flex-col justify-between min-h-[120px] sm:min-h-[165px] animate-saved-card [animation-delay:170ms]">
          <div className="absolute top-0 inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-[#0755E8]/35 to-transparent pointer-events-none" />
          <div>
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500 leading-tight">
                Spent
              </span>
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-gradient-to-br from-[#0755E8] to-[#032C82] text-white flex items-center justify-center shadow-[0_2px_8px_rgba(7,85,232,0.25)] shrink-0">
                <ArrowUpRight size={14} className="stroke-[2.5]" />
              </div>
            </div>
            <div className="mt-2 sm:mt-3 flex items-baseline gap-1">
              <span className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight tabular-nums">
                ₹{formatCurrency(wallet.totalSpent)}
              </span>
            </div>
          </div>
          <p className="mt-2.5 sm:mt-4 text-[10.5px] sm:text-[11.5px] text-slate-500 font-medium border-t border-slate-100 pt-2 sm:pt-3 leading-snug">
            Applied to interviews
          </p>
        </div>
      </div>

      {/* 3. Safety & Educational Card */}
      <div className="relative overflow-hidden bg-gradient-to-r from-[#F0F5FF] via-white to-[#EAF2FF] border border-[#BFDBFE] rounded-2xl p-3.5 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4 shadow-[0_2px_8px_-2px_rgba(7,85,232,0.06)] animate-saved-card [animation-delay:210ms]">
        <div className="absolute top-0 inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-[#0755E8]/30 to-transparent pointer-events-none" />
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8.5 h-8.5 sm:w-9.5 sm:h-9.5 rounded-xl bg-gradient-to-br from-[#0755E8] to-[#032C82] text-white flex items-center justify-center shrink-0 shadow-[0_2px_8px_rgba(7,85,232,0.25)]">
              <ShieldCheck size={18} />
            </div>
            <h4 className="text-[13px] sm:text-sm font-extrabold text-slate-900 tracking-tight leading-snug">
              100% Candidate Money Safety Guarantee
            </h4>
          </div>
          <p className="text-[11.5px] sm:text-xs text-slate-600 leading-relaxed font-normal md:pl-12">
            If an interview slot hits the 10-minute cutoff or is booked concurrently before confirmation, your payment is immediately credited here for instant 1-click re-booking.
          </p>
        </div>

        <div className="flex items-center shrink-0 pt-1 md:pt-0">
          <Link
            to="/refund-cancellation"
            className="w-full md:w-auto text-xs font-bold text-[#0755E8] hover:text-[#0645C7] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-blue-200/80 hover:border-blue-300 shadow-2xs transition-all active:scale-95 whitespace-nowrap"
          >
            <span>Refund Policy</span>
            <ExternalLink size={12} />
          </Link>
        </div>
      </div>

      {/* 4. Transactions Ledger Section */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-[0_4px_20px_-6px_rgba(15,23,42,0.07)] overflow-hidden relative animate-saved-card [animation-delay:250ms]">
        <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-[#0755E8]/60 via-blue-400/50 to-indigo-500/50 pointer-events-none" />
        {/* Header & Filter Tabs */}
        <div className="px-4 py-3.5 sm:px-5 sm:py-4 border-b border-slate-200 bg-gradient-to-r from-white via-[#F8FAFF] to-[#EFF6FF] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-[14.5px] sm:text-base font-extrabold text-slate-900 tracking-tight m-0">
              Transaction History
            </h2>
            <p className="text-[11.5px] sm:text-xs text-slate-500 font-medium mt-0.5">
              Immutable ledger of all wallet credits &amp; debits
            </p>
          </div>

          <div className="grid grid-cols-3 sm:flex items-center gap-1 bg-slate-100 p-1 rounded-xl w-full sm:w-auto border border-slate-200/70 shrink-0">
            {(["ALL", "CREDIT", "DEBIT"] as const).map((type) => (
              <button
                key={type}
                onClick={() => setFilterType(type)}
                className={`px-3 py-1.5 sm:py-1 text-xs font-bold rounded-lg transition-all cursor-pointer text-center whitespace-nowrap ${
                  filterType === type
                    ? "bg-gradient-to-r from-[#0755E8] to-[#0A47B8] text-white shadow-[0_2px_8px_rgba(7,85,232,0.25)]"
                    : "text-slate-600 hover:text-slate-900 font-semibold"
                }`}
              >
                {type === "ALL" ? "All" : type === "CREDIT" ? "Credits" : "Debits"}
              </button>
            ))}
          </div>
        </div>

        {/* Ledger Content */}
        {loading ? (
          <div className="py-14 text-center">
            <div className="w-8 h-8 border-2 border-[#0755E8] border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="mt-3 text-xs font-semibold text-slate-500">Loading ledger transactions...</p>
          </div>
        ) : filteredTxns.length === 0 ? (
          <div className="py-12 sm:py-16 px-4 text-center">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
              <Wallet size={26} />
            </div>
            <h3 className="text-sm font-bold text-slate-800">No Transactions Yet</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
              Your wallet ledger is empty. Credits from refunds or booking cutoffs will appear here.
            </p>
            <div className="mt-5">
              <Link
                to="/find-mentor"
                className="px-4.5 py-2.5 bg-gradient-to-r from-[#0755E8] to-[#0A47B8] text-white text-xs font-bold rounded-xl hover:from-[#0645C7] hover:to-[#083CA3] transition-all shadow-[0_2px_8px_rgba(7,85,232,0.25)] inline-flex items-center gap-1.5 active:scale-95"
              >
                <Sparkles size={13} />
                <span>Explore Interview Experts</span>
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* Mobile Clean Ledger Cards (< md — zero horizontal table cropping) */}
            <div className="md:hidden divide-y divide-slate-200/80">
              {filteredTxns.map((t) => {
                const isCredit = t.type === "CREDIT";
                const dateFormatted = new Date(t.createdAt).toLocaleString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                  hour12: true,
                });

                return (
                  <div key={t._id} className="p-3.5 space-y-2.5 bg-white">
                    {/* Row 1: Type + Amount + Status */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold shadow-2xs shrink-0 ${
                            isCredit
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-300"
                              : "bg-amber-50 text-amber-700 border border-amber-300"
                          }`}
                        >
                          {isCredit ? <ArrowDownLeft size={11} className="stroke-[2.5]" /> : <ArrowUpRight size={11} className="stroke-[2.5]" />}
                          {t.type}
                        </span>
                        <span
                          className={`text-sm font-black tabular-nums ${
                            t.status === "REVERSED"
                              ? "text-slate-400 line-through"
                              : isCredit
                              ? "text-emerald-600"
                              : "text-slate-900"
                          }`}
                        >
                          {isCredit ? "+" : "-"}₹{formatCurrency(t.amount)}
                        </span>
                      </div>

                      {t.status === "REVERSED" ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold text-slate-600 bg-slate-100 border border-slate-200 shrink-0">
                          <Undo2 size={11} className="text-slate-500" />
                          Reversed
                        </span>
                      ) : t.status === "PENDING" ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-300 shrink-0">
                          <Clock size={11} className="text-amber-600" />
                          Processing
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-300 shrink-0">
                          <CheckCircle2 size={11} className="text-emerald-600" />
                          Completed
                        </span>
                      )}
                    </div>

                    {/* Row 2: Description & Reference Chips */}
                    <div className="space-y-1.5">
                      <p className="text-xs font-bold text-slate-800 leading-snug">
                        {t.description}
                      </p>
                      {(t.paymentId || t.orderId || t.sessionId) && (
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                          {t.paymentId && (
                            <span className="font-mono bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded text-slate-600 font-medium break-all">
                              {t.paymentId}
                            </span>
                          )}
                          {t.orderId && (
                            <span className="font-mono bg-slate-50 border border-slate-200/80 px-1.5 py-0.5 rounded text-slate-500">
                              Order: {t.orderId.substring(0, 14)}...
                            </span>
                          )}
                          {t.sessionId && (
                            <span className="font-bold text-[#0755E8] bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200/70">
                              Session: {t.sessionId}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Row 3: Date & Balance After */}
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px]">
                      <span className="text-slate-500 font-medium">{dateFormatted}</span>
                      <span className="font-bold text-slate-700 tabular-nums">
                        Bal: <strong className="text-slate-900">₹{formatCurrency(t.balanceAfter)}</strong>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Structured Table (md+) */}
            <div className="hidden md:block overflow-x-auto thin-scrollbar">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase tracking-wider whitespace-nowrap">
                    <th className="py-3 px-5">Type</th>
                    <th className="py-3 px-5">Amount</th>
                    <th className="py-3 px-5">Description &amp; Reference</th>
                    <th className="py-3 px-5">Date &amp; Time</th>
                    <th className="py-3 px-5">Balance After</th>
                    <th className="py-3 px-5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  {filteredTxns.map((t) => {
                    const isCredit = t.type === "CREDIT";
                    const dateFormatted = new Date(t.createdAt).toLocaleString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                      hour12: true,
                    });

                    return (
                      <tr key={t._id} className="hover:bg-slate-50/70 transition-colors">
                        {/* Type Badge */}
                        <td className="py-3.5 px-5 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold shadow-2xs ${
                              isCredit
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-300"
                                : "bg-amber-50 text-amber-700 border border-amber-300"
                            }`}
                          >
                            {isCredit ? <ArrowDownLeft size={12} className="stroke-[2.5]" /> : <ArrowUpRight size={12} className="stroke-[2.5]" />}
                            {t.type}
                          </span>
                        </td>

                        {/* Amount */}
                        <td className="py-3.5 px-5 font-bold whitespace-nowrap">
                          <span
                            className={
                              t.status === "REVERSED"
                                ? "text-slate-400 line-through"
                                : isCredit
                                ? "text-emerald-600 font-extrabold"
                                : "text-slate-900 font-extrabold"
                            }
                          >
                            {isCredit ? "+" : "-"}₹{formatCurrency(t.amount)}
                          </span>
                        </td>

                        {/* Description & Reference */}
                        <td className="py-3.5 px-5 max-w-xs min-w-[200px]">
                          <p className="font-bold text-slate-800 line-clamp-1">{t.description}</p>
                          <div className="flex flex-wrap items-center gap-2 mt-1 text-[10.5px] text-slate-500">
                            {t.paymentId && (
                              <span className="font-mono bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded text-[10px] text-slate-600 font-medium">
                                {t.paymentId}
                              </span>
                            )}
                            {t.orderId && (
                              <span className="font-mono text-slate-400 text-[10.5px]">
                                Order: {t.orderId.substring(0, 16)}...
                              </span>
                            )}
                            {t.sessionId && (
                              <span className="text-[#0755E8] font-bold">
                                Session: {t.sessionId}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Date */}
                        <td className="py-3.5 px-5 text-slate-500 font-medium whitespace-nowrap">
                          {dateFormatted}
                        </td>

                        {/* Balance After */}
                        <td className="py-3.5 px-5 font-bold text-slate-800 whitespace-nowrap">
                          ₹{formatCurrency(t.balanceAfter)}
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          {t.status === "REVERSED" ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold text-slate-600 bg-slate-100 border border-slate-200">
                              <Undo2 size={12} className="text-slate-500" />
                              Reversed
                            </span>
                          ) : t.status === "PENDING" ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-300">
                              <Clock size={12} className="text-amber-600" />
                              Processing
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-300">
                              <CheckCircle2 size={12} className="text-emerald-600" />
                              Completed
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
