"use client";

import { memo, useCallback, useContext, useMemo, useState } from "react";
import AGGridTable from "../../components/ui/ag-grid-table";
import type { AGGridColumn } from "../../components/ui/ag-grid-table/types";
import ComboBox from "../../components/ui/ComboBox";
import {
  useAbortFetch,
  useCurrentJalali,
  usePersonnel,
  usePersonnelCombo,
  useYearMonthDayOptions,
} from "../hooks";
import { sharedTableProps, ThemeCtx } from "../utils/shared";
import { URLs } from "../../config/urls";
import { authFetch } from "../../providers/AuthProvider";
import { PersonnelCell } from "./UI";

type MonthlyWork = {
  personnel_id: number;
  person: string;
  full_name: string;

  section_id: number | null;
  section_name: string | null;

  shift_id: number | null;
  shift_name: string | null;

  timezone_name: string;
  jalali_year: number;
  jalali_month: number;
  move_days: number;

  month_start: string;
  month_end: string;
  month_days: number;

  off_days: number;
  custom_holidays: number;
  total_holidays: number;
  month_working_days: number;

  present_days: number;
  sick_leave_days: number;
  mission_days: number;
  earned_leave_days: number;
  unpaid_leave_days: number;
  final_working_days: number;
  absent_days: number;

  early_minutes: number;
  delay_minutes: number;
  total_hourly_absent_minutes: number;
  hourly_leave_minutes: number;

  work_time_hours: string | null;
  overtime: string | null;
  holiday_overtime: string | null;

  message: string | null;
  days?: unknown[];
};

type MonthlyWorkTabProps = {
  embedded?: boolean;
};

const toFiniteNumber = (value: unknown): number => {
  const parsedValue =
    typeof value === "number" ? value : Number(String(value ?? "").trim());

  return Number.isFinite(parsedValue) ? parsedValue : 0;
};

const formatDurationParts = (
  hoursValue: number,
  minutesValue: number,
  isNegative = false,
): string => {
  const hours = Math.max(0, Math.trunc(Math.abs(hoursValue)));
  const minutes = Math.max(0, Math.trunc(Math.abs(minutesValue)));
  const parts: string[] = [];

  if (hours > 0) {
    parts.push(`${hours.toLocaleString("fa-IR")} ساعت`);
  }

  if (minutes > 0 || hours === 0) {
    parts.push(`${minutes.toLocaleString("fa-IR")} دقیقه`);
  }

  return `${isNegative ? "منفی " : ""}${parts.join(" و ")}`;
};

const formatMinutes = (value: unknown): string => {
  const totalMinutes = Math.trunc(toFiniteNumber(value));
  const absoluteMinutes = Math.abs(totalMinutes);
  const hours = Math.floor(absoluteMinutes / 60);
  const remainingMinutes = absoluteMinutes % 60;

  return formatDurationParts(hours, remainingMinutes, totalMinutes < 0);
};

const formatClock = (value: unknown): string => {
  if (typeof value === "string") {
    const normalizedValue = value.trim();

    if (/^-?\d+:\d{1,2}$/.test(normalizedValue)) {
      const isNegative = normalizedValue.startsWith("-");
      const unsignedValue = isNegative
        ? normalizedValue.slice(1)
        : normalizedValue;

      const [hoursPart, minutesPart] = unsignedValue.split(":");
      const hours = Number(hoursPart);
      const minutes = Number(minutesPart);

      if (
        Number.isFinite(hours) &&
        Number.isFinite(minutes) &&
        minutes >= 0 &&
        minutes < 60
      ) {
        return formatDurationParts(hours, minutes, isNegative);
      }
    }

    if (normalizedValue !== "") {
      const numericValue = Number(normalizedValue);
      if (Number.isFinite(numericValue)) {
        return formatMinutes(numericValue);
      }
    }
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    return formatMinutes(value);
  }

  return "۰ دقیقه";
};

const normalizeMonthlyWorkRows = (payload: unknown): MonthlyWork[] => {
  if (!Array.isArray(payload)) return [];

  return payload
    .filter(
      (row): row is Record<string, unknown> =>
        typeof row === "object" && row !== null,
    )
    .map((row) => ({
      personnel_id: toFiniteNumber(row.personnel_id),
      person: String(row.person ?? ""),
      full_name: String(row.full_name ?? ""),

      section_id:
        row.section_id == null ? null : toFiniteNumber(row.section_id),
      section_name:
        row.section_name == null ? null : String(row.section_name),

      shift_id: row.shift_id == null ? null : toFiniteNumber(row.shift_id),
      shift_name: row.shift_name == null ? null : String(row.shift_name),

      timezone_name: String(row.timezone_name ?? ""),
      jalali_year: toFiniteNumber(row.jalali_year),
      jalali_month: toFiniteNumber(row.jalali_month),
      move_days: toFiniteNumber(row.move_days),

      month_start: String(row.month_start ?? ""),
      month_end: String(row.month_end ?? ""),
      month_days: toFiniteNumber(row.month_days),

      off_days: toFiniteNumber(row.off_days),
      custom_holidays: toFiniteNumber(row.custom_holidays),
      total_holidays: toFiniteNumber(row.total_holidays),
      month_working_days: toFiniteNumber(row.month_working_days),

      present_days: toFiniteNumber(row.present_days),
      sick_leave_days: toFiniteNumber(row.sick_leave_days),
      mission_days: toFiniteNumber(row.mission_days),
      earned_leave_days: toFiniteNumber(row.earned_leave_days),
      unpaid_leave_days: toFiniteNumber(row.unpaid_leave_days),
      final_working_days: toFiniteNumber(row.final_working_days),
      absent_days: toFiniteNumber(row.absent_days),

      early_minutes: toFiniteNumber(row.early_minutes),
      delay_minutes: toFiniteNumber(row.delay_minutes),
      total_hourly_absent_minutes: toFiniteNumber(
        row.total_hourly_absent_minutes,
      ),
      hourly_leave_minutes: toFiniteNumber(row.hourly_leave_minutes),

      work_time_hours:
        row.work_time_hours == null ? null : String(row.work_time_hours),
      overtime: row.overtime == null ? null : String(row.overtime),
      holiday_overtime:
        row.holiday_overtime == null ? null : String(row.holiday_overtime),

      message: row.message == null ? null : String(row.message),
      days: Array.isArray(row.days) ? row.days : undefined,
    }));
};

const MonthlyWorkTab = memo(
  ({ embedded = true }: MonthlyWorkTabProps) => {
    const { isDark } = useContext(ThemeCtx);
    const currentJalali = useCurrentJalali();

    const [jalaliYear, setJalaliYear] = useState(currentJalali.year);
    const [jalaliMonth, setJalaliMonth] = useState(currentJalali.month);
    const [selectedPersonnelId, setSelectedPersonnelId] = useState<number>(0);
    const [shift, setShift] = useState<number>(0);

    const personnelOptions = usePersonnel();
    const personnelCombo = usePersonnelCombo(personnelOptions);

    const { yearOptions, monthOptions } = useYearMonthDayOptions(
      currentJalali.year,
    );

    const getPersonnelCode = useCallback(
      () =>
        selectedPersonnelId === 0
          ? ""
          : (personnelOptions.find(
              (personnel) => personnel.id === selectedPersonnelId,
            )?.national_code ?? ""),
      [personnelOptions, selectedPersonnelId],
    );

    const {
      data: rawData,
      loading,
      refetch,
    } = useAbortFetch<MonthlyWork[]>(
      async (signal) => {
        const params: Record<string, string> = {
          jalali_year: String(jalaliYear),
          jalali_month: String(jalaliMonth),
        };

        if (shift > 0) {
          params.shift = String(shift);
        }

        const personnelCode = getPersonnelCode();

        if (personnelCode) {
          params.personnel_id = personnelCode;
        }

        const response = await authFetch(
          `${URLs.fastapi.logs}/monthly-summary?${new URLSearchParams(
            params,
          ).toString()}`,
          {
            cache: "no-store",
            signal,
          },
        );

        if (!response.ok) {
          const errorPayload = await response.json().catch(() => ({}));

          throw new Error(
            errorPayload.detail || "خطا در دریافت گزارش کارکرد ماهیانه",
          );
        }

        const payload: unknown = await response.json();
        return normalizeMonthlyWorkRows(payload);
      },
      [getPersonnelCode, jalaliMonth, jalaliYear, shift],
    );

    const data = rawData ?? [];

    const columns = useMemo<AGGridColumn<MonthlyWork>[]>(() => {
      const primaryValueColor = isDark ? "#e2e8f0" : "#334155";

      const renderDays = (params: { value: unknown }) => (
        <span
          style={{
            color: primaryValueColor,
            fontWeight: 700,
            whiteSpace: "nowrap",
          }}
        >
          {toFiniteNumber(params.value).toLocaleString("fa-IR")} روز
        </span>
      );

      const renderMinuteDuration = (params: { value: unknown }) => (
        <span
          style={{
            color: primaryValueColor,
            display: "inline-block",
            minWidth: "105px",
            fontWeight: 700,
            textAlign: "center",
            whiteSpace: "nowrap",
          }}
        >
          {formatMinutes(params.value)}
        </span>
      );

      const renderClockDuration = (params: { value: unknown }) => (
        <span
          style={{
            color: primaryValueColor,
            display: "inline-block",
            minWidth: "105px",
            fontWeight: 700,
            textAlign: "center",
            whiteSpace: "nowrap",
          }}
        >
          {formatClock(params.value)}
        </span>
      );

      const renderLeaveDays = (params: { value: unknown }) => (
        <span
          style={{
            color: primaryValueColor,
            display: "inline-block",
            minWidth: "64px",
            fontWeight: 700,
            textAlign: "center",
            whiteSpace: "nowrap",
          }}
        >
          {toFiniteNumber(params.value).toLocaleString("fa-IR")} روز
        </span>
      );

      return [
        {
          field: "full_name",
          headerName: "پرسنل",
          width: 210,
          minWidth: 185,
          filter: true,
          sortable: true,
          cellRenderer: (params: any) =>
            params.data ? (
              <PersonnelCell row={params.data} isDark={isDark} />
            ) : null,
        },
        {
          field: "person",
          headerName: "کد ملی",
          width: 130,
          minWidth: 120,
          filter: true,
          sortable: true,
        },
        {
          field: "section_name",
          headerName: "واحد سازمانی",
          width: 170,
          minWidth: 145,
          filter: true,
          sortable: true,
          cellRenderer: (params: any) => params.value || "—",
        },
        {
          field: "shift_name",
          headerName: "شیفت",
          width: 140,
          minWidth: 120,
          filter: true,
          sortable: true,
          cellRenderer: (params: any) => params.value || "—",
        },
        {
          field: "jalali_year",
          headerName: "ماه گزارش",
          width: 115,
          minWidth: 105,
          filter: true,
          sortable: true,
          valueGetter: (params: any) => {
            const year = params.data?.jalali_year;
            const month = params.data?.jalali_month;

            if (!year || !month) return "—";

            return `${year}/${String(month).padStart(2, "0")}`;
          },
        },
        {
          field: "month_days",
          headerName: "روزهای ماه",
          width: 115,
          minWidth: 105,
          filter: true,
          sortable: true,
          cellRenderer: (params: any) => renderDays(params),
        },
        {
          field: "off_days",
          headerName: "روز غیرکاری",
          width: 125,
          minWidth: 115,
          filter: true,
          sortable: true,
          cellRenderer: (params: any) =>
            renderDays(params),
        },
        {
          field: "custom_holidays",
          headerName: "تعطیلات ثبت‌شده",
          width: 145,
          minWidth: 130,
          filter: true,
          sortable: true,
          cellRenderer: (params: any) =>
            renderDays(params),
        },
        {
          field: "total_holidays",
          headerName: "کل تعطیلات",
          width: 125,
          minWidth: 115,
          filter: true,
          sortable: true,
          cellRenderer: (params: any) =>
            renderDays(params),
        },
        {
          field: "month_working_days",
          headerName: "روز کاری ماه",
          width: 135,
          minWidth: 120,
          filter: true,
          sortable: true,
          cellRenderer: (params: any) => renderDays(params),
        },
        {
          field: "present_days",
          headerName: "حضور",
          width: 100,
          minWidth: 90,
          filter: true,
          sortable: true,
          cellRenderer: (params: any) =>
            renderDays(params),
        },
        {
          field: "final_working_days",
          headerName: "کارکرد کل",
          width: 115,
          minWidth: 105,
          filter: true,
          sortable: true,
          cellRenderer: (params: any) =>
            renderDays(params),
        },
        {
          field: "absent_days",
          headerName: "غیبت",
          width: 100,
          minWidth: 90,
          filter: true,
          sortable: true,
          cellRenderer: (params: any) =>
            renderDays(params),
        },
        {
          field: "earned_leave_days",
          headerName: "مرخصی استحقاقی",
          width: 145,
          minWidth: 130,
          filter: true,
          sortable: true,
          cellRenderer: (params: any) => renderLeaveDays(params),
        },
        {
          field: "sick_leave_days",
          headerName: "مرخصی استعلاجی",
          width: 145,
          minWidth: 130,
          filter: true,
          sortable: true,
          cellRenderer: (params: any) => renderLeaveDays(params),
        },
        {
          field: "unpaid_leave_days",
          headerName: "مرخصی بدون حقوق",
          width: 150,
          minWidth: 135,
          filter: true,
          sortable: true,
          cellRenderer: (params: any) => renderLeaveDays(params),
        },
        {
          field: "mission_days",
          headerName: "ماموریت",
          width: 110,
          minWidth: 100,
          filter: true,
          sortable: true,
          cellRenderer: (params: any) => renderLeaveDays(params),
        },
        {
          field: "work_time_hours",
          headerName: "ساعت کارکرد",
          width: 175,
          minWidth: 155,
          filter: true,
          sortable: true,
          cellRenderer: (params: any) =>
            renderClockDuration(params),
        },
        {
          field: "overtime",
          headerName: "اضافه‌کار",
          width: 165,
          minWidth: 145,
          filter: true,
          sortable: true,
          cellRenderer: (params: any) =>
            renderClockDuration(params),
        },
        {
          field: "holiday_overtime",
          headerName: "اضافه‌کار تعطیلات",
          width: 190,
          minWidth: 170,
          filter: true,
          sortable: true,
          cellRenderer: (params: any) =>
            renderClockDuration(params),
        },
        {
          field: "delay_minutes",
          headerName: "تاخیر",
          width: 155,
          minWidth: 135,
          filter: true,
          sortable: true,
          cellRenderer: (params: any) =>
            renderMinuteDuration(params),
        },
        {
          field: "early_minutes",
          headerName: "تعجیل",
          width: 155,
          minWidth: 135,
          filter: true,
          sortable: true,
          cellRenderer: (params: any) =>
            renderMinuteDuration(params),
        },
        {
          field: "total_hourly_absent_minutes",
          headerName: "کسر کار",
          width: 165,
          minWidth: 145,
          filter: true,
          sortable: true,
          cellRenderer: (params: any) =>
            renderMinuteDuration(params),
        },
        {
          field: "hourly_leave_minutes",
          headerName: "مرخصی ساعتی",
          width: 170,
          minWidth: 150,
          filter: true,
          sortable: true,
          cellRenderer: (params: any) =>
            renderMinuteDuration(params),
        },
      ];
    }, [isDark]);

    const content = (
      <div className="attendance-timesheet-shell">
        <div
          className="attendance-filters"
          aria-label="فیلترهای کارکرد ماهیانه"
        >
          <div className="attendance-compact-combo attendance-filter-year">
            <ComboBox
              options={yearOptions}
              value={jalaliYear}
              onChange={setJalaliYear}
              placeholder="سال"
              icon="📅"
            />
          </div>

          <div className="attendance-compact-combo attendance-filter-month">
            <ComboBox
              options={monthOptions}
              value={jalaliMonth}
              onChange={setJalaliMonth}
              placeholder="ماه"
              icon="🗓️"
            />
          </div>

          <input
            type="number"
            min="0"
            value={shift}
            onChange={(event) => setShift(Number(event.target.value))}
            placeholder="شیفت"
            className="attendance-filter-input"
            aria-label="شیفت"
          />

          <div className="attendance-compact-combo attendance-filter-personnel">
            <ComboBox
              options={personnelCombo}
              value={selectedPersonnelId}
              onChange={setSelectedPersonnelId}
              placeholder="همه پرسنل"
              icon="👤"
            />
          </div>

          <button
            type="button"
            onClick={refetch}
            className="attendance-refresh-button"
            aria-label="بروزرسانی کارکرد ماهیانه"
          >
            <span aria-hidden="true">🔄</span>
            <span>بروزرسانی</span>
          </button>
        </div>

        <div className="attendance-table-container">
          <AGGridTable<MonthlyWork>
            data={data}
            columns={columns}
            loading={loading}
            onRefresh={refetch}
            {...sharedTableProps(isDark, "monthly-work-tab")}
            rowHeight={42}
            headerHeight={34}
            visualDensity="compact"
            designVariant="minimal"
            withStats={false}
          />
        </div>
      </div>
    );

    if (!embedded) {
      const Layout =
        require("../../components/layout/Layout").default;

      return (
        <Layout
          title="📊 کارکرد ماهیانه"
          subtitle="گزارش کارکرد، تاخیر و اضافه‌کاری ماهانه پرسنل"
          showHeader
          showFooter={false}
        >
          {content}
        </Layout>
      );
    }

    return content;
  },
);

MonthlyWorkTab.displayName = "MonthlyWorkTab";

export default MonthlyWorkTab;