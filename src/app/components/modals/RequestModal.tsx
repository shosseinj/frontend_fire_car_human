"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { authFetch } from "@/app/providers/AuthProvider";
import { useTheme } from "@/app/providers/ThemeProvider";
import { URLs } from "@/app/config/urls";
import { toastError } from "@/app/utils/alerts";
import styles from "./AppModal.module.css";
import ComboBox from "../ui/ComboBox";
import PersianDatePicker from "../ui/PersianDatePicker";

export type RequestType = "earned_leave" | "sick_leave" | "unpaid_leave" | "mission" | "overtime";

export type RequestDurationType = "daily" | "hourly";
export type RequestStatus = "waiting" | "accepted" | "rejected";

export type RequestCreatePayload = {
  personnel_id: number;
  request_type: RequestType;
  duration_type: RequestDurationType;
  start_date: string;
  end_date: string;
  start_time: string | null;
  end_time: string | null;
  description: string | null;
};

export type RequestAdminUpdatePayload = {
  status: RequestStatus;
  admin_notes: string | null;
  rejection_reason: string | null;
};

export type RequestModalSubmitPayload = RequestCreatePayload | RequestAdminUpdatePayload;

type PersonnelRequestModalData = {
  id: number;
  personnel_id: number;
  request_type: RequestType;
  duration_type?: RequestDurationType;
  start_date?: string;
  end_date?: string | null;
  start_time?: string | null;
  end_time?: string | null;
  description?: string | null;
  status: RequestStatus;
  admin_notes?: string | null;
  rejection_reason?: string | null;
};

type RequestModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: RequestModalSubmitPayload) => Promise<unknown>;
  mode?: "create" | "edit";
  initialData?: PersonnelRequestModalData | null;
};

type RequestFormData = {
  personnel_id: number;
  request_type: RequestType;
  duration_type: RequestDurationType;
  start_date: string;
  end_date: string;
  start_time: string;
  end_time: string;
  description: string;
};

type AdminFormData = {
  status: RequestStatus;
  admin_notes: string;
  rejection_reason: string;
};

type PersonnelApiItem = {
  id: number;
  fname?: string | null;
  lname?: string | null;
  full_name?: string | null;
  national_code?: string | null;
};

type RequestCalculationPayload = Omit<RequestCreatePayload, "description">;

type RequestCalculationResponse = RequestCalculationPayload & {
  duration_days: number | null;
  duration_minutes: number | null;
  duration_hours: number | null;
  working_dates: string[];
  excluded_non_working_dates: string[];
  excluded_holiday_dates: string[];
};

type ApiValidationIssue = {
  loc?: Array<string | number>;
  msg?: string;
};

type ApiErrorPayload = {
  detail?: string | ApiValidationIssue[];
};

const REQUEST_TYPES: { value: RequestType; label: string }[] = [
  { value: "earned_leave", label: "مرخصی استحقاقی" },
  { value: "sick_leave", label: "مرخصی استعلاجی" },
  { value: "unpaid_leave", label: "مرخصی بدون حقوق" },
  { value: "mission", label: "مأموریت" },
  { value: "overtime", label: "اضافه‌کاری" },
];

const STATUS_OPTIONS: { value: RequestStatus; label: string }[] = [
  { value: "waiting", label: "در انتظار" },
  { value: "accepted", label: "تأیید شده" },
  { value: "rejected", label: "رد شده" },
];

const EMPTY_FORM: RequestFormData = {
  personnel_id: 0,
  request_type: "earned_leave",
  duration_type: "daily",
  start_date: "",
  end_date: "",
  start_time: "",
  end_time: "",
  description: "",
};

const EMPTY_ADMIN_FORM: AdminFormData = {
  status: "waiting",
  admin_notes: "",
  rejection_reason: "",
};

const toEnglishDigits = (value: string): string => value.replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit))).replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));

const normalizeJalaliDate = (value: string | null | undefined): string => {
  const normalized = toEnglishDigits(value?.trim() ?? "")
    .replace(/[/.]/g, "-")
    .replace(/-+/g, "-");
  const match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(normalized);
  if (!match) return "";

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const maximumDay = month <= 6 ? 31 : month <= 11 ? 30 : 30;
  if (year < 1000 || month < 1 || month > 12 || day < 1 || day > maximumDay) {
    return "";
  }

  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
};

const normalizeTime = (value: string): string => {
  const normalized = toEnglishDigits(value.trim());
  const match = /^(\d{1,2}):(\d{2})$/.exec(normalized);
  if (!match) return "";
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return "";
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
};

const timeToMinutes = (value: string): number | null => {
  const normalized = normalizeTime(value);
  if (!normalized) return null;
  const [hours, minutes] = normalized.split(":").map(Number);
  return hours * 60 + minutes;
};

const extractApiError = async (response: Response, fallback: string): Promise<string> => {
  try {
    const payload = (await response.json()) as ApiErrorPayload;
    if (typeof payload.detail === "string" && payload.detail.trim()) {
      return payload.detail.trim();
    }
    if (Array.isArray(payload.detail)) {
      const messages = payload.detail
        .map((issue) => {
          const message = issue.msg?.trim();
          if (!message) return "";
          const location = issue.loc
            ?.filter((part) => part !== "body")
            .map(String)
            .join(".");
          return location ? `${location}: ${message}` : message;
        })
        .filter(Boolean);
      if (messages.length > 0) return messages.join("، ");
    }
  } catch {
    // پاسخ غیر JSON با پیام جایگزین فارسی نمایش داده می‌شود.
  }
  return fallback;
};

const getPersonnelLabel = (person: PersonnelApiItem): string => {
  const name = person.full_name?.trim() || `${person.fname ?? ""} ${person.lname ?? ""}`.trim() || `پرسنل شماره ${person.id.toLocaleString("fa-IR")}`;
  const nationalCode = person.national_code?.trim();
  return nationalCode ? `${name} - ${nationalCode}` : name;
};

const formatDailyDuration = (days: number | null): string => {
  if (days === null || !Number.isFinite(days)) return "—";
  return `${days.toLocaleString("fa-IR", { maximumFractionDigits: 2 })} روز`;
};

const formatHourlyDuration = (minutes: number | null, hours: number | null): string => {
  const totalMinutes = minutes !== null && Number.isFinite(minutes) ? Math.max(0, Math.round(minutes)) : hours !== null && Number.isFinite(hours) ? Math.max(0, Math.round(hours * 60)) : null;
  if (totalMinutes === null) return "—";

  const hourPart = Math.floor(totalMinutes / 60);
  const minutePart = totalMinutes % 60;
  const parts: string[] = [];
  if (hourPart > 0) parts.push(`${hourPart.toLocaleString("fa-IR")} ساعت`);
  if (minutePart > 0 || hourPart === 0) {
    parts.push(`${minutePart.toLocaleString("fa-IR")} دقیقه`);
  }
  return parts.join(" و ");
};

export default function RequestModal({ isOpen, onClose, onSubmit, mode = "create", initialData }: RequestModalProps) {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const [formData, setFormData] = useState<RequestFormData>(EMPTY_FORM);
  const [adminForm, setAdminForm] = useState<AdminFormData>(EMPTY_ADMIN_FORM);
  const [loading, setLoading] = useState(false);
  const [personnelList, setPersonnelList] = useState<{ value: number; label: string }[]>([]);
  const [isLoadingPersonnel, setIsLoadingPersonnel] = useState(false);
  const [calculation, setCalculation] = useState<RequestCalculationResponse | null>(null);
  const [calculatedForKey, setCalculatedForKey] = useState("");
  const [calculatingForKey, setCalculatingForKey] = useState("");
  const [calculationErrorState, setCalculationErrorState] = useState<{
    key: string;
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const timeoutId = window.setTimeout(() => {
      if (mode === "edit" && initialData) {
        setAdminForm({
          status: initialData.status,
          admin_notes: initialData.admin_notes ?? "",
          rejection_reason: initialData.rejection_reason ?? "",
        });
      } else {
        setFormData(EMPTY_FORM);
        setAdminForm(EMPTY_ADMIN_FORM);
      }
      setCalculation(null);
      setCalculatedForKey("");
      setCalculationErrorState(null);
      setCalculatingForKey("");
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [initialData, isOpen, mode]);

  const fetchPersonnel = useCallback(async () => {
    setIsLoadingPersonnel(true);
    try {
      const response = await authFetch(`${URLs.fastapi.personnel}/?limit=1000`);
      if (!response.ok) {
        throw new Error(await extractApiError(response, "خطا در دریافت لیست پرسنل"));
      }
      const data = (await response.json()) as unknown;
      const personnel = Array.isArray(data) ? (data as PersonnelApiItem[]) : [];
      setPersonnelList(
        personnel.map((person) => ({
          value: person.id,
          label: getPersonnelLabel(person),
        })),
      );
    } catch (error) {
      console.error("Error fetching personnel:", error);
      toastError(error instanceof Error ? error.message : "خطا در دریافت لیست پرسنل", "خطا");
    } finally {
      setIsLoadingPersonnel(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen || mode !== "create") return;
    const timeoutId = window.setTimeout(() => void fetchPersonnel(), 0);
    return () => window.clearTimeout(timeoutId);
  }, [fetchPersonnel, isOpen, mode]);

  const calculationPayload = useMemo<RequestCalculationPayload | null>(() => {
    if (mode !== "create" || formData.personnel_id <= 0) return null;

    const startDate = normalizeJalaliDate(formData.start_date);
    if (!startDate) return null;

    if (formData.duration_type === "daily") {
      const endDate = normalizeJalaliDate(formData.end_date);
      if (!endDate || endDate < startDate) return null;
      return {
        personnel_id: formData.personnel_id,
        request_type: formData.request_type,
        duration_type: "daily",
        start_date: startDate,
        end_date: endDate,
        start_time: null,
        end_time: null,
      };
    }

    const startTime = normalizeTime(formData.start_time);
    const endTime = normalizeTime(formData.end_time);
    const startMinutes = timeToMinutes(startTime);
    const endMinutes = timeToMinutes(endTime);
    if (!startTime || !endTime || startMinutes === null || endMinutes === null || endMinutes <= startMinutes) {
      return null;
    }

    return {
      personnel_id: formData.personnel_id,
      request_type: formData.request_type,
      duration_type: "hourly",
      start_date: startDate,
      end_date: startDate,
      start_time: startTime,
      end_time: endTime,
    };
  }, [formData, mode]);

  const calculationPayloadKey = useMemo(() => (calculationPayload ? JSON.stringify(calculationPayload) : ""), [calculationPayload]);

  useEffect(() => {
    if (!isOpen || mode !== "create" || !calculationPayload) return;

    const requestKey = calculationPayloadKey;
    const controller = new AbortController();
    const timeoutId = window.setTimeout(async () => {
      setCalculatingForKey(requestKey);
      setCalculationErrorState(null);
      try {
        const response = await authFetch(`${URLs.fastapi.personnelRequests}/calculate-time`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(calculationPayload),
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error(await extractApiError(response, "خطا در محاسبه مدت درخواست"));
        }
        const result = (await response.json()) as RequestCalculationResponse;
        if (!controller.signal.aborted) {
          setCalculation(result);
          setCalculatedForKey(requestKey);
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        setCalculationErrorState({
          key: requestKey,
          message: error instanceof Error ? error.message : "خطا در محاسبه مدت درخواست",
        });
      } finally {
        if (!controller.signal.aborted) {
          setCalculatingForKey((current) => (current === requestKey ? "" : current));
        }
      }
    }, 450);

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [calculationPayload, calculationPayloadKey, isOpen, mode]);

  const activeCalculation = calculatedForKey === calculationPayloadKey ? calculation : null;
  const isCalculating = calculatingForKey === calculationPayloadKey;
  const calculationError = calculationErrorState?.key === calculationPayloadKey ? calculationErrorState.message : "";
  const isDaily = formData.duration_type === "daily";

  const dailyDateRangeError = useMemo(() => {
    if (mode !== "create" || !isDaily) return "";

    const startDate = normalizeJalaliDate(formData.start_date);
    const endDate = normalizeJalaliDate(formData.end_date);

    if (!startDate || !endDate) return "";

    return endDate < startDate
      ? "تاریخ پایان نمی‌تواند قبل از تاریخ شروع باشد."
      : "";
  }, [formData.end_date, formData.start_date, isDaily, mode]);

  const hourlyTimeRangeError = useMemo(() => {
    if (mode !== "create" || isDaily) return "";

    const startMinutes = timeToMinutes(formData.start_time);
    const endMinutes = timeToMinutes(formData.end_time);

    if (startMinutes === null || endMinutes === null) return "";

    return endMinutes <= startMinutes
      ? "ساعت پایان باید بعد از ساعت شروع باشد."
      : "";
  }, [formData.end_time, formData.start_time, isDaily, mode]);

  const activeRangeError = isDaily
    ? dailyDateRangeError
    : hourlyTimeRangeError;

  const calculationDisplay = useMemo(() => {
    if (activeRangeError) return activeRangeError;

    if (!calculationPayload) {
      return isDaily
        ? "تاریخ‌ها را انتخاب کنید"
        : "ساعت‌ها را انتخاب کنید";
    }

    if (isCalculating) {
      return isDaily
        ? "در حال محاسبه تعداد روزهای درخواست..."
        : "در حال محاسبه مدت درخواست ساعتی...";
    }

    if (calculationError) {
      return isDaily
        ? "محاسبه مدت درخواست روزانه ناموفق بود"
        : "محاسبه مدت درخواست ساعتی ناموفق بود";
    }

    if (!activeCalculation) {
      return isDaily
        ? "در انتظار محاسبه تعداد روزها..."
        : "در انتظار محاسبه ساعت و دقیقه...";
    }

    return activeCalculation.duration_type === "daily"
      ? formatDailyDuration(activeCalculation.duration_days)
      : formatHourlyDuration(
          activeCalculation.duration_minutes,
          activeCalculation.duration_hours,
        );
  }, [
    activeCalculation,
    activeRangeError,
    calculationError,
    calculationPayload,
    isCalculating,
    isDaily,
  ]);

  const handleDailyDateChange = (
    field: "start_date" | "end_date",
    value: string,
  ) => {
    const nextStartDate =
      field === "start_date" ? value : formData.start_date;
    const nextEndDate =
      field === "end_date" ? value : formData.end_date;

    setFormData((previous) => ({
      ...previous,
      [field]: value,
    }));

    const normalizedStartDate = normalizeJalaliDate(nextStartDate);
    const normalizedEndDate = normalizeJalaliDate(nextEndDate);

    if (
      normalizedStartDate &&
      normalizedEndDate &&
      normalizedEndDate < normalizedStartDate
    ) {
      toastError(
        "تاریخ پایان نمی‌تواند قبل از تاریخ شروع باشد.",
        "بازه تاریخ نامعتبر",
      );
    }
  };

  const handleHourlyTimeChange = (
    field: "start_time" | "end_time",
    value: string,
  ) => {
    setFormData((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const showHourlyRangeWarning = () => {
    const startMinutes = timeToMinutes(formData.start_time);
    const endMinutes = timeToMinutes(formData.end_time);

    if (
      startMinutes !== null &&
      endMinutes !== null &&
      endMinutes <= startMinutes
    ) {
      toastError(
        "ساعت پایان باید بعد از ساعت شروع باشد.",
        "بازه زمانی نامعتبر",
      );
    }
  };

  const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = event.target;
    setFormData((previous) => ({ ...previous, [name]: value }));
  };

  const handleAdminChange = (event: React.ChangeEvent<HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = event.target;
    setAdminForm((previous) => ({ ...previous, [name]: value }));
  };

  const setRequestMode = (durationType: RequestDurationType) => {
    setFormData((previous) => ({
      ...previous,
      duration_type: durationType,
      end_date: durationType === "hourly" ? previous.start_date : previous.end_date,
      start_time: durationType === "daily" ? "" : previous.start_time,
      end_time: durationType === "daily" ? "" : previous.end_time,
    }));
  };

  const buildCreatePayload = (): RequestCreatePayload | null => {
    if (!formData.personnel_id) {
      toastError("انتخاب پرسنل الزامی است", "خطای اعتبارسنجی");
      return null;
    }

    const startDate = normalizeJalaliDate(formData.start_date);
    if (!startDate) {
      toastError("تاریخ شمسی معتبر وارد کنید", "خطای اعتبارسنجی");
      return null;
    }

    if (isDaily) {
      const endDate = normalizeJalaliDate(formData.end_date);
      if (!endDate) {
        toastError("تاریخ پایان شمسی معتبر وارد کنید", "خطای اعتبارسنجی");
        return null;
      }
      if (endDate < startDate) {
        toastError("تاریخ پایان نباید قبل از تاریخ شروع باشد", "خطای اعتبارسنجی");
        return null;
      }
      return {
        personnel_id: formData.personnel_id,
        request_type: formData.request_type,
        duration_type: "daily",
        start_date: startDate,
        end_date: endDate,
        start_time: null,
        end_time: null,
        description: formData.description.trim() || null,
      };
    }

    const startTime = normalizeTime(formData.start_time);
    const endTime = normalizeTime(formData.end_time);
    const startMinutes = timeToMinutes(startTime);
    const endMinutes = timeToMinutes(endTime);
    if (!startTime || !endTime) {
      toastError("ساعت شروع و پایان الزامی است", "خطای اعتبارسنجی");
      return null;
    }
    if (startMinutes === null || endMinutes === null || endMinutes <= startMinutes) {
      toastError("ساعت پایان باید بعد از ساعت شروع باشد", "خطای اعتبارسنجی");
      return null;
    }

    return {
      personnel_id: formData.personnel_id,
      request_type: formData.request_type,
      duration_type: "hourly",
      start_date: startDate,
      end_date: startDate,
      start_time: startTime,
      end_time: endTime,
      description: formData.description.trim() || null,
    };
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    let payload: RequestModalSubmitPayload;
    if (mode === "edit") {
      if (adminForm.status === "rejected" && !adminForm.rejection_reason.trim()) {
        toastError("برای رد درخواست، دلیل رد الزامی است", "خطای اعتبارسنجی");
        return;
      }
      payload = {
        status: adminForm.status,
        admin_notes: adminForm.admin_notes.trim() || null,
        rejection_reason: adminForm.status === "rejected" ? adminForm.rejection_reason.trim() : null,
      };
    } else {
      const createPayload = buildCreatePayload();
      if (!createPayload) return;
      const createPayloadKey = JSON.stringify({
        personnel_id: createPayload.personnel_id,
        request_type: createPayload.request_type,
        duration_type: createPayload.duration_type,
        start_date: createPayload.start_date,
        end_date: createPayload.end_date,
        start_time: createPayload.start_time,
        end_time: createPayload.end_time,
      });
      if (isCalculating || calculationError || !activeCalculation || calculatedForKey !== createPayloadKey) {
        toastError(calculationError || "ابتدا منتظر محاسبه معتبر مدت درخواست بمانید", "محاسبه مدت درخواست");
        return;
      }
      payload = createPayload;
    }

    setLoading(true);
    try {
      await onSubmit(payload);
      onClose();
    } catch (error) {
      toastError(error instanceof Error ? error.message : "خطا در ذخیره اطلاعات", "خطا");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const excludedNonWorkingCount =
    activeCalculation?.excluded_non_working_dates.length ?? 0;
  const excludedHolidayCount =
    activeCalculation?.excluded_holiday_dates.length ?? 0;
  const workingDatesCount = activeCalculation?.working_dates.length ?? 0;
  const canSubmitCreate = Boolean(
    calculationPayload &&
      activeCalculation &&
      !calculationError &&
      !isCalculating &&
      calculatedForKey === calculationPayloadKey,
  );

  const primaryTextColor = isDark ? "#ffffff" : "#0f172a";
  const secondaryTextColor = isDark ? "#cbd5e1" : "#475569";
  const neutralBackground = isDark ? "#111827" : "#ffffff";
  const neutralBorder = isDark
    ? "rgba(255,255,255,0.18)"
    : "rgba(15,23,42,0.16)";

  const dailyColor = isDark ? "#93c5fd" : "#1d4ed8";
  const dailyBackground = isDark
    ? "rgba(37,99,235,0.28)"
    : "rgba(59,130,246,0.13)";
  const dailyBorder = isDark
    ? "rgba(147,197,253,0.82)"
    : "rgba(29,78,216,0.52)";

  const hourlyColor = isDark ? "#86efac" : "#15803d";
  const hourlyBackground = isDark
    ? "rgba(22,163,74,0.28)"
    : "rgba(34,197,94,0.13)";
  const hourlyBorder = isDark
    ? "rgba(134,239,172,0.82)"
    : "rgba(21,128,61,0.52)";

  const activeModeColor = isDaily ? dailyColor : hourlyColor;
  const activeModeBackground = isDaily
    ? dailyBackground
    : hourlyBackground;
  const activeModeBorder = isDaily ? dailyBorder : hourlyBorder;

  return (
    <div className={styles.overlay} role="dialog" aria-modal="true" aria-labelledby="request-modal-title" dir="rtl" onClick={onClose}>
      <section className={`${styles.modalCard} ${styles.modalLarge} ${styles.requestModalCard} app-modal-card`} onClick={(event) => event.stopPropagation()}>
        <header className={`${styles.header} ${styles.requestModalHeader}`}>
          <div className={styles.headerCopy}>
            <span className={styles.eyebrow}>{mode === "create" ? "درخواست جدید" : "مدیریت درخواست"}</span>
            <h2 id="request-modal-title" className={styles.title}>
              {mode === "create" ? "ثبت درخواست کارکنان" : "بررسی درخواست کارکنان"}
            </h2>
            <p className={styles.subtitle}>{mode === "create" ? "مدت درخواست بر اساس شیفت، روزهای کاری و تعطیلات توسط سرور محاسبه می‌شود." : "فقط وضعیت، یادداشت مدیر و دلیل رد قابل تغییر است."}</p>
          </div>
          <button type="button" onClick={onClose} className={`${styles.closeButton} app-header-button`} aria-label="بستن فرم درخواست">
            ✕
          </button>
        </header>

        <div className={`${styles.body} ${styles.requestModalBody}`}>
          <form id="request-modal-form" className={styles.requestModalForm} onSubmit={handleSubmit}>
            {mode === "create" ? (
              <>
                <section className={`${styles.sectionCard} ${styles.requestSectionCard}`}>
                  <div className={styles.field}>
                    <label className={styles.label}>پرسنل *</label>
                    {isLoadingPersonnel ? (
                      <div className={styles.loadingInline}>در حال بارگذاری پرسنل...</div>
                    ) : (
                      <ComboBox
                        options={personnelList}
                        value={formData.personnel_id}
                        onChange={(value) =>
                          setFormData((previous) => ({
                            ...previous,
                            personnel_id: value,
                          }))
                        }
                        placeholder="انتخاب پرسنل"
                        icon="👤"
                        width="100%"
                      />
                    )}
                  </div>

                  <div className={styles.field}>
                    <span className={styles.label}>نوع مدت درخواست *</span>
                    <div
                      className={styles.requestModeSelector}
                      role="radiogroup"
                      aria-label="نوع مدت درخواست"
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                        gap: "10px",
                      }}
                    >
                      <button
                        type="button"
                        role="radio"
                        aria-checked={isDaily}
                        className={`${styles.requestModeButton} ${
                          isDaily ? styles.requestModeButtonActive : ""
                        }`}
                        onClick={() => setRequestMode("daily")}
                        style={{
                          minHeight: "48px",
                          border: `1px solid ${
                            isDaily ? dailyBorder : neutralBorder
                          }`,
                          background: isDaily
                            ? dailyBackground
                            : neutralBackground,
                          color: isDaily ? dailyColor : secondaryTextColor,
                          boxShadow: isDaily
                            ? `0 0 0 3px ${dailyBackground}`
                            : "none",
                          fontWeight: isDaily ? 900 : 700,
                        }}
                      >
                        📅 درخواست روزانه
                      </button>

                      <button
                        type="button"
                        role="radio"
                        aria-checked={!isDaily}
                        className={`${styles.requestModeButton} ${
                          !isDaily ? styles.requestModeButtonActive : ""
                        }`}
                        onClick={() => setRequestMode("hourly")}
                        style={{
                          minHeight: "48px",
                          border: `1px solid ${
                            !isDaily ? hourlyBorder : neutralBorder
                          }`,
                          background: !isDaily
                            ? hourlyBackground
                            : neutralBackground,
                          color: !isDaily ? hourlyColor : secondaryTextColor,
                          boxShadow: !isDaily
                            ? `0 0 0 3px ${hourlyBackground}`
                            : "none",
                          fontWeight: !isDaily ? 900 : 700,
                        }}
                      >
                        🕒 درخواست ساعتی
                      </button>
                    </div>

                    <div
                      role="status"
                      aria-live="polite"
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        width: "fit-content",
                        marginTop: "10px",
                        padding: "6px 12px",
                        border: `1px solid ${activeModeBorder}`,
                        borderRadius: "999px",
                        background: activeModeBackground,
                        color: activeModeColor,
                        fontSize: "var(--app-font-size-xs)",
                        fontWeight: 900,
                      }}
                    >
                      {isDaily
                        ? "حالت فعال: درخواست روزانه"
                        : "حالت فعال: درخواست ساعتی"}
                    </div>
                  </div>
                </section>

                <section className={`${styles.sectionCard} ${styles.requestSectionCard}`}>
                  <div className={styles.field}>
                    <label className={styles.label} htmlFor="request-type">
                      نوع درخواست *
                    </label>
                    <select id="request-type" name="request_type" value={formData.request_type} onChange={handleChange} className={styles.input}>
                      {REQUEST_TYPES.map((type) => (
                        <option key={type.value} value={type.value}>
                          {type.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {isDaily ? (
                    <div className={styles.requestDailyGrid}>
                      <div className={styles.field}>
                        <label className={styles.label}>تاریخ شروع *</label>
                        <PersianDatePicker
                          value={formData.start_date}
                          onChange={(value) =>
                            handleDailyDateChange("start_date", value)
                          }
                          placeholder="انتخاب تاریخ شروع"
                        />
                      </div>
                      <div className={styles.field}>
                        <label className={styles.label}>تاریخ پایان *</label>
                        <PersianDatePicker
                          value={formData.end_date}
                          onChange={(value) =>
                            handleDailyDateChange("end_date", value)
                          }
                          placeholder="انتخاب تاریخ پایان"
                        />
                      </div>
                      <div className={styles.field}>
                        <label className={styles.label} htmlFor="request-day-count">
                          مدت محاسبه‌شده
                        </label>
                        <input
                          id="request-day-count"
                          className={`${styles.input} ${styles.requestComputedInput}`}
                          value={calculationDisplay}
                          readOnly
                          aria-readonly="true"
                          style={{
                            background: activeRangeError
                              ? isDark
                                ? "rgba(127,29,29,0.36)"
                                : "rgba(254,226,226,0.94)"
                              : dailyBackground,
                            borderColor: activeRangeError
                              ? "rgba(239,68,68,0.58)"
                              : dailyBorder,
                            color: activeRangeError
                              ? isDark
                                ? "#fecaca"
                                : "#991b1b"
                              : primaryTextColor,
                            WebkitTextFillColor: activeRangeError
                              ? isDark
                                ? "#fecaca"
                                : "#991b1b"
                              : primaryTextColor,
                            opacity: 1,
                            fontWeight: 850,
                          }}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className={styles.requestHourlyGrid}>
                      <div className={styles.field}>
                        <label className={styles.label}>تاریخ *</label>
                        <PersianDatePicker
                          value={formData.start_date}
                          onChange={(value) =>
                            setFormData((previous) => ({
                              ...previous,
                              start_date: value,
                              end_date: value,
                            }))
                          }
                          placeholder="انتخاب تاریخ"
                        />
                      </div>
                      <div className={styles.field}>
                        <label className={styles.label} htmlFor="request-start-time">
                          ساعت شروع *
                        </label>
                        <input
                          id="request-start-time"
                          type="time"
                          name="start_time"
                          value={formData.start_time}
                          onChange={(event) =>
                            handleHourlyTimeChange(
                              "start_time",
                              event.target.value,
                            )
                          }
                          onBlur={showHourlyRangeWarning}
                          aria-invalid={Boolean(hourlyTimeRangeError)}
                          className={styles.input}
                        />
                      </div>
                      <div className={styles.field}>
                        <label className={styles.label} htmlFor="request-end-time">
                          ساعت پایان *
                        </label>
                        <input
                          id="request-end-time"
                          type="time"
                          name="end_time"
                          value={formData.end_time}
                          onChange={(event) =>
                            handleHourlyTimeChange(
                              "end_time",
                              event.target.value,
                            )
                          }
                          onBlur={showHourlyRangeWarning}
                          aria-invalid={Boolean(hourlyTimeRangeError)}
                          className={styles.input}
                        />
                      </div>
                      <div className={styles.field}>
                        <label className={styles.label} htmlFor="request-duration">
                          مدت محاسبه‌شده
                        </label>
                        <input
                          id="request-duration"
                          className={`${styles.input} ${styles.requestComputedInput}`}
                          value={calculationDisplay}
                          readOnly
                          aria-readonly="true"
                          style={{
                            background: activeRangeError
                              ? isDark
                                ? "rgba(127,29,29,0.36)"
                                : "rgba(254,226,226,0.94)"
                              : hourlyBackground,
                            borderColor: activeRangeError
                              ? "rgba(239,68,68,0.58)"
                              : hourlyBorder,
                            color: activeRangeError
                              ? isDark
                                ? "#fecaca"
                                : "#991b1b"
                              : primaryTextColor,
                            WebkitTextFillColor: activeRangeError
                              ? isDark
                                ? "#fecaca"
                                : "#991b1b"
                              : primaryTextColor,
                            opacity: 1,
                            fontWeight: 850,
                          }}
                        />
                      </div>
                    </div>
                  )}

                  {activeRangeError && (
                    <div
                      role="alert"
                      aria-live="polite"
                      style={{
                        marginTop: "10px",
                        padding: "10px 12px",
                        border: "1px solid rgba(239, 68, 68, 0.32)",
                        borderRadius: "10px",
                        background: "rgba(239, 68, 68, 0.09)",
                        color: "#ef4444",
                        fontSize: "0.8rem",
                        fontWeight: 800,
                        lineHeight: 1.7,
                      }}
                    >
                      {activeRangeError}
                    </div>
                  )}

                  {(isCalculating || activeCalculation || calculationError) && (
                    <div
                      className={`${styles.requestCalculationPanel} ${
                        calculationError
                          ? styles.requestCalculationPanelError
                          : ""
                      }`}
                      role={calculationError ? "alert" : "status"}
                      style={{
                        border: `1px solid ${
                          calculationError
                            ? "rgba(239,68,68,0.48)"
                            : activeModeBorder
                        }`,
                        background: calculationError
                          ? isDark
                            ? "rgba(127,29,29,0.32)"
                            : "rgba(254,226,226,0.94)"
                          : activeModeBackground,
                        color: calculationError
                          ? isDark
                            ? "#fecaca"
                            : "#991b1b"
                          : primaryTextColor,
                      }}
                    >
                      {isCalculating ? (
                        <span>در حال محاسبه مدت واقعی درخواست...</span>
                      ) : calculationError ? (
                        <span>{calculationError}</span>
                      ) : activeCalculation ? (
                        <>
                          <strong>مدت نهایی: {calculationDisplay}</strong>
                          <span>
                            روزهای کاری: {workingDatesCount.toLocaleString("fa-IR")}
                            {" | "}روزهای غیرکاری شیفت: {excludedNonWorkingCount.toLocaleString("fa-IR")}
                            {" | "}تعطیلات حذف‌شده: {excludedHolidayCount.toLocaleString("fa-IR")}
                          </span>
                        </>
                      ) : null}
                    </div>
                  )}

                  <div className={styles.field}>
                    <label className={styles.label} htmlFor="request-description">
                      توضیحات تکمیلی
                    </label>
                    <textarea id="request-description" name="description" value={formData.description} onChange={handleChange} rows={2} className={`${styles.textarea} ${styles.requestDescription}`} placeholder="توضیحات تکمیلی درخواست..." />
                  </div>
                </section>
              </>
            ) : (
              <section className={`${styles.sectionCard} ${styles.requestSectionCard}`}>
                <div className={styles.field}>
                  <label className={styles.label} htmlFor="request-status">
                    وضعیت درخواست *
                  </label>
                  <select id="request-status" name="status" value={adminForm.status} onChange={handleAdminChange} className={styles.input}>
                    {STATUS_OPTIONS.map((status) => (
                      <option key={status.value} value={status.value}>
                        {status.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className={styles.field}>
                  <label className={styles.label} htmlFor="request-admin-notes">
                    یادداشت مدیر
                  </label>
                  <textarea id="request-admin-notes" name="admin_notes" value={adminForm.admin_notes} onChange={handleAdminChange} rows={3} className={styles.textarea} placeholder="یادداشت یا توضیح مدیر..." />
                </div>
                {adminForm.status === "rejected" && (
                  <div className={styles.field}>
                    <label className={styles.label} htmlFor="request-rejection-reason">
                      دلیل رد *
                    </label>
                    <textarea id="request-rejection-reason" name="rejection_reason" value={adminForm.rejection_reason} onChange={handleAdminChange} rows={3} className={styles.textarea} placeholder="دلیل رد درخواست را وارد کنید..." />
                  </div>
                )}
              </section>
            )}
          </form>
        </div>

        <footer className={`${styles.footer} ${styles.requestModalFooter}`}>
          <button type="button" onClick={onClose} className="app-secondary-action" disabled={loading}>
            انصراف
          </button>
          <button
            type="submit"
            form="request-modal-form"
            className="app-primary-action"
            disabled={
              loading ||
              (mode === "create" &&
                (!canSubmitCreate ||
                  isCalculating ||
                  Boolean(activeRangeError)))
            }
          >
            {loading ? "در حال ذخیره..." : mode === "create" ? "ثبت درخواست" : "ذخیره تغییرات"}
          </button>
        </footer>
      </section>
    </div>
  );
}