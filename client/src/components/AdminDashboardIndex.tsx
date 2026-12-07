// src/pages/admin/Index.tsx
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "../lib/axios";
import AdminPageSkeleton, { AdminPageError } from "./AdminPageSkeleton";
import {
  Users,
  UserCheck,
  Calendar,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  Download,
  ExternalLink
} from "lucide-react";

interface TrendStat {
  direction: "up" | "down" | "flat";
  value: string;
}

interface DashboardStats {
  totalExperts: number;
  totalUsers: number;
  sessionsBooked: number;
  pendingExperts?: number;
  activeSessions?: number;
  totalRevenue?: number;
  selectedYear?: number;
  trends?: {
    users?: TrendStat;
    experts?: TrendStat;
    sessions?: TrendStat;
    revenue?: TrendStat;
  };
  recentUsers?: any[];
  topCategories?: { name: string; count: number }[];
  chartData?: number[];
}

const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export default function AdminDashboardIndex() {
  const navigate = useNavigate();
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [nowTime, setNowTime] = useState<string>(() => new Date().toLocaleTimeString());
  const [stats, setStats] = useState<DashboardStats>({
    totalExperts: 0,
    totalUsers: 0,
    sessionsBooked: 0,
    pendingExperts: 0,
    activeSessions: 0,
    totalRevenue: 0,
    recentUsers: [],
    topCategories: [],
    chartData: []
  });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    const id = setInterval(() => setNowTime(new Date().toLocaleTimeString()), 1000);
    return () => clearInterval(id);
  }, []);

  const fetchStats = useCallback(async (year = selectedYear) => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await axios.get(`/api/admin/stats`, { params: { year } });
      if (!res.data.success || !res.data.data) {
        throw new Error(res.data.message || "Failed to load dashboard statistics.");
      }
      setStats(res.data.data);
    } catch (error) {
      console.error("Failed to fetch admin stats:", error);
      setLoadError("Dashboard statistics could not be loaded. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, [selectedYear]);

  useEffect(() => {
    fetchStats(selectedYear);
  }, [fetchStats, selectedYear]);

  const handleExportReport = () => {
    const rows: string[][] = [
      ["Mockeefy Admin Platform Report", new Date().toISOString()],
      [],
      ["Metric", "Value", "30d Trend"],
      ["Total Candidates", String(stats.totalUsers), stats.trends?.users?.value || "0%"],
      ["Total Experts", String(stats.totalExperts), stats.trends?.experts?.value || "0%"],
      ["Total Sessions", String(stats.sessionsBooked), stats.trends?.sessions?.value || "0%"],
      ["Total Revenue (INR)", String(stats.totalRevenue || 0), stats.trends?.revenue?.value || "0%"],
      [],
      [`Monthly Revenue (${selectedYear})`, "Amount (INR)"],
      ...MONTH_LABELS.map((m, idx) => [m, String(stats.chartData?.[idx] || 0)]),
      [],
      ["Top Categories", "Experts"],
      ...(stats.topCategories || []).map((c) => [c.name || "Uncategorized", String(c.count)]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mockeefy-admin-report-${selectedYear}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Inner Stat Card
  const StatCard = ({ title, value, icon: Icon, trend }: { title: string; value: string | number; icon: any; trend?: TrendStat }) => (
    <div className="bg-slate-50/80 p-4 sm:p-5 rounded-xl border border-slate-200/70 transition-all hover:border-blue-200 hover:bg-white">
      <div className="flex justify-between items-start gap-2">
        <div className="min-w-0">
          <p className="text-xs sm:text-sm font-medium text-slate-500">{title}</p>
          <h3 className="font-display text-lg sm:text-xl xl:text-2xl font-bold text-slate-900 mt-1.5 tabular-nums whitespace-nowrap">{loading ? "..." : value}</h3>
        </div>
        <div className="p-2.5 sm:p-3 rounded-xl bg-white shadow-xs ring-1 ring-slate-200/70 shrink-0">
          <Icon size={18} className="text-[#0755E8]" />
        </div>
      </div>
      {trend && (
        <div className="mt-3.5 flex items-center text-xs sm:text-sm">
          <span className={`inline-flex items-center font-semibold ${
            trend.direction === 'up' ? 'text-emerald-600' : trend.direction === 'down' ? 'text-rose-600' : 'text-slate-500'
          }`}>
            {trend.direction === 'up' && <ArrowUpRight size={15} className="mr-0.5" />}
            {trend.direction === 'down' && <ArrowDownRight size={15} className="mr-0.5" />}
            {trend.value}
          </span>
          <span className="text-slate-400 ml-1.5">vs prev 30d</span>
        </div>
      )}
    </div>
  );

  // Helper for colors
  const getCategoryColor = (index: number) => {
    const colors = ["bg-[#0755E8]", "bg-indigo-500", "bg-violet-500", "bg-amber-500", "bg-emerald-500"];
    return colors[index % colors.length];
  };

  if (loading) {
    return <AdminPageSkeleton variant="dashboard" />;
  }

  if (loadError) {
    return <AdminPageError title="Dashboard unavailable" message={loadError} onRetry={() => fetchStats(selectedYear)} />;
  }

  return (
    // MAIN PAGE CONTAINER: Wraps everything in a single white "sheet"
    <div className="bg-white rounded-2xl shadow-xs border border-slate-200/80 p-4 sm:p-6 lg:p-8 min-h-[calc(100vh-8rem)]">

      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 sm:mb-8">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">Dashboard Overview</h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">Welcome back, Administrator. System metrics reflect live MongoDB data.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-600 bg-slate-50 px-3 py-2 rounded-xl border border-slate-200 whitespace-nowrap">
            <Clock size={15} className="text-slate-400 shrink-0" />
            <span className="font-mono">{nowTime}</span>
          </div>
          <button
            type="button"
            onClick={handleExportReport}
            className="flex items-center gap-2 bg-[#0755E8] hover:bg-[#0645C7] text-white px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors shadow-xs cursor-pointer whitespace-nowrap"
          >
            <Download size={15} />
            <span>Export Report</span>
          </button>
        </div>
      </div>

      {/* Content Space */}
      <div className="space-y-6 sm:space-y-8">

        {/* Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          <StatCard
            title="Total Candidates"
            value={stats.totalUsers}
            icon={Users}
            trend={stats.trends?.users}
          />
          <StatCard
            title="Total Experts"
            value={stats.totalExperts}
            icon={UserCheck}
            trend={stats.trends?.experts}
          />
          <StatCard
            title="Total Sessions"
            value={stats.sessionsBooked}
            icon={Calendar}
            trend={stats.trends?.sessions}
          />
          <StatCard
            title="Total Revenue"
            value={`₹${(stats.totalRevenue || 0).toLocaleString("en-IN")}`}
            icon={TrendingUp}
            trend={stats.trends?.revenue}
          />
        </div>

        {/* Analytics & Categories Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
          {/* Revenue Analytics */}
          <div className="lg:col-span-2 min-w-0">
            <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
              <h3 className="font-display font-bold text-slate-900">Revenue Analytics</h3>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="text-xs sm:text-sm border border-slate-200 rounded-xl text-slate-700 bg-slate-50 px-3 py-1.5 outline-none focus:border-[#0755E8] transition-colors cursor-pointer font-medium"
              >
                <option value={currentYear}>This Year ({currentYear})</option>
                <option value={currentYear - 1}>Last Year ({currentYear - 1})</option>
              </select>
            </div>
            <div className="bg-slate-50/70 p-4 sm:p-6 rounded-xl border border-slate-200/80 h-64 sm:h-72 flex items-end justify-between gap-1.5 sm:gap-3">
              {stats.chartData && stats.chartData.some(val => val > 0) ? (
                stats.chartData.map((val, i) => {
                  const maxVal = Math.max(...(stats.chartData || []), 1);
                  const height = val > 0 ? Math.max(8, (val / maxVal) * 100) : 3;
                  return (
                    <div key={i} className="flex-1 bg-slate-200/60 rounded-t-md relative group h-full flex items-end">
                      <div
                        className={`w-full ${val > 0 ? 'bg-[#0755E8]' : 'bg-slate-300/70'} rounded-t-md transition-all duration-500 block`}
                        style={{ height: `${height}%` }}
                      />
                      <div className="opacity-0 group-hover:opacity-100 absolute bottom-full left-1/2 -translate-x-1/2 mb-2 bg-slate-900 text-white text-[11px] py-1 px-2 rounded-lg pointer-events-none z-10 whitespace-nowrap shadow-lg">
                        {MONTH_LABELS[i]}: ₹{val.toLocaleString("en-IN")}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="w-full h-full flex items-center justify-center text-sm text-slate-400">
                  No revenue data recorded for {selectedYear}
                </div>
              )}
            </div>
            <div className="grid grid-cols-12 mt-2 text-[10px] sm:text-xs text-slate-400 uppercase font-semibold text-center">
              {MONTH_LABELS.map((m, idx) => (
                <span key={m} className={idx % 2 === 1 ? "hidden sm:inline" : ""}>{m}</span>
              ))}
            </div>
          </div>

          {/* Top Categories */}
          <div className="bg-slate-50/60 p-4 sm:p-6 rounded-xl border border-slate-200/70 h-full flex flex-col">
            <h3 className="font-display font-bold text-slate-900 mb-5">Top Categories</h3>
            <div className="space-y-5 flex-1">
              {stats.topCategories && stats.topCategories.length > 0 ? (
                stats.topCategories.map((cat, i) => {
                  const maxCount = Math.max(...stats.topCategories!.map(c => c.count), 1);
                  return (
                    <div key={i} className="space-y-1.5">
                      <div className="flex justify-between gap-2 text-xs sm:text-sm">
                        <span className="font-medium text-slate-700 truncate">{cat.name || 'Uncategorized'}</span>
                        <span className="text-slate-500 text-xs font-mono shrink-0">{cat.count}</span>
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-1.5">
                        <div
                          className={`${getCategoryColor(i)} h-1.5 rounded-full`}
                          style={{ width: `${(cat.count / maxCount) * 100}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="text-sm text-slate-500 text-center py-10">No categories found.</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => navigate("/admin/categories")}
              className="w-full mt-5 py-2 text-xs sm:text-sm text-[#0755E8] font-semibold hover:bg-blue-50 rounded-xl transition-colors cursor-pointer"
            >
              View All Categories
            </button>
          </div>
        </div>

        {/* Recent Registrations Table */}
        <div>
          <div className="flex justify-between items-center gap-3 mb-4">
            <h3 className="font-display font-bold text-slate-900">Recent Candidates</h3>
            <button
              type="button"
              onClick={() => navigate("/admin/users")}
              className="text-xs sm:text-sm text-[#0755E8] font-semibold hover:underline cursor-pointer"
            >
              See All Users
            </button>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-sm text-left">
                <thead className="text-xs text-slate-500 uppercase bg-slate-50/80 border-b border-slate-100">
                  <tr>
                    <th className="px-4 sm:px-6 py-3.5 font-semibold">User</th>
                    <th className="px-4 sm:px-6 py-3.5 font-semibold">Email</th>
                    <th className="px-4 sm:px-6 py-3.5 font-semibold">Status</th>
                    <th className="px-4 sm:px-6 py-3.5 font-semibold">Joined</th>
                    <th className="px-4 sm:px-6 py-3.5 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {stats.recentUsers && stats.recentUsers.length > 0 ? (
                    stats.recentUsers.map((user: any) => (
                      <tr key={user._id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-4 sm:px-6 py-3.5 font-medium text-slate-900 flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-[#EAF2FF] flex items-center justify-center text-[10px] text-[#0755E8] font-black uppercase border border-blue-100 shadow-2xs shrink-0">
                            {(user.name || "CA").trim().substring(0, 2).toUpperCase()}
                          </div>
                          <span className="truncate max-w-[160px]">{user.name || "Candidate"}</span>
                        </td>
                        <td className="px-4 sm:px-6 py-3.5 text-slate-500">{user.email}</td>
                        <td className="px-4 sm:px-6 py-3.5">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${user.status === 'Active' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'
                            }`}>
                            {user.status || "Active"}
                          </span>
                        </td>
                        <td className="px-4 sm:px-6 py-3.5 text-slate-500 font-mono text-xs whitespace-nowrap">
                          {new Date(user.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-4 sm:px-6 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => navigate("/admin/users")}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0755E8] hover:underline cursor-pointer"
                            title="Manage User"
                          >
                            Manage <ExternalLink size={12} />
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="px-6 py-8 text-center text-slate-500">No recent activity</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
