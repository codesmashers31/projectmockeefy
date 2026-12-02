import { useState, useEffect, useCallback } from "react";
import { useAuth } from "../../context/AuthContext";
import { useDataSync } from "../../context/SocketContext";
import axios from "../../lib/axios";
import { toast } from "sonner";
import ExpertPageSkeleton from "../../components/ExpertPageSkeleton";
import {
  Wallet,
  ArrowUpRight,
  Landmark,
  Smartphone,
  PlusCircle,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  Lock
} from "lucide-react";

interface PayoutMethod {
  _id: string;
  type: 'bank' | 'upi' | 'wallet';
  details: {
    accountNumber?: string;
    ifscCode?: string;
    accountName?: string;
    upiId?: string;
  };
  isDefault: boolean;
}

interface Summary {
  currentBalance: number;
  frozenBalance: number;
  totalEarnings: number;
  pendingPayouts: number;
  completedPayouts: number;
  minWithdrawalAmount?: number;
}

interface PayoutHistory {
  _id: string;
  amount: number;
  status: string;
  createdAt: string;
  methodId?: {
    type: string;
    details: any;
  };
  payoutMethodType?: string;
  accountNumber?: string;
  upiId?: string;
  razorpayPayoutId?: string;
  failureReason?: string;
  adminRemarks?: string;
}

export default function WithdrawalPage() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const [methods, setMethods] = useState<PayoutMethod[]>([]);
  const [summary, setSummary] = useState<Summary>({
    currentBalance: 0,
    frozenBalance: 0,
    totalEarnings: 0,
    pendingPayouts: 0,
    completedPayouts: 0
  });
  const [minWithdrawalAmount, setMinWithdrawalAmount] = useState<number>(5);
  const isEligibleToWithdraw = summary.currentBalance >= minWithdrawalAmount && summary.currentBalance > 0;
  const [loading, setLoading] = useState(true);
  const [selectedMethodId, setSelectedMethodId] = useState<string>('');
  const [amount, setAmount] = useState<number | ''>('');
  const [withdrawing, setWithdrawing] = useState(false);
  const [history, setHistory] = useState<PayoutHistory[]>([]);
  const [withdrawalMode, setWithdrawalMode] = useState<'saved' | 'manual'>('saved');
  const [manualMethodType, setManualMethodType] = useState<'bank' | 'upi'>('bank');
  const [manualDetails, setManualDetails] = useState({
    accountNumber: '',
    ifscCode: '',
    accountHolderName: '',
    upiId: ''
  });

  // Add Method State
  const [isAddingMethod, setIsAddingMethod] = useState(false);
  const [newMethodType, setNewMethodType] = useState<'bank' | 'upi'>('bank');
  const [newMethodDetails, setNewMethodDetails] = useState({
    accountNumber: '',
    ifscCode: '',
    accountName: '',
    upiId: ''
  });
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [addingMethod, setAddingMethod] = useState(false);

  const formatCurrency = (amount: number) => {
    const rounded = Math.round((Number(amount || 0) + Number.EPSILON) * 100) / 100;
    return rounded.toLocaleString('en-IN', { maximumFractionDigits: 2 });
  };

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const userId = user?.id || user?._id;
      const [summaryRes, methodsRes, historyRes, configRes] = await Promise.all([
        axios.get(`/api/payouts/summary/${userId}`),
        axios.get(`/api/payouts/methods/${userId}`),
        axios.get(`/api/payouts/history/${userId}`),
        axios.get('/api/payouts/config').catch(() => null)
      ]);

      if (summaryRes.data.success) {
        setSummary(summaryRes.data.data);
        if (summaryRes.data.data.minWithdrawalAmount) {
          setMinWithdrawalAmount(summaryRes.data.data.minWithdrawalAmount);
        }
      }
      if (configRes?.data?.success && configRes.data.data?.minWithdrawalAmount) {
        setMinWithdrawalAmount(configRes.data.data.minWithdrawalAmount);
      }
      if (methodsRes.data.success) {
        setMethods(methodsRes.data.data);
        const defaultMethod = methodsRes.data.data.find((m: PayoutMethod) => m.isDefault);
        if (defaultMethod) {
          setSelectedMethodId(defaultMethod._id);
        } else if (methodsRes.data.data.length > 0) {
          setSelectedMethodId(methodsRes.data.data[0]._id);
        }
      }
      if (historyRes.data.success) {
        setHistory(historyRes.data.data);
      }
    } catch (error) {
      console.error("Error fetching payout details:", error);
      toast.error("Failed to load payout details.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user, fetchData]);

  useDataSync(["WALLET_UPDATED", "SESSION_UPDATED", "RECONNECTED"], () => {
    if (user) {
      fetchData();
    }
  });

  const handleWithdraw = async () => {
    if (summary.currentBalance < minWithdrawalAmount) {
      toast.error(`Your available balance (₹${summary.currentBalance.toLocaleString()}) is below the minimum withdrawal amount of ₹${minWithdrawalAmount.toLocaleString()}.`);
      return;
    }

    const numAmount = Number(amount);
    if (!amount || isNaN(numAmount) || numAmount < minWithdrawalAmount) {
      toast.error(`Minimum withdrawal amount is ₹${minWithdrawalAmount}`);
      return;
    }
    if (numAmount > summary.currentBalance) {
      toast.error(`Insufficient balance. You cannot withdraw more than your available balance of ₹${summary.currentBalance.toLocaleString()}.`);
      return;
    }

    // Check if there is already a pending payout request in history
    const hasPending = history.some(p => ['PENDING', 'PROCESSING', 'HOLD'].includes(p.status));
    if (hasPending) {
      toast.error("You already have an active payout request in processing. Please wait until Wednesday for its resolution.");
      return;
    }

    const payload: any = {
      expertId: user?.id || user?._id,
      amount: numAmount
    };

    if (withdrawalMode === 'saved') {
      if (!selectedMethodId) {
        toast.error("Please select a saved payout method.");
        return;
      }
      payload.methodId = selectedMethodId;
    } else {
      payload.payoutMethodType = manualMethodType;
      if (manualMethodType === 'bank') {
        if (!manualDetails.accountNumber || !manualDetails.ifscCode || !manualDetails.accountHolderName) {
          toast.error("Please fill in all manual bank account details.");
          return;
        }
        payload.accountNumber = manualDetails.accountNumber;
        payload.ifscCode = manualDetails.ifscCode;
        payload.accountHolderName = manualDetails.accountHolderName;
      } else {
        if (!manualDetails.upiId) {
          toast.error("Please enter a valid manual UPI ID.");
          return;
        }
        payload.upiId = manualDetails.upiId;
      }
    }

    try {
      setWithdrawing(true);
      const res = await axios.post('/api/payouts/request', payload);

      if (res.data.success) {
        toast.success("Withdrawal request submitted! Payouts are manually reviewed and processed every Wednesday.");
        setAmount('');
        setManualDetails({ accountNumber: '', ifscCode: '', accountHolderName: '', upiId: '' });
        fetchData(); // Refresh balances
      }
    } catch (error: any) {
      const errorData = error.response?.data;
      const errorMessage = errorData?.message || "Failed to initiate withdrawal.";
      toast.error(errorMessage);
    } finally {
      setWithdrawing(false);
    }
  };

  const handleSetDefault = async (methodId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const res = await axios.put(`/api/payouts/method/${methodId}/default`, {
        userId: user?.id || user?._id
      });
      if (res.data.success) {
        toast.success("Default method updated.");
        fetchData();
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to update default method.");
    }
  };

  const handleSendOtp = async () => {
    if (newMethodType === 'bank') {
      if (!newMethodDetails.accountNumber || !newMethodDetails.ifscCode || !newMethodDetails.accountName) {
        return toast.error("Please fill in all bank details.");
      }
    } else {
      if (!newMethodDetails.upiId) {
        return toast.error("Please enter a valid UPI ID.");
      }
    }

    try {
      setAddingMethod(true);
      const res = await axios.post('/api/auth/send-otp', {
        email: user?.email,
        type: 'payout'
      });
      if (res.data.success) {
        setOtpSent(true);
        toast.success("OTP sent to your registered email.");
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to send OTP.");
    } finally {
      setAddingMethod(false);
    }
  };

  const handleAddMethod = async () => {
    if (!otp) {
      return toast.error("Please enter the OTP.");
    }

    try {
      setAddingMethod(true);
      const payload = {
        userId: user?.id || user?._id,
        email: user?.email,
        otp,
        type: newMethodType,
        details: newMethodType === 'bank' ? {
          accountNumber: newMethodDetails.accountNumber,
          ifscCode: newMethodDetails.ifscCode,
          accountName: newMethodDetails.accountName
        } : {
          upiId: newMethodDetails.upiId
        },
        isDefault: methods.length === 0
      };

      const res = await axios.post('/api/payouts/method', payload);
      
      if (res.data.success) {
        toast.success("Payout method added securely!");
        setIsAddingMethod(false);
        setOtpSent(false);
        setOtp('');
        setNewMethodDetails({ accountNumber: '', ifscCode: '', accountName: '', upiId: '' });
        fetchData();
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to add payout method. Invalid OTP.");
    } finally {
      setAddingMethod(false);
    }
  };

  if (isAuthLoading || loading) {
    return <ExpertPageSkeleton variant="finance" />;
  }

  return (
    <div className="w-full space-y-5 sm:space-y-6 font-sans text-left animate-in fade-in duration-200">
      {/* 1. EXECUTIVE PAGE HEADER CARD */}
      <div className="bg-white border border-slate-300 rounded-2xl p-5 sm:p-6 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.08),0_1px_3px_rgba(15,23,42,0.06)] relative overflow-hidden">
        <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#0755E8]/30 to-transparent" />
        <header className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#0755E8]/10 text-[#0755E8] flex items-center justify-center border border-[#0755E8]/20 shadow-2xs shrink-0">
              <Wallet className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                  Earnings &amp; Withdrawals
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-[#0755E8]/10 text-[#0755E8] border border-[#0755E8]/20 shadow-2xs">
                  Payouts
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Manage your payout methods, weekly audit schedules, and withdraw your wallet balance.
              </p>
            </div>
          </div>

          {/* Right Header Badges */}
          <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200/90 shadow-2xs text-xs font-black text-slate-800">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Balance: ₹{formatCurrency(summary.currentBalance)}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-300 shadow-2xs text-xs font-black text-emerald-800">
              <span>Total Earned: ₹{formatCurrency(summary.totalEarnings)}</span>
            </span>
          </div>
        </header>
      </div>

      {/* 2. WEEKLY PAYOUT POLICY BANNER */}
      <div className="bg-gradient-to-r from-blue-50/90 via-indigo-50/40 to-white border border-blue-200/90 rounded-2xl p-4 sm:p-5 flex items-start gap-3.5 shadow-2xs relative overflow-hidden">
        <div className="w-9 h-9 rounded-xl bg-[#0755E8]/10 border border-[#0755E8]/20 text-[#0755E8] flex items-center justify-center shrink-0 shadow-2xs mt-0.5">
          <Clock className="w-4.5 h-4.5 stroke-[2.2]" />
        </div>
        <div className="space-y-1">
          <h4 className="text-xs sm:text-sm font-black text-slate-900 flex items-center gap-2">
            <span>Weekly Wednesday Payout Policy</span>
            <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider bg-[#0755E8]/10 text-[#0755E8] border border-[#0755E8]/20">
              Platform Schedule
            </span>
          </h4>
          <p className="text-xs text-slate-600 leading-relaxed font-medium">
            Payout requests are verified, audited, and processed manually every week on <strong className="text-slate-900 font-bold">Wednesday</strong> after validating completed sessions and payment settlements. To receive your payout this week, please submit your withdrawal request before Wednesday 10:00 AM IST. Payouts are manually audited to maintain platform ledger security.
          </p>
        </div>
      </div>

      {/* 3. THREE BALANCED MODERN KPI STATS CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4">
        {/* Card 1: Available Balance */}
        <div className="group bg-white rounded-2xl p-5 sm:p-6 border border-slate-300 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.08),0_1px_3px_rgba(15,23,42,0.06)] hover:shadow-[0_8px_20px_-4px_rgba(15,23,42,0.12)] transition-all duration-200 flex flex-col min-w-0 min-h-[150px] relative overflow-hidden">
          <div className="flex justify-between items-start mb-3">
            <div>
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Available Balance</p>
              <h3 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">₹{formatCurrency(summary.currentBalance)}</h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
              <Wallet className="w-5 h-5 stroke-[2.2]" />
            </div>
          </div>
          <div className="mt-auto pt-3 border-t border-slate-100 flex justify-between items-center flex-wrap gap-2">
            <span className={`text-xs font-bold flex items-center gap-1.5 ${!isEligibleToWithdraw ? 'text-amber-700' : 'text-emerald-700'}`}>
              {!isEligibleToWithdraw ? <Lock className="w-3.5 h-3.5 text-amber-600" /> : <AlertCircle className="w-3.5 h-3.5 text-emerald-600" />}
              <span>Min: ₹{formatCurrency(minWithdrawalAmount)}</span>
              {!isEligibleToWithdraw && (
                <span className="text-[10px] font-black uppercase tracking-wider bg-amber-100 text-amber-900 px-2 py-0.5 rounded-md border border-amber-300 shadow-2xs ml-0.5">
                  Below Min
                </span>
              )}
            </span>
            <span className="text-xs font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200/80 shadow-2xs">
              Frozen: ₹{formatCurrency(summary.frozenBalance || 0)}
            </span>
          </div>
        </div>

        {/* Card 2: Total Earnings */}
        <div className="group bg-white rounded-2xl p-5 sm:p-6 border border-slate-300 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.08),0_1px_3px_rgba(15,23,42,0.06)] hover:shadow-[0_8px_20px_-4px_rgba(15,23,42,0.12)] transition-all duration-200 flex flex-col min-w-0 min-h-[150px] relative overflow-hidden">
          <div className="flex justify-between items-start mb-3">
            <div>
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Total Earnings</p>
              <h3 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">₹{formatCurrency(summary.totalEarnings)}</h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#0755E8] text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
              <ArrowUpRight className="w-5 h-5 stroke-[2.2]" />
            </div>
          </div>
          <div className="mt-auto pt-3 border-t border-slate-100">
            <span className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
              <span>All time earnings</span>
            </span>
          </div>
        </div>

        {/* Card 3: Pending Payouts */}
        <div className="group bg-white rounded-2xl p-5 sm:p-6 border border-slate-300 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.08),0_1px_3px_rgba(15,23,42,0.06)] hover:shadow-[0_8px_20px_-4px_rgba(15,23,42,0.12)] transition-all duration-200 flex flex-col min-w-0 min-h-[150px] relative overflow-hidden">
          <div className="flex justify-between items-start mb-3">
            <div>
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Pending Payouts</p>
              <h3 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">₹{formatCurrency(summary.pendingPayouts)}</h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
              <Clock className="w-5 h-5 stroke-[2.2]" />
            </div>
          </div>
          <div className="mt-auto pt-3 border-t border-slate-100">
            <span className="text-xs font-bold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-300 shadow-2xs inline-block">
              Processing
            </span>
          </div>
        </div>
      </div>

      {/* 4. TWO-COLUMN WORKFLOW: REQUEST WITHDRAWAL & PAYOUT METHODS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-6">
        {/* Left Column: Withdrawal Section */}
        <div className="bg-white border border-slate-300 rounded-2xl p-5 sm:p-6 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.08),0_1px_3px_rgba(15,23,42,0.06)] flex flex-col relative overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#0755E8]/30 to-transparent" />
          <div className="flex items-center justify-between mb-6 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 flex items-center justify-center shadow-2xs">
                <ArrowUpRight className="w-4 h-4 stroke-[2.2]" />
              </div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">Request Withdrawal</h2>
            </div>
            {!isEligibleToWithdraw && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-300 shadow-2xs">
                <Lock className="w-3.5 h-3.5 text-amber-600" />
                <span>Balance Below Min</span>
              </span>
            )}
          </div>

          {!isEligibleToWithdraw ? (
            <div className="space-y-5 my-auto py-2">
              <div className="bg-gradient-to-b from-amber-50/60 to-slate-50/40 border border-amber-200/90 rounded-2xl p-5 sm:p-6 flex flex-col items-center text-center shadow-2xs">
                <div className="w-14 h-14 rounded-2xl bg-amber-100 border border-amber-200 text-amber-700 flex items-center justify-center shadow-2xs mb-3.5">
                  <Lock className="w-7 h-7 stroke-[2.2]" />
                </div>
                <h3 className="text-base font-black text-slate-900 mb-1.5">
                  Withdrawal Requests Locked
                </h3>
                <p className="text-xs text-slate-600 max-w-md leading-relaxed mb-5 font-medium">
                  Withdrawal requests can only be processed when your available balance is greater than the minimum threshold of <strong className="text-slate-950 font-bold">₹{minWithdrawalAmount.toLocaleString()}</strong> configured by the admin.
                </p>

                {/* Progress bar towards unlock */}
                <div className="w-full bg-white border border-slate-200 rounded-xl p-4 text-left space-y-2.5 shadow-2xs">
                  <div className="flex justify-between items-center text-xs font-semibold">
                    <span className="text-slate-500">Current Available Balance</span>
                    <span className="text-slate-900 font-extrabold font-mono">₹{summary.currentBalance.toLocaleString()} <span className="text-slate-400 font-medium">/ ₹{minWithdrawalAmount.toLocaleString()}</span></span>
                  </div>
                  <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden border border-slate-200/60">
                    <div 
                      className="bg-gradient-to-r from-amber-400 to-amber-500 h-full rounded-full transition-all duration-500" 
                      style={{ width: `${Math.min(100, Math.max(0, (summary.currentBalance / minWithdrawalAmount) * 100))}%` }}
                    />
                  </div>
                  <div className="flex justify-between items-center text-[11px] font-semibold">
                    <span className="text-slate-500 font-mono">Admin Threshold: ₹{minWithdrawalAmount.toLocaleString()}</span>
                    <span className="text-amber-800 font-bold font-mono">
                      ₹{Math.max(0, minWithdrawalAmount - summary.currentBalance).toLocaleString()} more required
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-3.5 sm:p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3 text-xs text-slate-600 leading-relaxed font-medium">
                <AlertCircle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                <p>
                  Conduct more candidate sessions to build your wallet balance. Once your balance reaches or exceeds <strong className="text-slate-800 font-bold">₹{minWithdrawalAmount.toLocaleString()}</strong>, the withdrawal request form will be unlocked automatically.
                </p>
              </div>

              <button
                type="button"
                disabled
                className="w-full bg-slate-100 text-slate-400 border border-slate-200 text-xs sm:text-sm font-bold py-3.5 rounded-xl cursor-not-allowed flex items-center justify-center gap-2 select-none shadow-none"
              >
                <Lock className="w-4 h-4" />
                <span>Minimum Balance ₹{minWithdrawalAmount.toLocaleString()} Required to Process</span>
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">Amount (₹)</label>
                  {summary.currentBalance >= minWithdrawalAmount && (
                    <button
                      type="button"
                      onClick={() => setAmount(summary.currentBalance)}
                      className="text-xs font-bold text-[#0755E8] hover:underline cursor-pointer"
                    >
                      Withdraw All (₹{summary.currentBalance.toLocaleString()})
                    </button>
                  )}
                </div>
                <input 
                  type="number" 
                  min={minWithdrawalAmount}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value === '' ? '' : Number(e.target.value))}
                  placeholder={`Enter amount (min ₹${minWithdrawalAmount})`}
                  className={`w-full text-lg sm:text-xl font-bold text-slate-900 border rounded-xl px-4 py-3 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 transition-all placeholder:font-medium placeholder:text-slate-400 shadow-2xs ${
                    amount !== '' && (Number(amount) < minWithdrawalAmount || Number(amount) > summary.currentBalance)
                      ? 'border-red-400 focus:ring-red-400 focus:border-red-400 bg-red-50/20'
                      : 'border-slate-300 focus:ring-[#0755E8]/20 focus:border-[#0755E8]'
                  }`}
                />
                {amount !== '' && Number(amount) < minWithdrawalAmount && (
                  <p className="text-xs font-semibold text-red-600 mt-1.5 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" /> Amount must be at least ₹{minWithdrawalAmount} (admin configured minimum).
                  </p>
                )}
                {amount !== '' && Number(amount) > summary.currentBalance && (
                  <p className="text-xs font-semibold text-red-600 mt-1.5 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" /> Amount cannot exceed your available balance of ₹{summary.currentBalance.toLocaleString()}.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">Withdrawal Mode</label>
                <div className="flex gap-2 p-1 bg-slate-100 border border-slate-200/80 rounded-xl shadow-2xs">
                  <button
                    type="button"
                    onClick={() => setWithdrawalMode('saved')}
                    className={`flex-1 text-xs font-bold py-2 rounded-lg transition-all cursor-pointer ${
                      withdrawalMode === 'saved'
                        ? 'bg-white text-[#0755E8] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Use Saved Method
                  </button>
                  <button
                    type="button"
                    onClick={() => setWithdrawalMode('manual')}
                    className={`flex-1 text-xs font-bold py-2 rounded-lg transition-all cursor-pointer ${
                      withdrawalMode === 'manual'
                        ? 'bg-white text-[#0755E8] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Enter Manually
                  </button>
                </div>
              </div>

              {withdrawalMode === 'saved' ? (
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-3">Select Payout Method</label>
                  {methods.length === 0 ? (
                    <div className="text-xs text-amber-800 bg-amber-50 p-4 rounded-xl border border-amber-300 flex items-start gap-2 shadow-2xs font-medium">
                       <AlertCircle size={18} className="mt-0.5 shrink-0 text-amber-600" />
                       <p>You need to add a payout method before withdrawing.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {methods.map(method => (
                        <div 
                          key={method._id} 
                          onClick={() => setSelectedMethodId(method._id)}
                          className={`cursor-pointer p-4 border rounded-xl flex items-center justify-between transition-all shadow-2xs ${selectedMethodId === method._id ? 'border-[#0755E8] bg-blue-50/40 ring-1 ring-[#0755E8]' : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'}`}
                        >
                          <div className="flex items-center gap-3">
                            <div className={`p-2.5 rounded-xl ${method.type === 'bank' ? 'bg-indigo-100/60 text-indigo-700' : 'bg-emerald-100/60 text-emerald-700'}`}>
                              {method.type === 'bank' ? <Landmark size={20} /> : <Smartphone size={20} />}
                            </div>
                            <div>
                              <p className="font-bold text-slate-900 text-sm">
                                {method.type === 'bank' ? 'Bank Transfer' : 'UPI Transfer'}
                              </p>
                              <p className="text-xs text-slate-500 font-medium mt-0.5">
                                {method.type === 'bank' ? `A/c ending in ${method.details.accountNumber?.slice(-4)}` : method.details.upiId}
                              </p>
                            </div>
                          </div>
                          <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${selectedMethodId === method._id ? 'border-[#0755E8] bg-[#0755E8]' : 'border-slate-300'}`}>
                            {selectedMethodId === method._id && <div className="w-2 h-2 bg-white rounded-full"></div>}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4 border border-slate-200 rounded-xl p-4 bg-slate-50/50 shadow-2xs">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">Preferred Payout Method</label>
                    <div className="flex gap-4">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input 
                          type="radio" 
                          checked={manualMethodType === 'bank'} 
                          onChange={() => setManualMethodType('bank')} 
                          className="text-[#0755E8] focus:ring-[#0755E8]" 
                        />
                        <span className="text-xs font-bold text-slate-700">Bank Transfer</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input 
                          type="radio" 
                          checked={manualMethodType === 'upi'} 
                          onChange={() => setManualMethodType('upi')} 
                          className="text-[#0755E8] focus:ring-[#0755E8]" 
                        />
                        <span className="text-xs font-bold text-slate-700">UPI ID</span>
                      </label>
                    </div>
                  </div>

                  {manualMethodType === 'bank' ? (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Account Holder Name</label>
                        <input 
                          type="text" 
                          value={manualDetails.accountHolderName} 
                          onChange={e => setManualDetails({...manualDetails, accountHolderName: e.target.value})} 
                          className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white focus:ring-2 focus:ring-[#0755E8]/20 focus:border-[#0755E8] outline-none font-medium text-slate-900 shadow-2xs" 
                          placeholder="e.g. John Doe" 
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Bank Account Number</label>
                        <input 
                          type="text" 
                          value={manualDetails.accountNumber} 
                          onChange={e => setManualDetails({...manualDetails, accountNumber: e.target.value})} 
                          className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white focus:ring-2 focus:ring-[#0755E8]/20 focus:border-[#0755E8] outline-none font-medium text-slate-900 shadow-2xs" 
                          placeholder="e.g. 1234567890" 
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">IFSC Code</label>
                        <input 
                          type="text" 
                          value={manualDetails.ifscCode} 
                          onChange={e => setManualDetails({...manualDetails, ifscCode: e.target.value})} 
                          className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white focus:ring-2 focus:ring-[#0755E8]/20 focus:border-[#0755E8] outline-none font-medium text-slate-900 shadow-2xs" 
                          placeholder="e.g. SBIN0001234" 
                        />
                      </div>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1">UPI ID</label>
                      <input 
                        type="text" 
                        value={manualDetails.upiId} 
                        onChange={e => setManualDetails({...manualDetails, upiId: e.target.value})} 
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white focus:ring-2 focus:ring-[#0755E8]/20 focus:border-[#0755E8] outline-none font-medium text-slate-900 shadow-2xs" 
                        placeholder="e.g. john@upi" 
                      />
                    </div>
                  )}
                </div>
              )}

              {history.some(p => ['PENDING', 'PROCESSING', 'HOLD'].includes(p.status)) && (
                <div className="text-xs text-red-800 bg-red-50 p-4 rounded-xl border border-red-200 flex items-start gap-2.5 shadow-2xs">
                   <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-600" />
                   <p className="font-semibold leading-relaxed">
                     Active Request Pending: You already have a pending withdrawal request in auditing. Further requests are blocked until the current request is resolved.
                   </p>
                </div>
              )}

              <button 
                onClick={handleWithdraw}
                disabled={
                  withdrawing || 
                  history.some(p => ['PENDING', 'PROCESSING', 'HOLD'].includes(p.status)) || 
                  summary.currentBalance < minWithdrawalAmount ||
                  !amount || 
                  Number(amount) < minWithdrawalAmount || 
                  Number(amount) > summary.currentBalance ||
                  (withdrawalMode === 'saved' && methods.length === 0)
                }
                className="w-full bg-[#0755E8] hover:bg-blue-700 text-white text-sm sm:text-base font-bold py-3.5 rounded-xl shadow-xs transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-4 cursor-pointer active:scale-95"
              >
                {withdrawing ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    <span>Processing...</span>
                  </>
                ) : summary.currentBalance < minWithdrawalAmount ? (
                  <>Minimum Balance ₹{minWithdrawalAmount.toLocaleString()} Required</>
                ) : !amount || Number(amount) < minWithdrawalAmount ? (
                  <>Enter at least ₹{minWithdrawalAmount.toLocaleString()}</>
                ) : Number(amount) > summary.currentBalance ? (
                  <>Amount Exceeds Available Balance</>
                ) : (
                  <>Withdraw Funds</>
                )}
              </button>

              <div className="mt-5 pt-4 border-t border-slate-100">
                 <div className="flex gap-2 items-start text-xs text-slate-500 leading-relaxed font-medium">
                    <AlertCircle className="w-4 h-4 shrink-0 text-slate-400 mt-0.5" />
                    <p>
                      <strong className="text-slate-800 font-bold">Important Note:</strong> Please ensure your selected bank or UPI details are absolutely correct. We process payouts automatically to the selected method and are not responsible for funds lost due to incorrect account information.
                    </p>
                 </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Payout Methods Management */}
        <div className="bg-white border border-slate-300 rounded-2xl p-5 sm:p-6 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.08),0_1px_3px_rgba(15,23,42,0.06)] h-fit relative overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#0755E8]/30 to-transparent" />
          <div className="flex items-center justify-between mb-6 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 flex items-center justify-center shadow-2xs">
                <Landmark className="w-4 h-4 stroke-[2.2]" />
              </div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">Payout Methods</h3>
            </div>
            {!isAddingMethod && (
              <button 
                onClick={() => setIsAddingMethod(true)}
                className="flex items-center gap-1.5 text-xs font-bold text-[#0755E8] hover:text-blue-700 bg-[#0755E8]/10 hover:bg-[#0755E8]/20 border border-[#0755E8]/20 px-3 py-1.5 rounded-xl transition-all shadow-2xs active:scale-95 cursor-pointer"
              >
                <PlusCircle className="w-4 h-4 stroke-[2.2]" />
                <span>Add New</span>
              </button>
            )}
          </div>

          <div className="space-y-3">
             {methods.length === 0 ? (
               <div className="text-center py-8 px-4 bg-slate-50 border border-slate-200 rounded-xl shadow-2xs">
                 <Landmark className="w-8 h-8 text-slate-300 mx-auto mb-3" />
                 <p className="text-xs text-slate-500 font-medium">No payout methods available.</p>
               </div>
             ) : (
               methods.map(method => (
                 <div key={method._id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 border border-slate-200 rounded-xl hover:border-slate-300 hover:bg-slate-50/60 transition-all shadow-2xs">
                    <div className="flex items-center gap-3.5">
                      <div className={`p-2.5 rounded-xl border ${method.type === 'bank' ? 'bg-indigo-100/60 text-indigo-700 border-indigo-200' : 'bg-emerald-100/60 text-emerald-700 border-emerald-200'}`}>
                          {method.type === 'bank' ? <Landmark size={20} /> : <Smartphone size={20} />}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-black text-slate-900">{method.type === 'bank' ? 'Bank Account' : 'UPI'}</p>
                          {method.isDefault && (
                            <span className="bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider shadow-2xs">Default</span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 font-medium mt-0.5">
                          {method.type === 'bank' ? `${method.details.accountName} (..${method.details.accountNumber?.slice(-4)})` : method.details.upiId}
                        </p>
                      </div>
                    </div>
                    
                    {!method.isDefault && (
                      <button 
                        onClick={(e) => handleSetDefault(method._id, e)}
                        className="text-xs font-bold text-slate-700 hover:text-[#0755E8] bg-white border border-slate-300 hover:border-[#0755E8]/40 px-3 py-1.5 rounded-xl transition-all shadow-2xs self-start sm:self-auto cursor-pointer active:scale-95"
                      >
                        Make Default
                      </button>
                    )}
                 </div>
               ))
             )}
          </div>

          {isAddingMethod && (
            <div className="mt-5 border border-slate-300 rounded-xl p-5 bg-slate-50/70 relative shadow-2xs">
              <button 
                onClick={() => { setIsAddingMethod(false); setOtpSent(false); }}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 cursor-pointer p-1"
              >
                <XCircle className="w-5 h-5" />
              </button>
              <h4 className="font-black text-slate-900 text-sm mb-4">Add Payout Method</h4>
              
              {!otpSent ? (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">Method Type</label>
                    <div className="flex gap-4">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input type="radio" checked={newMethodType === 'bank'} onChange={() => setNewMethodType('bank')} className="text-[#0755E8] focus:ring-[#0755E8]" />
                        <span className="text-xs font-bold text-slate-700">Bank Account</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input type="radio" checked={newMethodType === 'upi'} onChange={() => setNewMethodType('upi')} className="text-[#0755E8] focus:ring-[#0755E8]" />
                        <span className="text-xs font-bold text-slate-700">UPI ID</span>
                      </label>
                    </div>
                  </div>
                  
                  {newMethodType === 'bank' ? (
                    <>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Account Number</label>
                        <input type="text" value={newMethodDetails.accountNumber} onChange={e => setNewMethodDetails({...newMethodDetails, accountNumber: e.target.value})} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white focus:ring-2 focus:ring-[#0755E8]/20 focus:border-[#0755E8] shadow-2xs font-medium text-slate-900" placeholder="e.g. 1234567890" />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">IFSC Code</label>
                        <input type="text" value={newMethodDetails.ifscCode} onChange={e => setNewMethodDetails({...newMethodDetails, ifscCode: e.target.value})} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white focus:ring-2 focus:ring-[#0755E8]/20 focus:border-[#0755E8] shadow-2xs font-medium text-slate-900" placeholder="e.g. SBIN0001234" />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Account Holder Name</label>
                        <input type="text" value={newMethodDetails.accountName} onChange={e => setNewMethodDetails({...newMethodDetails, accountName: e.target.value})} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white focus:ring-2 focus:ring-[#0755E8]/20 focus:border-[#0755E8] shadow-2xs font-medium text-slate-900" placeholder="e.g. John Doe" />
                      </div>
                    </>
                  ) : (
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1">UPI ID</label>
                      <input type="text" value={newMethodDetails.upiId} onChange={e => setNewMethodDetails({...newMethodDetails, upiId: e.target.value})} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white focus:ring-2 focus:ring-[#0755E8]/20 focus:border-[#0755E8] shadow-2xs font-medium text-slate-900" placeholder="e.g. john@upi" />
                    </div>
                  )}

                  <button 
                    onClick={handleSendOtp}
                    disabled={addingMethod}
                    className="w-full bg-[#0755E8] hover:bg-blue-700 text-white font-bold py-2.5 rounded-xl mt-2 transition-all shadow-xs disabled:opacity-50 text-xs cursor-pointer active:scale-95"
                  >
                    {addingMethod ? "Sending OTP..." : "Send Verification OTP"}
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="bg-blue-50 text-[#0755E8] border border-blue-200 p-3 rounded-xl text-xs flex gap-2 font-medium">
                    <CheckCircle className="w-4 h-4 shrink-0 mt-0.5 text-blue-600" />
                    <p>OTP sent to <strong>{user?.email}</strong>. Please check your inbox.</p>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Enter 6-digit OTP</label>
                    <input 
                      type="text" 
                      value={otp} 
                      onChange={e => setOtp(e.target.value)} 
                      maxLength={6}
                      className="w-full border border-slate-300 rounded-xl px-3 py-2 text-center tracking-widest text-lg font-black focus:ring-2 focus:ring-[#0755E8]/20 focus:border-[#0755E8] shadow-2xs bg-white" 
                      placeholder="••••••" 
                    />
                  </div>
                  <button 
                    onClick={handleAddMethod}
                    disabled={addingMethod || otp.length < 6}
                    className="w-full bg-[#0755E8] hover:bg-blue-700 text-white font-bold py-2.5 rounded-xl mt-2 transition-all disabled:opacity-50 flex justify-center items-center gap-2 text-xs shadow-xs cursor-pointer active:scale-95"
                  >
                    {addingMethod ? "Verifying..." : "Verify & Save Method"}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 5. PAYOUT HISTORY SECTION */}
      <div className="bg-white border border-slate-300 rounded-2xl shadow-[0_2px_8px_-2px_rgba(15,23,42,0.08),0_1px_3px_rgba(15,23,42,0.06)] mt-6 sm:mt-8 overflow-hidden relative">
        <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#0755E8]/30 to-transparent" />
        <div className="p-5 sm:p-6 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 flex items-center justify-center shadow-2xs">
              <Clock className="w-4 h-4 stroke-[2.2]" />
            </div>
            <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">Recent Payouts</h3>
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="px-5 sm:px-6 py-3.5 font-bold uppercase tracking-wider text-[11px]">Date</th>
                <th className="px-5 sm:px-6 py-3.5 font-bold uppercase tracking-wider text-[11px]">Amount</th>
                <th className="px-5 sm:px-6 py-3.5 font-bold uppercase tracking-wider text-[11px]">Method</th>
                <th className="px-5 sm:px-6 py-3.5 font-bold uppercase tracking-wider text-[11px]">Status</th>
                <th className="px-5 sm:px-6 py-3.5 font-bold uppercase tracking-wider text-[11px]">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {history.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-slate-500 font-medium text-xs">
                    No payout history found.
                  </td>
                </tr>
              ) : (
                history.map((payout) => (
                  <tr key={payout._id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-5 sm:px-6 py-4 font-bold text-slate-900 text-xs sm:text-sm">
                      {new Date(payout.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric', month: 'short', year: 'numeric',
                        hour: '2-digit', minute: '2-digit'
                      })}
                    </td>
                    <td className="px-5 sm:px-6 py-4 font-black text-slate-900 text-sm sm:text-base font-mono">
                      ₹{payout.amount.toLocaleString()}
                    </td>
                    <td className="px-5 sm:px-6 py-4">
                      {payout.methodId ? (
                        <div className="flex items-center gap-2">
                          {payout.methodId.type === 'bank' ? <Landmark className="w-4 h-4 text-indigo-600" /> : <Smartphone className="w-4 h-4 text-emerald-600" />}
                          <span className="text-slate-700 font-bold text-xs">
                            {payout.methodId.type === 'bank' ? `Bank (..${payout.methodId.details?.accountNumber?.slice(-4) || ''})` : 'UPI'}
                          </span>
                        </div>
                      ) : payout.payoutMethodType ? (
                        <div className="flex items-center gap-2">
                          {payout.payoutMethodType === 'bank' ? <Landmark className="w-4 h-4 text-indigo-600" /> : <Smartphone className="w-4 h-4 text-emerald-600" />}
                          <span className="text-slate-700 font-bold text-xs">
                            {payout.payoutMethodType === 'bank' ? `Bank (..${payout.accountNumber?.slice(-4) || ''})` : 'UPI'}
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-400 text-xs">N/A</span>
                      )}
                    </td>
                    <td className="px-5 sm:px-6 py-4">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider shadow-2xs
                        ${(payout.status === 'COMPLETED' || payout.status === 'PAID') ? 'bg-emerald-50 text-emerald-700 border border-emerald-300' : 
                          (payout.status === 'FAILED' || payout.status === 'REVERSED' || payout.status === 'REJECTED') ? 'bg-red-50 text-red-700 border border-red-300' : 
                          'bg-amber-50 text-amber-800 border border-amber-300'}`}
                      >
                        {(payout.status === 'COMPLETED' || payout.status === 'PAID') ? <CheckCircle className="w-3.5 h-3.5 text-emerald-600" /> : 
                         (payout.status === 'FAILED' || payout.status === 'REJECTED') ? <XCircle className="w-3.5 h-3.5 text-red-600" /> : 
                         <Clock className="w-3.5 h-3.5 text-amber-600" />}
                        <span>{payout.status}</span>
                      </span>
                    </td>
                    <td className="px-5 sm:px-6 py-4 text-xs text-slate-500">
                      {payout.razorpayPayoutId && (
                        <div className="mb-0.5 font-medium">
                          <span className="font-bold text-slate-700">Ref:</span> {payout.razorpayPayoutId}
                        </div>
                      )}
                      {payout.adminRemarks && (
                        <div className="mb-0.5 font-medium text-slate-700">
                          <span className="font-bold">Note:</span> {payout.adminRemarks}
                        </div>
                      )}
                      {payout.failureReason && (
                        <div className="text-red-600 font-bold">
                          {payout.failureReason}
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
