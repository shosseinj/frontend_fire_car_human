// src/app/components/reports/AttendanceReportTable.tsx
"use client";
import React, { useMemo, useState, useEffect } from "react";
import dynamic from "next/dynamic";
import AGGridTable from "../ui/AGGridTable";
import { useTheme } from "../../providers/ThemeProvider";
const TimelineModal = dynamic(() => import("./TimelineModal"), { ssr: false });

export type AttendanceData = {
  person: string;
  fname: string | null;
  lname: string | null;
  full_name: string | null;
  date: string;
  date_jalali: string;
  first_detection: string;
  last_detection: string;
  delay_minutes: number;
  early_leave_minutes: number;
  overtime_minutes: number;
  absence_minutes: number;
};

interface AttendanceReportTableProps {
  data: AttendanceData[];
  loading?: boolean;
  title?: string;
  dateRange?: string;
  error?: string;
}

// 💡 Helper function to accurately calculate Persian day of week from Jalali date
// (For production, you can also have your backend return `day_name` directly)
const getDayOfWeek = (jalaliDate: string): string => {
  const parts = jalaliDate.replace(/\//g, "-").split("-");
  if (parts.length !== 3) return "نامشخص";
  const jy = parseInt(parts[0], 10);
  const jm = parseInt(parts[1], 10);
  const jd = parseInt(parts[2], 10);

  // Compact, proven Jalali to Gregorian conversion for day of week calculation
  let _jy = jy + 1595;
  const days = -355668 + 365 * _jy + ~~((_jy / 33) * 8) + ~~(((_jy % 33) + 3) / 4) + jd + (jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186);
  const dayIndex = days % 7;
  const daysFa = ["دوشنبه", "سه‌شنبه", "چهارشنبه", "پنج‌شنبه", "جمعه", "شنبه", "یکشنبه"];
  return daysFa[dayIndex] || "نامشخص";
};

const AttendanceReportTable: React.FC<AttendanceReportTableProps> = ({ data, loading = false, title = "گزارش ورود و خروج", dateRange, error = "" }) => {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const [selectedTimeline, setSelectedTimeline] = useState<AttendanceData | null>(null);

  const rowData = useMemo(() => data, [data]);

  const timelineButtonRenderer = (params: any) => {
    const rowData = params.data;
    const encodedData = encodeURIComponent(JSON.stringify(rowData));
    return `
      <div style="display: flex; align-items: center; justify-content: center; height: 100%; width: 100%;">
        <button
          class="timeline-btn"
          data-person='${encodedData}'
          style="
            background: linear-gradient(135deg, #8b5cf6, #6d28d9);
            color: white;
            border: none;
            border-radius: 20px;
            padding: 6px 12px;
            font-size: 0.8rem;
            font-weight: 500;
            cursor: pointer;
            display: flex;
            align-items: center;
            gap: 6px;
            transition: all 0.2s ease;
            box-shadow: 0 2px 8px rgba(139, 92, 246, 0.3);
          "
          onmouseenter="this.style.transform='translateY(-2px)'; this.style.boxShadow='0 4px 12px rgba(139, 92, 246, 0.4)';"
          onmouseleave="this.style.transform='translateY(0)'; this.style.boxShadow='0 2px 8px rgba(139, 92, 246, 0.3)';"
        >
          📊 نمودار
        </button>
      </div>
    `;
  };

  useEffect(() => {
    if (!rowData.length) return;
    const handleTimelineClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const timelineBtn = target.closest(".timeline-btn") as HTMLElement;
      if (timelineBtn) {
        const dataStr = timelineBtn.dataset.person;
        if (dataStr) {
          try {
            const rowData: AttendanceData = JSON.parse(decodeURIComponent(dataStr));
            setSelectedTimeline(rowData);
          } catch (err) {
            console.error("Failed to parse timeline data", err);
          }
        }
      }
    };
    document.addEventListener("click", handleTimelineClick);
    return () => {
      document.removeEventListener("click", handleTimelineClick);
    };
  }, [rowData]);

  const columnDefs = useMemo(
    () => [
      {
        field: "date_jalali",
        headerName: "روز / تاریخ", // Updated to match prototype
        width: 160, // Increased width as requested
        filter: true,
        sortable: true,
        cellRenderer: (params: any) => {
          if (!params.value) return `<span style="color: ${isDark ? "#94a3b8" : "#64748b"};">---</span>`;
          const dayName = getDayOfWeek(params.value);
          return `
            <div style="display: flex; flex-direction: column; align-items: flex-start; gap: 2px; line-height: 1.2; padding: 4px 0;">
              <span style="font-weight: 700; color: ${isDark ? "#f1f5f9" : "#0f172a"}; font-size: 0.9rem;">${dayName}</span>
              <span style="font-family: 'Space Mono', monospace; font-size: 0.8rem; color: ${isDark ? "#94a3b8" : "#64748b"};">${params.value}</span>
            </div>
          `;
        },
      },
      {
        field: "person",
        headerName: "کد ملی",
        width: 120,
        filter: true,
        sortable: true,
        valueFormatter: (params: any) => {
          return params.value === "Unknown" || params.value?.startsWith("Unknown") ? "ناشناس" : params.value || "---";
        },
      },
      {
        field: "full_name",
        headerName: "نام و نام خانوادگی",
        width: 180,
        filter: true,
        sortable: true,
        valueFormatter: (params: any) => params.value || "---",
        cellStyle: { fontWeight: "600" },
      },
      {
        field: "first_detection",
        headerName: "ورود", // Simplified to match prototype style
        width: 110,
        filter: false,
        sortable: true,
        valueFormatter: (params: any) => {
          if (!params.value) return "---";
          return params.value.substring(0, 5);
        },
        cellStyle: { color: "#22c55e", fontWeight: "600" },
      },
      {
        field: "last_detection",
        headerName: "خروج", // Simplified to match prototype style
        width: 110,
        filter: false,
        sortable: true,
        valueFormatter: (params: any) => {
          if (!params.value) return "---";
          return params.value.substring(0, 5);
        },
        cellStyle: { color: "#ef4444", fontWeight: "600" },
      },
      {
        field: "delay_minutes",
        headerName: "تاخیر (دق)",
        fieldType: "number",
        width: 110,
        filter: true,
        sortable: true,
        valueFormatter: (params: any) => params.value || 0,
        cellStyle: (params: any) => ({
          color: params.value > 0 ? "#ef4444" : "#94a3b8",
          fontWeight: "600",
        }),
      },
      {
        field: "early_leave_minutes",
        headerName: "تعجیل (دق)",
        fieldType: "number",
        width: 110,
        filter: true,
        sortable: true,
        valueFormatter: (params: any) => params.value || 0,
        cellStyle: (params: any) => ({
          color: params.value > 0 ? "#f59e0b" : "#94a3b8",
          fontWeight: "600",
        }),
      },
      {
        field: "overtime_minutes",
        headerName: "اضافه‌کاری",
        fieldType: "number",
        width: 130,
        filter: true,
        sortable: true,
        valueFormatter: (params: any) => params.value || 0,
        cellStyle: (params: any) => ({
          color: params.value > 0 ? "#22c55e" : "#94a3b8",
          fontWeight: "600",
        }),
      },
      {
        field: "absence_minutes",
        headerName: "غیبت",
        fieldType: "number",
        width: 110,
        filter: true,
        sortable: true,
        valueFormatter: (params: any) => params.value || 0,
        cellStyle: (params: any) => ({
          color: params.value > 0 ? "#ef4444" : "#94a3b8",
          fontWeight: "600",
        }),
      },
      {
        headerName: "عملیات",
        width: 120,
        filter: false,
        sortable: false,
        cellRenderer: timelineButtonRenderer,
      },
    ],
    [isDark], // Re-run memoization if theme changes to update inline colors
  );

  return (
    <>
      <style>
        {`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}
      </style>
      <AGGridTable
        rowData={rowData}
        columnDefs={columnDefs}
        getRowId={(row: AttendanceData) => `${row.person}:${row.date_jalali || row.date}`}
        title={dateRange ? `${title} - ${dateRange}` : title}
        loading={loading}
        rowCount={data.length}
        height="100%"
        enableFilter={true}
        enableSorting={true}
        enablePagination={true}
        paginationPageSize={20}
        showSearch={true}
        searchPlaceholder="جستجو در کد ملی، نام..."
        error={error}
      />
      {selectedTimeline && <TimelineModal data={{ ...selectedTimeline, full_name: selectedTimeline.full_name || "ناشناس" }} onClose={() => setSelectedTimeline(null)} />}
    </>
  );
};

export default AttendanceReportTable;
