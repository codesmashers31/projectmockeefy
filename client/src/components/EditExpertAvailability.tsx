import { useEffect, useState, useRef } from "react";
import axios from '../lib/axios';
import { toast } from "sonner";
import { X, Copy, Plus, Clock, Calendar as CalendarIcon, CheckCircle2, ChevronDown, Check, ChevronLeft, ChevronRight, Loader2, ArrowRight, Video, Trash2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import ExpertPageSkeleton from "./ExpertPageSkeleton";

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

const getKolkataTodayString = () => {
  const d = new Date();
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
  const parts = formatter.formatToParts(d);
  const month = parts.find(p => p.type === 'month')?.value;
  const day = parts.find(p => p.type === 'day')?.value;
  const year = parts.find(p => p.type === 'year')?.value;
  return `${year}-${month}-${day}`;
};

const getKolkataMaxString = () => {
  const d = new Date();
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
  const parts = formatter.formatToParts(d);
  const month = parts.find(p => p.type === 'month')?.value;
  const day = parts.find(p => p.type === 'day')?.value;
  const year = parseInt(parts.find(p => p.type === 'year')?.value || '2026', 10) + 5;
  return `${year}-${month}-${day}`;
};

const autoAdjustDateYear = (dateStr: string): string => {
  if (!dateStr) return dateStr;
  
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  
  const inputMonth = parseInt(parts[1], 10);
  const inputDay = parseInt(parts[2], 10);
  
  const d = new Date();
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
  const formattedParts = formatter.formatToParts(d);
  const currentYear = parseInt(formattedParts.find(p => p.type === 'year')?.value || '2026', 10);
  const currentMonth = parseInt(formattedParts.find(p => p.type === 'month')?.value || '06', 10);
  const currentDay = parseInt(formattedParts.find(p => p.type === 'day')?.value || '30', 10);
  
  let targetYear = currentYear;
  
  if (inputMonth < currentMonth || (inputMonth === currentMonth && inputDay < currentDay)) {
    targetYear = currentYear + 1;
  }
  
  const mm = inputMonth.toString().padStart(2, '0');
  const dd = inputDay.toString().padStart(2, '0');
  return `${targetYear}-${mm}-${dd}`;
};

interface CustomSelectOption {
  value: string;
  label: string;
}

function CustomSelect({
  value,
  options,
  onChange,
  className = "",
  align = "left",
}: {
  value: string;
  options: CustomSelectOption[];
  onChange: (value: string) => void;
  className?: string;
  align?: "left" | "right";
}) {
  const [open, setOpen] = useState(false);
  const [openUp, setOpenUp] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const handleToggle = () => {
    if (!open) {
      if (dropdownRef.current) {
        const rect = dropdownRef.current.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom;
        if (spaceBelow < 200) {
          setOpenUp(true);
        } else {
          setOpenUp(false);
        }
      }
    }
    setOpen((v) => !v);
  };

  const selected = options.find((o) => o.value === value) || options[0];

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      <button
        type="button"
        onClick={handleToggle}
        className="w-full flex items-center justify-between gap-2 bg-slate-50/70 border border-slate-200 rounded-xl px-3.5 py-2.5 text-left shadow-2xs hover:border-[#0755E8] focus:border-[#0755E8] focus:bg-white transition-all cursor-pointer"
      >
        <span className="font-display text-xs sm:text-[13px] font-bold text-slate-800 truncate">{selected?.label || ""}</span>
        <ChevronDown size={14} className={`text-slate-500 shrink-0 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className={`absolute z-30 min-w-[120px] max-h-48 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl p-1.5 ${
          align === "right" ? "right-0" : "left-0"
        } ${
          openUp ? "bottom-full mb-2" : "top-full mt-2"
        }`}>
          {options.map((option) => {
            const isActive = option.value === value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-left text-xs font-bold transition-colors cursor-pointer ${
                  isActive ? "bg-blue-50 text-[#0755E8]" : "hover:bg-slate-50 text-slate-700 font-semibold"
                }`}
              >
                <span>{option.label}</span>
                {isActive && <Check size={12} className="shrink-0 text-[#0755E8]" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function CustomDatePicker({
  value,
  onChange,
  placeholder = "dd-mm-yyyy",
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [openUp, setOpenUp] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const [viewDate, setViewDate] = useState(() => {
    if (value) {
      const parsed = new Date(value);
      if (!isNaN(parsed.getTime())) return parsed;
    }
    return new Date();
  });

  useEffect(() => {
    if (value) {
      const parsed = new Date(value);
      if (!isNaN(parsed.getTime())) {
        setViewDate(parsed);
      }
    }
  }, [value]);

  useEffect(() => {
    const onClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const todayKolkata = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
  todayKolkata.setHours(0, 0, 0, 0);

  const maxDate = new Date(todayKolkata);
  maxDate.setFullYear(maxDate.getFullYear() + 5);

  const currentYear = viewDate.getFullYear();
  const currentMonth = viewDate.getMonth();

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const getDaysInMonth = (year: number, month: number) => {
    return new Date(year, month + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (year: number, month: number) => {
    return new Date(year, month, 1).getDay();
  };

  const daysInMonth = getDaysInMonth(currentYear, currentMonth);
  const firstDay = getFirstDayOfMonth(currentYear, currentMonth);

  const prevMonth = () => {
    setViewDate(new Date(currentYear, currentMonth - 1, 1));
  };

  const nextMonth = () => {
    setViewDate(new Date(currentYear, currentMonth + 1, 1));
  };

  const handleSelectDay = (day: number) => {
    const selectedDate = new Date(currentYear, currentMonth, day);
    const y = selectedDate.getFullYear();
    const m = (selectedDate.getMonth() + 1).toString().padStart(2, '0');
    const d = selectedDate.getDate().toString().padStart(2, '0');
    onChange(`${y}-${m}-${d}`);
    setOpen(false);
  };

  const displayValue = () => {
    if (!value) return "";
    const parts = value.split('-');
    if (parts.length !== 3) return value;
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  };

  const cells = [];
  for (let i = 0; i < firstDay; i++) {
    cells.push(null);
  }
  for (let i = 1; i <= daysInMonth; i++) {
    cells.push(i);
  }

  const weekdays = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

  return (
    <div className="relative flex-1" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => {
          if (!open) {
            if (dropdownRef.current) {
              const rect = dropdownRef.current.getBoundingClientRect();
              const spaceBelow = window.innerHeight - rect.bottom;
              if (spaceBelow < 300) {
                setOpenUp(true);
              } else {
                setOpenUp(false);
              }
            }
          }
          setOpen((v) => !v);
        }}
        className="w-full flex items-center justify-between gap-2 bg-slate-50/70 border border-slate-200 rounded-xl px-3.5 py-2.5 text-left shadow-2xs hover:border-[#0755E8] focus:border-[#0755E8] transition-all cursor-pointer text-xs sm:text-sm font-semibold"
      >
        <span className={displayValue() ? "font-display text-slate-900 font-bold" : "text-slate-400 font-medium"}>
          {displayValue() || placeholder}
        </span>
        <CalendarIcon size={16} className="text-slate-400 shrink-0" />
      </button>

      {open && (
        <div className={`absolute z-30 w-64 rounded-xl border border-slate-200 bg-white shadow-xl p-3 left-0 ${
          openUp ? "bottom-full mb-2" : "top-full mt-2"
        }`}>
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-800">
              {monthNames[currentMonth]} {currentYear}
            </span>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={prevMonth}
                className="p-1 rounded-md hover:bg-slate-100 text-slate-600 hover:text-slate-800 transition-colors cursor-pointer flex items-center justify-center"
              >
                <ChevronLeft size={16} className="stroke-[2.5]" />
              </button>
              <button
                type="button"
                onClick={nextMonth}
                className="p-1 rounded-md hover:bg-slate-100 text-slate-600 hover:text-slate-800 transition-colors cursor-pointer flex items-center justify-center"
              >
                <ChevronRight size={16} className="stroke-[2.5]" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-400 mb-1.5">
            {weekdays.map((wd) => (
              <div key={wd}>{wd}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {cells.map((day, index) => {
              if (day === null) {
                return <div key={`empty-${index}`} className="aspect-square" />;
              }

              const cellDate = new Date(currentYear, currentMonth, day);
              const isPast = cellDate < todayKolkata;
              const isFutureLimit = cellDate > maxDate;
              const isDisabled = isPast || isFutureLimit;

              const selectedParts = value ? value.split('-').map(Number) : [];
              const isSelected = selectedParts.length === 3 &&
                selectedParts[0] === currentYear &&
                selectedParts[1] === (currentMonth + 1) &&
                selectedParts[2] === day;

              return (
                <button
                  key={`day-${day}`}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => handleSelectDay(day)}
                  className={`aspect-square rounded-md flex items-center justify-center text-xs font-bold transition-all ${
                    isSelected
                      ? "bg-[#004fcb] text-white"
                      : isDisabled
                      ? "text-slate-300 cursor-default"
                      : "text-slate-700 hover:bg-blue-50 hover:text-[#004fcb] cursor-pointer"
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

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

// --- Time Helpers ---

const timeToMinutes = (timeStr: string) => {
  if (!timeStr) return 0;
  const [h, m] = timeStr.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};

// Convert "14:30" -> { hour: "02", minute: "30", period: "PM" }
const parseTime24 = (time24: string) => {
  if (!time24) return { hour: "09", minute: "00", period: "AM" };
  const [h, m] = time24.split(':').map(Number);
  const period = (h || 0) >= 12 ? "PM" : "AM";
  let hour = (h || 0) % 12;
  if (hour === 0) hour = 12;
  return {
    hour: hour.toString().padStart(2, '0'),
    minute: (m || 0).toString().padStart(2, '0'),
    period
  };
};

// Convert { hour, minute, period } -> "14:30"
const formatTime24 = (hour: string, minute: string, period: string) => {
  let h = parseInt(hour, 10);
  if (period === "PM" && h !== 12) h += 12;
  if (period === "AM" && h === 12) h = 0;
  const m = parseInt(minute, 10) || 0;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
};

// Display "14:30" as "02:30 PM"
const displayTime = (time24: string) => {
  if (!time24) return "";
  const [h, m] = time24.split(':').map(Number);
  const period = (h || 0) >= 12 ? "PM" : "AM";
  let hour = (h || 0) % 12;
  if (hour === 0) hour = 12;
  return `${hour.toString().padStart(2, '0')}:${(m || 0).toString().padStart(2, '0')} ${period}`;
};

// Robust parser that analyzes user-typed time string:
// Supports: "10:20", "10.20", "10 20", "1020", "930", "10", "9", "10:20 AM", "10:20pm", "1020pm", "14:30"
const parseTypedTime = (input: string, fallbackPeriod?: 'AM' | 'PM'): { time24: string; period: 'AM' | 'PM' } | null => {
  if (!input) return null;
  const raw = input.trim().toLowerCase();

  // 1. Try separated format: "10:20", "10.20", "10 20", with optional am/pm
  const sepRegex = /^(\d{1,2})[:.\s](\d{1,2})\s*(am|pm)?$/i;
  // 2. Try unseparated 3 or 4 digits: "1020", "0930", "930", "815", with optional am/pm
  const compactRegex = /^(\d{1,2})(\d{2})\s*(am|pm)?$/i;
  // 3. Try plain hour: "10", "9", "2", with optional am/pm
  const hourRegex = /^(\d{1,2})\s*(am|pm)?$/i;

  let hours = 0;
  let minutes = 0;
  let period: string | null = null;

  const matchSep = raw.match(sepRegex);
  if (matchSep) {
    hours = parseInt(matchSep[1], 10);
    minutes = parseInt(matchSep[2], 10);
    period = matchSep[3] ? matchSep[3].toLowerCase() : (fallbackPeriod ? fallbackPeriod.toLowerCase() : null);
  } else {
    const rawNoSep = raw.replace(/\s+/g, '');
    const matchCompact = rawNoSep.match(compactRegex);
    if (matchCompact && rawNoSep.length <= 6) {
      hours = parseInt(matchCompact[1], 10);
      minutes = parseInt(matchCompact[2], 10);
      period = matchCompact[3] ? matchCompact[3].toLowerCase() : (fallbackPeriod ? fallbackPeriod.toLowerCase() : null);
    } else {
      const matchHour = raw.match(hourRegex);
      if (matchHour) {
        hours = parseInt(matchHour[1], 10);
        minutes = 0;
        period = matchHour[2] ? matchHour[2].toLowerCase() : (fallbackPeriod ? fallbackPeriod.toLowerCase() : null);
      } else {
        return null;
      }
    }
  }

  // Validate minutes (0 to 59)
  if (minutes < 0 || minutes > 59) return null;

  let resolvedPeriod: 'AM' | 'PM' = 'AM';

  if (period) {
    if (hours < 1 || hours > 12) return null;
    resolvedPeriod = period === 'pm' ? 'PM' : 'AM';
    if (period === 'pm' && hours !== 12) hours += 12;
    if (period === 'am' && hours === 12) hours = 0;
  } else {
    // 24-hour detection or smart fallback
    if (hours >= 13 && hours <= 23) {
      resolvedPeriod = 'PM';
    } else if (hours === 0 || hours === 24) {
      hours = 0;
      resolvedPeriod = 'AM';
    } else if (hours === 12) {
      hours = 12;
      resolvedPeriod = 'PM';
    } else if (hours >= 1 && hours <= 11) {
      resolvedPeriod = fallbackPeriod || 'AM';
      if (resolvedPeriod === 'PM' && hours !== 12) hours += 12;
      if (resolvedPeriod === 'AM' && hours === 12) hours = 0;
    } else {
      return null;
    }
  }

  const time24 = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
  return { time24, period: resolvedPeriod };
};

const getTimeParts = (time24: string): { hour12: string; minute: string; period: 'AM' | 'PM' } => {
  if (!time24) return { hour12: "09", minute: "00", period: "AM" };
  const [h, m] = time24.split(':').map(Number);
  const period: 'AM' | 'PM' = (h || 0) >= 12 ? 'PM' : 'AM';
  let h12 = (h || 0) % 12;
  if (h12 === 0) h12 = 12;
  const hour12 = h12.toString().padStart(2, '0');
  const minute = (m || 0).toString().padStart(2, '0');
  return { hour12, minute, period };
};

const parseAndFormatTime = (
  input: string,
  currentPeriod: 'AM' | 'PM'
): { formatted12: string; time24: string; hours: number; minutes: number } | null => {
  if (!input) return null;
  const raw = input.trim();

  // Strip all spaces and convert dot/dash to colon
  const clean = raw.replace(/\s+/g, '').replace(/[.-]/g, ':').replace(/[^0-9:]/g, '');
  if (!clean) return null;

  let hours = -1;
  let minutes = 0;

  if (clean.includes(':')) {
    const parts = clean.split(':');
    if (parts[0] !== '') hours = parseInt(parts[0], 10);
    if (parts[1] && parts[1] !== '') {
      minutes = parseInt(parts[1].slice(0, 2), 10);
    } else {
      minutes = 0;
    }
  } else {
    if (clean.length === 4) {
      hours = parseInt(clean.slice(0, 2), 10);
      minutes = parseInt(clean.slice(2, 4), 10);
    } else if (clean.length === 3) {
      const firstTwo = parseInt(clean.slice(0, 2), 10);
      if (firstTwo >= 10 && firstTwo <= 12) {
        hours = firstTwo;
        minutes = parseInt(clean.slice(2), 10);
      } else {
        hours = parseInt(clean.slice(0, 1), 10);
        minutes = parseInt(clean.slice(1, 3), 10);
      }
    } else if (clean.length >= 1 && clean.length <= 2) {
      hours = parseInt(clean, 10);
      minutes = 0;
    }
  }

  if (isNaN(hours) || hours < 1 || hours > 12) return null;
  if (isNaN(minutes) || minutes < 0 || minutes > 59) return null;

  const formatted12 = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;

  let h24 = hours;
  if (currentPeriod === 'PM' && hours !== 12) h24 += 12;
  if (currentPeriod === 'AM' && hours === 12) h24 = 0;
  const time24 = `${h24.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;

  return { formatted12, time24, hours, minutes };
};

// Automatically and seamlessly formats user input with a colon (e.g. "1130" -> "11:30", "11." -> "11:", "130" -> "1:30")
// Strips extra spaces, prevents accidental digit doubling, and preserves smooth backspacing.
const formatTimeInput = (input: string, isDeleting = false): string => {
  if (!input) return '';

  // Strip all whitespace immediately - prevents awkward "01 : 30"
  let raw = input.replace(/\s+/g, '');

  if (isDeleting) {
    return raw.replace(/[^0-9:]/g, '').slice(0, 5);
  }

  // Convert dot, dash to colon
  let clean = raw.replace(/[.-]/g, ':').replace(/[^0-9:]/g, '').slice(0, 5);

  // If already contains a colon
  if (clean.includes(':')) {
    const parts = clean.split(':');
    let h = parts[0].slice(0, 2);
    let m = parts.slice(1).join('').replace(/:/g, '').slice(0, 2);

    let hNum = parseInt(h, 10);
    if (!isNaN(hNum) && hNum > 12) {
      h = '12';
    }

    return m.length > 0 ? `${h}:${m}` : `${h}:`;
  }

  // Digits only without colon:
  // If 4 digits (e.g. "1130" -> "11:30", "0930" -> "09:30", "1020" -> "10:20")
  if (clean.length === 4) {
    let h = clean.slice(0, 2);
    let m = clean.slice(2, 4);
    let hNum = parseInt(h, 10);
    if (!isNaN(hNum) && hNum > 12) h = '12';
    return `${h}:${m}`;
  }

  // If 3 digits (e.g. "113" -> "11:3", "130" -> "1:30", "930" -> "9:30")
  if (clean.length === 3) {
    const firstTwo = parseInt(clean.slice(0, 2), 10);
    if (firstTwo >= 10 && firstTwo <= 12) {
      return `${clean.slice(0, 2)}:${clean.slice(2)}`;
    } else {
      return `${clean.slice(0, 1)}:${clean.slice(1)}`;
    }
  }

  // If 2 digits (e.g. "11" -> "11:", "10" -> "10:", "12" -> "12:", "09" -> "09:")
  if (clean.length === 2) {
    const num = parseInt(clean, 10);
    if (num >= 10 && num <= 12) {
      return `${clean}:`;
    } else if (clean === '00') {
      return '12:';
    } else if (clean[0] === '0') {
      return `${clean}:`;
    } else if (num > 12) {
      // User typed e.g. "13" (meaning 1:3) or "25" (meaning 2:5)
      return `${clean[0]}:${clean[1]}`;
    }
  }

  return clean;
};

const TimeInputWithPeriod = ({
  value,
  onChange,
  placeholder = "09:00",
  className = "",
}: {
  value: string;
  onChange: (val: string, showToast?: boolean) => boolean | void;
  placeholder?: string;
  className?: string;
}) => {
  const parts = getTimeParts(value);
  const [typedText, setTypedText] = useState(`${parts.hour12}:${parts.minute}`);
  const [period, setPeriod] = useState<'AM' | 'PM'>(parts.period);
  const [isFocused, setIsFocused] = useState(false);
  const [hasError, setHasError] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const isDeletingRef = useRef(false);

  // Sync from outside ONLY when the user is not actively typing
  useEffect(() => {
    if (!isFocused) {
      const p = getTimeParts(value);
      setTypedText(`${p.hour12}:${p.minute}`);
      setPeriod(p.period);
      setHasError(false);
    }
  }, [value, isFocused]);

  const commitTime = (rawText: string, currentPeriod: 'AM' | 'PM') => {
    const parsed = parseAndFormatTime(rawText, currentPeriod);
    if (!parsed) {
      // Revert to valid current state
      const p = getTimeParts(value);
      setTypedText(`${p.hour12}:${p.minute}`);
      setHasError(false);
      return;
    }

    setTypedText(parsed.formatted12);
    if (parsed.time24 !== value) {
      const ok = onChange(parsed.time24, true);
      if (ok === false) {
        // Validation failed (e.g. past 11:30 PM cutoff or overlap):
        // Keep the input text visible so expert can easily correct it, but flag error!
        setHasError(true);
        return;
      }
    }
    setHasError(false);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawVal = e.target.value;
    const formatted = formatTimeInput(rawVal, isDeletingRef.current);
    isDeletingRef.current = false;

    setTypedText(formatted);
    setHasError(false);

    // Live sync when complete time is typed (e.g. "11:30", "10:20", "01:30", "1:30")
    if (formatted.includes(':')) {
      const [h, m] = formatted.split(':');
      if (h.length >= 1 && m && m.length === 2) {
        const parsed = parseAndFormatTime(formatted, period);
        if (parsed) {
          onChange(parsed.time24, false);
        }
      }
    }
  };

  const handlePeriodToggle = (newPeriod: 'AM' | 'PM') => {
    if (newPeriod === period) return;
    setPeriod(newPeriod);
    commitTime(typedText, newPeriod);
  };

  return (
    <div className={`inline-flex items-center gap-1.5 ${className}`}>
      <div className={`flex items-center gap-1.5 bg-white border rounded-xl px-2.5 py-1.5 shadow-2xs transition-all ${
        hasError
          ? "border-red-500 ring-2 ring-red-200"
          : "border-slate-200 hover:border-[#0755E8]/60 focus-within:border-[#0755E8] focus-within:ring-2 focus-within:ring-[#0755E8]/15"
      }`}>
        <Clock size={14} className={hasError ? "text-red-500 shrink-0" : "text-slate-400 shrink-0"} />
        <input
          ref={inputRef}
          type="text"
          value={typedText}
          onChange={handleInputChange}
          maxLength={5}
          autoComplete="off"
          spellCheck={false}
          onFocus={() => {
            setIsFocused(true);
            setTimeout(() => inputRef.current?.select(), 20);
          }}
          onBlur={() => {
            setIsFocused(false);
            commitTime(typedText, period);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Backspace' || e.key === 'Delete') {
              isDeletingRef.current = true;
            } else {
              isDeletingRef.current = false;
            }
            if (e.key === "Enter") {
              commitTime(typedText, period);
              inputRef.current?.blur();
            }
          }}
          placeholder={placeholder}
          className={`w-12 sm:w-14 text-center font-display text-xs sm:text-sm font-bold bg-transparent outline-none tracking-tight select-all placeholder:text-slate-400 ${
            hasError ? "text-red-600 font-bold" : "text-slate-900"
          }`}
        />
      </div>

      <div className="inline-flex items-center rounded-xl bg-slate-100 p-0.5 border border-slate-200/90 shadow-2xs shrink-0">
        <button
          type="button"
          onClick={() => handlePeriodToggle('AM')}
          className={`px-2 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
            period === 'AM'
              ? "bg-[#0755E8] text-white shadow-xs"
              : "text-slate-500 hover:text-slate-800"
          }`}
          title="Morning (AM)"
        >
          AM
        </button>
        <button
          type="button"
          onClick={() => handlePeriodToggle('PM')}
          className={`px-2 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
            period === 'PM'
              ? "bg-[#0755E8] text-white shadow-xs"
              : "text-slate-500 hover:text-slate-800"
          }`}
          title="Evening (PM)"
        >
          PM
        </button>
      </div>
    </div>
  );
};

const ManualTimeInput = TimeInputWithPeriod;
const TypeableTimeInput = TimeInputWithPeriod;
const TimeSelect = TimeInputWithPeriod;


const EditExpertAvailability = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [profile, setProfile] = useState<ProfileState>({
    availability: {
      sessionDuration: 30,
      maxPerDay: 1,
      weekly: {},
      breakDates: []
    }
  });

  const [selectedBlockDate, setSelectedBlockDate] = useState<string>("");
  const [highlightedDay, setHighlightedDay] = useState<string | null>(null);

  const days = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
  const dayLabel: Record<string, string> = { mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday", fri: "Friday", sat: "Saturday", sun: "Sunday" };

  useEffect(() => {
    fetchAvailability();
  }, []);

  async function fetchAvailability() {
    try {
      const res = await axios.get("/api/expert/availability");
      const data = res.data.data;
      const weekly = data.weekly || {};

      // Ensure structure and preserve custom to time if present
      const duration = data.sessionDuration || 30;
      Object.keys(weekly).forEach(day => {
        if (Array.isArray(weekly[day])) {
          weekly[day] = weekly[day].map((slot: any) => {
            const from = slot.from || "09:00";
            let to = slot.to || "";
            const startMin = timeToMinutes(from);
            let endMin = timeToMinutes(to);
            if (endMin === 0 && startMin > 0) endMin = 1440;
            if (!to || endMin <= startMin) {
              to = calculateEndTime(from, duration);
            }
            return { from, to };
          }).sort((a: any, b: any) => timeToMinutes(a.from) - timeToMinutes(b.from));
        }
      });

      // Normalize to single duration (prefer sessionDuration if legacy data had both)
      const singleDuration = Number(data.sessionDuration) === 60 ? 60 : 30;
      setProfile((p) => ({
        ...p,
        availability: {
          sessionDuration: singleDuration,
          allowedDurations: [singleDuration],
          defaultMeetingLink: data.defaultMeetingLink || null,
          maxPerDay: data.maxPerDay || 4,
          weekly: weekly,
          breakDates: data.breakDates || [],
        }
      }));
    } catch (err) {
      console.error("Error fetching availability:", err);
      toast.error("Failed to load availability.");
    } finally {
      setLoading(false);
    }
  }

  function calculateEndTime(startTime: string, duration: number) {
    if (!startTime) return "";
    const [hours, minutes] = startTime.split(':').map(Number);
    const totalStartMinutes = (hours || 0) * 60 + (minutes || 0);
    const totalEndMinutes = totalStartMinutes + duration;
    const endHours = Math.floor(totalEndMinutes / 60) % 24;
    const endMinutes = totalEndMinutes % 60;
    return `${endHours.toString().padStart(2, '0')}:${endMinutes.toString().padStart(2, '0')}`;
  }

  const getSlotRangeMinutes = (slot: Slot) => {
    const start = timeToMinutes(slot.from);
    let end = timeToMinutes(slot.to);
    if (end === 0 && start > 0) {
      end = 24 * 60; // 1440 (midnight at end of day)
    } else if (end < start) {
      end += 24 * 60;
    }
    return { start, end };
  };

  const minutesToHHMM = (totalMinutes: number): string => {
    const adjusted = ((totalMinutes % 1440) + 1440) % 1440;
    const hours = Math.floor(adjusted / 60);
    const minutes = adjusted % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
  };

  const getNextDay = (currentDay: string): string => {
    const idx = days.indexOf(currentDay);
    return days[(idx + 1) % days.length];
  };

  const addSlotForDay = (day: string) => {
    const duration = Number(profile.availability.sessionDuration) === 60 ? 60 : 30;
    const currentSlots = profile.availability.weekly[day] || [];
    const maxPerDay = profile.availability.maxPerDay || 4;
    const maxStartMin = 1440 - duration;
    const lastSlotLabel = duration === 60 ? "11:00 PM – 12:00 AM" : "11:30 PM – 12:00 AM";

    // 1. If day currently has no slots, cleanly start at standard 09:00 AM
    if (currentSlots.length === 0) {
      const from = "09:00";
      const to = calculateEndTime(from, duration);
      setProfile((p) => {
        const weekly = { ...p.availability.weekly };
        weekly[day] = [{ from, to }];
        return { ...p, availability: { ...p.availability, weekly } };
      });
      return;
    }

    // Sort existing slots by start time
    const sorted = [...currentSlots].sort((a, b) => timeToMinutes(a.from) - timeToMinutes(b.from));
    const lastSlot = sorted[sorted.length - 1];
    let lastStartMin = timeToMinutes(lastSlot.from);
    let lastEndMin = timeToMinutes(lastSlot.to);
    if (lastEndMin === 0 && lastStartMin > 0) lastEndMin = 1440;

    // 2. CHECK IF CURRENT DAY HAS REACHED THE FINAL PERMITTED SLOT (e.g. 11:30 PM – 12:00 AM)
    // OR CANNOT ACCOMMODATE ANOTHER SLOT BEFORE MIDNIGHT
    const isAtOrPastMidnightCutoff = lastStartMin >= maxStartMin || lastEndMin >= 1440;

    if (isAtOrPastMidnightCutoff) {
      // --- AUTOMATIC NEXT-DAY SCHEDULING ---
      const nextDay = getNextDay(day);
      const nextDayLabel = dayLabel[nextDay] || nextDay;
      const nextDaySlots = profile.availability.weekly[nextDay] || [];

      // Check maxPerDay on next day
      if (nextDaySlots.length >= maxPerDay) {
        toast.error(`The last slot for ${dayLabel[day]} is ${lastSlotLabel}. Cannot add slot to ${nextDayLabel}: daily limit reached (${maxPerDay} sessions).`);
        return;
      }

      let newSlotForNextDay: Slot | null = null;
      const sortedNext = [...nextDaySlots].sort((a, b) => timeToMinutes(a.from) - timeToMinutes(b.from));

      // Continuous availability sequence starting at 12:00 AM (00:00) with no unintended gap
      for (let candStart = 0; candStart + duration <= 1440; candStart += duration) {
        const candEnd = candStart + duration;

        const overlaps = sortedNext.some((s) => {
          const r = getSlotRangeMinutes(s);
          return candStart < r.end && candEnd > r.start;
        });

        if (!overlaps) {
          newSlotForNextDay = {
            from: minutesToHHMM(candStart),
            to: minutesToHHMM(candEnd)
          };
          break;
        }
      }

      if (!newSlotForNextDay) {
        toast.error(`The last slot for ${dayLabel[day]} is ${lastSlotLabel}. Cannot add slot to ${nextDayLabel}: no available time slots remaining.`);
        return;
      }

      // Add to next day while preserving all existing slots
      setProfile((p) => {
        const weekly = { ...p.availability.weekly };
        const updatedNextDaySlots = [...(weekly[nextDay] || []), newSlotForNextDay!].sort(
          (a, b) => timeToMinutes(a.from) - timeToMinutes(b.from)
        );
        weekly[nextDay] = updatedNextDaySlots;
        return { ...p, availability: { ...p.availability, weekly } };
      });

      // Display clear informational notification as required by business rule
      toast.info(`The last slot for this day is ${lastSlotLabel}. Your next slot has been added to the following day.`);

      // Visually highlight destination day row and scroll into view
      setHighlightedDay(nextDay);
      setTimeout(() => {
        setHighlightedDay((prev) => (prev === nextDay ? null : prev));
      }, 2500);

      setTimeout(() => {
        const el = document.getElementById(`day-row-${nextDay}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }, 50);

      return;
    }

    // --- NORMAL SAME-DAY SLOT ADDITION ---
    // Check if current day reached daily capacity
    if (currentSlots.length >= maxPerDay) {
      toast.error(`Daily limit reached on ${dayLabel[day]} (${maxPerDay} sessions).`);
      return;
    }

    // Continuous availability: next slot starts exactly where previous slot ends (no unintended 30-min gap)
    let candStart = lastEndMin;
    let candEnd = candStart + duration;

    let newSlot: Slot | null = null;
    if (candEnd <= 1440) {
      const overlaps = sorted.some((s) => {
        const r = getSlotRangeMinutes(s);
        return candStart < r.end && candEnd > r.start;
      });
      if (!overlaps) {
        newSlot = {
          from: minutesToHHMM(candStart),
          to: minutesToHHMM(candEnd)
        };
      }
    }

    if (!newSlot) {
      // Find earlier gap on current day with exact duration (no artificial 30-min gap)
      for (let min = 0; min + duration <= 1440; min += duration) {
        const cStart = min;
        const cEnd = min + duration;
        const overlaps = sorted.some((s) => {
          const r = getSlotRangeMinutes(s);
          return cStart < r.end && cEnd > r.start;
        });
        if (!overlaps) {
          newSlot = {
            from: minutesToHHMM(cStart),
            to: minutesToHHMM(cEnd)
          };
          break;
        }
      }
    }

    if (!newSlot) {
      toast.error(`No more available slots can be added on ${dayLabel[day]}.`);
      return;
    }

    setProfile((p) => {
      const weekly = { ...p.availability.weekly };
      const newSlots = [...(weekly[day] || []), newSlot!].sort(
        (a, b) => timeToMinutes(a.from) - timeToMinutes(b.from)
      );
      weekly[day] = newSlots;
      return { ...p, availability: { ...p.availability, weekly } };
    });
  };

  const toggleDay = (day: string) => {
    const slots = profile.availability.weekly[day] || [];
    if (slots.length > 0) {
      // Currently active -> Clear this day
      clearDay(day);
    } else {
      // Currently off -> Turn ON and cleanly initialize with 09:00 AM
      const duration = Number(profile.availability.sessionDuration) === 60 ? 60 : 30;
      const from = "09:00";
      const to = calculateEndTime(from, duration);
      setProfile((p) => {
        const weekly = { ...p.availability.weekly };
        weekly[day] = [{ from, to }];
        return { ...p, availability: { ...p.availability, weekly } };
      });
    }
  };

  const updateSlotStartTimeForDay = (day: string, idx: number, newStartTime: string, showToast = true): boolean => {
    const slots = profile.availability.weekly[day] || [];
    const currentSlot = slots[idx];
    if (!currentSlot) return false;

    // Automatically compute end time based on the interval the expert selected (30m or 60m)
    const duration = Number(profile.availability.sessionDuration) === 60 ? 60 : 30;
    const startMin = timeToMinutes(newStartTime);
    const maxStartMin = 1440 - duration;
    const lastSlotLabel = duration === 60 ? "11:00 PM – 12:00 AM" : "11:30 PM – 12:00 AM";

    // Strict daily cutoff: Reject any slot starting after 11:30 PM (or 11:00 PM for 60m)
    if (startMin > maxStartMin) {
      if (showToast) {
        toast.error(`${lastSlotLabel} is the last available slot of the day. You cannot add another slot after this time. Please select a slot on the next day.`);
      }
      return false;
    }

    const newEndTime = calculateEndTime(newStartTime, duration);
    let endMin = timeToMinutes(newEndTime);
    if (endMin === 0 && startMin > 0) endMin = 1440;

    // Strict daily cutoff: Slot cannot cross midnight into the next day
    if (endMin > 1440) {
      if (showToast) {
        toast.error(`${lastSlotLabel} is the last available slot of the day. You cannot add another slot after this time. Please select a slot on the next day.`);
      }
      return false;
    }

    // Check overlap with other slots on this day
    const otherSlots = slots.filter((_, i) => i !== idx);
    const hasOverlap = otherSlots.some((s) => {
      const r = getSlotRangeMinutes(s);
      return startMin < r.end && endMin > r.start;
    });

    if (hasOverlap) {
      if (showToast) {
        toast.error(`Slot ${displayTime(newStartTime)} - ${displayTime(newEndTime)} overlaps with another slot on ${dayLabel[day] || day}`);
      }
      return false;
    }

    setProfile((p) => {
      const weekly = { ...p.availability.weekly };
      const currentSlots = [...(weekly[day] || [])];
      currentSlots[idx] = { from: newStartTime, to: newEndTime };
      weekly[day] = currentSlots;
      return { ...p, availability: { ...p.availability, weekly } };
    });
    return true;
  };

  const updateSlotEndTimeForDay = (day: string, idx: number, newEndTime: string): boolean => {
    const slots = profile.availability.weekly[day] || [];
    const currentSlot = slots[idx];
    if (!currentSlot) return false;

    const startMin = timeToMinutes(currentSlot.from);
    let endMin = timeToMinutes(newEndTime);
    if (endMin === 0 && startMin > 0) endMin = 1440;

    if (endMin <= startMin) {
      toast.error(`End time (${displayTime(newEndTime)}) must be after start time (${displayTime(currentSlot.from)})`);
      return false;
    }

    // Check overlap with other slots on this day
    const otherSlots = slots.filter((_, i) => i !== idx);
    const hasOverlap = otherSlots.some((s) => {
      const r = getSlotRangeMinutes(s);
      return startMin < r.end && endMin > r.start;
    });

    if (hasOverlap) {
      toast.error(`Slot ${displayTime(currentSlot.from)} - ${displayTime(newEndTime)} overlaps with another slot on ${dayLabel[day] || day}`);
      return false;
    }

    setProfile((p) => {
      const weekly = { ...p.availability.weekly };
      const currentSlots = [...(weekly[day] || [])];
      currentSlots[idx] = { from: currentSlot.from, to: newEndTime };
      weekly[day] = currentSlots;
      return { ...p, availability: { ...p.availability, weekly } };
    });
    return true;
  };

  const updateSlotRangeForDay = (day: string, idx: number, newStartTime: string, newEndTime: string): boolean => {
    const slots = profile.availability.weekly[day] || [];
    const currentSlot = slots[idx];
    if (!currentSlot) return false;

    const startMin = timeToMinutes(newStartTime);
    let endMin = timeToMinutes(newEndTime);
    if (endMin === 0 && startMin > 0) endMin = 1440;

    if (endMin <= startMin) {
      toast.error(`End time (${displayTime(newEndTime)}) must be after start time (${displayTime(newStartTime)})`);
      return false;
    }

    // Check overlap with other slots on this day
    const otherSlots = slots.filter((_, i) => i !== idx);
    const hasOverlap = otherSlots.some((s) => {
      const r = getSlotRangeMinutes(s);
      return startMin < r.end && endMin > r.start;
    });

    if (hasOverlap) {
      toast.error(`Slot ${displayTime(newStartTime)} - ${displayTime(newEndTime)} overlaps with another slot on ${dayLabel[day] || day}`);
      return false;
    }

    setProfile((p) => {
      const weekly = { ...p.availability.weekly };
      const currentSlots = [...(weekly[day] || [])];
      currentSlots[idx] = { from: newStartTime, to: newEndTime };
      weekly[day] = currentSlots;
      return { ...p, availability: { ...p.availability, weekly } };
    });
    return true;
  };

  const updateSlotDurationForDay = (day: string, idx: number, newDuration: 30 | 60) => {
    setProfile((p) => {
      const weekly = { ...p.availability.weekly };
      const slots = [...(weekly[day] || [])];
      const currentSlot = slots[idx];
      if (!currentSlot) return p;

      const newEndTime = calculateEndTime(currentSlot.from, newDuration);
      const startMin = timeToMinutes(currentSlot.from);
      let endMin = timeToMinutes(newEndTime);
      if (endMin === 0 && startMin > 0) endMin = 1440;

      // Check overlap with other slots on this day
      const otherSlots = slots.filter((_, i) => i !== idx);
      const hasOverlap = otherSlots.some((s) => {
        const r = getSlotRangeMinutes(s);
        return startMin < r.end && endMin > r.start;
      });

      if (hasOverlap) {
        toast.error(`Changing this slot to ${newDuration} mins overlaps with another slot on ${dayLabel[day] || day}`);
        return p;
      }

      slots[idx] = { from: currentSlot.from, to: newEndTime };
      slots.sort((a, b) => timeToMinutes(a.from) - timeToMinutes(b.from));
      weekly[day] = slots;
      return { ...p, availability: { ...p.availability, weekly } };
    });
  };

  // Single-selection session duration handler: strictly synchronizes offered duration and default slot length
  const handleSelectDuration = (newDur: 30 | 60) => {
    setProfile(p => ({
      ...p,
      availability: {
        ...p.availability,
        sessionDuration: newDur,
        allowedDurations: [newDur],
      }
    }));
  };

  // Alias for backward compatibility
  const updateSlotForDay = updateSlotStartTimeForDay;

  const removeSlotForDay = (day: string, idx: number) => {
    setProfile((p) => {
      const weekly = { ...p.availability.weekly };
      weekly[day] = weekly[day].filter((_, i) => i !== idx);
      return { ...p, availability: { ...p.availability, weekly } };
    });
  };

  const copyToAllDays = (sourceDay: string) => {
    const sourceSlots = profile.availability.weekly[sourceDay] || [];
    setProfile((p) => {
      const weekly = { ...p.availability.weekly };
      days.forEach(d => {
        if (d !== sourceDay) {
          weekly[d] = [...sourceSlots];
        }
      });
      return { ...p, availability: { ...p.availability, weekly } };
    });
    toast.success("Schedule copied to all days");
  };

  const clearDay = (day: string) => {
    setProfile((p) => {
      const weekly = { ...p.availability.weekly };
      weekly[day] = [];
      return { ...p, availability: { ...p.availability, weekly } };
    });
  };

  const clearAllDays = () => {
    setProfile((p) => {
      const weekly = { ...p.availability.weekly };
      days.forEach(d => {
        weekly[d] = [];
      });
      return { ...p, availability: { ...p.availability, weekly } };
    });
    toast.success("Cleared successfully");
  };

  // --- Break Dates ---
  const addBreakDate = (dateStr: string) => {
    if (!dateStr) return;

    // Automatically correct the year based on month and day
    const adjustedDateStr = autoAdjustDateYear(dateStr);

    const todayStr = getKolkataTodayString();
    const maxStr = getKolkataMaxString();

    if (adjustedDateStr < todayStr) {
      toast.error("Cannot block a past date.");
      return;
    }
    if (adjustedDateStr > maxStr) {
      toast.error("Cannot block a date more than 5 years in the future.");
      return;
    }

    if (profile.availability.breakDates.some(b => b.start === adjustedDateStr)) {
      toast.error("Date already blocked");
      return;
    }
    setProfile((p) => ({
      ...p,
      availability: {
        ...p.availability,
        breakDates: [...p.availability.breakDates, { start: adjustedDateStr, end: adjustedDateStr }]
      }
    }));
  };

  const removeBreakDate = (idx: number) => {
    setProfile((p) => ({
      ...p,
      availability: {
        ...p.availability,
        breakDates: p.availability.breakDates.filter((_, i) => i !== idx)
      }
    }));
  };

  const handleAutoSaveMeetLink = async (e: React.FocusEvent<HTMLInputElement>) => {
    const rawLink = e.target.value.trim();
    if (rawLink && !/^https?:\/\/meet\.google\.com\//i.test(rawLink)) {
      toast.error("Invalid Google Meet link. Use a meet.google.com URL.");
      return;
    }

    try {
      const payload = {
        defaultMeetingLink: rawLink || null
      };
      const res = await axios.put("/api/expert/availability", payload);
      if (!res.data || !res.data.success || !res.data.data) {
        throw new Error(res.data?.message || "Failed to save availability");
      }
      const savedData = res.data.data;
      await queryClient.invalidateQueries({ queryKey: ["expertProfile"] });
      await queryClient.invalidateQueries({ queryKey: ["allMentorsList"] });
      await queryClient.invalidateQueries({ queryKey: ["experts-recommended"] });
      toast.success("Meet link auto-saved!");
    } catch (err) {
      console.error("Auto-save Meet link error:", err);
      const message = (err as any)?.response?.data?.message || "Failed to auto-save Meet link";
      toast.error(message);
    }
  };

  const handleKeyDownMeetLink = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.currentTarget.blur();
    }
  };

  const saveAvailability = async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      const maxSessions = Number(profile.availability.maxPerDay);
      if (isNaN(maxSessions) || maxSessions < 1 || maxSessions > 24) {
        toast.error("Max Sessions / Day must be a number between 1 and 24.");
        return;
      }

      const duration = Number(profile.availability.sessionDuration) === 60 ? 60 : 30;
      const maxStartMin = 1440 - duration;
      const lastSlotLabel = duration === 60 ? "11:00 PM – 12:00 AM" : "11:30 PM – 12:00 AM";

      // Validate slots overlap, strict midnight cutoff, and session duration limits
      for (const day of Object.keys(profile.availability.weekly)) {
        const daySlots = profile.availability.weekly[day] || [];
        const label = dayLabel[day] || day;

        if (daySlots.length > maxSessions) {
          toast.error(`Daily limit exceeded on ${label}: max ${maxSessions} sessions allowed.`);
          return;
        }

        // First sort slots by start time to make validation/checking super clean
        const sortedSlots = [...daySlots].sort((a, b) => timeToMinutes(a.from) - timeToMinutes(b.from));

        for (let i = 0; i < sortedSlots.length; i++) {
          const slot = sortedSlots[i];
          const start = timeToMinutes(slot.from);
          let end = timeToMinutes(slot.to);
          if (end === 0 && start > 0) {
            end = 1440; // 12:00 AM (midnight)
          }

          // Strict daily cutoff check
          if (start > maxStartMin) {
            toast.error(`${lastSlotLabel} is the last available slot of the day. Slot ${displayTime(slot.from)} on ${label} begins after this time. Please select a slot on the next day.`);
            return;
          }

          // Strict midnight boundary: cannot cross midnight into next day
          if (end > 1440) {
            toast.error(`Slot ${displayTime(slot.from)} - ${displayTime(slot.to)} on ${label} cannot cross midnight into the next day.`);
            return;
          }

          if (start >= end) {
            toast.error(`Invalid slot on ${label}: ${displayTime(slot.from)} - ${displayTime(slot.to)} cannot end before it starts.`);
            return;
          }

          if (i > 0) {
            const prevSlot = sortedSlots[i - 1];
            let prevEnd = timeToMinutes(prevSlot.to);
            if (prevEnd === 0 && timeToMinutes(prevSlot.from) > 0) {
              prevEnd = 1440;
            }
            if (start < prevEnd) {
              toast.error(`Slot overlap on ${label}: The slot ${displayTime(slot.from)} - ${displayTime(slot.to)} overlaps with ${displayTime(prevSlot.from)} - ${displayTime(prevSlot.to)}.`);
              return;
            }
          }
        }
      }

      const payload = JSON.parse(JSON.stringify(profile.availability));
      if (payload.weekly) {
        Object.keys(payload.weekly).forEach(day => {
          if (Array.isArray(payload.weekly[day])) {
            payload.weekly[day].sort((a: Slot, b: Slot) => timeToMinutes(a.from) - timeToMinutes(b.from));
          }
        });
      }
      const link = (payload.defaultMeetingLink || '').toString().trim();
      if (payload.defaultMeetingLink !== undefined) payload.defaultMeetingLink = link || null;
      if (link && !/^https?:\/\/meet\.google\.com\//i.test(link)) {
        toast.error("Invalid Google Meet link. Use a meet.google.com URL.");
        return;
      }
      const res = await axios.put("/api/expert/availability", payload);
      if (!res.data || !res.data.success || !res.data.data) {
        throw new Error(res.data?.message || "Failed to save availability");
      }
      const savedData = res.data.data;
      await queryClient.invalidateQueries({ queryKey: ["expertProfile"] });
      await queryClient.invalidateQueries({ queryKey: ["allMentorsList"] });
      await queryClient.invalidateQueries({ queryKey: ["experts-recommended"] });
      toast.success("Availability saved successfully!");
      navigate('/dashboard/availability', { state: { savedAvailability: savedData } });
    } catch (err) {
      console.error("Save error:", err);
      const message = (err as any)?.response?.data?.message || "Failed to save availability";
      toast.error(message);
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) return <ExpertPageSkeleton variant="availability" />;

  const totalEditSlots = Object.values(profile.availability.weekly).reduce(
    (acc, curr) => acc + (curr?.length || 0),
    0
  );
  const activeEditDays = days.filter((d) => (profile.availability.weekly[d] || []).length > 0).length;
  const durationMins = Number(profile.availability.sessionDuration) === 60 ? 60 : 30;

  return (
    <div className="w-full space-y-4 sm:space-y-5 font-sans text-left animate-in fade-in duration-200">
      {/* Executive Header Card */}
      <div className="relative bg-gradient-to-br from-[#EBF2FF]/70 via-white to-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 md:p-6 shadow-xs overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#0755E8]/45 to-transparent pointer-events-none" />
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-blue-50 text-[#0755E8] flex items-center justify-center border border-blue-200/80 shadow-2xs shrink-0">
            <CalendarIcon className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-display text-lg sm:text-xl md:text-2xl font-bold text-slate-900 tracking-tight leading-snug">
                Edit Availability
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-[#0755E8] border border-blue-200/80 whitespace-nowrap">
                {totalEditSlots} {totalEditSlots === 1 ? "Slot" : "Slots"} • {activeEditDays} {activeEditDays === 1 ? "Day" : "Days"}
              </span>
            </div>
            <p className="text-xs sm:text-[13px] text-slate-500 font-normal mt-0.5 leading-relaxed">
              Configure your recurring weekly hours, slot duration, default Meet link, and blackout dates.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => navigate('/dashboard/availability')}
            className="px-3.5 sm:px-5 py-2.5 bg-white border border-slate-200/90 text-slate-700 font-semibold text-xs sm:text-[13px] rounded-xl hover:bg-slate-50 hover:border-slate-300 transition-all shadow-2xs active:scale-98 cursor-pointer text-center whitespace-nowrap"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={saveAvailability}
            disabled={isSaving}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-5 py-2.5 bg-[#0755E8] hover:bg-[#0645C7] text-white text-xs sm:text-[13px] font-semibold rounded-xl transition-all shadow-sm hover:shadow active:scale-98 cursor-pointer whitespace-nowrap disabled:opacity-60"
          >
            {isSaving ? <Loader2 size={15} className="animate-spin shrink-0" /> : <CheckCircle2 size={15} className="shrink-0" />}
            <span>{isSaving ? "Saving..." : "Save Changes"}</span>
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="w-full grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">

        {/* Left Column: Settings & Blocked Dates */}
        <div className="space-y-4 sm:space-y-5">

          {/* Global Settings Card */}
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

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Offered duration <span className="text-slate-400 font-normal">(candidates see this)</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    <label
                      onClick={() => handleSelectDuration(30)}
                      className={`flex items-center gap-2.5 py-2.5 px-3 rounded-xl border transition-all cursor-pointer ${
                        profile.availability.sessionDuration === 30
                          ? "border-[#0755E8] bg-blue-50/80 ring-1 ring-[#0755E8]/25 shadow-2xs"
                          : "border-slate-200/90 bg-slate-50/60 hover:border-slate-300 hover:bg-white"
                      }`}
                    >
                      <input
                        type="radio"
                        name="sessionDurationRadio"
                        value="30"
                        checked={profile.availability.sessionDuration === 30}
                        onChange={() => handleSelectDuration(30)}
                        className="w-3.5 h-3.5 text-[#0755E8] border-slate-300 focus:ring-[#0755E8] cursor-pointer shrink-0"
                      />
                      <div className="min-w-0">
                        <span className={`font-display text-xs sm:text-sm font-bold block leading-tight whitespace-nowrap ${
                          profile.availability.sessionDuration === 30 ? "text-[#0755E8]" : "text-slate-800"
                        }`}>
                          30 min
                        </span>
                        <span className="text-[10.5px] text-slate-500 block leading-tight whitespace-nowrap">
                          Half Hour
                        </span>
                      </div>
                    </label>

                    <label
                      onClick={() => handleSelectDuration(60)}
                      className={`flex items-center gap-2.5 py-2.5 px-3 rounded-xl border transition-all cursor-pointer ${
                        profile.availability.sessionDuration === 60
                          ? "border-[#0755E8] bg-blue-50/80 ring-1 ring-[#0755E8]/25 shadow-2xs"
                          : "border-slate-200/90 bg-slate-50/60 hover:border-slate-300 hover:bg-white"
                      }`}
                    >
                      <input
                        type="radio"
                        name="sessionDurationRadio"
                        value="60"
                        checked={profile.availability.sessionDuration === 60}
                        onChange={() => handleSelectDuration(60)}
                        className="w-3.5 h-3.5 text-[#0755E8] border-slate-300 focus:ring-[#0755E8] cursor-pointer shrink-0"
                      />
                      <div className="min-w-0">
                        <span className={`font-display text-xs sm:text-sm font-bold block leading-tight whitespace-nowrap ${
                          profile.availability.sessionDuration === 60 ? "text-[#0755E8]" : "text-slate-800"
                        }`}>
                          60 min
                        </span>
                        <span className="text-[10.5px] text-slate-500 block leading-tight whitespace-nowrap">
                          One Hour
                        </span>
                      </div>
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Default Google Meet link
                  </label>
                  <div className="relative">
                    <Video className="w-4 h-4 text-emerald-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="url"
                      placeholder="https://meet.google.com/xxx-xxxx-xxx"
                      className="w-full bg-slate-50/70 text-slate-900 border border-slate-200 focus:border-[#0755E8] focus:bg-white rounded-xl pl-9 pr-3.5 py-2.5 text-xs sm:text-[13px] font-medium shadow-2xs focus:ring-2 focus:ring-[#0755E8]/15 outline-none transition-all"
                      value={(profile.availability.defaultMeetingLink || "") as string}
                      onChange={(e) => setProfile(p => ({ ...p, availability: { ...p.availability, defaultMeetingLink: e.target.value } }))}
                      onBlur={handleAutoSaveMeetLink}
                      onKeyDown={handleKeyDownMeetLink}
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                    Auto-attached to new candidate bookings so rooms are ready on time.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Default slot length</label>
                    <CustomSelect
                      value={String(profile.availability.sessionDuration)}
                      options={[
                        { value: "30", label: "30 Minutes (Half Hour)" },
                        { value: "60", label: "60 Minutes (One Hour)" },
                      ]}
                      onChange={(val) => {
                        const newDur = Number(val) === 60 ? 60 : 30;
                        handleSelectDuration(newDur);
                      }}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Max sessions / day</label>
                    <div className="relative">
                      <input
                        type="number"
                        min="1"
                        max="24"
                        className="w-full bg-slate-50/70 text-slate-900 border border-slate-200 focus:border-[#0755E8] focus:bg-white rounded-xl pl-3.5 pr-20 py-2.5 font-display text-sm font-bold shadow-2xs focus:ring-2 focus:ring-[#0755E8]/15 outline-none transition-all"
                        value={profile.availability.maxPerDay}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === "") {
                            setProfile(p => ({ ...p, availability: { ...p.availability, maxPerDay: "" as any } }));
                            return;
                          }
                          const num = parseInt(val, 10);
                          if (!isNaN(num)) {
                            const clamped = Math.max(1, Math.min(24, num));
                            setProfile(p => ({ ...p, availability: { ...p.availability, maxPerDay: clamped } }));
                          }
                        }}
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-medium text-slate-400 pointer-events-none">
                        sessions/day
                      </span>
                    </div>
                  </div>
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

              <div className="flex gap-2">
                <CustomDatePicker
                  value={selectedBlockDate}
                  onChange={(val) => setSelectedBlockDate(val)}
                  placeholder="dd-mm-yyyy"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (selectedBlockDate) {
                      addBreakDate(selectedBlockDate);
                      setSelectedBlockDate("");
                    }
                  }}
                  aria-label="Add blocked date"
                  className="bg-[#0755E8] hover:bg-[#0645C7] text-white px-3 rounded-xl transition-all shadow-sm flex items-center justify-center shrink-0 cursor-pointer active:scale-95"
                >
                  <Plus size={18} />
                </button>
              </div>

              <div className="space-y-2 max-h-[260px] overflow-y-auto pr-0.5">
                {profile.availability.breakDates.length === 0 && (
                  <div className="py-3.5 px-3 rounded-xl bg-slate-50/70 border border-slate-100 text-center">
                    <p className="text-xs font-medium text-slate-500">No blackout dates added.</p>
                  </div>
                )}
                {profile.availability.breakDates.map((date, idx) => (
                  <div key={idx} className="flex justify-between items-center gap-2 bg-rose-50/70 border border-rose-200/80 px-3 py-2 rounded-xl text-xs text-rose-900 font-semibold">
                    <span className="truncate">{formatKolkataDateString(date.start)}</span>
                    <button
                      type="button"
                      onClick={() => removeBreakDate(idx)}
                      className="p-1 text-rose-500 hover:text-rose-700 hover:bg-rose-100 rounded-lg cursor-pointer shrink-0 transition-colors"
                      title="Remove blocked date"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* Right Column: Weekly Schedule */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden relative p-4 sm:p-5 space-y-4">
              <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#0755E8]/40 to-transparent pointer-events-none" />
              <div className="pb-3.5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="min-w-0">
                  <h3 className="font-display font-bold text-slate-900 text-base sm:text-lg tracking-tight">Weekly Schedule</h3>
                  <p className="text-xs text-slate-500 mt-0.5">Toggle days and add {durationMins}-minute recurring interview windows (IST)</p>
                </div>
                <button
                  type="button"
                  onClick={clearAllDays}
                  className="self-start sm:self-center text-xs font-semibold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200/80 px-3 py-1.5 rounded-xl transition-all cursor-pointer active:scale-95 inline-flex items-center gap-1.5 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear All</span>
                </button>
              </div>

              <div className="space-y-3">
                {days.map((day) => {
                  const slots = profile.availability.weekly[day] || [];
                  const isAvailable = slots.length > 0;
                  const dayMins = slots.length * durationMins;

                  return (
                    <div
                      key={day}
                      id={`day-row-${day}`}
                      className={`p-3.5 sm:p-4 transition-all duration-200 rounded-xl ${
                        highlightedDay === day
                          ? 'ring-2 ring-[#0755E8] bg-blue-50/70 shadow-sm border border-[#0755E8]/30'
                          : isAvailable
                          ? 'bg-white border border-slate-200/90 shadow-2xs hover:border-blue-200/80'
                          : 'bg-slate-50/50 border border-slate-100'
                      }`}
                    >
                      {/* Clean Day Header Bar (Always 1 clean line on both 320px & desktop) */}
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <label className="relative inline-flex items-center cursor-pointer shrink-0">
                            <input
                              type="checkbox"
                              className="sr-only peer"
                              checked={isAvailable}
                              onChange={() => toggleDay(day)}
                            />
                            <div className="w-10 h-5.5 bg-slate-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-[#0755E8]/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4.5 after:w-4.5 after:transition-all peer-checked:bg-[#0755E8]"></div>
                          </label>
                          <span className={`font-display text-sm tracking-tight ${isAvailable ? 'font-bold text-slate-900' : 'font-semibold text-slate-400'}`}>
                            {dayLabel[day]}
                          </span>
                        </div>

                        <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border shrink-0 ${
                          isAvailable
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-400 border-slate-200/80'
                        }`}>
                          {isAvailable ? `${slots.length} ${slots.length === 1 ? 'slot' : 'slots'} • ${dayMins}m` : 'Unavailable'}
                        </span>
                      </div>

                      {/* Slots Builder Area */}
                      {isAvailable && (
                        <div className="mt-3 pt-3 border-t border-slate-100 space-y-2.5">
                          {slots.map((slot, idx) => (
                            <div
                              key={`${day}-${idx}`}
                              className="bg-slate-50/80 border border-slate-200/80 rounded-xl p-2.5 sm:px-3 sm:py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 animate-in fade-in duration-200"
                            >
                              {/* Top Row on Mobile / Left Group on Desktop: Start Picker + Remove */}
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 hidden sm:inline">Start</span>
                                  <TimeInputWithPeriod
                                    value={slot.from}
                                    onChange={(newTime, showToast) => updateSlotStartTimeForDay(day, idx, newTime, showToast)}
                                    placeholder="09:00"
                                  />
                                </div>
                                {/* Mobile Remove Button aligned cleanly with Start Picker */}
                                <button
                                  type="button"
                                  onClick={() => removeSlotForDay(day, idx)}
                                  className="sm:hidden p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer shrink-0"
                                  title="Remove Slot"
                                >
                                  <X size={15} />
                                </button>
                              </div>

                              {/* End Time Pill + Desktop Remove */}
                              <div className="flex items-center justify-between sm:justify-end gap-2">
                                <div
                                  className="flex items-center gap-1.5 bg-white border border-slate-200/90 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 select-none flex-1 sm:flex-none justify-center sm:justify-start"
                                  title={`Fixed end time (${durationMins} mins interval)`}
                                >
                                  <ArrowRight size={13} className="text-[#0755E8] shrink-0" />
                                  <span className="text-[11px] text-slate-400 font-medium">Ends</span>
                                  <span className="font-display font-bold text-slate-800 tracking-tight">{displayTime(slot.to)}</span>
                                  <span className="text-[10.5px] text-slate-400 font-normal">({durationMins}m)</span>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => removeSlotForDay(day, idx)}
                                  className="hidden sm:inline-flex p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer shrink-0"
                                  title="Remove Slot"
                                >
                                  <X size={15} />
                                </button>
                              </div>
                            </div>
                          ))}

                          {/* Day Footer Actions */}
                          <div className="flex items-center justify-between gap-2 pt-1 flex-wrap">
                            <button
                              type="button"
                              onClick={() => addSlotForDay(day)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#0755E8] text-xs font-semibold border border-blue-200/80 transition-all active:scale-95 cursor-pointer"
                            >
                              <Plus size={13} className="stroke-[2.5]" />
                              <span>Add Slot</span>
                            </button>

                            {slots.length > 0 && (
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => copyToAllDays(day)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-slate-600 hover:text-slate-900 bg-slate-100/80 hover:bg-slate-200/70 text-[11.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                                  title="Copy this schedule to all other days"
                                >
                                  <Copy size={12.5} />
                                  <span>Copy to all</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => clearDay(day)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-rose-600 hover:text-rose-700 bg-rose-50/70 hover:bg-rose-100/70 text-[11.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                                  title={`Clear all slots for ${dayLabel[day]}`}
                                >
                                  <X size={12.5} />
                                  <span>Clear</span>
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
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

export default EditExpertAvailability;
