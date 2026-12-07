import { useEffect, useState, useCallback } from "react";
import axios from '../lib/axios';
import { useNavigate, useLocation } from "react-router-dom";
import { Clock, Calendar as CalendarIcon, Video, ExternalLink, Copy, Check, Pencil, Layers, ShieldCheck, CalendarCheck2 } from "lucide-react";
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
  const activeDaysCount = days.filter((d) => (profile.availability.weekly[d] || []).length > 0).length;
  const totalWeeklyMinutes = totalWeeklySlots * (profile.availability.sessionDuration || 30);
  const totalHoursLabel = totalWeeklyMinutes >= 60
    ? `${Number((totalWeeklyMinutes / 60).toFixed(1))} hrs/wk`
    : `${totalWeeklyMinutes} mins/wk`;

  const availabilityMetrics = [
    {
      label: "Open Days",
      value: `${activeDaysCount}/7`,
      sub: "Days",
      accent: "text-[#0755E8]",
      bg: "bg-blue-50/70 border-blue-200/80",
      icon: <CalendarCheck2 className="w-4 h-4 text-[#0755E8]" />,
    },
    {
      label: "Weekly",
      value: `${totalWeeklySlots}`,
      sub: totalHoursLabel,
      accent: "text-emerald-700",
      bg: "bg-emerald-50/70 border-emerald-200/80",
      icon: <Layers className="w-4 h-4 text-emerald-600" />,
    },
    {
      label: "Duration",
      value: `${profile.availability.sessionDuration}m`,
      sub: "Slot",
      accent: "text-purple-700",
      bg: "bg-purple-50/70 border-purple-200/80",
      icon: <Clock className="w-4 h-4 text-purple-600" />,
    },
    {
      label: "Daily Cap",
      value: `${profile.availability.maxPerDay}`,
      sub: "Max/day",
      accent: "text-amber-700",
      bg: "bg-amber-50/70 border-amber-200/80",
      icon: <ShieldCheck className="w-4 h-4 text-amber-600" />,
    },
  ];

  return (
    <div className="w-full space-y-4 sm:space-y-5 font-sans text-left animate-in fade-in duration-200">
      {/* 1. Executive Top Header Card */}
      <div className="relative bg-gradient-to-br from-[#EBF2FF]/70 via-white to-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 md:p-6 shadow-xs overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#0755E8]/45 to-transparent pointer-events-none" />
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-blue-50 text-[#0755E8] flex items-center justify-center border border-blue-200/80 shadow-2xs shrink-0">
              <CalendarIcon className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="font-display text-lg sm:text-xl md:text-2xl font-bold text-slate-900 tracking-tight leading-snug">
                  Availability &amp; Scheduling
                </h1>
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold whitespace-nowrap ${
                  totalWeeklySlots > 0
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200/90"
                    : "bg-slate-100 text-slate-600 border-slate-200"
                }`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${totalWeeklySlots > 0 ? "bg-emerald-500 animate-pulse" : "bg-slate-400"}`} />
                  <span>{totalWeeklySlots > 0 ? "Accepting Bookings" : "Schedule Inactive"}</span>
                </span>
              </div>
              <p className="text-xs sm:text-[13px] text-slate-500 font-normal mt-0.5 leading-relaxed">
                Overview of your weekly interview hours, session capacity, Meet room link, and blackout dates.
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={() => navigate('/dashboard/availability/edit')}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 bg-[#0755E8] hover:bg-[#0645C7] text-white text-xs sm:text-[13px] font-semibold rounded-xl transition-all shadow-sm hover:shadow active:scale-98 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Pencil className="w-3.5 h-3.5 shrink-0" />
          <span>Edit Availability</span>
        </button>
      </div>

      {/* 2. Quick Capacity Summary Strip (2x2 mobile, 4-up desktop) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 w-full">
        {availabilityMetrics.map((m) => (
          <div
            key={m.label}
            className="bg-white border border-slate-200/90 rounded-2xl p-3 sm:p-4 shadow-2xs flex items-center gap-2 sm:gap-3 min-w-0"
          >
            <div className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl border flex items-center justify-center shrink-0 ${m.bg}`}>
              {m.icon}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold uppercase tracking-[0.05em] text-slate-400 whitespace-nowrap">
                {m.label}
              </p>
              <div className="flex items-baseline gap-1 min-w-0">
                <span className={`font-display text-base sm:text-xl font-bold tracking-tight shrink-0 ${m.accent}`}>
                  {m.value}
                </span>
                <span className="text-[10.5px] sm:text-[11px] text-slate-500 font-medium truncate">
                  {m.sub}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* 3. Main 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">
        {/* Left Column: Settings & Blocked Dates */}
        <div className="space-y-4 sm:space-y-5">
          {/* Session Settings Card */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 sm:p-5 space-y-4 relative overflow-hidden">
            <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#0755E8]/35 to-transparent pointer-events-none" />
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8.5 h-8.5 bg-blue-50 text-[#0755E8] rounded-xl border border-blue-200/80 flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4 stroke-[2.2]" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-display font-bold text-slate-900 text-sm sm:text-base leading-tight">
                    Session Settings
                  </h3>
                  <p className="text-[11px] text-slate-400">Booking defaults &amp; Meet room</p>
                </div>
              </div>
            </div>

            <div className="space-y-3.5 text-left">
              {/* Quick Parameter Pair */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 rounded-xl bg-slate-50/80 border border-slate-200/80 min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Duration
                  </p>
                  <p className="font-display text-sm font-bold text-[#0755E8] mt-0.5 flex items-center gap-1 whitespace-nowrap">
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    <span>{profile.availability.sessionDuration} mins</span>
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50/80 border border-slate-200/80 min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Daily Cap
                  </p>
                  <p className="font-display text-sm font-bold text-slate-900 mt-0.5 whitespace-nowrap">
                    {profile.availability.maxPerDay} / day
                  </p>
                </div>
              </div>

              {/* Default Meet Link */}
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Default Meet Room
                </p>
                {profile.availability.defaultMeetingLink ? (
                  <div className="p-3 bg-slate-50/80 border border-slate-200/90 rounded-xl space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 inline-flex items-center gap-1">
                        <Video className="w-3 h-3 text-emerald-600" /> Google Meet
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleCopyMeetLink(profile.availability.defaultMeetingLink!)}
                          className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-semibold transition-all flex items-center gap-1 cursor-pointer active:scale-95"
                          title="Copy link"
                        >
                          {copiedLink ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                          <span>{copiedLink ? "Copied" : "Copy"}</span>
                        </button>
                        <a
                          href={profile.availability.defaultMeetingLink}
                          target="_blank"
                          rel="noreferrer"
                          className="px-2.5 py-1 rounded-lg border border-blue-200 bg-blue-50/70 hover:bg-blue-100/70 text-[#0755E8] text-[11px] font-semibold transition-all inline-flex items-center gap-1"
                        >
                          <span>Open</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      </div>
                    </div>
                    <p className="text-[11.5px] text-slate-600 font-medium truncate">
                      {profile.availability.defaultMeetingLink}
                    </p>
                  </div>
                ) : (
                  <div className="p-3 rounded-xl border border-dashed border-amber-300 bg-amber-50/50 text-[11.5px] text-amber-800">
                    No default Meet link configured yet. Edit Availability to auto-attach one to bookings.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Blocked Dates Card */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 sm:p-5 space-y-3.5 text-left relative overflow-hidden">
            <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-rose-400/40 to-transparent pointer-events-none" />
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8.5 h-8.5 bg-rose-50 text-rose-600 rounded-xl border border-rose-200/80 flex items-center justify-center shrink-0">
                  <CalendarIcon className="w-4 h-4 stroke-[2.2]" />
                </div>
                <h3 className="font-display font-bold text-slate-900 text-sm sm:text-base truncate">
                  Blocked Dates
                </h3>
              </div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200 shrink-0">
                {profile.availability.breakDates.length} Blocked
              </span>
            </div>

            <div className="space-y-2 max-h-[240px] overflow-y-auto pr-0.5">
              {profile.availability.breakDates.length === 0 ? (
                <div className="py-4 px-3 rounded-xl bg-slate-50/70 border border-slate-100 text-center space-y-0.5">
                  <p className="text-xs font-semibold text-slate-600">All upcoming dates open</p>
                  <p className="text-[11px] text-slate-400">No holidays or blackout dates added.</p>
                </div>
              ) : (
                profile.availability.breakDates.map((date, idx) => (
                  <div
                    key={idx}
                    className="flex justify-between items-center gap-2 bg-rose-50/70 border border-rose-200/80 px-3 py-2 rounded-xl text-xs text-rose-900 font-semibold"
                  >
                    <span className="truncate">{formatKolkataDateString(date.start)}</span>
                    <span className="text-[10px] uppercase font-semibold text-rose-600 bg-white px-2 py-0.5 rounded-md border border-rose-200 shrink-0">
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
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 sm:p-5 space-y-4 text-left relative overflow-hidden">
            <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#0755E8]/40 to-transparent pointer-events-none" />
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3.5 border-b border-slate-100">
              <div className="min-w-0">
                <h3 className="font-display font-bold text-slate-900 text-base sm:text-lg tracking-tight">
                  Weekly Schedule
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Recurring interview windows open for candidate bookings (IST)
                </p>
              </div>
              <span className="self-start sm:self-center text-xs font-semibold px-3 py-1 rounded-full bg-blue-50 text-[#0755E8] border border-blue-200/80 whitespace-nowrap shrink-0">
                {totalWeeklySlots} Active {totalWeeklySlots === 1 ? "Slot" : "Slots"} / Week
              </span>
            </div>

            <div className="space-y-2.5">
              {days.map((day) => {
                const slots = profile.availability.weekly[day] || [];
                const isAvailable = slots.length > 0;
                const dayMinutes = slots.length * (profile.availability.sessionDuration || 30);

                return (
                  <div
                    key={day}
                    className={`p-3 sm:p-3.5 rounded-xl border transition-all ${
                      isAvailable
                        ? 'border-slate-200/90 bg-white hover:border-blue-200/80 shadow-2xs'
                        : 'border-slate-100 bg-slate-50/50'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4">
                      {/* Day Header: full width on mobile with right-aligned slot count/status badge */}
                      <div className="flex items-center justify-between sm:justify-start sm:w-40 gap-2.5 shrink-0">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                            isAvailable
                              ? 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.5)]'
                              : 'bg-slate-300'
                          }`} />
                          <span className={`font-display text-sm tracking-tight ${
                            isAvailable ? 'font-bold text-slate-900' : 'font-semibold text-slate-400'
                          }`}>
                            {dayLabel[day]}
                          </span>
                        </div>
                        <span className={`sm:hidden text-[10.5px] font-semibold px-2 py-0.5 rounded-full border ${
                          isAvailable
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-400 border-slate-200/80'
                        }`}>
                          {isAvailable ? `${slots.length} ${slots.length === 1 ? "slot" : "slots"} • ${dayMinutes}m` : "Off"}
                        </span>
                      </div>

                      {/* Slots List */}
                      <div className="flex-1 min-w-0">
                        {!isAvailable ? (
                          <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200/80 text-[11px] font-medium text-slate-400">
                            Unavailable
                          </span>
                        ) : (
                          <div className="grid grid-cols-1 sm:flex sm:flex-wrap sm:items-center gap-2">
                            {slots.map((slot, idx) => (
                              <div
                                key={idx}
                                className="inline-flex items-center justify-center gap-1.5 w-full sm:w-[168px] px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200/90 text-xs font-semibold text-slate-800 hover:border-[#0755E8]/40 hover:bg-blue-50/40 transition-all tabular-nums whitespace-nowrap"
                              >
                                <Clock className="w-3 h-3 text-[#0755E8] shrink-0" />
                                <span className="font-display tabular-nums">{displayTime(slot.from)}</span>
                                <span className="text-slate-400 font-normal">–</span>
                                <span className="font-display tabular-nums">{displayTime(slot.to)}</span>
                              </div>
                            ))}
                            <span className="hidden sm:inline-flex ml-auto text-[11px] font-medium text-slate-400 whitespace-nowrap tabular-nums">
                              {slots.length} {slots.length === 1 ? "slot" : "slots"} ({dayMinutes}m)
                            </span>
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
