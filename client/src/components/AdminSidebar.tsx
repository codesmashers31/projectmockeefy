import { ReactNode, useState, useEffect, useCallback } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
    LayoutDashboard,
    LogOut,
    Users,
    FileCheck,
    ListCheck,
    Layers,
    CreditCard,
    DollarSign,
    Briefcase,
    PieChart,
    Hexagon,
    UserPlus,
    Ban,
    FileText,
    Headphones,
    X,
    Award,
    Building2
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import MockeefyLogo from "./MockeefyLogo";
import axios from "../lib/axios";
import { useDataSync } from "../context/SocketContext";

export type NavItem = {
    id: string;
    label: string;
    to: string;
    icon: ReactNode;
    end?: boolean;
    badge?: number;
    badgeVariant?: "pending" | "verified" | "rejected" | "default";
};

interface AdminSidebarProps {
    isOpen?: boolean;
    onClose?: () => void;
}

export default function AdminSidebar({ isOpen = false, onClose }: AdminSidebarProps) {
    const { logout } = useAuth();
    const navigate = useNavigate();
    const [counts, setCounts] = useState<{ pending?: number; verified?: number; rejected?: number; supportOpen?: number }>({});

    const fetchCounts = useCallback(async () => {
        try {
            const [expertsRes, supportRes] = await Promise.allSettled([
                axios.get('/api/admin/experts/counts'),
                axios.get('/api/support/admin/counts'),
            ]);

            const newCounts: { pending?: number; verified?: number; rejected?: number; supportOpen?: number } = {};

            if (expertsRes.status === 'fulfilled' && expertsRes.value.data?.success && expertsRes.value.data?.data) {
                Object.assign(newCounts, expertsRes.value.data.data);
            }

            if (supportRes.status === 'fulfilled' && supportRes.value.data?.success && supportRes.value.data?.data) {
                newCounts.supportOpen = supportRes.value.data.data.open ?? 0;
            }

            setCounts((prev) => ({ ...prev, ...newCounts }));
        } catch (err) {
            console.error("Failed to fetch sidebar counts:", err);
        }
    }, []);

    useEffect(() => {
        fetchCounts();
    }, [fetchCounts]);

    // Real-time synchronization when any expert status or support ticket updates
    useDataSync([
        "STATUS_UPDATED",
        "EXPERT_STATUS_UPDATED",
        "VERIFICATION_UPDATED",
        "PROFILE_UPDATED",
        "RECONNECTED",
        "SUPPORT_TICKET_CREATED",
        "SUPPORT_TICKET_UPDATED",
    ], () => {
        fetchCounts();
    });

    const handleSignOut = () => {
        logout();
        navigate("/signin", { replace: true });
    };

    const items: NavItem[] = [
        { id: "dashboard", label: "Dashboard", to: "/admin", icon: <LayoutDashboard size={20} />, end: true },
        { id: "sessions", label: "Session Management", to: "/admin/sessions", icon: <ListCheck size={20} /> },
        {
            id: "support",
            label: "Support Tickets",
            to: "/admin/support",
            icon: <Headphones size={20} />,
            badge: counts.supportOpen,
            badgeVariant: "pending"
        },
        {
            id: "pending-experts",
            label: "Pending Experts",
            to: "/admin/experts/pending",
            icon: <UserPlus size={20} />,
            badge: counts.pending,
            badgeVariant: "pending"
        },
        {
            id: "verified-experts",
            label: "Verified Experts",
            to: "/admin/experts/verified",
            icon: <FileCheck size={20} />,
            badge: counts.verified,
            badgeVariant: "verified"
        },
        {
            id: "rejected-experts",
            label: "Rejected Experts",
            to: "/admin/experts/rejected",
            icon: <Ban size={20} />,
            badge: counts.rejected,
            badgeVariant: "rejected"
        },
        { id: "expert-agreements", label: "Expert Agreements", to: "/admin/agreements", icon: <FileText size={20} /> },
        { id: "users", label: "User Management", to: "/admin/users", icon: <Users size={20} /> },
        { id: "jobs", label: "Job Board", to: "/admin/jobs", icon: <Building2 size={20} /> },
        { id: "skills", label: "Skill Management", to: "/admin/skills", icon: <Hexagon size={20} /> },
        { id: "pricing", label: "Pricing Rules", to: "/admin/pricing", icon: <CreditCard size={20} /> },
        { id: "payouts", label: "Payout Management", to: "/admin/payouts", icon: <DollarSign size={20} /> },
        { id: "hr-contacts", label: "HR Contacts", to: "/admin/hr-contacts", icon: <Briefcase size={20} /> },
        { id: "reports", label: "Reports & Certs", to: "/admin/reports", icon: <PieChart size={20} /> },
        { id: "certifications", label: "Certification Rules", to: "/admin/certifications", icon: <Award size={20} /> },
        { id: "categories", label: "Categories", to: "/admin/categories", icon: <Layers size={20} /> },
    ];

    const renderSidebarContent = () => (
        <>
            <div className="h-16 flex items-center justify-between px-5 border-b border-slate-200/80 shrink-0">
                <div className="flex items-center gap-2.5">
                    <MockeefyLogo className="h-9 w-9" variant="brand" />
                    <div className="flex flex-col">
                        <span className="text-[19px] font-logo font-extrabold tracking-tight text-[#0755E8] leading-none">
                            Mockeefy
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mt-0.5">
                            Admin Console
                        </span>
                    </div>
                </div>
                {onClose && (
                    <button
                        type="button"
                        onClick={onClose}
                        className="lg:hidden p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                        aria-label="Close Admin Menu"
                    >
                        <X size={18} />
                    </button>
                )}
            </div>

            <div className="flex-1 overflow-y-auto py-4 px-3 space-y-1 thin-scrollbar">
                <div className="px-3 mb-2 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Main Menu
                </div>

                {items.map(item => (
                    <NavLink
                        key={item.id}
                        to={item.to}
                        end={item.end}
                        onClick={() => onClose?.()}
                        className={({ isActive }) =>
                            `flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] font-medium transition-all duration-150 ${isActive
                                ? 'bg-[#0755E8] text-white shadow-sm'
                                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                            }`
                        }
                    >
                        {({ isActive }) => (
                            <>
                                <span className={isActive ? "text-white" : "text-slate-400"}>
                                    {item.icon}
                                </span>
                                <span className="flex-1 text-left truncate">{item.label}</span>
                                {typeof item.badge === "number" && (
                                    <span
                                        className={`text-xs font-semibold px-2 py-0.5 rounded-full transition-colors ${
                                            isActive
                                                ? 'bg-white/20 text-white'
                                                : item.badge === 0
                                                ? 'bg-slate-100 text-slate-500'
                                                : item.badgeVariant === 'pending'
                                                ? 'bg-amber-100 text-amber-800'
                                                : item.badgeVariant === 'verified'
                                                ? 'bg-emerald-100 text-emerald-800'
                                                : item.badgeVariant === 'rejected'
                                                ? 'bg-rose-100 text-rose-700'
                                                : 'bg-slate-100 text-slate-600'
                                        }`}
                                    >
                                        {item.badge}
                                    </span>
                                )}
                            </>
                        )}
                    </NavLink>
                ))}
            </div>

            <div className="p-3.5 border-t border-slate-200/80 flex-shrink-0">
                <button
                    type="button"
                    onClick={handleSignOut}
                    className="flex items-center gap-3 w-full px-3 py-2.5 text-sm font-semibold text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                >
                    <LogOut size={18} />
                    <span>Sign Out</span>
                </button>
            </div>
        </>
    );

    return (
        <>
            {/* Desktop Fixed Sidebar */}
            <aside className="hidden lg:flex flex-col w-64 shrink-0 bg-white border-r border-slate-200/80 h-full">
                {renderSidebarContent()}
            </aside>

            {/* Mobile / Tablet Slide-over Drawer */}
            {isOpen && (
                <div className="fixed inset-0 z-50 lg:hidden flex">
                    <div
                        className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px] animate-in fade-in duration-150"
                        onClick={onClose}
                        aria-hidden="true"
                    />
                    <aside className="relative z-10 flex flex-col w-72 max-w-[85vw] bg-white border-r border-slate-200 h-full shadow-2xl animate-in slide-in-from-left duration-200">
                        {renderSidebarContent()}
                    </aside>
                </div>
            )}
        </>
    );
}
