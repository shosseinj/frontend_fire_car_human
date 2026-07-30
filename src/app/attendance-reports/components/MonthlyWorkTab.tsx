"use client";

import { memo, useContext, useMemo, useState } from "react";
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
import { formatReportDurationMinutes } from "../utils/timesheetReportExport";
import { PersonnelCell } from "./UI";

type MonthlyWorkDay = {
  date: string | null;
  date_jalali: string | null;
  is_shift_day: boolean;
  is_custom_holiday: boolean;
  is_workday: boolean;
  status: string | null;
  detection_count: number | null;
  first_detection: string | null;
  last_detection: string | null;
  hourly_leave_minutes: number | null;
  work_time: string | null;
  overtime: string | null;
  holiday_overtime: string | null;
};

type MonthlyWork = {
  personnel_id: number | null;
  person: string;
  full_name: string;
  section_id: number | null;
  section_name: string | null;
  shift_id: number | null;
  shift_name: string | null;
  timezone_name: string | null;
  jalali_year: number | null;
  jalali_month: number | null;
  move_days: number | null;
  month_start: string | null;
  month_end: string | null;
  month_days: number | null;
  off_days: number | null;
  custom_holidays: number | null;
  total_holidays: number | null;
  month_working_days: number | null;
  present_days: number | null;
  sick_leave_days: number | null;
  mission_days: number | null;
  earned_leave_days: number | null;
  unpaid_leave_days: number | null;
  final_working_days: number | null;
  absent_days: number | null;
  early_minutes: number | null;
  delay_minutes: number | null;
  total_hourly_absent_minutes: number | null;
  hourly_leave_minutes: number | null;
  work_time_hours: string | null;
  overtime: string | null;
  holiday_overtime: string | null;
  message: string | null;
  days?: MonthlyWorkDay[];
};

type MonthlyWorkTabProps = {
  embedded?: boolean;
};

type MonthlyCountField =
  | "month_days"
  | "off_days"
  | "custom_holidays"
  | "total_holidays"
  | "month_working_days"
  | "present_days"
  | "sick_leave_days"
  | "mission_days"
  | "earned_leave_days"
  | "unpaid_leave_days"
  | "final_working_days"
  | "absent_days";

type MonthlyMinuteField =
  | "early_minutes"
  | "delay_minutes"
  | "total_hourly_absent_minutes"
  | "hourly_leave_minutes";

type MonthlyClockDurationField =
  | "work_time_hours"
  | "overtime"
  | "holiday_overtime";

const toNullableString = (value: unknown): string | null => {
  if (value === null || value === undefined) return null;
  const normalized = String(value).trim();
  return normalized || null;
};

const toNullableNumber = (value: unknown): number | null => {
  if (value === null || value === undefined || value === "") return null;
  const parsedValue =
    typeof value === "number" ? value : Number(String(value).trim());
  return Number.isFinite(parsedValue) ? parsedValue : null;
};

const hhmmToMinutes = (value: unknown): number | null => {
  const normalized = toNullableString(value);
  if (!normalized) return null;

  const match = normalized.match(/^(-)?(\d+):(\d{1,2})$/);
  if (!match) return null;

  const minutes = Number(match[3]);
  if (minutes > 59) return null;

  const total = Number(match[2]) * 60 + minutes;
  return match[1] ? -total : total;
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
  }

  return "";
};

const readApiError = async (
  response: Response,
  fallback: string,
): Promise<string> => {
  const payload: unknown = await response.json().catch(() => null);
  return normalizeApiDetail(payload) || fallback;
};

const normalizeMonthlyWorkDay = (
  row: Record<string, unknown>,
): MonthlyWorkDay => ({
  date: toNullableString(row.date),
  date_jalali: toNullableString(row.date_jalali),
  is_shift_day: Boolean(row.is_shift_day),
  is_custom_holiday: Boolean(row.is_custom_holiday),
  is_workday: Boolean(row.is_workday),
  status: toNullableString(row.status),
  detection_count: toNullableNumber(row.detection_count),
  first_detection: toNullableString(row.first_detection),
  last_detection: toNullableString(row.last_detection),
  hourly_leave_minutes: toNullableNumber(row.hourly_leave_minutes),
  work_time: toNullableString(row.work_time),
  overtime: toNullableString(row.overtime),
  holiday_overtime: toNullableString(row.holiday_overtime),
});

const normalizeMonthlyWorkRows = (payload: unknown): MonthlyWork[] => {
  if (!Array.isArray(payload)) return [];

  return payload
    .filter(
      (row): row is Record<string, unknown> =>
        typeof row === "object" && row !== null,
    )
    .map((row) => {
      const rawDays = Array.isArray(row.days)
        ? row.days.filter(
            (day): day is Record<string, unknown> =>
              typeof day === "object" && day !== null,
          )
        : undefined;

      return {
        personnel_id: toNullableNumber(row.personnel_id),
        person: toNullableString(row.person) ?? "",
        full_name: toNullableString(row.full_name) ?? "",
        section_id: toNullableNumber(row.section_id),
        section_name: toNullableString(row.section_name),
        shift_id: toNullableNumber(row.shift_id),
        shift_name: toNullableString(row.shift_name),
        timezone_name: toNullableString(row.timezone_name),
        jalali_year: toNullableNumber(row.jalali_year),
        jalali_month: toNullableNumber(row.jalali_month),
        move_days: toNullableNumber(row.move_days),
        month_start: toNullableString(row.month_start),
        month_end: toNullableString(row.month_end),
        month_days: toNullableNumber(row.month_days),
        off_days: toNullableNumber(row.off_days),
        custom_holidays: toNullableNumber(row.custom_holidays),
        total_holidays: toNullableNumber(row.total_holidays),
        month_working_days: toNullableNumber(row.month_working_days),
        present_days: toNullableNumber(row.present_days),
        sick_leave_days: toNullableNumber(row.sick_leave_days),
        mission_days: toNullableNumber(row.mission_days),
        earned_leave_days: toNullableNumber(row.earned_leave_days),
        unpaid_leave_days: toNullableNumber(row.unpaid_leave_days),
        final_working_days: toNullableNumber(row.final_working_days),
        absent_days: toNullableNumber(row.absent_days),
        early_minutes: toNullableNumber(row.early_minutes),
        delay_minutes: toNullableNumber(row.delay_minutes),
        total_hourly_absent_minutes: toNullableNumber(
          row.total_hourly_absent_minutes,
        ),
        hourly_leave_minutes: toNullableNumber(row.hourly_leave_minutes),
        work_time_hours: toNullableString(row.work_time_hours),
        overtime: toNullableString(row.overtime),
        holiday_overtime: toNullableString(row.holiday_overtime),
        message: toNullableString(row.message),
        days: rawDays?.map(normalizeMonthlyWorkDay),
      };
    });
};

const MonthlyWorkTab = memo(({ embedded = true }: MonthlyWorkTabProps) => {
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

  const {
    data: rawData,
    loading,
    error,
    refetch,
  } = useAbortFetch<MonthlyWork[]>(
    async (signal) => {
      const params: Record<string, string> = {
        jalali_year: String(jalaliYear),
        jalali_month: String(jalaliMonth),
      };

      if (shift > 0) params.shift_id = String(shift);
      if (selectedPersonnelId > 0) {
        params.personnel_id = String(selectedPersonnelId);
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
        throw new Error(
          await readApiError(response, "خطا در دریافت گزارش کارکرد ماهیانه"),
        );
      }

      const payload: unknown = await response.json();
      return normalizeMonthlyWorkRows(payload);
    },
    [jalaliMonth, jalaliYear, selectedPersonnelId, shift],
  );

  const data = rawData ?? [];

  const columns = useMemo<AGGridColumn<MonthlyWork>[]>(() => {
    const muted = isDark ? "#94a3b8" : "#64748b";
    const primaryText = isDark ? "#e2e8f0" : "#1e293b";

    const numberColumn = (
      field: MonthlyCountField,
      headerName: string,
      width = 120,
    ): AGGridColumn<MonthlyWork> => ({
      field,
      headerName,
      width,
      minWidth: Math.max(105, width - 10),
      filter: "agNumberColumnFilter",
      fieldType: "number",
      sortable: true,
      valueFormatter: (params) =>
        Number(params.value).toLocaleString("fa-IR"),
      cellStyle: {
        color: primaryText,
        fontWeight: 700,
        textAlign: "center",
      },
    });

    const minuteColumn = (
      field: MonthlyMinuteField,
      headerName: string,
      activeColor: string,
      width = 145,
    ): AGGridColumn<MonthlyWork> => ({
      field,
      headerName,
      width,
      minWidth: Math.max(125, width - 10),
      filter: "agNumberColumnFilter",
      fieldType: "number",
      sortable: true,
      valueFormatter: (params) =>
        formatReportDurationMinutes(Number(params.value)),
      tooltipValueGetter: (params) => {
        const value = toNullableNumber(params.data?.[field]);
        return value === null ? "—" : formatReportDurationMinutes(value);
      },
      cellStyle: (params) => {
        const value = toNullableNumber(params.value);
        return {
          color: value !== null && value > 0 ? activeColor : muted,
          fontWeight: value !== null && value > 0 ? 800 : 600,
          textAlign: "center",
          whiteSpace: "nowrap",
        };
      },
    });

    const clockDurationColumn = (
      field: MonthlyClockDurationField,
      headerName: string,
      activeColor: string,
      width = 145,
    ): AGGridColumn<MonthlyWork> => ({
      field,
      headerName,
      width,
      minWidth: Math.max(125, width - 10),
      filter: "agNumberColumnFilter",
      fieldType: "number",
      sortable: true,
      valueGetter: (params) => hhmmToMinutes(params.data?.[field]),
      valueFormatter: (params) =>
        formatReportDurationMinutes(Number(params.value)),
      tooltipValueGetter: (params) => {
        const minutes = hhmmToMinutes(params.data?.[field]);
        return minutes === null ? "—" : formatReportDurationMinutes(minutes);
      },
      cellStyle: (params) => {
        const minutes = toNullableNumber(params.value);
        return {
          color: minutes !== null && minutes > 0 ? activeColor : muted,
          fontWeight: minutes !== null && minutes > 0 ? 800 : 600,
          textAlign: "center",
          whiteSpace: "nowrap",
        };
      },
    });

    return [
      {
        field: "full_name",
        headerName: "پرسنل",
        width: 220,
        minWidth: 190,
        pinned: "right",
        filter: true,
        sortable: true,
        cellRenderer: (params) =>
          params.data ? (
            <PersonnelCell row={params.data} isDark={isDark} />
          ) : null,
      },
      {
        field: "personnel_id",
        headerName: "شناسه پرسنل",
        width: 130,
        minWidth: 120,
        filter: "agNumberColumnFilter",
        fieldType: "number",
        sortable: true,
      },
      {
        field: "person",
        headerName: "کد ملی / پرسنلی",
        width: 155,
        minWidth: 135,
        filter: true,
        sortable: true,
      },
      {
        field: "section_name",
        headerName: "بخش",
        width: 155,
        minWidth: 135,
        pinned: "right",
        filter: true,
        sortable: true,
        valueFormatter: (params) => String(params.value),
      },
      {
        field: "shift_name",
        headerName: "شیفت",
        width: 145,
        minWidth: 125,
        filter: true,
        sortable: true,
        valueFormatter: (params) => String(params.value),
      },
      {
        field: "jalali_year",
        headerName: "ماه گزارش",
        width: 125,
        minWidth: 115,
        filter: "agNumberColumnFilter",
        fieldType: "number",
        sortable: true,
        valueGetter: (params) => {
          const year = params.data?.jalali_year;
          const month = params.data?.jalali_month;
          return year !== null && year !== undefined && month
            ? year * 100 + month
            : null;
        },
        valueFormatter: (params) => {
          const numericValue = toNullableNumber(params.value);
          if (numericValue === null) return "—";
          const year = Math.trunc(numericValue / 100);
          const month = Math.abs(numericValue % 100);
          return `${year}/${String(month).padStart(2, "0")}`;
        },
      },
      {
        field: "month_start",
        headerName: "شروع بازه",
        width: 125,
        minWidth: 115,
        filter: true,
        sortable: true,
        cellStyle: { direction: "ltr", textAlign: "center" },
      },
      {
        field: "month_end",
        headerName: "پایان بازه",
        width: 125,
        minWidth: 115,
        filter: true,
        sortable: true,
        cellStyle: { direction: "ltr", textAlign: "center" },
      },
      numberColumn("month_days", "کل روزها"),
      numberColumn("month_working_days", "روزهای کاری", 130),
      numberColumn("present_days", "روزهای حضور", 125),
      numberColumn("absent_days", "روزهای غیبت", 125),
      numberColumn("off_days", "روزهای استراحت", 135),
      numberColumn("custom_holidays", "تعطیلات سفارشی", 145),
      numberColumn("total_holidays", "کل تعطیلات", 125),
      numberColumn("mission_days", "روزهای مأموریت", 135),
      numberColumn("sick_leave_days", "مرخصی استعلاجی", 145),
      numberColumn("earned_leave_days", "مرخصی استحقاقی", 145),
      numberColumn("unpaid_leave_days", "مرخصی بدون حقوق", 155),
      numberColumn("final_working_days", "روزهای کارکرد نهایی", 155),
      clockDurationColumn("work_time_hours", "زمان کارکرد", "#16a34a", 145),
      clockDurationColumn("overtime", "اضافه‌کاری", "#7c3aed", 135),
      clockDurationColumn(
        "holiday_overtime",
        "اضافه‌کاری تعطیل",
        "#0284c7",
        150,
      ),
      minuteColumn("delay_minutes", "تأخیر", "#dc2626", 125),
      minuteColumn("early_minutes", "خروج زودهنگام", "#ea580c", 145),
      minuteColumn(
        "total_hourly_absent_minutes",
        "کل غیبت ساعتی",
        "#dc2626",
        145,
      ),
      minuteColumn(
        "hourly_leave_minutes",
        "مرخصی ساعتی",
        "#0891b2",
        140,
      ),
      {
        field: "message",
        headerName: "پیام / هشدار شیفت",
        width: 290,
        minWidth: 220,
        filter: true,
        sortable: true,
        tooltipValueGetter: (params) => params.data?.message || "بدون پیام",
        cellRenderer: (params) => (
          <span
            title={params.data?.message || undefined}
            style={{
              display: "block",
              overflow: "hidden",
              color: params.data?.message
                ? isDark
                  ? "#fbbf24"
                  : "#b45309"
                : muted,
              fontWeight: params.data?.message ? 700 : 500,
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {params.data?.message || "—"}
          </span>
        ),
      },
      {
        field: "section_id",
        headerName: "شناسه بخش",
        width: 120,
        filter: "agNumberColumnFilter",
        fieldType: "number",
        sortable: true,
        hide: true,
      },
      {
        field: "shift_id",
        headerName: "شناسه شیفت",
        width: 120,
        filter: "agNumberColumnFilter",
        fieldType: "number",
        sortable: true,
        hide: true,
      },
      {
        field: "timezone_name",
        headerName: "منطقه زمانی",
        width: 165,
        filter: true,
        sortable: true,
        hide: true,
      },
      {
        field: "move_days",
        headerName: "جابجایی مرز ماه",
        width: 145,
        filter: "agNumberColumnFilter",
        fieldType: "number",
        sortable: true,
        hide: true,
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
          value={shift || ""}
          onChange={(event) => setShift(Number(event.target.value) || 0)}
          placeholder="شناسه شیفت"
          className="attendance-filter-input"
          aria-label="شناسه شیفت"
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
          getRowId={(row) =>
            `${row.personnel_id ?? row.person}:${row.jalali_year ?? jalaliYear}:${
              row.jalali_month ?? jalaliMonth
            }`
          }
          loading={loading}
          error={error || null}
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
    const Layout = require("../../components/layout/Layout").default;

    return (
      <Layout
        title="📊 کارکرد ماهیانه"
        subtitle="خلاصه کارکرد، حضور، غیبت، مرخصی و اضافه‌کاری ماهیانه"
        showHeader
        showFooter={false}
      >
        {content}
      </Layout>
    );
  }

  return content;
});

MonthlyWorkTab.displayName = "MonthlyWorkTab";

export default MonthlyWorkTab;
