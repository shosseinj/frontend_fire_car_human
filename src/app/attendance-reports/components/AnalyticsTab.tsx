// src/app/attendance/analytics/page.tsx
"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import dynamic from "next/dynamic";
import Layout from "@/app/components/layout/Layout";
import AGGridTable from "@/app/components/ui/ag-grid-table";
import { AGGridColumn } from "@/app/components/ui/ag-grid-table/types";
import PersianDatePicker from "@/app/components/ui/PersianDatePicker";
import ComboBox from "@/app/components/ui/ComboBox";
import { getCurrentJalaliDate, persianMonths } from "@/app/utils/dateUtils";
import { URLs } from "@/app/config/urls";
import { authFetch } from "@/app/providers/AuthProvider";
import { useTheme } from "@/app/providers/ThemeProvider";
const TimelineModal = dynamic(() => import("@/app/components/reports/TimelineModal"), { ssr: false });

// ============================================================
// Types
// ============================================================
type AttendanceData = {
  personnel_id: number;
  person: string;
  full_name: string;
  detection_count: number;
  first_seen_local: string | null;
  last_seen_local: string | null;
  total_seconds: number;
  present: boolean;
  date: string;
  date_jalali: string;
  first_detection: string | null;
  last_detection: string | null;
  delay_minutes: number;
  early_leave_minutes: number;
  overtime_minutes: number;
  absence_minutes: number;
};

type MonthlySummaryData = {
  personnel_id: number;
  person: string;
  full_name: string;
  total_detections: number;
  attendance_count: number;
  access_count: number;
  year: number;
  month: number;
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


  // ---------- Build API params ----------
  const getApiParams = useCallback(() => {
    const params: Record<string, string> = {};

    if (reportType === "daily") {
      params.period = "custom";
      params.from_date_jalali = normalizeDate(selectedDate);
      params.to_date_jalali = normalizeDate(selectedDate);
    } else if (reportType === "monthly") {
      params.jalali_year = monthlyFilter.jalaliYear.toString();
      params.jalali_month = monthlyFilter.jalaliMonth.toString();
      if (selectedPersonnelId > 0) {
        params.personnel_id = String(selectedPersonnelId);
      }
      return params;
    } else {
      params.period = "custom";
      params.from_date_jalali = normalizeDate(dateRange.from);
      params.to_date_jalali = normalizeDate(dateRange.to);
    }

    return params;
  }, [reportType, selectedDate, monthlyFilter, dateRange, selectedPersonnelId]);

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

      const payload: unknown = await response.json();
      if (controller.signal.aborted) return;

      const rows = Array.isArray(payload)
        ? payload.filter(
            (item): item is Record<string, unknown> =>
              typeof item === "object" && item !== null,
          )
        : [];

      const normalizedData =
        reportType === "monthly"
          ? rows.map((item): MonthlySummaryData => {
              const personnelId = Number(item.personnel_id) || 0;
              return {
                personnel_id: personnelId,
                person: String(personnelId || ""),
                full_name: String(item.full_name ?? ""),
                total_detections: Number(item.total_detections) || 0,
                attendance_count: Number(item.attendance_count) || 0,
                access_count: Number(item.access_count) || 0,
                year: Number(item.year) || monthlyFilter.jalaliYear,
                month: Number(item.month) || monthlyFilter.jalaliMonth,
              };
            })
          : rows
              .map((item): AttendanceData => {
                const personnelId = Number(item.personnel_id) || 0;
                const firstSeen = item.first_seen_local
                  ? String(item.first_seen_local)
                  : null;
                const lastSeen = item.last_seen_local
                  ? String(item.last_seen_local)
                  : null;
                const totalSeconds = Number(item.total_seconds) || 0;
                return {
                  personnel_id: personnelId,
                  person: String(personnelId || ""),
                  full_name: String(item.full_name ?? ""),
                  detection_count: Number(item.detection_count) || 0,
                  first_seen_local: firstSeen,
                  last_seen_local: lastSeen,
                  total_seconds: totalSeconds,
                  present: Boolean(item.present),
                  date: "",
                  date_jalali: getDateTitle(),
                  first_detection: firstSeen,
                  last_detection: lastSeen,
                  delay_minutes: 0,
                  early_leave_minutes: 0,
                  overtime_minutes: 0,
                  absence_minutes: 0,
                };
              })
              .filter(
                (item) =>
                  selectedPersonnelId === 0 ||
                  item.personnel_id === selectedPersonnelId,
              );

      setAttendanceData(normalizedData);
      setDateRangeTitle(getDateTitle());

      const totalDetections = normalizedData.reduce(
        (sum, item) =>
          sum +
          (reportType === "monthly"
            ? (item as MonthlySummaryData).total_detections
            : (item as AttendanceData).detection_count),
        0,
      );
      setStats({
        totalPersonnel: normalizedData.length,
        totalDetections,
      });
    } catch (err: any) {
      if (err.name === "AbortError") return;
      console.error("Error fetching report:", err);
      setError(err instanceof Error ? err.message : "خطا در دریافت اطلاعات");
      setAttendanceData([]);
      setStats(null);
    } finally {
      setIsLoading(false);
    }
  }, [getApiParams, getDateTitle, monthlyFilter, reportType, selectedPersonnelId]);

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
                  fontSize: "var(--app-font-size-2xs)",
                  color: isDark ? "#94a3b8" : "#64748b",
                }}
              >
                شناسه: {data.personnel_id || "---"}
              </span>
            </div>
          );
        },
      },
    ];

    if (reportType === "monthly") {
      return [
        ...baseColumns,
        { field: "year", headerName: "سال", width: 100, filter: true, sortable: true },
        { field: "month", headerName: "ماه", width: 90, filter: true, sortable: true },
        { field: "total_detections", headerName: "کل تشخیص‌ها", width: 135, filter: true, sortable: true },
        { field: "attendance_count", headerName: "تردد حضور و غیاب", width: 170, filter: true, sortable: true },
        { field: "access_count", headerName: "دسترسی مجاز", width: 140, filter: true, sortable: true },
      ];
    }

    return [
      ...baseColumns,
      {
        field: "detection_count",
        headerName: "تعداد تشخیص",
        width: 130,
        filter: "agNumberColumnFilter",
        sortable: true,
      },
      {
        field: "first_seen_local",
        headerName: "اولین مشاهده",
        width: 190,
        filter: true,
        sortable: true,
        valueFormatter: (params: any) => formatTime(params.value),
        cellStyle: { color: "#22c55e", fontWeight: "600" },
      },
      {
        field: "last_seen_local",
        headerName: "آخرین مشاهده",
        width: 190,
        filter: true,
        sortable: true,
        valueFormatter: (params: any) => formatTime(params.value),
        cellStyle: { color: "#ef4444", fontWeight: "600" },
      },
      {
        field: "total_seconds",
        headerName: "بازه حضور",
        width: 130,
        filter: "agNumberColumnFilter",
        sortable: true,
        valueFormatter: (params: any) =>
          formatMinutes(Math.floor((Number(params.value) || 0) / 60)),
      },
      {
        field: "present",
        headerName: "وضعیت",
        width: 105,
        filter: true,
        sortable: true,
        valueFormatter: (params: any) => (params.value ? "حاضر" : "غایب"),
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
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", width: "100%" }}>
              <button
                className="timeline-btn"
                data-person={data.person}
                data-full-name={data.full_name}
                data-date={data.date}
                data-jalali-date={data.date_jalali}
                data-first-log={data.first_detection || ""}
                data-last-log={data.last_detection || ""}
                data-delay="0"
                data-early="0"
                data-overtime="0"
                data-absence="0"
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
  }, [reportType, isDark]);

  // ---------- Click handler for timeline button ----------
  useEffect(() => {
    const handleGridClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      const timelineButton = target.closest(".timeline-btn") as HTMLElement | null;
      if (!timelineButton) return;

      event.stopPropagation();

      const person = timelineButton.dataset.person || "";
      const firstLog = timelineButton.dataset.firstLog || "";
      const lastLog = timelineButton.dataset.lastLog || "";

      setSelectedTimeline({
        personnel_id: Number(person) || 0,
        person,
        full_name: timelineButton.dataset.fullName || "",
        detection_count: 0,
        first_seen_local: firstLog || null,
        last_seen_local: lastLog || null,
        total_seconds: 0,
        present: true,
        date: timelineButton.dataset.date || "",
        date_jalali: timelineButton.dataset.jalaliDate || "",
        first_detection: firstLog || null,
        last_detection: lastLog || null,
        delay_minutes: 0,
        early_leave_minutes: 0,
        overtime_minutes: 0,
        absence_minutes: 0,
      });
    };

    document.addEventListener("click", handleGridClick);
    return () => document.removeEventListener("click", handleGridClick);
  }, []);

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
      fontSize: "var(--app-font-size-sm)",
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
              <span style={{ color: "#ef4444", fontSize: "var(--app-font-size-sm)", whiteSpace: "nowrap" }}>⚠️ {error}</span>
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
            getRowId={(row: AttendanceData | MonthlySummaryData) => `${row.personnel_id}:${"date" in row ? row.date : `${row.year}:${row.month}`}`}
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