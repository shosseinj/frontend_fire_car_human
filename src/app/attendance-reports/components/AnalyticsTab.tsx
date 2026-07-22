// src/app/attendance/analytics/page.tsx
"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import Layout from "@/app/components/layout/Layout";
import AGGridTable from "@/app/components/ui/ag-grid-table";
import { AGGridColumn } from "@/app/components/ui/ag-grid-table/types";
import PersianDatePicker from "@/app/components/ui/PersianDatePicker";
import ComboBox from "@/app/components/ui/ComboBox";
import { getCurrentJalaliDate, persianMonths } from "@/app/utils/dateUtils";
import { URLs } from "@/app/config/urls";
import { authFetch } from "@/app/providers/AuthProvider";
import { useTheme } from "@/app/providers/ThemeProvider";
import TimelineModal from "@/app/components/reports/TimelineModal";

// ============================================================
// Types
// ============================================================
type AttendanceData = {
  person: string;
  fname: string;
  lname: string;
  full_name: string;
  date: string;
  date_jalali: string;
  first_detection: string | null;
  last_detection: string | null;
  delay_minutes?: number;
  early_leave_minutes?: number;
  overtime_minutes?: number;
  absence_minutes?: number;
  total_span_minutes?: number;
  regular_work_time?: number;
};

type MonthlySummaryData = {
  person: string;
  full_name: string;
  month_working_days: number;
  worked_days: number;
  absent_days: number;
  earned_leave_days: number;
  sick_leave_days: number;
  unpaid_leave_days: number;
  mission_days: number;
  approved_overtime: number;
  total_regular_minutes: number;
  total_overtime_minutes: number;
  total_delay_minutes: number;
  total_absence_minutes: number;
};

type DateRange = {
  from: string;
  to: string;
};

type MonthlyFilter = {
  jalaliYear: number;
  jalaliMonth: number;
};

interface PersonnelOption {
  id: number;
  national_code: string;
  full_name: string;
}

// ============================================================
// Helper Functions
// ============================================================
const normalizeDate = (date: string): string => date.replace(/\//g, "-");

const formatTime = (timeStr: string | null): string => {
  if (!timeStr) return "-";
  const parts = timeStr.split(":");
  if (parts.length >= 2) {
    return `${parts[0].padStart(2, "0")}:${parts[1].padStart(2, "0")}`;
  }
  return timeStr;
};

const formatMinutes = (minutes: number): string => {
  if (!minutes) return "۰";
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours}:${mins.toString().padStart(2, "0")}`;
};

// ============================================================
// Main Component
// ============================================================
export default function AnalyticsPage() {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const currentJalali = getCurrentJalaliDate();

  // Report type
  const [reportType, setReportType] = useState<"daily" | "monthly" | "range">("daily");

  // Dates
  const [selectedDate, setSelectedDate] = useState<string>(
    `${currentJalali.year}-${String(currentJalali.month).padStart(2, "0")}-${String(
      currentJalali.day
    ).padStart(2, "0")}`
  );

  const [dateRange, setDateRange] = useState<DateRange>({
    from: `${currentJalali.year}-${String(currentJalali.month).padStart(2, "0")}-01`,
    to: `${currentJalali.year}-${String(currentJalali.month).padStart(2, "0")}-${String(
      currentJalali.day
    ).padStart(2, "0")}`,
  });

  const [monthlyFilter, setMonthlyFilter] = useState<MonthlyFilter>({
    jalaliYear: currentJalali.year,
    jalaliMonth: currentJalali.month,
  });

  // Personnel
  const [personnelOptions, setPersonnelOptions] = useState<PersonnelOption[]>([]);
  const [selectedPersonnelId, setSelectedPersonnelId] = useState<number>(0);

  // Data & state
  const [attendanceData, setAttendanceData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [dateRangeTitle, setDateRangeTitle] = useState("");
  const [stats, setStats] = useState<{ totalPersonnel: number; totalDetections: number } | null>(null);

  // Modal
  const [selectedTimeline, setSelectedTimeline] = useState<AttendanceData | null>(null);

  // Abort controller
  const abortControllerRef = useRef<AbortController | null>(null);

  // Year/Month options
  const yearOptions = Array.from({ length: 11 }, (_, i) => ({
    value: currentJalali.year - 5 + i,
    label: (currentJalali.year - 5 + i).toString(),
  }));
  const monthOptions = persianMonths.map((month, index) => ({
    value: index + 1,
    label: month,
  }));

  // Fetch personnel
  useEffect(() => {
    const fetchPersonnel = async () => {
      try {
        const response = await authFetch(`${URLs.fastapi.api}/personnel/`);
        if (response.ok) {
          const data = await response.json();
          const formattedData = data.map((p: any) => ({
            id: p.id,
            national_code: p.national_code,
            full_name: `${p.fname} ${p.lname}`.trim(),
          }));
          setPersonnelOptions(formattedData);
        }
      } catch (error) {
        console.error("Error fetching personnel:", error);
      }
    };
    fetchPersonnel();
  }, []);

  const personnelComboOptions = [
    { value: 0, label: "همه پرسنل" },
    ...personnelOptions.map((p) => ({
      value: p.id,
      label: `${p.full_name} (${p.national_code})`,
    })),
  ];

  const getPersonnelCode = useCallback((): string => {
    if (selectedPersonnelId === 0) return "";
    const selected = personnelOptions.find((p) => p.id === selectedPersonnelId);
    return selected?.national_code || "";
  }, [selectedPersonnelId, personnelOptions]);

  // ---------- Build API params ----------
  const getApiParams = useCallback(() => {
    const params: Record<string, string> = {};
    const personnelCode = getPersonnelCode();

    if (reportType === "daily") {
      params.period = "custom";
      params.from_date_jalali = normalizeDate(selectedDate);
      params.to_date_jalali = normalizeDate(selectedDate);
    } else if (reportType === "monthly") {
      params.jalali_year = monthlyFilter.jalaliYear.toString();
      params.jalali_month = monthlyFilter.jalaliMonth.toString();
      if (personnelCode) params.personnel_id = personnelCode;
      return params;
    } else if (reportType === "range") {
      params.period = "custom";
      params.from_date_jalali = normalizeDate(dateRange.from);
      params.to_date_jalali = normalizeDate(dateRange.to);
    }

    if (personnelCode) {
      params.personnel_id = personnelCode;
    }
    return params;
  }, [reportType, selectedDate, monthlyFilter, dateRange, getPersonnelCode]);

  const getDateTitle = useCallback((): string => {
    if (reportType === "daily") return normalizeDate(selectedDate);
    if (reportType === "monthly") {
      const monthName = persianMonths[monthlyFilter.jalaliMonth - 1];
      return `${monthName} ${monthlyFilter.jalaliYear}`;
    }
    return `${normalizeDate(dateRange.from)} تا ${normalizeDate(dateRange.to)}`;
  }, [reportType, selectedDate, monthlyFilter, dateRange]);

  // ---------- Fetch data ----------
  const fetchAttendanceReport = useCallback(async () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsLoading(true);
    setError("");
    try {
      const params = getApiParams();
      let url = "";

      if (reportType === "monthly") {
        const queryString = new URLSearchParams(params).toString();
        url = `${URLs.fastapi.logs}/monthly-summary?${queryString}`;
      } else {
        const queryString = new URLSearchParams(params).toString();
        url = `${URLs.fastapi.logs}/daily-summary?${queryString}`;
      }

      const response = await authFetch(url, {
        cache: "no-store",
        signal: controller.signal,
      });

      if (controller.signal.aborted) return;

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || "خطا در دریافت گزارش");
      }

      const data = await response.json();
      if (controller.signal.aborted) return;

      setAttendanceData(data || []);
      setDateRangeTitle(getDateTitle());

      const totalPersonnel = data?.length || 0;
      let totalDetections = 0;
      if (reportType !== "monthly") {
        totalDetections = data?.reduce((sum: number, item: any) => {
          let count = 0;
          if (item.first_detection) count++;
          if (item.last_detection) count++;
          return sum + count;
        }, 0) || 0;
      } else {
        totalDetections = data?.reduce((sum: number, item: any) => {
          return sum + (item.worked_days || 0);
        }, 0) || 0;
      }
      setStats({ totalPersonnel, totalDetections });
    } catch (err: any) {
      if (err.name === "AbortError") return;
      console.error("Error fetching report:", err);
      setError(err instanceof Error ? err.message : "خطا در دریافت اطلاعات");
      setAttendanceData([]);
      setStats(null);
    } finally {
      setIsLoading(false);
    }
  }, [getApiParams, getDateTitle, reportType]);

  // Auto-fetch with debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchAttendanceReport();
    }, 300);
    return () => {
      clearTimeout(timer);
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [
    reportType,
    selectedDate,
    monthlyFilter.jalaliYear,
    monthlyFilter.jalaliMonth,
    dateRange.from,
    dateRange.to,
    selectedPersonnelId,
    fetchAttendanceReport,
  ]);

  // ---------- Columns based on reportType ----------
  const columns = useMemo<AGGridColumn<any>[]>(() => {
    const baseColumns: AGGridColumn<any>[] = [
      {
        field: "full_name",
        headerName: "پرسنل",
        width: 220,
        filter: true,
        sortable: true,
        cellRenderer: (params: any) => {
          const data = params.data;
          if (!data) return null;
          return (
            <div style={{ display: "flex", flexDirection: "column", gap: "2px", lineHeight: "1.3", padding: "4px 0" }}>
              <span style={{ fontWeight: 700, color: isDark ? "#f1f5f9" : "#0f172a", fontSize: "0.95rem" }}>
                {data.full_name || "---"}
              </span>
              <span
                style={{
                  fontFamily: "'Space Mono', monospace",
                  fontSize: "0.75rem",
                  color: isDark ? "#94a3b8" : "#64748b",
                }}
              >
                {data.person || "---"}
              </span>
            </div>
          );
        },
      },
    ];

    if (reportType === "monthly") {
      const monthlyColumns: AGGridColumn<any>[] = [
        ...baseColumns,
        { field: "month_working_days", headerName: "روز کاری ماه", width: 120, filter: true, sortable: true },
        { field: "worked_days", headerName: "روز کارکرد", width: 120, filter: true, sortable: true },
        { field: "absent_days", headerName: "روز غیبت", width: 120, filter: true, sortable: true },
        { field: "earned_leave_days", headerName: "مرخصی استحقاقی (روز)", width: 170, filter: true, sortable: true },
        { field: "sick_leave_days", headerName: "مرخصی استعلاجی (روز)", width: 170, filter: true, sortable: true },
        { field: "unpaid_leave_days", headerName: "مرخصی بدون حقوق (روز)", width: 190, filter: true, sortable: true },
        { field: "mission_days", headerName: "ماموریت (روز)", width: 140, filter: true, sortable: true },
        {
          field: "approved_overtime",
          headerName: "اضافه‌کاری مصوب",
          width: 150,
          filter: true,
          sortable: true,
          valueFormatter: (params: any) => params.value?.toFixed(1) || "۰",
        },
        {
          field: "total_regular_minutes",
          headerName: "ساعت عادی",
          width: 130,
          filter: true,
          sortable: true,
          valueFormatter: (params: any) => formatMinutes(params.value || 0),
        },
        {
          field: "total_overtime_minutes",
          headerName: "اضافه‌کاری (دقیقه)",
          width: 150,
          filter: true,
          sortable: true,
          valueFormatter: (params: any) => formatMinutes(params.value || 0),
        },
        {
          field: "total_delay_minutes",
          headerName: "تأخیر (دقیقه)",
          width: 140,
          filter: true,
          sortable: true,
          valueFormatter: (params: any) => formatMinutes(params.value || 0),
        },
        {
          field: "total_absence_minutes",
          headerName: "غیبت (دقیقه)",
          width: 140,
          filter: true,
          sortable: true,
          valueFormatter: (params: any) => formatMinutes(params.value || 0),
        },
        // دکمه‌ی یکسان با روزانه و بازه‌ای
        {
          field: "actions",
          headerName: "عملیات",
          width: 120,
          filter: false,
          sortable: false,
          pinned: "left",
          cellRenderer: (params: any) => {
            const data = params.data as MonthlySummaryData;
            if (!data) return null;
            // ساخت تاریخ شروع ماه
            const monthStr = String(monthlyFilter.jalaliMonth).padStart(2, "0");
            const dayStr = "01";
            const jalaliDate = `${monthlyFilter.jalaliYear}-${monthStr}-${dayStr}`;
            return (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  height: "100%",
                  width: "100%",
                }}
              >
                <button
                  className="timeline-btn"
                  data-person={data.person}
                  data-full-name={data.full_name}
                  data-date={data.person} // برای شناسایی
                  data-jalali-date={jalaliDate}
                  data-first-log="" // خالی – از سرور پر می‌شود
                  data-last-log=""
                  data-delay={data.total_delay_minutes || 0}
                  data-early={0}
                  data-overtime={data.total_overtime_minutes || 0}
                  data-absence={data.total_absence_minutes || 0}
                  style={{
                    background: "linear-gradient(135deg, #8b5cf6, #6d28d9)",
                    color: "white",
                    border: "none",
                    borderRadius: "20px",
                    padding: "6px 12px",
                    fontSize: "0.8rem",
                    fontWeight: 500,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    transition: "all 0.2s ease",
                    boxShadow: "0 2px 8px rgba(139, 92, 246, 0.3)",
                  }}
                >
                  📊 نمایش نموداری
                </button>
              </div>
            );
          },
        },
      ];
      return monthlyColumns;
    } else {
      const dailyColumns: AGGridColumn<any>[] = [
        ...baseColumns,
        {
          field: "date_jalali",
          headerName: "تاریخ",
          width: 110,
          filter: true,
          sortable: true,
        },
        {
          field: "first_detection",
          headerName: "ورود",
          width: 100,
          filter: false,
          sortable: true,
          valueFormatter: (params: any) => formatTime(params.value),
          cellStyle: { color: "#22c55e", fontWeight: "600" },
        },
        {
          field: "last_detection",
          headerName: "خروج",
          width: 100,
          filter: false,
          sortable: true,
          valueFormatter: (params: any) => formatTime(params.value),
          cellStyle: { color: "#ef4444", fontWeight: "600" },
        },
        {
          field: "delay_minutes",
          headerName: "تاخیر (دقیقه)",
          width: 120,
          filter: true,
          sortable: true,
          valueFormatter: (params: any) => params.value ?? 0,
          cellStyle: (params: any) => ({
            color: params.value > 0 ? "#ef4444" : "#94a3b8",
            fontWeight: "600",
            textAlign: "center",
          }),
        },
        {
          field: "overtime_minutes",
          headerName: "اضافه‌کاری (دقیقه)",
          width: 140,
          filter: true,
          sortable: true,
          valueFormatter: (params: any) => params.value ?? 0,
          cellStyle: (params: any) => ({
            color: params.value > 0 ? "#059669" : "#94a3b8",
            fontWeight: "600",
            textAlign: "center",
          }),
        },
        {
          field: "absence_minutes",
          headerName: "غیبت (دقیقه)",
          width: 120,
          filter: true,
          sortable: true,
          valueFormatter: (params: any) => params.value ?? 0,
          cellStyle: (params: any) => ({
            color: params.value > 0 ? "#ef4444" : "#94a3b8",
            fontWeight: "600",
            textAlign: "center",
          }),
        },
        {
          field: "actions",
          headerName: "عملیات",
          width: 120,
          filter: false,
          sortable: false,
          pinned: "left",
          cellRenderer: (params: any) => {
            const data = params.data as AttendanceData;
            if (!data) return null;
            return (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  height: "100%",
                  width: "100%",
                }}
              >
                <button
                  className="timeline-btn"
                  data-person={data.person}
                  data-full-name={data.full_name}
                  data-date={data.date}
                  data-jalali-date={data.date_jalali}
                  data-first-log={data.first_detection || ""}
                  data-last-log={data.last_detection || ""}
                  data-delay={data.delay_minutes ?? 0}
                  data-early={data.early_leave_minutes ?? 0}
                  data-overtime={data.overtime_minutes ?? 0}
                  data-absence={data.absence_minutes ?? 0}
                  style={{
                    background: "linear-gradient(135deg, #8b5cf6, #6d28d9)",
                    color: "white",
                    border: "none",
                    borderRadius: "20px",
                    padding: "6px 12px",
                    fontSize: "0.8rem",
                    fontWeight: 500,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    transition: "all 0.2s ease",
                    boxShadow: "0 2px 8px rgba(139, 92, 246, 0.3)",
                  }}
                >
                  📊 نمایش نموداری
                </button>
              </div>
            );
          },
        },
      ];
      return dailyColumns;
    }
  }, [reportType, isDark, monthlyFilter]);

  // ---------- Click handler for timeline button (for all report types) ----------
  useEffect(() => {
    const handleGridClick = async (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const timelineBtn = target.closest(".timeline-btn") as HTMLElement;
      if (!timelineBtn) return;

      e.stopPropagation();

      const person = timelineBtn.dataset.person || "";
      const fullName = timelineBtn.dataset.fullName || "";
      const date = timelineBtn.dataset.date || "";
      const jalaliDate = timelineBtn.dataset.jalaliDate || "";
      const delay = parseInt(timelineBtn.dataset.delay || "0");
      const early = parseInt(timelineBtn.dataset.early || "0");
      const overtime = parseInt(timelineBtn.dataset.overtime || "0");
      const absence = parseInt(timelineBtn.dataset.absence || "0");

      let firstLog = timelineBtn.dataset.firstLog || "";
      let lastLog = timelineBtn.dataset.lastLog || "";

      // اگر در حالت ماهانه هستیم و داده‌های روزانه موجود نیست، از سرور واکشی می‌کنیم
      if (reportType === "monthly" && person) {
        try {
          const jYear = monthlyFilter.jalaliYear;
          const jMonth = monthlyFilter.jalaliMonth;
          const fromDate = `${jYear}-${String(jMonth).padStart(2, "0")}-01`;
          const daysInMonth = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, 30, 29];
          const toDate = `${jYear}-${String(jMonth).padStart(2, "0")}-${String(daysInMonth[jMonth - 1]).padStart(2, "0")}`;

          const params = new URLSearchParams({
            period: "custom",
            from_date_jalali: fromDate,
            to_date_jalali: toDate,
            personnel_id: person,
          });
          const url = `${URLs.fastapi.logs}/daily-summary?${params.toString()}`;
          const response = await authFetch(url);
          if (response.ok) {
            const dailyData = await response.json();
            if (dailyData && dailyData.length > 0) {
              // اولین رکورد را انتخاب می‌کنیم (یا هر کدام که مناسب است)
              const firstRecord = dailyData[0];
              firstLog = firstRecord.first_detection || "";
              lastLog = firstRecord.last_detection || "";
            }
          }
        } catch (err) {
          console.error("Error fetching daily data for timeline:", err);
        }
      }

      const rowData: AttendanceData = {
        person,
        fname: "",
        lname: "",
        full_name: fullName,
        date,
        date_jalali: jalaliDate,
        first_detection: firstLog || null,
        last_detection: lastLog || null,
        delay_minutes: delay,
        early_leave_minutes: early,
        overtime_minutes: overtime,
        absence_minutes: absence,
      };

      setSelectedTimeline(rowData);
    };

    document.addEventListener("click", handleGridClick);
    return () => document.removeEventListener("click", handleGridClick);
  }, [reportType, monthlyFilter]);

  // ---------- Styles ----------
  const styles = {
    topBar: {
      padding: "8px 12px",
      borderRadius: "12px",
      display: "flex" as const,
      alignItems: "center" as const,
      gap: "16px",
      flexWrap: "wrap" as const,
      flexShrink: 0,
      background: isDark ? "rgba(16,18,27,0.6)" : "rgba(255,255,255,0.8)",
      backdropFilter: "blur(8px)",
      border: isDark ? "1px solid rgba(255,255,255,0.05)" : "1px solid rgba(0,0,0,0.05)",
    },
    reportTypeSelector: {
      display: "flex" as const,
      gap: "8px",
      flexShrink: 0,
    },
    reportTypeButton: (isActive: boolean) => ({
      padding: "6px 16px",
      borderRadius: "8px",
      background: isActive ? "var(--accent-gradient)" : "rgba(255,255,255,0.05)",
      color: isActive ? "white" : "#94a3b8",
      border: "none",
      cursor: "pointer" as const,
      fontWeight: "600" as const,
      fontSize: "0.85rem",
      transition: "all 0.2s ease",
      display: "flex" as const,
      alignItems: "center" as const,
      gap: "6px",
      whiteSpace: "nowrap" as const,
      boxShadow: isActive ? "0 2px 8px rgba(59,130,246,0.3)" : "none",
    }),
    filterSection: {
      display: "flex" as const,
      alignItems: "center" as const,
      gap: "12px",
      flex: 1,
      flexWrap: "wrap" as const,
    },
    filterGroup: {
      display: "flex" as const,
      alignItems: "center" as const,
      gap: "6px",
      flexShrink: 0,
    },
    filterLabel: {
      color: "#94a3b8",
      fontSize: "0.75rem",
      fontWeight: "600" as const,
      whiteSpace: "nowrap" as const,
    },
    datePickerWrapper: {
      minWidth: "160px",
      position: "relative" as const,
      zIndex: 10,
    },
    comboBoxWrapper: {
      minWidth: "120px",
      position: "relative" as const,
      zIndex: 10,
    },
    personnelWrapper: {
      minWidth: "220px",
      position: "relative" as const,
      zIndex: 20,
    },
    statsBar: {
      padding: "6px 12px",
      borderRadius: "8px",
      display: "flex" as const,
      alignItems: "center" as const,
      gap: "16px",
      fontSize: "0.8rem",
      flexWrap: "wrap" as const,
      flexShrink: 0,
      background: isDark ? "rgba(16,18,27,0.4)" : "rgba(255,255,255,0.5)",
    },
    statItem: {
      display: "flex" as const,
      alignItems: "center" as const,
      gap: "4px",
    },
    statValue: {
      color: "var(--accent)",
      fontWeight: "700" as const,
      fontSize: "1rem",
    },
    tableContainer: {
      flex: 1,
      minHeight: 0,
      display: "flex" as const,
      flexDirection: "column" as const,
      borderRadius: "12px",
      overflow: "hidden",
      background: isDark ? "rgba(16,18,27,0.4)" : "rgba(255,255,255,0.6)",
      border: isDark ? "1px solid rgba(255,255,255,0.05)" : "1px solid rgba(0,0,0,0.05)",
    },
  };

  // ---------- Render ----------
  return (
    <Layout
      title="📊 تحلیل رفتار"
      subtitle="نمودار حضور و غیاب، میزان تأخیر و غیبت، گزارش عملکرد کارمندان"
      showHeader={false}
      showFooter={false}
    >
      <style>
        {`
          .hover-effect:hover {
            transform: translateY(-1px);
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
          }
        `}
      </style>

      <div style={{ display: "flex", flexDirection: "column", gap: "4px", padding: "0 4px", height: "100%" }}>
        {/* Top Bar */}
        <div style={styles.topBar} className="hover-effect">
          <div style={styles.reportTypeSelector}>
            <button
              onClick={() => setReportType("daily")}
              style={styles.reportTypeButton(reportType === "daily")}
              className="hover-effect"
            >
              📅 روزانه
            </button>
            <button
              onClick={() => setReportType("monthly")}
              style={styles.reportTypeButton(reportType === "monthly")}
              className="hover-effect"
            >
              📊 ماهانه
            </button>
            <button
              onClick={() => setReportType("range")}
              style={styles.reportTypeButton(reportType === "range")}
              className="hover-effect"
            >
              📆 بازه زمانی
            </button>
          </div>

          <div style={styles.filterSection}>
            {reportType === "daily" && (
              <div style={styles.filterGroup}>
                <span style={styles.filterLabel}>تاریخ:</span>
                <div style={styles.datePickerWrapper}>
                  <PersianDatePicker value={selectedDate} onChange={setSelectedDate} placeholder="انتخاب تاریخ" />
                </div>
              </div>
            )}

            {reportType === "monthly" && (
              <>
                <div style={styles.filterGroup}>
                  <span style={styles.filterLabel}>سال:</span>
                  <div style={styles.comboBoxWrapper}>
                    <ComboBox
                      options={yearOptions}
                      value={monthlyFilter.jalaliYear}
                      onChange={(value) => setMonthlyFilter((prev) => ({ ...prev, jalaliYear: value }))}
                      placeholder="سال"
                      icon="📅"
                    />
                  </div>
                </div>
                <div style={styles.filterGroup}>
                  <span style={styles.filterLabel}>ماه:</span>
                  <div style={styles.comboBoxWrapper}>
                    <ComboBox
                      options={monthOptions}
                      value={monthlyFilter.jalaliMonth}
                      onChange={(value) => setMonthlyFilter((prev) => ({ ...prev, jalaliMonth: value }))}
                      placeholder="ماه"
                      icon="🗓️"
                    />
                  </div>
                </div>
              </>
            )}

            {reportType === "range" && (
              <>
                <div style={styles.filterGroup}>
                  <span style={styles.filterLabel}>از:</span>
                  <div style={styles.datePickerWrapper}>
                    <PersianDatePicker
                      value={dateRange.from}
                      onChange={(value) => setDateRange((prev) => ({ ...prev, from: value }))}
                      placeholder="از تاریخ"
                    />
                  </div>
                </div>
                <div style={styles.filterGroup}>
                  <span style={styles.filterLabel}>تا:</span>
                  <div style={styles.datePickerWrapper}>
                    <PersianDatePicker
                      value={dateRange.to}
                      onChange={(value) => setDateRange((prev) => ({ ...prev, to: value }))}
                      placeholder="تا تاریخ"
                    />
                  </div>
                </div>
              </>
            )}

            <div style={styles.filterGroup}>
              <span style={styles.filterLabel}>پرسنل:</span>
              <div style={styles.personnelWrapper}>
                <ComboBox
                  options={personnelComboOptions}
                  value={selectedPersonnelId}
                  onChange={setSelectedPersonnelId}
                  placeholder="همه پرسنل"
                  icon="👤"
                />
              </div>
            </div>

            {error && (
              <span style={{ color: "#ef4444", fontSize: "0.75rem", whiteSpace: "nowrap" }}>⚠️ {error}</span>
            )}
          </div>
        </div>

        {/* Stats Bar */}
        {stats && !error && attendanceData.length > 0 && (
          <div style={styles.statsBar}>
            <div style={styles.statItem}>
              <span style={{ color: "#94a3b8" }}>📊 بازه:</span>
              <span style={{ color: "var(--accent)", fontWeight: "600" }}>{dateRangeTitle}</span>
            </div>
            <div style={styles.statItem}>
              <span style={{ color: "#94a3b8" }}>👥 پرسنل:</span>
              <span style={styles.statValue}>{stats.totalPersonnel.toLocaleString()}</span>
            </div>
            <div style={styles.statItem}>
              <span style={{ color: "#94a3b8" }}>📸 تشخیص:</span>
              <span style={styles.statValue}>{stats.totalDetections.toLocaleString()}</span>
            </div>
          </div>
        )}

        {/* Table Container */}
        <div style={styles.tableContainer}>
          <AGGridTable
            data={attendanceData}
            columns={columns}
            title={reportType === "monthly" ? "خلاصه ماهانه" : "گزارش ورود و خروج"}
            loading={isLoading}
            lang="fa"
            withPagination={true}
            pageSize={20}
            pageSizeOptions={[10, 20, 50, 100]}
            withSearch={true}
            withExcelExport={true}
            withCsvExport={true}
            withRefresh={true}
            withColumnFit={true}
            withSidebar={true}
            withGrouping={true}
            withSelection={false}
            withStats={false}
            rowHeight={56}
            headerHeight={40}
            className="h-full"
            onRefresh={fetchAttendanceReport}
            storageKey="attendance-analytics-table"
            autoPersistColumnState={true}
            autoRestoreColumnState={true}
            themeMode={isDark ? "dark" : "light"}
            visualDensity="comfortable"
            designVariant="elevated"
          />
        </div>
      </div>

      {/* Modal for timeline (works for daily, monthly, and range) */}
      {selectedTimeline && (
        <TimelineModal data={selectedTimeline} onClose={() => setSelectedTimeline(null)} />
      )}
    </Layout>
  );
}