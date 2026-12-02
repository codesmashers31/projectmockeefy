import { useEffect, useState, useCallback } from "react";
import axios from '../lib/axios';
import { useNavigate, useLocation } from "react-router-dom";
import { Clock, Calendar as CalendarIcon, Video, CheckCircle2, ExternalLink, Copy, Check, Sparkles } from "lucide-react";
import ExpertPageSkeleton from "./ExpertPageSkeleton";
import { useDataSync } from "../context/SocketContext";
import { toast } from "sonner";

const formatKolkataDateString = (dateStr: string) => {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-US', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
};

interface Slot {
  from: string;
  to: string;
}

interface Availability {
  sessionDuration: number;
  allowedDurations?: number[];
  defaultMeetingLink?: string | null;
  maxPerDay: number;
  weekly: Record<string, Slot[]>;
  breakDates: { start: string; end: string }[];
}

interface ProfileState {
  availability: Availability;
}

// Convert "14:30" -> "02:30 PM"
const displayTime = (time24: string) => {
  if (!time24) return "";
  const [h, m] = time24.split(':').map(Number);
  const period = h >= 12 ? "PM" : "AM";
  let hour = h % 12;
  if (hour === 0) hour = 12;
  return `${hour.toString().padStart(2, '0')}:${(m || 0).toString().padStart(2, '0')} ${period}`;
};

const ViewExpertAvailability = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [copiedLink, setCopiedLink] = useState(false);

  const parseWeeklySlots = useCallback((weeklyData: any) => {
    const weekly: Record<string, Slot[]> = {};
    if (!weeklyData || typeof weeklyData !== 'object') return weekly;

    const timeToMinutes = (timeStr: string) => {
      if (!timeStr) return 0;
      const [h, m] = timeStr.split(':').map(Number);
      return (h || 0) * 60 + (m || 0);
    };

    Object.keys(weeklyData).forEach(day => {
      if (Array.isArray(weeklyData[day])) {
        weekly[day] = weeklyData[day]
          .map((slot: any) => ({ from: slot.from, to: slot.to }))
          .sort((a: any, b: any) => timeToMinutes(a.from) - timeToMinutes(b.from));
      } else {
        weekly[day] = [];
      }
    });
    return weekly;
  }, []);

  const [profile, setProfile] = useState<ProfileState | null>(() => {
    const passed = (location.state as any)?.savedAvailability;
    if (passed && typeof passed === 'object') {
      const singleDur = Number(passed.sessionDuration) === 60 ? 60 : 30;
      return {
        availability: {
          sessionDuration: singleDur,
          allowedDurations: [singleDur],
          defaultMeetingLink: passed.defaultMeetingLink || null,
          maxPerDay: passed.maxPerDay || 4,
          weekly: parseWeeklySlots(passed.weekly),
          breakDates: passed.breakDates || [],
        }
      };
    }
    return null;
  });

  const [loading, setLoading] = useState<boolean>(!profile);

  const days = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
  const dayLabel: Record<string, string> = {
    mon: "Monday",
    tue: "Tuesday",
    wed: "Wednesday",
    thu: "Thursday",
    fri: "Friday",
    sat: "Saturday",
    sun: "Sunday"
  };

  useEffect(() => {
    fetchAvailability();
  }, []);

  async function fetchAvailability() {
    try {
      if (!profile) setLoading(true);
      const res = await axios.get("/api/expert/availability");
      const data = res.data?.data;
      if (!data) return;

      const weekly = parseWeeklySlots(data.weekly);
      const singleDuration = Number(data.sessionDuration) === 60 ? 60 : 30;
      setProfile({
        availability: {
          sessionDuration: singleDuration,
          allowedDurations: [singleDuration],
          defaultMeetingLink: data.defaultMeetingLink || null,
          maxPerDay: data.maxPerDay || 4,
          weekly: weekly,
          breakDates: data.breakDates || [],
        }
      });
    } catch (err) {
      console.error("Error fetching availability:", err);
    } finally {
      setLoading(false);
    }
  }

  useDataSync(['AVAILABILITY_UPDATED', 'PROFILE_UPDATED'], () => {
    fetchAvailability();
  });

  const handleCopyMeetLink = (link: string) => {
    navigator.clipboard.writeText(link);
    setCopiedLink(true);
    toast.success("Google Meet link copied to clipboard");
    setTimeout(() => setCopiedLink(false), 2000);
  };

  if (loading) {
    return <ExpertPageSkeleton variant="availability" />;
  }

  if (!profile) return null;

  const totalWeeklySlots = Object.values(profile.availability.weekly).reduce(
    (acc, curr) => acc + (curr?.length || 0),
    0
  );

  return (
    <div className="w-full space-y-5 sm:space-y-6 font-sans text-left animate-in fade-in duration-200">
      {/* 1. Executive Top Header Card */}
      <div className="bg-white border border-slate-300 rounded-2xl p-5 sm:p-6 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.08),0_1px_3px_rgba(15,23,42,0.06)] relative overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#0755E8]/30 to-transparent" />
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Availability &amp; Scheduling
            </h1>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-300/80 text-xs font-bold shadow-2xs">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>{totalWeeklySlots > 0 ? "Accepting Bookings" : "Schedule Inactive"}</span>
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1">
            View your weekly hours and session preferences.
          </p>
        </div>

        <button
          onClick={() => navigate('/dashboard/availability/edit')}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#0755E8] hover:bg-[#0645C7] text-white text-xs sm:text-sm font-bold rounded-xl transition-all shadow-[0_2px_8px_rgba(7,85,232,0.28)] hover:shadow-[0_4px_12px_rgba(7,85,232,0.35)] active:scale-95 cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <span>Edit Availability</span>
        </button>
      </div>

      {/* 2. Main 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6">
        {/* Left Column: Settings & Blocked Dates */}
        <div className="space-y-5">
          {/* Session Settings Card */}
          <div className="bg-white rounded-2xl border border-slate-300 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.08),0_1px_3px_rgba(15,23,42,0.06)] p-5 sm:p-6 space-y-5 relative overflow-hidden">
            <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#0755E8]/20 to-transparent" />
            <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 bg-blue-50 text-[#0755E8] rounded-xl border border-blue-200/80 flex items-center justify-center shadow-2xs">
                  <Clock className="w-4.5 h-4.5 stroke-[2.2]" />
                </div>
                <h3 className="font-black text-slate-900 text-sm sm:text-base">
                  Session Settings
                </h3>
              </div>
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-md border border-slate-200/80">
                PREFERENCES
              </span>
            </div>

            <div className="space-y-4 text-left">
              {/* Durations Offered */}
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">
                  Durations Offered
                </p>
                <div className="flex gap-2">
                  {profile.availability.allowedDurations?.map(d => (
                    <span
                      key={d}
                      className="px-3.5 py-1.5 bg-[#0755E8]/[0.08] text-[#0755E8] rounded-xl text-xs font-bold border border-[#0755E8]/20 shadow-2xs inline-flex items-center gap-1.5"
                    >
                      <Clock className="w-3.5 h-3.5" />
                      {d} mins
                    </span>
                  ))}
                </div>
              </div>

              {/* Default Meet Link */}
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">
                  Default Meet Link
                </p>
                {profile.availability.defaultMeetingLink ? (
                  <div className="p-3.5 bg-slate-50/70 border border-slate-200/90 rounded-xl space-y-2 shadow-2xs">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-300/80 flex items-center gap-1 shadow-2xs">
                        <Video className="w-3 h-3 text-emerald-600" /> Google Meet
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyMeetLink(profile.availability.defaultMeetingLink!)}
                        className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all shadow-2xs flex items-center gap-1 cursor-pointer active:scale-95"
                        title="Copy link"
                      >
                        {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedLink ? "Copied" : "Copy"}</span>
                      </button>
                    </div>
                    <a
                      href={profile.availability.defaultMeetingLink}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-[#0755E8] hover:underline font-bold break-all flex items-center gap-1.5 mt-1"
                    >
                      <span className="truncate">{profile.availability.defaultMeetingLink}</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    </a>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 italic font-medium">Not set</p>
                )}
              </div>

              {/* Default Slot Length */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50/70 border border-slate-200/90 shadow-2xs">
                <span className="text-xs font-bold text-slate-700">Default Slot Length</span>
                <span className="text-xs font-black text-slate-900 bg-white px-3 py-1 rounded-lg border border-slate-200 shadow-2xs">
                  {profile.availability.sessionDuration} Minutes
                </span>
              </div>

              {/* Max Sessions / Day */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50/70 border border-slate-200/90 shadow-2xs">
                <span className="text-xs font-bold text-slate-700">Max Sessions / Day</span>
                <span className="text-xs font-black text-slate-900 bg-white px-3 py-1 rounded-lg border border-slate-200 shadow-2xs">
                  {profile.availability.maxPerDay} sessions
                </span>
              </div>
            </div>
          </div>

          {/* Blocked Dates Card */}
          <div className="bg-white rounded-2xl border border-slate-300 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.08),0_1px_3px_rgba(15,23,42,0.06)] p-5 sm:p-6 space-y-4 text-left relative overflow-hidden">
            <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-rose-400/30 to-transparent" />
            <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 bg-rose-50 text-rose-600 rounded-xl border border-rose-200/80 flex items-center justify-center shadow-2xs">
                  <CalendarIcon className="w-4.5 h-4.5 stroke-[2.2]" />
                </div>
                <h3 className="font-black text-slate-900 text-sm sm:text-base">
                  Blocked Dates
                </h3>
              </div>
              <span className="text-[10px] font-black uppercase tracking-wider text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200">
                {profile.availability.breakDates.length} BLOCKED
              </span>
            </div>

            <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
              {profile.availability.breakDates.length === 0 ? (
                <div className="py-6 text-center text-slate-400 space-y-1">
                  <p className="text-xs font-medium italic">No dates blocked.</p>
                </div>
              ) : (
                profile.availability.breakDates.map((date, idx) => (
                  <div
                    key={idx}
                    className="flex justify-between items-center bg-rose-50/70 border border-rose-200/80 px-3.5 py-2.5 rounded-xl text-xs text-rose-900 font-bold shadow-2xs"
                  >
                    <span>{formatKolkataDateString(date.start)}</span>
                    <span className="text-[10px] uppercase font-bold text-rose-600 bg-white px-2 py-0.5 rounded-md border border-rose-200 shadow-2xs">
                      Unavailable
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Weekly Schedule */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-2xl border border-slate-300 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.08),0_1px_3px_rgba(15,23,42,0.06)] p-5 sm:p-6 space-y-5 text-left relative overflow-hidden">
            <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#0755E8]/30 to-transparent" />
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 flex-wrap gap-2">
              <div>
                <h3 className="font-black text-slate-900 text-base sm:text-lg">Weekly Schedule</h3>
                <p className="text-xs text-slate-500 font-medium mt-0.5">Recurring time slots available for candidate bookings</p>
              </div>
              <span className="text-xs font-black px-3.5 py-1 rounded-full bg-[#0755E8]/[0.08] text-[#0755E8] border border-[#0755E8]/20 shadow-2xs">
                {totalWeeklySlots} Active Slots / Week
              </span>
            </div>

            <div className="space-y-2.5">
              {days.map((day) => {
                const slots = profile.availability.weekly[day] || [];
                const isAvailable = slots.length > 0;

                return (
                  <div
                    key={day}
                    className={`p-3.5 sm:p-4 rounded-xl border transition-all ${
                      isAvailable
                        ? 'border-slate-200/90 bg-white hover:bg-slate-50/60 shadow-2xs hover:shadow-xs'
                        : 'border-slate-100 bg-slate-50/40 opacity-70'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="w-36 flex items-center gap-2.5 shrink-0">
                        <span className={`w-2.5 h-2.5 rounded-full ${
                          isAvailable
                            ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]'
                            : 'bg-slate-300'
                        }`} />
                        <span className={`text-sm ${
                          isAvailable ? 'font-extrabold text-slate-900' : 'font-bold text-slate-500'
                        }`}>
                          {dayLabel[day]}
                        </span>
                      </div>

                      <div className="flex-1">
                        {!isAvailable ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-slate-100 border border-slate-200/80 text-[11px] font-bold text-slate-400">
                            Unavailable
                          </span>
                        ) : (
                          <div className="flex flex-wrap gap-2">
                            {slots.map((slot, idx) => (
                              <div
                                key={idx}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50/80 border border-slate-200/90 text-xs font-bold text-slate-800 shadow-2xs hover:border-[#0755E8]/40 hover:bg-white transition-all"
                              >
                                <span>{displayTime(slot.from)}</span>
                                <span className="text-slate-400 font-normal">–</span>
                                <span>{displayTime(slot.to)}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ViewExpertAvailability;
