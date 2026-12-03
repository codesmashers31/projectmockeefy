import React, { Suspense, lazy } from "react";
import { Toaster } from "./components/ui/sonner";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { RoleBasedRoute } from "./routes/RoleBasedRoute";
import { GuestRoute } from "./routes/GuestRoute";
import { useAuth } from "./context/AuthContext";
import ExpertLayout from "./components/ExpertLayout";
import DashboardLayout from "./components/DashboardLayout";
import UserShell from "./components/UserShell";
import { ResumeProvider } from "./context/ResumeContext";
import ScrollToTop from "./ScrollToTop";
import { usePageTitle } from "./hooks/usePageTitle";
import MockeefyLogo from "./components/MockeefyLogo";
import axios from "./lib/axios";

// ---------------- Route-Level Code Splitting (Phase B) ----------------
const Index = lazy(() => import("./pages/Index"));
const NotFound = lazy(() => import("./pages/NotFound"));
const Login = lazy(() => import("./components/Login"));
const Register = lazy(() => import("./components/Register"));
const ForgotPassword = lazy(() => import("./components/ForgotPassword"));
const CompleteProfile = lazy(() => import("./components/CompleteProfile"));
const BookSessionPage = lazy(() => import("./components/BookSessionPage"));
const MySessions = lazy(() => import("./components/MySessions"));
const PaymentPage = lazy(() => import("./components/PaymentPage"));
const TermsConditions = lazy(() => import("./pages/TermsConditions"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const RefundCancellation = lazy(() => import("./pages/RefundCancellation"));
const ReturnPolicy = lazy(() => import("./pages/ReturnPolicy"));
const ShippingPolicy = lazy(() => import("./pages/ShippingPolicy"));
const SubscriptionPlans = lazy(() => import("./pages/SubscriptionPlans"));
const ResumeBuilderPage = lazy(() => import("./pages/ResumeBuilder"));
const FindMentor = lazy(() => import("./pages/FindMentor"));
const ExpertProfilePage = lazy(() => import("./pages/ExpertProfilePage"));
const LiveMeeting = lazy(() => import("./pages/LiveMeeting"));
const TipsPage = lazy(() => import("./pages/TipsPage"));
const CertificatesPage = lazy(() => import("./pages/CertificatesPage"));
const UserProfile = lazy(() => import("./pages/UserProfile"));
const Notifications = lazy(() => import("./pages/Notifications"));
const WatchMock = lazy(() => import("./pages/WatchMock"));
const AiInterview = lazy(() => import("./pages/AiInterview"));
const CandidateWalletPage = lazy(() => import("./pages/CandidateWalletPage"));
const HelpSupportPage = lazy(() => import("./pages/HelpSupportPage"));

// Expert Dashboard Pages
const DashboardIndex = lazy(() => import("./pages/expert/Index"));
const ProfilePage = lazy(() => import("./pages/expert/Profile"));
const SessionsPage = lazy(() => import("./pages/expert/Sessions"));
const AvailabilityPage = lazy(() => import("./pages/expert/Availability"));
const EditAvailabilityPage = lazy(() => import("./pages/expert/EditAvailability"));
const SkillsPage = lazy(() => import("./pages/expert/Skills"));
const SettingsPage = lazy(() => import("./pages/expert/Settings"));
const WithdrawalPage = lazy(() => import("./pages/expert/WithdrawalPage"));
const AgreementPage = lazy(() => import("./pages/expert/Agreement"));
const ReportsPage = lazy(() => import("./pages/expert/Reports"));

// Admin Control Panel Pages & Tables
const AdminPage = lazy(() => import("./pages/AdminPage"));
const AdminDashboardIndex = lazy(() => import("./components/AdminDashboardIndex"));
const SessionManagement = lazy(() => import("./components/SessionManagement"));
const PendingExpertsTable = lazy(() => import("./components/PendingExpertsTable"));
const VerifiedExpertsTable = lazy(() => import("./components/VerifiedExpertsTable"));
const RejectedExpertsTable = lazy(() => import("./components/RejectedExpertsTable"));
const UsersTable = lazy(() => import("./components/UsersTable"));
const PricingRules = lazy(() => import("./pages/admin/PricingRules"));
const CertificationRules = lazy(() => import("./pages/admin/CertificationRules"));
const HrContacts = lazy(() => import("./pages/admin/HrContacts"));
const Reports = lazy(() => import("./pages/admin/Reports"));
const JobManagement = lazy(() => import("./pages/admin/JobManagement"));
const SkillManagement = lazy(() => import("./pages/admin/SkillManagement"));
const BookingSearch = lazy(() => import("./pages/admin/BookingSearch"));
const PayoutManagement = lazy(() => import("./pages/admin/PayoutManagement"));
const AdminAgreements = lazy(() => import("./pages/admin/AdminAgreements"));
const SupportTickets = lazy(() => import("./pages/admin/SupportTickets"));
const CategoriesPanel = lazy(() => import("./components/CategoriesPanel"));

const queryClient = new QueryClient();

// Immediately trigger prefetching of the interviewers query on root and discovery pages
if (
  typeof window !== "undefined" &&
  (window.location.pathname === "/" ||
    window.location.pathname === "/mentors" ||
    window.location.pathname === "/find-mentor")
) {
  queryClient.prefetchQuery({
    queryKey: ["allMentorsList"],
    queryFn: async () => {
      const response = await axios.get("/api/expert/verified");
      return Array.isArray(response.data) ? response.data : response.data.data || [];
    },
    staleTime: 5 * 60 * 1000,
  });
}

function MentorsRedirect() {
  const location = useLocation();
  return <Navigate to={{ pathname: "/", search: location.search }} state={location.state} replace />;
}

// Universal pure neutral wireframe layout skeleton (matching reference wireframe)
function PageFallback() {
  return (
    <div className="min-h-screen bg-[#F5F8FF] flex flex-col font-sans text-slate-900 antialiased text-left">
      {/* Top Navbar Skeleton */}
      <header className="sticky top-0 z-50 bg-white border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-slate-200 animate-pulse" />
          <div className="h-5 w-24 rounded-lg bg-slate-200 animate-pulse" />
        </div>
        <div className="hidden md:flex items-center gap-4">
          <div className="h-4 w-16 rounded bg-slate-100 animate-pulse" />
          <div className="h-4 w-20 rounded bg-slate-100 animate-pulse" />
          <div className="h-4 w-16 rounded bg-slate-100 animate-pulse" />
        </div>
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-20 rounded-xl bg-slate-100 border border-slate-200/80 animate-pulse" />
          <div className="h-9 w-24 rounded-xl bg-slate-200/80 animate-pulse" />
        </div>
      </header>

      {/* Main 2-Column Wireframe Grid */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-16">
        <div className="flex items-start gap-5 lg:gap-6 w-full">
          {/* Left Sidebar Skeleton */}
          <aside className="hidden lg:block w-[250px] shrink-0 bg-white rounded-2xl border border-slate-200/80 p-4 space-y-4 shadow-xs">
            <div className="h-4 w-24 rounded bg-slate-200 animate-pulse" />
            <div className="space-y-2">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-9 w-full rounded-xl bg-slate-50 border border-slate-100 animate-pulse" />
              ))}
            </div>
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <div className="h-16 w-full rounded-xl bg-slate-50 border border-slate-100 animate-pulse" />
            </div>
          </aside>

          {/* Central Main Content Skeleton */}
          <section className="flex-1 min-w-0 w-full space-y-5">
            {/* Hero / Header Card Skeleton */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4">
              <div className="space-y-2">
                <div className="h-7 w-64 rounded-lg bg-slate-200 animate-pulse" />
                <div className="h-4 w-80 max-w-full rounded bg-slate-100 animate-pulse" />
              </div>
              <div className="flex gap-2.5 pt-2">
                <div className="h-9 w-32 rounded-xl bg-slate-200 animate-pulse" />
                <div className="h-9 w-28 rounded-xl bg-slate-100 border border-slate-200 animate-pulse" />
              </div>
            </div>

            {/* Grid Cards Skeleton */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {[1, 2].map((i) => (
                <div key={i} className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-slate-200 animate-pulse shrink-0" />
                    <div className="space-y-1.5 flex-1">
                      <div className="h-4 w-36 rounded bg-slate-200 animate-pulse" />
                      <div className="h-3 w-24 rounded bg-slate-100 animate-pulse" />
                    </div>
                  </div>
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <div className="h-3.5 w-full rounded bg-slate-100 animate-pulse" />
                    <div className="h-3.5 w-4/5 rounded bg-slate-100 animate-pulse" />
                  </div>
                  <div className="pt-2 border-t border-slate-100 flex justify-between items-center">
                    <div className="h-4 w-20 rounded bg-slate-200 animate-pulse" />
                    <div className="h-8 w-24 rounded-xl bg-slate-100 border border-slate-200 animate-pulse" />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

// Initial Auth Check Loader
function AppRoutes() {
  const { user, isLoading } = useAuth();
  
  // Apply dynamic page title and favicon
  usePageTitle();

  // Root & discovery routes (/ or /mentors or /find-mentor) are public discovery views.
  // We do NOT block them during background auth checking.
  const isRootOrDiscovery =
    window.location.pathname === "/" ||
    window.location.pathname === "/mentors" ||
    window.location.pathname === "/find-mentor";

  if (isLoading && !isRootOrDiscovery) {
    return <PageFallback />;
  }

  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<PageFallback />}>
        <Routes>
          {/* DEMO ROUTE */}
          <Route path="/demo/booking" element={<BookingSearch />} />

          {/* PUBLIC / GUEST ROUTES */}
          <Route path="/" element={
            user ? (
              (user.userType?.toLowerCase() === "expert") ? <Navigate to="/dashboard" replace /> :
                (user.userType?.toLowerCase() === "admin") ? <Navigate to="/admin" replace /> :
                  <Index />
            ) : (
              <Index />
            )
          } />

          {/* Public Mentors routes redirect seamlessly to / */}
          <Route path="/mentors" element={<MentorsRedirect />} />
          <Route path="/find-mentor" element={<MentorsRedirect />} />

          <Route path="/signin" element={<ErrorBoundary><GuestRoute><Login /></GuestRoute></ErrorBoundary>} />
          <Route path="/login" element={<Navigate to="/signin" replace />} />
          <Route path="/signup" element={<GuestRoute><Register /></GuestRoute>} />
          <Route path="/register" element={<Navigate to="/signup" replace />} />
          <Route path="/forgot-password" element={<GuestRoute><ForgotPassword /></GuestRoute>} />
          <Route path="/complete-profile" element={<CompleteProfile />} />
          <Route path="/terms" element={<TermsConditions />} />
          <Route path="/privacy" element={<PrivacyPolicy />} />
          <Route path="/refund-cancellation" element={<RefundCancellation />} />
          <Route path="/return-policy" element={<ReturnPolicy />} />
          <Route path="/shipping-policy" element={<ShippingPolicy />} />
          <Route path="/plans" element={<SubscriptionPlans />} />
          <Route path="/help" element={user?.userType?.toLowerCase() === 'expert' ? <Navigate to="/dashboard/help" replace /> : <DashboardLayout><HelpSupportPage /></DashboardLayout>} />

          {/* LEGACY / NOTIFICATION / BOOKMARK EXPERT REDIRECTS (must sit before /expert/:expertId) */}
          <Route path="/expert/dashboard" element={<Navigate to="/dashboard" replace />} />
          <Route path="/expert/sessions" element={<Navigate to="/dashboard/sessions" replace />} />
          <Route path="/expert/sessions/:sessionId" element={<Navigate to="/dashboard/sessions" replace />} />
          <Route path="/expert/availability" element={<Navigate to="/dashboard/availability" replace />} />
          <Route path="/expert/profile" element={<Navigate to="/dashboard/profile" replace />} />
          <Route path="/expert/skills" element={<Navigate to="/dashboard/skills" replace />} />
          <Route path="/expert/withdraw" element={<Navigate to="/dashboard/withdraw" replace />} />
          <Route path="/expert/agreement" element={<Navigate to="/dashboard/agreement" replace />} />
          <Route path="/expert/reports" element={<Navigate to="/dashboard/reports" replace />} />
          <Route path="/expert/settings" element={<Navigate to="/dashboard/settings" replace />} />
          <Route path="/expert/notifications" element={<Navigate to="/dashboard/notifications" replace />} />
          <Route path="/expert/help" element={<Navigate to="/dashboard/help" replace />} />

          {/* PUBLIC & SHARED AVAILABLE EXPERT PROFILE ROUTES */}
          <Route path="/expert-profile/:expertId" element={<ErrorBoundary><ExpertProfilePage /></ErrorBoundary>} />
          <Route path="/expert/:expertId" element={<ErrorBoundary><ExpertProfilePage /></ErrorBoundary>} />

          {/* SHARED PROTECTED ROUTES */}
          <Route element={<RoleBasedRoute allowedRoles={['expert', 'candidate', 'user']} />}>
            <Route path="/watch-mock" element={<WatchMock />} />
            <Route path="/payment" element={<Navigate to="/my-sessions" replace />} />
            <Route path="/live-meeting/:sessionId?" element={<ErrorBoundary><LiveMeeting /></ErrorBoundary>} />

            {/* App shell */}
            <Route element={<UserShell />}>
              <Route path="/book-session" element={<ErrorBoundary><BookSessionPage /></ErrorBoundary>} />
              <Route path="/ai-video" element={<AiInterview />} />
              <Route path="/ai-mock" element={<AiInterview />} />
              <Route path="/ai-mock-interview" element={<AiInterview />} />
              <Route path="/resume-builder" element={<ResumeBuilderPage />} />
              <Route path="/mentors" element={<MentorsRedirect />} />
              <Route path="/find-mentor" element={<MentorsRedirect />} />
              <Route path="/my-sessions" element={user?.userType?.toLowerCase() === 'expert' ? <Navigate to="/dashboard/sessions" replace /> : <MySessions key="my-sessions" />} />
              <Route path="/saved-experts" element={<MySessions key="saved-experts" initialViewOverride="saved" />} />
              <Route path="/liked-mentors" element={<MySessions key="liked-mentors" initialViewOverride="saved" />} />
              <Route path="/tips" element={<TipsPage />} />
              <Route path="/certificates" element={<CertificatesPage />} />
              <Route path="/wallet" element={user?.userType?.toLowerCase() === 'expert' ? <Navigate to="/dashboard/withdraw" replace /> : <CandidateWalletPage />} />
              <Route path="/profile" element={user?.userType?.toLowerCase() === 'expert' ? <Navigate to="/dashboard/profile" replace /> : <UserProfile />} />
              <Route path="/notifications" element={user?.userType?.toLowerCase() === 'expert' ? <Navigate to="/dashboard/notifications" replace /> : <Notifications />} />
              <Route path="/help" element={<HelpSupportPage />} />
            </Route>
          </Route>

          {/* ---------------- EXPERT DASHBOARD ---------------- */}
          <Route path="/dashboard/*" element={<RoleBasedRoute allowedRoles={['expert']} />}>
            <Route element={<ExpertLayout />}>
              <Route index element={<DashboardIndex />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="sessions" element={<SessionsPage />} />
              <Route path="sessions/:sessionId" element={<SessionsPage />} />
              <Route path="availability" element={<ErrorBoundary><AvailabilityPage /></ErrorBoundary>} />
              <Route path="availability/edit" element={<ErrorBoundary><EditAvailabilityPage /></ErrorBoundary>} />
              <Route path="skills" element={<SkillsPage />} />
              <Route path="withdraw" element={<WithdrawalPage />} />
              <Route path="agreement" element={<AgreementPage />} />
              <Route path="reports" element={<ReportsPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="notifications" element={<Notifications />} />
              <Route path="help" element={<HelpSupportPage />} />
            </Route>
          </Route>

          {/* ---------------- ADMIN DASHBOARD ---------------- */}
          <Route path="/admin/*" element={<RoleBasedRoute allowedRoles={['admin']} />}>
            <Route element={<AdminPage />}>
              <Route index element={<AdminDashboardIndex />} />
              <Route path="sessions" element={<SessionManagement />} />
              <Route path="experts/pending" element={<PendingExpertsTable />} />
              <Route path="experts/verified" element={<VerifiedExpertsTable />} />
              <Route path="experts/rejected" element={<RejectedExpertsTable />} />
              <Route path="agreements" element={<AdminAgreements />} />
              <Route path="users" element={<UsersTable />} />
              <Route path="jobs" element={<JobManagement />} />
              <Route path="categories" element={<CategoriesPanel />} />
              <Route path="reports" element={<Reports />} />
              <Route path="certifications" element={<CertificationRules />} />
              <Route path="pricing" element={<PricingRules />} />
              <Route path="hr-contacts" element={<HrContacts />} />
              <Route path="support" element={<SupportTickets />} />
              <Route path="payouts" element={<PayoutManagement />} />
              <Route path="skills" element={<SkillManagement />} />
            </Route>
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </>
  );
}

export default function App() {
  return (
    <>
      <QueryClientProvider client={queryClient}>
        <ResumeProvider>
          <Toaster richColors position="top-right" visibleToasts={4} expand={true} gap={12} duration={4500} closeButton />
          <AppRoutes />
        </ResumeProvider>
      </QueryClientProvider>
    </>
  );
}
