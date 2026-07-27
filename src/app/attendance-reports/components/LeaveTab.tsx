// src/app/attendance-reports/components/LeaveTab.tsx
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AGGridTable from "@/app/components/ui/ag-grid-table";
import { AGGridColumn } from "@/app/components/ui/ag-grid-table/types";
import ComboBox from "@/app/components/ui/ComboBox";
import { getCurrentJalaliDate, persianMonths } from "@/app/utils/dateUtils";
import { URLs } from "@/app/config/urls";
import { authFetch } from "@/app/providers/AuthProvider";
import { useTheme } from "@/app/providers/ThemeProvider";

type LeaveMonthData = {
  month: number;
  earned_leave_days: number;
  used_leave_days: number;
  remaining_leave_days: number;
};

type LeavePersonnelRow = {
  personnel_id: number;
  full_name: string;
  national_code: string;
  section_name: string | null;
  shift_name: string | null;
  jalali_year: number;
  months: LeaveMonthData[];
};

type LeaveTableRow = {
  personnel_id: number;
  full_name: string;
  national_code: string;
  section_name: string | null;
  shift_name: string | null;
  jalali_year: number;
  annual_earned_days: number;
  annual_used_days: number;
  final_remaining_days: number;
  monthsByNumber: Partial<Record<number, LeaveMonthData>>;
};

type LeaveSummary = {
  annualEarned: number;
  annualUsed: number;
  finalRemaining: number;
};

const EMPTY_MONTH = (month: number): LeaveMonthData => ({
  month,
  earned_leave_days: 0,
  used_leave_days: 0,
  remaining_leave_days: 0,
});

const leaveNumberFormatter = new Intl.NumberFormat("fa-IR", {
  maximumFractionDigits: 4,
  minimumFractionDigits: 0,
});

const formatNumber = (value: number | null | undefined): string => {
  const safeValue = Number.isFinite(value) ? Number(value) : 0;
  return leaveNumberFormatter.format(safeValue);
};

const normalizeApiDetail = (detail: unknown): string => {
  if (typeof detail === "string") return detail;

  if (Array.isArray(detail)) {
    return detail
      .map((item) => normalizeApiDetail(item))
      .filter(Boolean)
      .join("، ");
  }

  if (detail && typeof detail === "object") {
    const record = detail as Record<string, unknown>;
    if (record.detail !== undefined) return normalizeApiDetail(record.detail);
    if (typeof record.msg === "string") return record.msg;
    if (typeof record.message === "string") return record.message;

    return Object.values(record)
      .map((value) => normalizeApiDetail(value))
      .filter(Boolean)
      .join("، ");
  }

  return "";
};

const readApiError = async (response: Response, fallback: string): Promise<string> => {
  const payload: unknown = await response.json().catch(() => null);
  return normalizeApiDetail(payload) || fallback;
};

const normalizeMonths = (months: LeaveMonthData[] | null | undefined): LeaveMonthData[] => {
  if (!Array.isArray(months)) return [];

  return months
    .filter((month) => month && Number.isInteger(month.month) && month.month >= 1 && month.month <= 12)
    .map((month) => ({
      month: month.month,
      earned_leave_days: Number(month.earned_leave_days) || 0,
      used_leave_days: Number(month.used_leave_days) || 0,
      remaining_leave_days: Number(month.remaining_leave_days) || 0,
    }))
    .sort((first, second) => first.month - second.month);
};

const summarizeMonths = (months: LeaveMonthData[]): LeaveSummary => {
  const sortedMonths = normalizeMonths(months);
  const lastMonth = sortedMonths.at(-1);

  return {
    annualEarned: sortedMonths.reduce((sum, month) => sum + month.earned_leave_days, 0),
    annualUsed: sortedMonths.reduce((sum, month) => sum + month.used_leave_days, 0),
    finalRemaining: lastMonth?.remaining_leave_days ?? 0,
  };
};

const monthsToLookup = (
  months: LeaveMonthData[],
): Partial<Record<number, LeaveMonthData>> => {
  return normalizeMonths(months).reduce<Partial<Record<number, LeaveMonthData>>>(
    (lookup, month) => {
      lookup[month.month] = month;
      return lookup;
    },
    {},
  );
};

const completeMonths = (months: LeaveMonthData[]): LeaveMonthData[] => {
  const lookup = monthsToLookup(months);
  return Array.from({ length: 12 }, (_, index) => lookup[index + 1] ?? EMPTY_MONTH(index + 1));
};

const normalizeLeaveRow = (row: LeavePersonnelRow): LeavePersonnelRow => ({
  personnel_id: Number(row.personnel_id),
  full_name: row.full_name || "",
  national_code: row.national_code || "",
  section_name: row.section_name ?? null,
  shift_name: row.shift_name ?? null,
  jalali_year: Number(row.jalali_year),
  months: normalizeMonths(row.months),
});

export default function LeaveCardexPage() {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const currentJalali = getCurrentJalaliDate();

  const [selectedYear, setSelectedYear] = useState<number>(currentJalali.year);
  const [leaveData, setLeaveData] = useState<LeavePersonnelRow[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [selectedPerson, setSelectedPerson] = useState<LeavePersonnelRow | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);

  const yearOptions = useMemo(
    () =>
      Array.from({ length: 11 }, (_, index) => ({
        value: currentJalali.year - 5 + index,
        label: String(currentJalali.year - 5 + index),
      })),
    [currentJalali.year],
  );

  const fetchLeaveSummary = useCallback(async () => {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsLoading(true);
    setError("");

    try {
      const queryString = new URLSearchParams({
        jalali_year: String(selectedYear),
      }).toString();

      const response = await authFetch(
        `${URLs.fastapi.logs}/yearly-leave-summary?${queryString}`,
        { cache: "no-store", signal: controller.signal },
      );

      if (controller.signal.aborted) return;

      if (!response.ok) {
        throw new Error(
          await readApiError(response, "خطا در دریافت اطلاعات کاردکس مرخصی"),
        );
      }

      const payload: unknown = await response.json();
      if (controller.signal.aborted) return;

      const normalizedData = Array.isArray(payload)
        ? (payload as LeavePersonnelRow[]).map(normalizeLeaveRow)
        : [];
      setLeaveData(normalizedData);
    } catch (caughtError: unknown) {
      if (caughtError instanceof DOMException && caughtError.name === "AbortError") return;
      if (controller.signal.aborted) return;

      console.error("Error fetching leave summary:", caughtError);
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "خطا در دریافت اطلاعات کاردکس مرخصی",
      );
    } finally {
      if (abortControllerRef.current === controller) {
        setIsLoading(false);
      }
    }
  }, [selectedYear]);

  useEffect(() => {
    void fetchLeaveSummary();
    return () => {
      abortControllerRef.current?.abort();
    };
  }, [fetchLeaveSummary]);

  const tableData = useMemo<LeaveTableRow[]>(() => {
    return leaveData.map((item) => {
      const summary = summarizeMonths(item.months);
      return {
        personnel_id: item.personnel_id,
        full_name: item.full_name,
        national_code: item.national_code,
        section_name: item.section_name,
        shift_name: item.shift_name,
        jalali_year: item.jalali_year,
        annual_earned_days: summary.annualEarned,
        annual_used_days: summary.annualUsed,
        final_remaining_days: summary.finalRemaining,
        monthsByNumber: monthsToLookup(item.months),
      };
    });
  }, [leaveData]);

  const columns = useMemo<AGGridColumn<LeaveTableRow>[]>(() => {
    const primaryText = isDark ? "#f1f5f9" : "#0f172a";
    const mutedText = isDark ? "#94a3b8" : "#64748b";

    const fixedColumns: AGGridColumn<LeaveTableRow>[] = [
      {
        field: "full_name",
        headerName: "پرسنل",
        width: 205,
        minWidth: 180,
        filter: true,
        sortable: true,
        pinned: "right", // 👈 pinned to right
        cellRenderer: (params) => {
          const data = params.data;
          if (!data) return null;
          return (
            <div
              style={{
                display: "flex",
                height: "100%",
                flexDirection: "column",
                justifyContent: "center",
                gap: "2px",
                lineHeight: 1.25,
              }}
            >
              <span style={{ color: primaryText, fontSize: "0.86rem", fontWeight: 800 }}>
                {data.full_name || "---"}
              </span>
              <span
                dir="ltr"
                style={{ color: mutedText, fontFamily: "monospace", fontSize: "var(--app-font-size-2xs)" }}
              >
                {data.national_code || "---"}
              </span>
            </div>
          );
        },
      },
      {
        field: "section_name",
        headerName: "بخش",
        width: 145,
        filter: true,
        sortable: true,
        cellRenderer: (params) => params.value || "---",
      },
      {
        field: "shift_name",
        headerName: "شیفت",
        width: 135,
        filter: true,
        sortable: true,
        cellRenderer: (params) => params.value || "---",
      },
      {
        field: "annual_earned_days",
        headerName: "تعلق سالانه",
        width: 135,
        filter: "agNumberColumnFilter",
        fieldType: "number",
        sortable: true,
        valueFormatter: (params) => formatNumber(Number(params.value)),
        cellStyle: { color: "#0284c7", fontWeight: 800, textAlign: "center" },
      },
      {
        field: "annual_used_days",
        headerName: "مصرف سالانه",
        width: 135,
        filter: "agNumberColumnFilter",
        fieldType: "number",
        sortable: true,
        valueFormatter: (params) => formatNumber(Number(params.value)),
        cellStyle: { color: "#d97706", fontWeight: 800, textAlign: "center" },
      },
      {
        field: "final_remaining_days",
        headerName: "مانده نهایی",
        width: 125,
        filter: "agNumberColumnFilter",
        fieldType: "number",
        sortable: true,
        valueFormatter: (params) => formatNumber(Number(params.value)),
        cellStyle: (params) => ({
          color:
            Number(params.value) > 0
              ? "#16a34a"
              : Number(params.value) < 0
                ? "#dc2626"
                : mutedText,
          fontWeight: 900,
          textAlign: "center",
        }),
      },
    ];

    const monthColumns: AGGridColumn<LeaveTableRow>[] = persianMonths.map(
      (monthName, index) => {
        const monthNumber = index + 1;
        const field = `month_${monthNumber}`;

        return {
          field,
          headerName: monthName,
          width: 138,
          minWidth: 126,
          filter: false,
          sortable: true,
          valueGetter: (params) =>
            params.data?.monthsByNumber[monthNumber]?.remaining_leave_days ?? 0,
          tooltipValueGetter: (params) => {
            const month = params.data?.monthsByNumber[monthNumber] ?? EMPTY_MONTH(monthNumber);
            return `تعلق: ${formatNumber(month.earned_leave_days)} | مصرف: ${formatNumber(month.used_leave_days)} | مانده: ${formatNumber(month.remaining_leave_days)}`;
          },
          cellRenderer: (params) => {
            const month = params.data?.monthsByNumber[monthNumber] ?? EMPTY_MONTH(monthNumber);
            const remainingColor =
              month.remaining_leave_days > 0
                ? "#16a34a"
                : month.remaining_leave_days < 0
                  ? "#dc2626"
                  : mutedText;

            return (
              <div
                style={{
                  display: "flex",
                  height: "100%",
                  flexDirection: "column",
                  justifyContent: "center",
                  gap: "1px",
                  padding: "3px 0",
                  fontSize: "var(--app-font-size-xs)",
                  lineHeight: 1.25,
                  whiteSpace: "nowrap",
                }}
              >
                <span style={{ color: "#0284c7", fontWeight: 700 }}>
                  تعلق: {formatNumber(month.earned_leave_days)}
                </span>
                <span style={{ color: "#d97706", fontWeight: 700 }}>
                  مصرف: {formatNumber(month.used_leave_days)}
                </span>
                <span style={{ color: remainingColor, fontWeight: 900 }}>
                  مانده: {formatNumber(month.remaining_leave_days)}
                </span>
              </div>
            );
          },
        };
      },
    );

    const actionColumn: AGGridColumn<LeaveTableRow> = {
      field: "actions",
      headerName: "عملیات",
      width: 105,
      filter: false,
      sortable: false,
      pinned: "left", // 👈 pinned to left
      cellRenderer: (params) => {
        const row = params.data;
        if (!row) return null;
        const fullRow = leaveData.find((item) => item.personnel_id === row.personnel_id);
        if (!fullRow) return null;

        return (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              height: "100%",
            }}
          >
            <button
              type="button"
              onClick={() => setSelectedPerson(fullRow)}
              style={{
                padding: "5px 10px",
                border: "1px solid rgba(var(--accent-rgb), 0.3)",
                borderRadius: "8px",
                background: "rgba(var(--accent-rgb), 0.12)",
                color: "var(--accent)",
                cursor: "pointer",
                fontSize: "var(--app-font-size-sm)",
                fontWeight: 800,
              }}
            >
              جزئیات
            </button>
          </div>
        );
      },
    };

    return [...fixedColumns, ...monthColumns, actionColumn];
  }, [isDark, leaveData]);

  const selectedSummary = useMemo(
    () => (selectedPerson ? summarizeMonths(selectedPerson.months) : null),
    [selectedPerson],
  );

  const selectedMonths = useMemo(
    () => (selectedPerson ? completeMonths(selectedPerson.months) : []),
    [selectedPerson],
  );

  const styles = useMemo(
    () => ({
      topBar: {
        minHeight: "38px",
        padding: "4px 8px",
        borderRadius: "10px",
        display: "flex" as const,
        alignItems: "center" as const,
        gap: "8px",
        flexWrap: "wrap" as const,
        flexShrink: 0,
        background: isDark ? "rgba(16,18,27,0.6)" : "rgba(255,255,255,0.8)",
        border: isDark
          ? "1px solid rgba(255,255,255,0.05)"
          : "1px solid rgba(0,0,0,0.05)",
      },
      filterGroup: {
        display: "flex" as const,
        alignItems: "center" as const,
        gap: "6px",
        flexShrink: 0,
      },
      filterLabel: {
        color: isDark ? "#94a3b8" : "#64748b",
        fontSize: "var(--app-font-size-sm)",
        fontWeight: 700,
        whiteSpace: "nowrap" as const,
      },
      comboBoxWrapper: {
        minWidth: "120px",
        position: "relative" as const,
        zIndex: 10,
      },
      tableContainer: {
        flex: "1 1 0",
        flexBasis: 0,
        width: "100%",
        minWidth: 0,
        minHeight: 0,
        display: "flex" as const,
        flexDirection: "column" as const,
        borderRadius: "10px",
        overflow: "hidden",
        background: isDark ? "rgba(16,18,27,0.4)" : "rgba(255,255,255,0.6)",
        border: isDark
          ? "1px solid rgba(255,255,255,0.05)"
          : "1px solid rgba(0,0,0,0.05)",
      },
      errorText: {
        maxWidth: "420px",
        overflow: "hidden",
        color: "#dc2626",
        fontSize: "var(--app-font-size-sm)",
        fontWeight: 700,
        textOverflow: "ellipsis",
        whiteSpace: "nowrap" as const,
      },
    }),
    [isDark],
  );

  return (
    <>

      <div
        className="attendance-timesheet-shell"
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "5px",
          width: "100%",
          height: "100%",
          minWidth: 0,
          minHeight: 0,
          overflow: "hidden",
          padding: "0 4px",
        }}
      >
        <div style={styles.topBar}>
          <div style={styles.filterGroup}>
            <span style={styles.filterLabel}>سال شمسی:</span>
            <div style={styles.comboBoxWrapper}>
              <ComboBox
                options={yearOptions}
                value={selectedYear}
                onChange={setSelectedYear}
                placeholder="سال"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={fetchLeaveSummary}
            style={{
              height: "30px",
              padding: "4px 10px",
              border: "1px solid rgba(var(--accent-rgb), 0.32)",
              borderRadius: "8px",
              background: "rgba(var(--accent-rgb), 0.11)",
              color: "var(--accent)",
              cursor: "pointer",
              fontSize: "var(--app-font-size-sm)",
              fontWeight: 800,
            }}
          >
            به‌روزرسانی
          </button>

          {error && (
            <span role="alert" title={error} style={styles.errorText}>
              {error}
            </span>
          )}
        </div>

        <div className="attendance-table-container" style={styles.tableContainer}>
          <AGGridTable<LeaveTableRow>
            data={tableData}
            columns={columns}
            getRowId={(row) => `${row.personnel_id}:${row.jalali_year}`}
            title={`کاردکس مرخصی - سال ${selectedYear}`}
            loading={isLoading}
            lang="fa"
            withPagination
            pageSize={20}
            pageSizeOptions={[10, 20, 50, 100]}
            withSearch
            withExcelExport
            withCsvExport
            withRefresh
            withColumnFit
            withSidebar
            withGrouping
            withSelection={false}
            withStats={false}
            rowHeight={72}
            headerHeight={40}
            className="h-full"
            minGridHeight={0}
            onRefresh={fetchLeaveSummary}
            storageKey="leave-cardex-table"
            autoPersistColumnState
            autoRestoreColumnState
            themeMode={isDark ? "dark" : "light"}
            visualDensity="compact"
            designVariant="minimal"
          />
        </div>
      </div>

      {selectedPerson && selectedSummary && (
        <div
          role="presentation"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            background: "rgba(2, 6, 23, 0.68)",
            backdropFilter: "blur(5px)",
          }}
          onClick={() => setSelectedPerson(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`جزئیات کاردکس ${selectedPerson.full_name}`}
            style={{
              position: "relative",
              width: "min(880px, 100%)",
              maxHeight: "86vh",
              overflowY: "auto",
              padding: "20px",
              border: isDark
                ? "1px solid rgba(255,255,255,0.1)"
                : "1px solid rgba(15,23,42,0.08)",
              borderRadius: "14px",
              background: isDark ? "#172033" : "#ffffff",
              boxShadow: "0 24px 70px rgba(0,0,0,0.35)",
              direction: "rtl",
            }}
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              aria-label="بستن"
              onClick={() => setSelectedPerson(null)}
              style={{
                position: "absolute",
                top: "10px",
                left: "12px",
                width: "30px",
                height: "30px",
                border: "none",
                borderRadius: "8px",
                background: isDark ? "rgba(255,255,255,0.07)" : "rgba(15,23,42,0.05)",
                color: isDark ? "#cbd5e1" : "#475569",
                cursor: "pointer",
                fontSize: "1rem",
              }}
            >
              ×
            </button>

            <h2
              style={{
                margin: "0 0 4px",
                color: isDark ? "#f8fafc" : "#0f172a",
                fontSize: "1.16rem",
              }}
            >
              جزئیات کاردکس مرخصی
            </h2>
            <p
              style={{
                margin: "0 0 14px",
                color: isDark ? "#94a3b8" : "#64748b",
                fontSize: "0.82rem",
              }}
            >
              {selectedPerson.full_name} — {selectedPerson.national_code || "بدون کد ملی"}
            </p>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(135px, 1fr))",
                gap: "8px",
                marginBottom: "16px",
                padding: "10px",
                borderRadius: "10px",
                background: isDark ? "rgba(255,255,255,0.045)" : "rgba(15,23,42,0.035)",
              }}
            >
              {[
                ["سال شمسی", selectedPerson.jalali_year || selectedYear, isDark ? "#f1f5f9" : "#0f172a"],
                ["بخش", selectedPerson.section_name || "---", isDark ? "#f1f5f9" : "#0f172a"],
                ["شیفت", selectedPerson.shift_name || "---", isDark ? "#f1f5f9" : "#0f172a"],
                ["تعلق‌گرفته", `${formatNumber(selectedSummary.annualEarned)} روز`, "#0284c7"],
                ["استفاده‌شده", `${formatNumber(selectedSummary.annualUsed)} روز`, "#d97706"],
                [
                  "مانده نهایی",
                  `${formatNumber(selectedSummary.finalRemaining)} روز`,
                  selectedSummary.finalRemaining > 0
                    ? "#16a34a"
                    : selectedSummary.finalRemaining < 0
                      ? "#dc2626"
                      : isDark
                        ? "#94a3b8"
                        : "#64748b",
                ],
              ].map(([label, value, color]) => (
                <div key={String(label)}>
                  <div style={{ color: isDark ? "#94a3b8" : "#64748b", fontSize: "var(--app-font-size-2xs)" }}>
                    {label}
                  </div>
                  <div style={{ color: String(color), fontSize: "0.84rem", fontWeight: 800 }}>
                    {value}
                  </div>
                </div>
              ))}
            </div>

            <h3
              style={{
                margin: "0 0 8px",
                color: isDark ? "#e2e8f0" : "#1e293b",
                fontSize: "0.92rem",
              }}
            >
              جزئیات ماهانه
            </h3>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))",
                gap: "8px",
              }}
            >
              {selectedMonths.map((month) => {
                const remainingColor =
                  month.remaining_leave_days > 0
                    ? "#16a34a"
                    : month.remaining_leave_days < 0
                      ? "#dc2626"
                      : isDark
                        ? "#94a3b8"
                        : "#64748b";

                return (
                  <div
                    key={month.month}
                    style={{
                      padding: "9px 11px",
                      border: isDark
                        ? "1px solid rgba(255,255,255,0.07)"
                        : "1px solid rgba(15,23,42,0.07)",
                      borderRadius: "9px",
                      background: isDark
                        ? "rgba(255,255,255,0.035)"
                        : "rgba(15,23,42,0.025)",
                    }}
                  >
                    <div
                      style={{
                        marginBottom: "5px",
                        color: isDark ? "#f1f5f9" : "#0f172a",
                        fontSize: "0.82rem",
                        fontWeight: 900,
                      }}
                    >
                      {persianMonths[month.month - 1]}
                    </div>
                    <div style={{ color: "#0284c7", fontSize: "var(--app-font-size-xs)", fontWeight: 700 }}>
                      کسب‌شده: {formatNumber(month.earned_leave_days)} روز
                    </div>
                    <div style={{ color: "#d97706", fontSize: "var(--app-font-size-xs)", fontWeight: 700 }}>
                      استفاده‌شده: {formatNumber(month.used_leave_days)} روز
                    </div>
                    <div style={{ color: remainingColor, fontSize: "var(--app-font-size-xs)", fontWeight: 900 }}>
                      مانده تجمعی: {formatNumber(month.remaining_leave_days)} روز
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
