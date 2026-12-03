import { useState, useEffect, useMemo, useRef } from 'react';
import axios from '../lib/axios';
import { toast } from "sonner";
import { PrimaryButton } from '../pages/ExpertDashboard';
import { useAuth } from '../context/AuthContext';
import { useDataSync } from '../context/SocketContext';
import { Country, State, City } from 'country-state-city';
import ExpertPageSkeleton from "./ExpertPageSkeleton";
import { AlertCircle, Lock, ChevronDown, Check, RefreshCw } from 'lucide-react';

const FormInput = ({ label, value, onChange, placeholder, type = "text", error, maxLength, disabled }: any) => (
    <div className="flex flex-col gap-1.5">
        <label className="text-xs font-bold text-slate-700 tracking-wide">{label}</label>
        <input
            type={type}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            maxLength={maxLength}
            disabled={disabled}
            className={`border rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all outline-none ${
              disabled
                ? "bg-slate-50/70 text-slate-800 border-slate-200/90 shadow-2xs cursor-default"
                : error
                ? "border-rose-500 focus:border-rose-500 bg-rose-50 text-rose-900 focus:ring-2 focus:ring-rose-500/20"
                : "border-slate-300 focus:border-[#0755E8] bg-white text-slate-900 focus:ring-2 focus:ring-[#0755E8]/20 shadow-2xs"
            }`}
        />
        {error && <span className="text-xs text-rose-500 font-semibold">{error}</span>}
    </div>
);

function CustomSelect({
  value,
  options,
  onChange,
  placeholder,
  error,
}: {
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string;
}) {
  const [open, setOpen] = useState(false);
  const [openUp, setOpenUp] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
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

  useEffect(() => {
    if (!open) {
      setSearchQuery("");
    }
  }, [open]);

  const handleToggle = () => {
    if (!open) {
      if (dropdownRef.current) {
        const rect = dropdownRef.current.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom;
        if (spaceBelow < 340) {
          setOpenUp(true);
        } else {
          setOpenUp(false);
        }
      }
    }
    setOpen((v) => !v);
  };

  const selected = options.find((o) => o.value === value);
  const showSearch = options.length > 5;

  const filteredOptions = useMemo(() => {
    if (!searchQuery) return options;
    return options.filter((o) =>
      o.label.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [options, searchQuery]);

  return (
    <div className="relative w-full" ref={dropdownRef}>
      <button
        type="button"
        onClick={handleToggle}
        className={`w-full flex items-center justify-between gap-2 bg-white border rounded-xl px-3 py-2.5 text-left shadow-sm transition-all cursor-pointer ${
          error
            ? "border-red-500 focus:border-red-500 bg-red-50"
            : "border-slate-200 hover:border-blue-300 hover:bg-blue-50/30"
        }`}
      >
        <span className={`text-sm font-semibold truncate ${selected ? "text-slate-800" : "text-slate-400"}`}>
          {selected ? selected.label : placeholder || "Select option"}
        </span>
        <ChevronDown size={16} className={`text-slate-500 shrink-0 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className={`absolute z-30 w-full rounded-xl border border-slate-200 bg-white shadow-xl left-0 flex flex-col overflow-hidden ${
          openUp ? "bottom-full mb-2" : "top-full mt-2"
        }`}>
          {showSearch && (
            <div className="p-2 border-b border-slate-100 bg-slate-50/50 sticky top-0 bg-white z-10 shrink-0">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search..."
                className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400/20 bg-white"
                onClick={(e) => e.stopPropagation()}
              />
            </div>
          )}

          <div className="max-h-48 overflow-y-auto p-1.5 w-full">
            {filteredOptions.length === 0 ? (
              <div className="text-center text-xs text-slate-400 py-3 font-semibold">
                No results found
              </div>
            ) : (
              filteredOptions.map((option) => {
                const isActive = option.value === value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => {
                      onChange(option.value);
                      setOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-left text-sm font-semibold transition-colors cursor-pointer ${
                      isActive ? "bg-blue-50 text-blue-700" : "hover:bg-slate-50 text-slate-700"
                    }`}
                  >
                    <span className="truncate">{option.label}</span>
                    {isActive && <Check size={12} className="shrink-0 text-blue-600" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const FormSelect = ({ label, value, onChange, options, disabled, error, placeholder }: any) => {
    const displayLabel = options.find((opt: any) => opt.value === value)?.label || value || "";

    return (
        <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-700 tracking-wide">{label}</label>
            {disabled ? (
                <input
                    type="text"
                    value={displayLabel}
                    disabled
                    placeholder={placeholder}
                    className="border rounded-xl px-3.5 py-2.5 text-sm bg-slate-50/70 text-slate-800 border-slate-200/90 font-semibold cursor-default outline-none transition-all shadow-2xs"
                />
            ) : (
                <CustomSelect
                    value={value}
                    onChange={onChange}
                    options={options}
                    placeholder={placeholder}
                    error={error}
                />
            )}
            {error && <span className="text-xs text-red-500">{error}</span>}
        </div>
    );
};

interface PersonalInfoProps {
    onUpdate?: () => void;
    profileData?: any;
    isMissing?: boolean;
}

const PersonalInfo = ({ onUpdate, profileData, isMissing }: PersonalInfoProps) => {
    const { user } = useAuth();

    const [countryCode, setCountryCode] = useState("");
    const [stateCode, setStateCode] = useState("");
    const [isEditing, setIsEditing] = useState(false);
    const [hasIncomingUpdate, setHasIncomingUpdate] = useState(false);

    const initialProfile = {
        personal: {
            name: "",
            phone: "",
            gender: "",
            dob: "",
            country: "",
            state: "",
            city: "",
            category: ""
        }
    };
    const [profile, setProfile] = useState(initialProfile);
    const [loading, setLoading] = useState(true);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [categories, setCategories] = useState<{ _id: string; name: string }[]>([]);

    const allCountries = useMemo(() => Country.getAllCountries().map(c => ({
        value: c.isoCode,
        label: c.name,
        name: c.name
    })), []);

    const allStates = useMemo(() => {
        if (!countryCode) return [];
        return State.getStatesOfCountry(countryCode).map(s => ({
            value: s.isoCode,
            label: s.name,
            name: s.name
        }));
    }, [countryCode]);

    const allCities = useMemo(() => {
        if (!countryCode || !stateCode) return [];
        return City.getCitiesOfState(countryCode, stateCode).map(c => ({
            value: c.name,
            label: c.name
        }));
    }, [countryCode, stateCode]);


    const setPersonalField = (field: string, value: string) => {
        setProfile((p) => ({ ...p, personal: { ...p.personal, [field]: value } }));

        if (errors[field]) {
            setErrors(prev => {
                const newErrors = { ...prev };
                delete newErrors[field];
                return newErrors;
            });
        }
    };

    const handleCountryChange = (isoCode: string) => {
        const countryObj = allCountries.find(c => c.value === isoCode);
        setCountryCode(isoCode);
        setPersonalField("country", countryObj ? countryObj.name : "");
        setPersonalField("state", "");
        setPersonalField("city", "");
        setStateCode("");
    };

    const handleStateChange = (isoCode: string) => {
        const stateObj = allStates.find(s => s.value === isoCode);
        setStateCode(isoCode);
        setPersonalField("state", stateObj ? stateObj.name : "");
        setPersonalField("city", "");
    };

    useEffect(() => {
        if (profile.personal.country && !countryCode) {
            const c = allCountries.find(x => x.name === profile.personal.country);
            if (c) setCountryCode(c.value);
        }
    }, [profile.personal.country, allCountries, countryCode]);

    useEffect(() => {
        if (countryCode && profile.personal.state && !stateCode) {
            const s = State.getStatesOfCountry(countryCode).find(x => x.name === profile.personal.state);
            if (s) setStateCode(s.isoCode);
        }
    }, [countryCode, profile.personal.state, stateCode]);


    const validate = () => {
        const newErrors: Record<string, string> = {};
        const p = profile.personal;

        const mobileRegex = /^\d{10}$/;
        if (!p.phone) newErrors.phone = "Phone number is required";
        else if (!mobileRegex.test(p.phone)) newErrors.phone = "Enter a valid 10-digit mobile number";

        if (!p.dob) {
            newErrors.dob = "Date of Birth is required";
        } else {
            const birthDate = new Date(p.dob);
            const today = new Date();
            let age = today.getFullYear() - birthDate.getFullYear();
            const m = today.getMonth() - birthDate.getMonth();
            if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
                age--;
            }
            if (age < 18) newErrors.dob = "You must be at least 18 years old";
        }

        if (!p.name.trim()) newErrors.name = "Full Name is required";
        if (!p.gender) newErrors.gender = "Gender is required";
        if (!p.country) newErrors.country = "Country is required";
        if (!p.state) newErrors.state = "State is required";
        if (!p.city) newErrors.city = "City is required";

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const fetchData = async () => {
        try {
            const [personalRes, catRes] = await Promise.all([
                axios.get(`/api/expert/personalinfo`),
                axios.get(`/api/categories`)
            ]);
            const catList = Array.isArray(catRes.data) ? catRes.data : [];
            setCategories(catList.filter((c: any) => c.name).map((c: any) => ({ _id: c._id, name: c.name })));

            if (personalRes.data.success && personalRes.data.data) {
                const data = personalRes.data.data;
                const cleanUserName = (data.userName || user?.name || "").replace(/\s*\((expert|coach|mentor|candidate|admin|user)\)\s*/gi, "").trim();
                setProfile({
                    personal: {
                        name: cleanUserName,
                        phone: data.mobile || "",
                        gender: data.gender || "",
                        dob: data.dob ? data.dob.split("T")[0] : "",
                        country: data.country || "",
                        state: data.state || "",
                        city: data.city || "",
                        category: data.category || "",
                        isAadhaarVerified: Boolean(data.isAadhaarVerified),
                        aadhaarName: data.aadhaarName || ""
                    }
                });
            } else if (user?.name) {
                const cleanUserName = (user.name || "").replace(/\s*\((expert|coach|mentor|candidate|admin|user)\)\s*/gi, "").trim();
                setProfile(prev => ({ ...prev, personal: { ...prev.personal, name: cleanUserName, isAadhaarVerified: false, aadhaarName: "" } }));
            }
        } catch (err: any) {
            console.error("Failed to fetch data:", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        setLoading(true);
        fetchData();
    }, [user]);

    // Real-time synchronization when personal info is updated in another tab/login
    useDataSync(["PERSONAL_INFO_UPDATED", "PROFILE_UPDATED"], (payload) => {
        console.log("[PersonalInfo] Received real-time sync update:", payload);
        if (!isEditing) {
            fetchData();
        } else {
            setHasIncomingUpdate(true);
        }
    });

    const savePersonal = async () => {
        if (!validate()) {
            toast.error("Please fix the validation errors");
            return;
        }

        try {
            const payload = {
                userName: profile.personal.name,
                mobile: profile.personal.phone,
                gender: profile.personal.gender,
                dob: profile.personal.dob,
                country: profile.personal.country,
                state: profile.personal.state,
                city: profile.personal.city,
                category: profile.personal.category
            };

            const response = await axios.put(
                `/api/expert/personalinfo`,
                payload,
                { headers: { "Content-Type": "application/json" } }
            );

            if (response.data.success) {
                toast.success("Personal info updated successfully!");
                setIsEditing(false);
                if (onUpdate) onUpdate();
            } else {
                toast.error("Failed to update personal info");
            }
        } catch (err: any) {
            console.error(err);
            toast.error(err.response?.data?.message || "Server error");
        }
    };

    if (loading) return <ExpertPageSkeleton variant="form" />;

    return (
        <div className="h-full">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-5 pb-4 border-b border-slate-100">
                <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                            Personal Information
                        </h3>
                        {isMissing ? (
                            <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1.5 whitespace-nowrap"><span className="w-1.5 h-1.5 rounded-full bg-amber-500" /> Action Required</span>
                        ) : (
                            <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 whitespace-nowrap"><Check className="w-3.5 h-3.5 text-emerald-600" /> Completed</span>
                        )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">Update your basic contact details and location</p>
                </div>
            </div>

            {hasIncomingUpdate && (
                <div className="mb-6 bg-blue-50 border border-blue-200 rounded-xl p-3.5 text-xs text-blue-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-2xs animate-in fade-in">
                    <div className="flex items-start sm:items-center gap-2 min-w-0">
                        <RefreshCw className="w-4 h-4 text-[#0755E8] shrink-0 mt-0.5 sm:mt-0" />
                        <span className="leading-snug"><strong>Update Available:</strong> Personal info was just modified in another session.</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                        <button
                            type="button"
                            onClick={() => {
                                fetchData();
                                setHasIncomingUpdate(false);
                                setIsEditing(false);
                            }}
                            className="text-xs bg-[#0755E8] hover:bg-[#0645C7] text-white font-semibold px-3 py-1.5 rounded-lg transition-all cursor-pointer shadow-2xs active:scale-95 whitespace-nowrap"
                        >
                            Load Latest
                        </button>
                        <button
                            type="button"
                            onClick={() => setHasIncomingUpdate(false)}
                            className="text-xs text-[#0755E8] hover:text-[#0645C7] font-semibold px-2 py-1 cursor-pointer whitespace-nowrap"
                        >
                            Keep My Edits
                        </button>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                    <div>
                        <FormInput
                            label="Full Name"
                            placeholder="e.g. Godson Arockia Raj"
                            value={profile.personal?.name || ""}
                            onChange={(v: string) => setPersonalField("name", v)}
                            error={errors.name}
                            disabled={!isEditing || Boolean((profile as any).personal?.isAadhaarVerified || profileData?.verification?.aadhar?.isVerified)}
                        />
                        {Boolean((profile as any).personal?.isAadhaarVerified || profileData?.verification?.aadhar?.isVerified) ? (
                            <p className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1 mt-1">
                                <Lock className="w-3 h-3 text-emerald-600 inline shrink-0" />
                                Locked to verified government Aadhaar identity ({(profile as any).personal?.aadhaarName || profileData?.verification?.aadhar?.nameOnAadhaar || profile.personal?.name})
                            </p>
                        ) : (
                            <p className="text-[11px] text-slate-500 mt-1">
                                <span className="font-semibold text-slate-700">Full Name is mandatory:</span> Enter your complete legal first and last name as printed on your Aadhaar card (e.g. Godson Arockia Raj).
                            </p>
                        )}
                    </div>

                    <FormInput
                        label="Phone Number"
                        placeholder="10 digit mobile number"
                        value={profile.personal?.phone || ""}
                        onChange={(v: string) => {
                            if (v === "" || /^[0-9\b]+$/.test(v)) {
                                setPersonalField("phone", v);
                            }
                        }}
                        maxLength={10}
                        error={errors.phone}
                        disabled={!isEditing}
                    />

                    <FormSelect
                        label="Gender"
                        value={profile.personal?.gender || ""}
                        onChange={(v: string) => setPersonalField("gender", v)}
                        options={["Male", "Female", "Other"].map(g => ({ value: g, label: g }))}
                        placeholder="Select Gender"
                        error={errors.gender}
                        disabled={!isEditing}
                    />

                    <FormInput
                        label="Date of Birth"
                        type="date"
                        value={profile.personal?.dob || ""}
                        onChange={(v: string) => setPersonalField("dob", v)}
                        error={errors.dob}
                        disabled={!isEditing}
                    />
                </div>

                <div className="space-y-4">
                    <FormSelect
                        label="Country"
                        value={countryCode}
                        onChange={(v: string) => handleCountryChange(v)}
                        options={allCountries}
                        placeholder="Select Country"
                        error={errors.country}
                        disabled={!isEditing}
                    />

                    <FormSelect
                        label="State"
                        value={stateCode}
                        onChange={(v: string) => handleStateChange(v)}
                        options={allStates}
                        disabled={!countryCode || !isEditing}
                        placeholder="Select State"
                        error={errors.state}
                    />

                    <FormSelect
                        label="City"
                        value={profile.personal.city}
                        onChange={(v: string) => setPersonalField("city", v)}
                        options={allCities}
                        disabled={!stateCode || !isEditing}
                        placeholder="Select City"
                        error={errors.city}
                    />
                </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 flex justify-end">
                {isEditing ? (
                    <div className="grid grid-cols-2 sm:flex gap-2.5 w-full sm:w-auto">
                        <button
                            type="button"
                            onClick={() => {
                                fetchData();
                                setErrors({});
                                setIsEditing(false);
                            }}
                            className="px-4 sm:px-6 py-2.5 border border-slate-200/90 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer active:scale-98 text-center whitespace-nowrap"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={savePersonal}
                            className="px-4 sm:px-6 py-2.5 bg-[#0755E8] hover:bg-[#0645C7] text-white text-xs sm:text-sm font-semibold rounded-xl transition-all shadow-sm cursor-pointer active:scale-98 text-center whitespace-nowrap"
                        >
                            Save Changes
                        </button>
                    </div>
                ) : (
                    <button
                        type="button"
                        onClick={() => setIsEditing(true)}
                        className="w-full sm:w-auto px-6 py-2.5 bg-[#0755E8] hover:bg-[#0645C7] text-white text-xs sm:text-sm font-semibold rounded-xl transition-all shadow-sm cursor-pointer active:scale-98 whitespace-nowrap"
                    >
                        Edit Personal Information
                    </button>
                )}
            </div>
        </div>
    );
};

export default PersonalInfo;
