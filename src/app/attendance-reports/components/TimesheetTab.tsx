"use client";

import { memo, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { GridApi, GridReadyEvent } from "ag-grid-community";
import { FileOutput, LoaderCircle } from "lucide-react";
import Layout from "../../components/layout/Layout";
import AGGridTable from "../../components/ui/ag-grid-table";
import type { AGGridColumn } from "../../components/ui/ag-grid-table/types";
import ComboBox from "../../components/ui/ComboBox";
import PersianDatePicker from "../../components/ui/PersianDatePicker";
import { useAbortFetch, useCurrentJalali } from "../hooks";
import { padMonth, sharedTableProps, ThemeCtx } from "../utils/shared";
import { toastError } from "../../utils/alerts";
import {
  formatReportDateRange,
  formatReportDurationMinutes,
  normalizeJalaliDate,
  type ReportDateRange,
  type ReportGenerationProgress,
  type TimesheetReportConfig,
  type TimesheetReportSourceRow,
} from "../utils/timesheetReportExport";
import { fetchTimesheetReportRows } from "../utils/timesheetReportData";
import { formatTimesheetMiddleDetectionsForReport, formatTimesheetReportClock, getTimesheetReportStatusLabel } from "../utils/timesheetReportPresentation";
import { PersonnelCell } from "./UI";
import MiddleAttendanceRequestForm, { type MiddleAttendanceRequestInterval } from "./MiddleAttendanceRequestForm";
import TimesheetReportModal from "./TimesheetReportModal";

type DailyStatus = "present" | "absence" | "absent" | "approved_request" | "holiday" | "non_workday" | "no_shift" | string;

type DailySummary = TimesheetReportSourceRow;

type TimesheetTabProps = {
  embedded?: boolean;
};


type DurationField =
  | "first_last_span_time"
  | "net_worked_time"
  | "net_worked_time_with_overtime"
  | "delay_minutes"
  | "early_leave_minutes"
  | "overtime_minutes"
  | "illegal_presence_minutes"
  | "in_between_absence_minutes"
  | "total_absence_time"
  | "earned_leave_minutes"
  | "sick_leave_minutes"
  | "unpaid_leave_minutes"
  | "mission_minutes"
  | "holiday_overtime_minutes";

type MiddleDetectionPair = {
  exitTime: string;
  returnTime: string;
  durationMinutes: number;
  isValid: boolean;
  error: string | null;
};

type MiddleDetectionSummary = {
  pairs: MiddleDetectionPair[];
  totalMinutes: number;
  validPairCount: number;
  unmatchedDetection: string | null;
  isComplete: boolean;
};

type MiddleDetectionDetailRow = {
  rowNumber: number;
  exitTime: string;
  returnTime: string;
  durationMinutes: number;
  durationClock: string;
  durationText: string;
  statusDisplay: string;
  isValid: boolean;
};

const PERIODS = {
  TODAY: 0,
  LAST_WEEK: 1,
  LAST_MONTH: 2,
  CUSTOM: 3,
} as const;

const PERIOD_OPTIONS = [
  { value: PERIODS.TODAY, label: "امروز" },
  { value: PERIODS.LAST_WEEK, label: "هفته گذشته" },
  { value: PERIODS.LAST_MONTH, label: "ماه گذشته" },
  { value: PERIODS.CUSTOM, label: "بازه سفارشی" },
];

const STATUS_PRESENTATION: Record<
  string,
  {
    label: string;
    color: string;
    background: string;
  }
> = {
  present: {
    label: "حاضر",
    color: "#16a34a",
    background: "rgba(34, 197, 94, 0.12)",
  },
  absence: {
    label: "تردد ناقص",
    color: "#dc2626",
    background: "rgba(239, 68, 68, 0.12)",
  },
  absent: {
    label: "غایب",
    color: "#dc2626",
    background: "rgba(239, 68, 68, 0.12)",
  },
  approved_request: {
    label: "درخواست تأییدشده",
    color: "#7c3aed",
    background: "rgba(139, 92, 246, 0.12)",
  },
  holiday: {
    label: "تعطیل",
    color: "#0284c7",
    background: "rgba(14, 165, 233, 0.12)",
  },
  non_workday: {
    label: "روز غیرکاری",
    color: "#64748b",
    background: "rgba(100, 116, 139, 0.13)",
  },
  no_shift: {
    label: "بدون شیفت",
    color: "#d97706",
    background: "rgba(245, 158, 11, 0.13)",
  },
};

const getStatusPresentation = (status: DailyStatus | null | undefined) =>
  STATUS_PRESENTATION[String(status ?? "")] ?? {
    label: status ? String(status) : "نامشخص",
    color: "#64748b",
    background: "rgba(100, 116, 139, 0.13)",
  };

const getPeriodString = (value: number): "today" | "last_week" | "last_month" | "custom" => {
  switch (value) {
    case PERIODS.LAST_WEEK:
      return "last_week";
    case PERIODS.LAST_MONTH:
      return "last_month";
    case PERIODS.CUSTOM:
      return "custom";
    case PERIODS.TODAY:
    default:
      return "today";
  }
};

const FILTER_FIELD_LABELS: Record<string, string> = {
  full_name: "پرسنل",
  person: "کد ملی",
  section_name: "بخش",
  shift_name: "شیفت",
  date_jalali: "تاریخ شمسی",
  is_workday: "نوع روز",
  status: "وضعیت",
  message: "توضیحات",
  first_detection: "اولین تردد",
  middle_detections: "ترددهای میانی",
  last_detection: "آخرین تردد",
  first_last_span_time: "کارکرد خام",
  net_worked_time: "کارکرد خالص مجاز",
  net_worked_time_with_overtime: "خالص با اضافه‌کاری",
  delay_minutes: "تأخیر",
  early_leave_minutes: "تعجیل",
  overtime_minutes: "اضافه‌کاری",
  illegal_presence_minutes: "حضور غیرمجاز",
  in_between_absence_minutes: "غیبت بین ترددها",
  total_absence_time: "مجموع غیبت",
  earned_leave_minutes: "مرخصی استحقاقی ساعتی",
  sick_leave_minutes: "مرخصی استعلاجی ساعتی",
  unpaid_leave_minutes: "مرخصی بدون حقوق ساعتی",
  mission_minutes: "مأموریت ساعتی",
  holiday_overtime_minutes: "اضافه‌کاری تعطیل",
};

const FILTER_OPERATOR_LABELS: Record<string, string> = {
  contains: "شامل",
  notContains: "فاقد",
  equals: "برابر با",
  notEqual: "نابرابر با",
  startsWith: "شروع‌شونده با",
  endsWith: "پایان‌یابنده با",
  lessThan: "کمتر از",
  lessThanOrEqual: "کمتر یا مساوی",
  greaterThan: "بیشتر از",
  greaterThanOrEqual: "بیشتر یا مساوی",
  inRange: "در بازه",
  blank: "خالی",
  notBlank: "غیرخالی",
};

const DURATION_FILTER_FIELDS = new Set<string>([
  "middle_detections",
  "first_last_span_time",
  "net_worked_time",
  "net_worked_time_with_overtime",
  "delay_minutes",
  "early_leave_minutes",
  "overtime_minutes",
  "illegal_presence_minutes",
  "in_between_absence_minutes",
  "total_absence_time",
  "earned_leave_minutes",
  "sick_leave_minutes",
  "unpaid_leave_minutes",
  "mission_minutes",
  "holiday_overtime_minutes",
]);

const CLOCK_FILTER_FIELDS = new Set<string>(["first_detection", "last_detection"]);

const filterMinutesToClock = (value: number): string => {
  const minutes = Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : 0;
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(remainingMinutes).padStart(2, "0")}`;
};

const formatGridFilterValue = (field: string, value: unknown): string => {
  if (value === null || value === undefined || value === "") return "—";

  if (field === "status") {
    const rawStatus = String(value);
    return STATUS_PRESENTATION[rawStatus]?.label ?? rawStatus;
  }

  if (field === "is_workday") {
    const normalized = String(value).toLowerCase();
    if (normalized === "true" || normalized === "1") return "روز کاری";
    if (normalized === "false" || normalized === "0") return "غیرکاری";
  }

  const numericValue = Number(value);
  if (DURATION_FILTER_FIELDS.has(field) && Number.isFinite(numericValue)) {
    return formatReportDurationMinutes(numericValue);
  }
  if (CLOCK_FILTER_FIELDS.has(field) && Number.isFinite(numericValue)) {
    return filterMinutesToClock(numericValue);
  }
  if (field === "date_jalali") {
    const rawDate = String(value).replace(/[^0-9۰-۹/-]/g, "");
    if (/^[0-9۰-۹]{8}$/.test(rawDate)) {
      const ascii = rawDate.replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)));
      return normalizeJalaliDate(`${ascii.slice(0, 4)}-${ascii.slice(4, 6)}-${ascii.slice(6, 8)}`);
    }
    return normalizeJalaliDate(rawDate);
  }

  return String(value).trim() || "—";
};

const describeSingleGridFilter = (field: string, model: Record<string, unknown>): string => {
  const filterType = String(model.filterType ?? "");
  const type = String(model.type ?? "");
  const operatorLabel = FILTER_OPERATOR_LABELS[type] ?? "";

  if (filterType === "set" || Array.isArray(model.values)) {
    const values = Array.isArray(model.values) ? model.values : [];
    return values.map((value) => formatGridFilterValue(field, value)).join("، ");
  }

  const primaryValue = model.filter ?? model.dateFrom ?? model.value ?? model.filterText;
  const secondaryValue = model.filterTo ?? model.dateTo;

  if (type === "blank" || type === "notBlank") return operatorLabel;
  if (type === "inRange" && secondaryValue !== undefined) {
    return `${operatorLabel} ${formatGridFilterValue(field, primaryValue)} تا ${formatGridFilterValue(field, secondaryValue)}`;
  }
  if (primaryValue !== undefined) {
    const formattedValue = formatGridFilterValue(field, primaryValue);
    return operatorLabel ? `${operatorLabel} «${formattedValue}»` : formattedValue;
  }

  return operatorLabel || "فیلتر فعال";
};

const describeGridFilterModel = (field: string, model: unknown): string => {
  if (!model || typeof model !== "object") return "فیلتر فعال";
  const record = model as Record<string, unknown>;
  const conditions = Array.isArray(record.conditions) ? record.conditions : [record.condition1, record.condition2].filter(Boolean);

  if (conditions.length) {
    const joiner = String(record.operator ?? "AND").toUpperCase() === "OR" ? " یا " : " و ";
    return conditions
      .map((condition) => describeGridFilterModel(field, condition))
      .filter(Boolean)
      .join(joiner);
  }

  return describeSingleGridFilter(field, record);
};

const extractHourMinute = (value: string | null | undefined): string | null => {
  if (!value) return null;

  const normalized = value.trim();

  const directMatch = normalized.match(/^(\d{1,3}):([0-5]\d)(?::[0-5]\d)?$/);
  if (directMatch) {
    return `${directMatch[1].padStart(2, "0")}:${directMatch[2]}`;
  }

  const dateTimeMatch = normalized.match(/(?:T|\s)(\d{1,2}):([0-5]\d)(?::[0-5]\d)?/);
  if (dateTimeMatch) {
    return `${dateTimeMatch[1].padStart(2, "0")}:${dateTimeMatch[2]}`;
  }

  return null;
};

const hhmmToMinutes = (value: string | null | undefined): number => {
  if (!value) return 0;

  const normalized = value.trim();
  const match = normalized.match(/^(-)?(\d+):([0-5]\d)(?::[0-5]\d)?$/);

  if (!match) {
    const extracted = extractHourMinute(normalized);
    if (!extracted) return 0;

    const [hours, minutes] = extracted.split(":").map(Number);
    return hours * 60 + minutes;
  }

  const sign = match[1] ? -1 : 1;
  return sign * (Number(match[2]) * 60 + Number(match[3]));
};

const formatClock = (value: string | null | undefined): string => {
  return extractHourMinute(value) ?? "---";
};

const minutesToHHMM = (minutes: number): string => {
  const safeMinutes = Number.isFinite(minutes) && minutes > 0 ? Math.floor(minutes) : 0;
  const hours = Math.floor(safeMinutes / 60);
  const remainingMinutes = safeMinutes % 60;

  return `${String(hours).padStart(2, "0")}:${String(remainingMinutes).padStart(2, "0")}`;
};

const timesheetNumberFormatter = new Intl.NumberFormat("fa-IR");

const formatDurationText = (minutes: number): string => {
  const safeMinutes = Number.isFinite(minutes) && minutes > 0 ? Math.floor(minutes) : 0;
  const hours = Math.floor(safeMinutes / 60);
  const remainingMinutes = safeMinutes % 60;
  if (hours > 0 && remainingMinutes > 0) {
    return `${timesheetNumberFormatter.format(hours)} ساعت و ${timesheetNumberFormatter.format(remainingMinutes)} دقیقه`;
  }

  if (hours > 0) {
    return `${timesheetNumberFormatter.format(hours)} ساعت`;
  }

  return `${timesheetNumberFormatter.format(remainingMinutes)} دقیقه`;
};

const normalizeJalaliDateForApi = (value: string): string => value.replace(/\//g, "-");

const parseClockSeconds = (value: string | null | undefined): number | null => {
  if (!value) return null;

  const normalized = value.trim();
  const directMatch = normalized.match(/^(\d{1,2}):([0-5]\d)(?::([0-5]\d))?$/);
  const dateTimeMatch = normalized.match(/(?:T|\s)(\d{1,2}):([0-5]\d)(?::([0-5]\d))?/);
  const match = directMatch ?? dateTimeMatch;

  if (!match) return null;

  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  const seconds = Number(match[3] ?? 0);

  if (!Number.isFinite(hours) || !Number.isFinite(minutes) || !Number.isFinite(seconds) || hours < 0 || hours > 23 || minutes < 0 || minutes > 59 || seconds < 0 || seconds > 59) {
    return null;
  }

  return hours * 3600 + minutes * 60 + seconds;
};

const parseClockMinutes = (value: string | null | undefined): number | null => {
  const normalized = extractHourMinute(value);
  if (!normalized) return null;

  const [hours, minutes] = normalized.split(":").map(Number);

  if (!Number.isFinite(hours) || !Number.isFinite(minutes) || hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    return null;
  }

  return hours * 60 + minutes;
};

const getMiddleDetectionDisplayValue = (value: string | null | undefined): string => {
  const normalized = extractHourMinute(value);
  if (normalized) return normalized;

  const rawValue = String(value ?? "").trim();
  return rawValue || "نامعتبر";
};

const calculateMiddleDetectionSummary = (middleDetections: string[]): MiddleDetectionSummary => {
  const pairs: MiddleDetectionPair[] = [];
  let totalDurationSeconds = 0;
  let validPairCount = 0;

  for (let index = 0; index + 1 < middleDetections.length; index += 2) {
    const rawExitTime = middleDetections[index];
    const rawReturnTime = middleDetections[index + 1];
    const exitTime = getMiddleDetectionDisplayValue(rawExitTime);
    const returnTime = getMiddleDetectionDisplayValue(rawReturnTime);
    const exitSeconds = parseClockSeconds(rawExitTime);
    const returnSeconds = parseClockSeconds(rawReturnTime);

    let durationMinutes = 0;
    let error: string | null = null;

    if (exitSeconds === null || returnSeconds === null) {
      error = "فرمت ساعت خروج یا بازگشت معتبر نیست.";
    } else if (returnSeconds < exitSeconds) {
      error = "زمان بازگشت از زمان خروج زودتر است.";
    } else {
      const durationSeconds = returnSeconds - exitSeconds;
      durationMinutes = Math.floor(durationSeconds / 60);
      totalDurationSeconds += durationSeconds;
      validPairCount += 1;
    }

    pairs.push({
      exitTime,
      returnTime,
      durationMinutes,
      isValid: error === null,
      error,
    });
  }

  const unmatchedDetection = middleDetections.length % 2 === 1 ? getMiddleDetectionDisplayValue(middleDetections[middleDetections.length - 1]) : null;

  return {
    pairs,
    totalMinutes: Math.floor(totalDurationSeconds / 60),
    validPairCount,
    unmatchedDetection,
    isComplete: unmatchedDetection === null && pairs.every((pair) => pair.isValid),
  };
};



const jalaliSortValue = (value: string | null | undefined): number => {
  if (!value) return 0;

  const normalized = value.replace(/[^0-9]/g, "");
  return Number(normalized) || 0;
};

const renderStatusBadge = (status: DailyStatus) => {
  const presentation = getStatusPresentation(status);

  return (
    <span
      title={presentation.label}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        minWidth: "92px",
        padding: "3px 9px",
        borderRadius: "999px",
        color: presentation.color,
        background: presentation.background,
        fontSize: "var(--app-font-size-sm)",
        fontWeight: 800,
        whiteSpace: "nowrap",
      }}
    >
      {presentation.label}
    </span>
  );
};


type UnknownFilterRecord = Record<string, unknown>;

const isFilterRecord = (value: unknown): value is UnknownFilterRecord => Boolean(value) && typeof value === "object" && !Array.isArray(value);

const normalizeFilterText = (value: unknown): string =>
  String(value ?? "")
    .trim()
    .toLocaleLowerCase("fa");

const getReportGridFilterValue = (row: DailySummary, field: string): string | number | boolean | null => {
  if (field === "date_jalali") return jalaliSortValue(row.date_jalali);
  if (field === "is_workday") return row.is_workday ? "روز کاری" : "غیرکاری";
  if (field === "status") return getStatusPresentation(row.status).label;
  if (field === "middle_detections") return calculateMiddleDetectionSummary(row.middle_detections).totalMinutes;
  if (field === "first_detection" || field === "last_detection") return hhmmToMinutes(row[field]);
  if (
    field === "first_last_span_time" ||
    field === "net_worked_time" ||
    field === "net_worked_time_with_overtime" ||
    field === "delay_minutes" ||
    field === "early_leave_minutes" ||
    field === "overtime_minutes" ||
    field === "illegal_presence_minutes" ||
    field === "in_between_absence_minutes" ||
    field === "total_absence_time" ||
    field === "earned_leave_minutes" ||
    field === "sick_leave_minutes" ||
    field === "unpaid_leave_minutes" ||
    field === "mission_minutes" ||
    field === "holiday_overtime_minutes"
  ) {
    return hhmmToMinutes(row[field]);
  }
  if (field in row) {
    const value = row[field as keyof DailySummary];
    if (typeof value === "string") return value;
    if (typeof value === "boolean") return value;
    if (value === null) return null;
    if (Array.isArray(value)) return value.join(" ");
  }
  return null;
};

const matchesTextFilter = (value: unknown, model: UnknownFilterRecord): boolean => {
  const normalizedValue = normalizeFilterText(value);
  const filter = normalizeFilterText(model.filter);
  const type = typeof model.type === "string" ? model.type : "contains";
  if (type === "blank") return normalizedValue.length === 0;
  if (type === "notBlank") return normalizedValue.length > 0;
  if (!filter && type !== "equals" && type !== "notEqual") return true;
  if (type === "equals") return normalizedValue === filter;
  if (type === "notEqual") return normalizedValue !== filter;
  if (type === "startsWith") return normalizedValue.startsWith(filter);
  if (type === "endsWith") return normalizedValue.endsWith(filter);
  if (type === "notContains") return !normalizedValue.includes(filter);
  return normalizedValue.includes(filter);
};

const matchesNumberFilter = (value: unknown, model: UnknownFilterRecord): boolean => {
  const numericValue = typeof value === "number" ? value : Number(value);
  const type = typeof model.type === "string" ? model.type : "equals";
  if (type === "blank") return value === null || value === undefined || value === "" || Number.isNaN(numericValue);
  if (type === "notBlank") return value !== null && value !== undefined && value !== "" && !Number.isNaN(numericValue);
  if (!Number.isFinite(numericValue)) return false;
  const filter = Number(model.filter);
  const filterTo = Number(model.filterTo);
  if (type === "notEqual") return numericValue !== filter;
  if (type === "lessThan") return numericValue < filter;
  if (type === "lessThanOrEqual") return numericValue <= filter;
  if (type === "greaterThan") return numericValue > filter;
  if (type === "greaterThanOrEqual") return numericValue >= filter;
  if (type === "inRange") return numericValue >= Math.min(filter, filterTo) && numericValue <= Math.max(filter, filterTo);
  return numericValue === filter;
};

const matchesSetFilter = (value: unknown, model: UnknownFilterRecord): boolean => {
  const values = Array.isArray(model.values) ? model.values.map((item) => normalizeFilterText(item)) : [];
  if (!values.length) return true;
  return values.includes(normalizeFilterText(value));
};

const matchesGridFilterModel = (value: unknown, model: unknown, inheritedFilterType?: string): boolean => {
  if (!isFilterRecord(model)) return true;
  const filterType = typeof model.filterType === "string" ? model.filterType : inheritedFilterType ?? "text";

  const conditions = Array.isArray(model.conditions)
    ? model.conditions
    : [model.condition1, model.condition2].filter((condition) => condition !== undefined && condition !== null);
  if (conditions.length) {
    const operator = String(model.operator ?? "AND").toUpperCase();
    return operator === "OR"
      ? conditions.some((condition) => matchesGridFilterModel(value, condition, filterType))
      : conditions.every((condition) => matchesGridFilterModel(value, condition, filterType));
  }

  if (Array.isArray(model.filterModels)) {
    return model.filterModels.filter(Boolean).every((child) => matchesGridFilterModel(value, child));
  }

  if (filterType === "set") return matchesSetFilter(value, model);
  if (filterType === "number" || filterType === "date") return matchesNumberFilter(value, model);
  return matchesTextFilter(value, model);
};

const rowMatchesQuickFilter = (row: DailySummary, quickFilterText: string): boolean => {
  const query = normalizeFilterText(quickFilterText);
  if (!query) return true;
  const searchable = [
    row.full_name,
    row.person,
    row.section_name,
    row.shift_name,
    row.date_jalali,
    row.is_workday ? "روز کاری" : "غیرکاری",
    getStatusPresentation(row.status).label,
    row.message,
    row.first_detection,
    row.last_detection,
    row.middle_detections.join(" "),
    row.first_last_span_time,
    row.net_worked_time,
    row.net_worked_time_with_overtime,
    row.delay_minutes,
    row.early_leave_minutes,
    row.overtime_minutes,
    row.holiday_overtime_minutes,
    row.illegal_presence_minutes,
    row.in_between_absence_minutes,
    row.total_absence_time,
    row.earned_leave_minutes,
    row.sick_leave_minutes,
    row.unpaid_leave_minutes,
    row.mission_minutes,
  ]
    .map((item) => normalizeFilterText(item))
    .join(" ");
  return searchable.includes(query);
};

const TimesheetTab = memo(({ embedded = true }: TimesheetTabProps) => {
  const { isDark } = useContext(ThemeCtx);
  const currentJalali = useCurrentJalali();

  const [periodValue, setPeriodValue] = useState<number>(PERIODS.TODAY);

  const currentDateStr = `${currentJalali.year}-${padMonth(currentJalali.month)}-${padMonth(currentJalali.day)}`;

  const [fromDate, setFromDate] = useState(currentDateStr);
  const [toDate, setToDate] = useState(currentDateStr);
  const [includeNonWorkdays, setIncludeNonWorkdays] = useState(true);
  const [includeAbsent, setIncludeAbsent] = useState(true);
  const [middleDetailsRow, setMiddleDetailsRow] = useState<DailySummary | null>(null);
  const [selectedMiddleIntervals, setSelectedMiddleIntervals] = useState<MiddleAttendanceRequestInterval[]>([]);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportExporting, setReportExporting] = useState(false);
  const [reportProgress, setReportProgress] = useState<ReportGenerationProgress | null>(null);
  const [filteredRowCount, setFilteredRowCount] = useState(0);
  const [gridReady, setGridReady] = useState(false);
  const gridApiRef = useRef<GridApi<DailySummary> | null>(null);
  const gridListenerCleanupRef = useRef<(() => void) | null>(null);

  const fetchDailySummaryRows = useCallback(
    async (
      request: { period: "today" | "last_week" | "last_month" | "custom"; from?: string; to?: string },
      signal?: AbortSignal,
    ): Promise<DailySummary[]> =>
      fetchTimesheetReportRows(
        {
          ...request,
          includeNonWorkdays,
          includeAbsent,
        },
        signal,
      ),
    [includeAbsent, includeNonWorkdays],
  );

  const {
    data: rawData,
    loading,
    error,
    refetch,
  } = useAbortFetch<DailySummary[]>(
    (signal) => {
      const period = getPeriodString(periodValue);
      return fetchDailySummaryRows(
        period === "custom"
          ? { period, from: fromDate, to: toDate }
          : { period },
        signal,
      );
    },
    [fetchDailySummaryRows, fromDate, periodValue, toDate],
  );

  const sortedData = useMemo(() => [...(rawData ?? [])].sort((first, second) => jalaliSortValue(second.date_jalali) - jalaliSortValue(first.date_jalali)), [rawData]);

  const syncFilteredRowCount = useCallback((api: GridApi<DailySummary>) => {
    setFilteredRowCount(Math.max(0, api.getDisplayedRowCount()));
  }, []);

  const handleMainGridReady = useCallback(
    (event: GridReadyEvent<DailySummary>) => {
      gridListenerCleanupRef.current?.();
      gridApiRef.current = event.api;
      setGridReady(true);

      const syncCount = () => syncFilteredRowCount(event.api);
      event.api.addEventListener("filterChanged", syncCount);
      event.api.addEventListener("modelUpdated", syncCount);
      event.api.addEventListener("rowDataUpdated", syncCount);
      syncCount();

      gridListenerCleanupRef.current = () => {
        event.api.removeEventListener("filterChanged", syncCount);
        event.api.removeEventListener("modelUpdated", syncCount);
        event.api.removeEventListener("rowDataUpdated", syncCount);
      };
    },
    [syncFilteredRowCount],
  );

  useEffect(
    () => () => {
      gridListenerCleanupRef.current?.();
      gridListenerCleanupRef.current = null;
      gridApiRef.current = null;
    },
    [],
  );

  const getFilteredExportRows = useCallback((): DailySummary[] => {
    const api = gridApiRef.current;
    if (!api) {
      throw new Error("جدول هنوز برای گزارش‌گیری آماده نشده است.");
    }

    const rows: DailySummary[] = [];
    api.forEachNodeAfterFilterAndSort((node) => {
      if (!node.data || node.group || node.footer || node.rowPinned) return;
      rows.push(node.data);
    });
    return rows;
  }, []);

  const applyCurrentGridFiltersToRows = useCallback((rows: readonly DailySummary[]): DailySummary[] => {
    const api = gridApiRef.current;
    if (!api) return [...rows];

    const quickFilterText = String(api.getGridOption("quickFilterText") ?? "").trim();
    const filterModel = api.getFilterModel();
    return rows.filter((row) => {
      if (!rowMatchesQuickFilter(row, quickFilterText)) return false;
      return Object.entries(filterModel).every(([field, model]) => matchesGridFilterModel(getReportGridFilterValue(row, field), model));
    });
  }, []);

  const loadReportRowsForDateRange = useCallback(
    async (
      range: ReportDateRange,
      options: { includeNonWorkdays: boolean; includeAbsent: boolean },
      signal: AbortSignal,
    ): Promise<DailySummary[]> => {
      const rows = await fetchTimesheetReportRows(
        {
          period: "custom",
          from: normalizeJalaliDate(range.from),
          to: normalizeJalaliDate(range.to),
          includeNonWorkdays: options.includeNonWorkdays,
          includeAbsent: options.includeAbsent,
        },
        signal,
      );
      return applyCurrentGridFiltersToRows(rows);
    },
    [applyCurrentGridFiltersToRows],
  );

  const createActiveFilterLabel = useCallback((api: GridApi<DailySummary>, exactPeriodLabel: string): string => {
    const descriptions: string[] = [];
    const quickFilterText = String(api.getGridOption("quickFilterText") ?? "").trim();
    if (quickFilterText) {
      descriptions.push(`جست‌وجوی سریع: «${quickFilterText}»`);
    }

    const filterModel = api.getFilterModel();
    Object.entries(filterModel).forEach(([field, model]) => {
      const fieldLabel = FILTER_FIELD_LABELS[field] ?? field;
      descriptions.push(`${fieldLabel}: ${describeGridFilterModel(field, model)}`);
    });

    if (!descriptions.length) {
      return `دوره گزارش: ${exactPeriodLabel} | فیلترهای جدول: بدون فیلتر اضافی`;
    }
    return `فیلترهای فعال: دوره ${exactPeriodLabel}، ${descriptions.join("، ")}`;
  }, []);

  const loadedReportDateBounds = useMemo(() => {
    let from = normalizeJalaliDate(currentDateStr);
    let to = normalizeJalaliDate(currentDateStr);
    let minValue = Number.POSITIVE_INFINITY;
    let maxValue = Number.NEGATIVE_INFINITY;
    sortedData.forEach((row) => {
      const date = normalizeJalaliDate(row.date_jalali);
      const value = jalaliSortValue(date);
      if (!value) return;
      if (value < minValue) {
        minValue = value;
        from = date;
      }
      if (value > maxValue) {
        maxValue = value;
        to = date;
      }
    });
    return { from, to };
  }, [currentDateStr, sortedData]);

  const initialReportDateRange = useMemo<ReportDateRange>(() => {
    if (periodValue === PERIODS.CUSTOM) {
      return {
        preset: "custom",
        from: normalizeJalaliDate(fromDate),
        to: normalizeJalaliDate(toDate),
      };
    }
    if (periodValue === PERIODS.LAST_WEEK) {
      return { preset: "previous_week", ...loadedReportDateBounds };
    }
    if (periodValue === PERIODS.LAST_MONTH) {
      return { preset: "previous_month", ...loadedReportDateBounds };
    }
    return {
      preset: "today",
      from: normalizeJalaliDate(currentDateStr),
      to: normalizeJalaliDate(currentDateStr),
    };
  }, [currentDateStr, fromDate, loadedReportDateBounds, periodValue, toDate]);

  const reportSourceRows = useMemo<DailySummary[]>(() => {
    if (!reportModalOpen || !gridReady) return [];
    try {
      return getFilteredExportRows();
    } catch {
      return [];
    }
  }, [filteredRowCount, getFilteredExportRows, gridReady, reportModalOpen]);

  const createReportMetadata = (reportDateRange: ReportDateRange, dataOptions: { includeNonWorkdays: boolean; includeAbsent: boolean }) => {
    const normalizedCurrentDate = normalizeJalaliDate(currentDateStr);
    const periodStart = normalizeJalaliDate(reportDateRange.from);
    const periodEnd = normalizeJalaliDate(reportDateRange.to);
    const formattedRange = formatReportDateRange(reportDateRange);
    const periodLabel = periodStart === periodEnd ? `تاریخ ${formattedRange}` : `بازه ${formattedRange}`;
    const fileBaseName = periodStart === periodEnd ? `گزارش-کارکرد-روزانه-${periodStart}` : `گزارش-کارکرد-از-${periodStart}-تا-${periodEnd}`;

    const api = gridApiRef.current;
    return {
      periodLabel,
      generatedAtJalali: normalizedCurrentDate,
      includeNonWorkdays: dataOptions.includeNonWorkdays,
      includeAbsent: dataOptions.includeAbsent,
      fileBaseName,
      activeFiltersLabel: api ? createActiveFilterLabel(api, periodLabel) : `دوره گزارش: ${periodLabel} | فیلترهای جدول: بدون فیلتر اضافی`,
    };
  };

  const handleReportExport = async (config: TimesheetReportConfig, resolvedRows: readonly DailySummary[]) => {
    if (loading || reportExporting || !gridReady) return;

    setReportExporting(true);
    setReportProgress({ percent: 0, stage: "preparing", message: "در حال آماده‌سازی گزارش..." });
    try {
      if (!resolvedRows.length) {
        throw new Error("پس از اعمال بازه و محدوده کارکنان، داده‌ای برای خروجی وجود ندارد.");
      }

      const reportModule = await import("../utils/timesheetReportExport");
      const scopedExportRows = reportModule.filterTimesheetReportRows(resolvedRows, config);
      if (!scopedExportRows.length) {
        throw new Error("پس از اعمال بازه گزارش و کارکنان انتخاب‌شده، داده‌ای برای خروجی وجود ندارد.");
      }

      const reportOptions = {
        getStatusLabel: getTimesheetReportStatusLabel,
        formatClock: formatTimesheetReportClock,
        formatMiddleDetections: formatTimesheetMiddleDetectionsForReport,
      };
      const reportMetadata = createReportMetadata(config.dateRange, {
        includeNonWorkdays: config.includeNonWorkdays,
        includeAbsent: config.includeAbsent,
      });

      if (config.kind === "excel") {
        await reportModule.exportTimesheetExcel(scopedExportRows, reportMetadata, reportOptions, config, setReportProgress);
      } else if (config.kind === "pdf") {
        await reportModule.exportTimesheetPdf(scopedExportRows, reportMetadata, reportOptions, config, setReportProgress);
      } else {
        await reportModule.printTimesheetReport(scopedExportRows, reportMetadata, reportOptions, config, setReportProgress);
      }
      setReportModalOpen(false);
    } catch (exportError) {
      toastError(
        exportError instanceof Error ? exportError.message : `خطا در تولید خروجی ${config.kind === "excel" ? "اکسل" : config.kind === "pdf" ? "PDF" : "چاپ"}`,
        "خطا در گزارش‌گیری",
      );
    } finally {
      setReportExporting(false);
      setReportProgress(null);
    }
  };

  const closeMiddleDetails = useCallback(() => {
    setMiddleDetailsRow(null);
    setSelectedMiddleIntervals([]);
  }, []);

  const middleDetailsSummary = useMemo(() => (middleDetailsRow ? calculateMiddleDetectionSummary(middleDetailsRow.middle_detections) : null), [middleDetailsRow]);

  const middleDetailsGridRows = useMemo<MiddleDetectionDetailRow[]>(() => {
    if (!middleDetailsSummary) return [];

    const rows: MiddleDetectionDetailRow[] = middleDetailsSummary.pairs.map((pair, index) => ({
      rowNumber: index + 1,
      exitTime: pair.exitTime,
      returnTime: pair.returnTime,
      durationMinutes: pair.durationMinutes,
      durationClock: minutesToHHMM(pair.durationMinutes),
      durationText: formatDurationText(pair.durationMinutes),
      statusDisplay: pair.isValid ? "معتبر" : pair.error || "نامعتبر",
      isValid: pair.isValid,
    }));

    if (middleDetailsSummary.unmatchedDetection) {
      rows.push({
        rowNumber: rows.length + 1,
        exitTime: middleDetailsSummary.unmatchedDetection,
        returnTime: "00:00",
        durationMinutes: 0,
        durationClock: "00:00",
        durationText: "۰ دقیقه",
        statusDisplay: "بازگشت متناظر ثبت نشده است",
        isValid: false,
      });
    }

    return rows;
  }, [middleDetailsSummary]);

  const middleDetailsColumns = useMemo<AGGridColumn<MiddleDetectionDetailRow>[]>(
    () => [
      {
        field: "rowNumber",
        headerName: "ردیف",
        width: 82,
        minWidth: 76,
        filter: "agNumberColumnFilter",
        fieldType: "number",
        sortable: true,
      },
      {
        field: "exitTime",
        headerName: "زمان خروج",
        width: 130,
        minWidth: 115,
        filter: true,
        sortable: true,
        cellStyle: {
          direction: "ltr",
          textAlign: "center",
          fontFamily: "monospace",
          fontWeight: 700,
        },
      },
      {
        field: "returnTime",
        headerName: "زمان بازگشت",
        width: 140,
        minWidth: 125,
        filter: true,
        sortable: true,
        cellStyle: {
          direction: "ltr",
          textAlign: "center",
          fontFamily: "monospace",
          fontWeight: 700,
        },
      },
      {
        field: "durationMinutes",
        headerName: "مدت بیرون‌بودن",
        width: 205,
        minWidth: 180,
        filter: "agNumberColumnFilter",
        fieldType: "number",
        sortable: true,
        tooltipValueGetter: (params) => params.data?.durationText ?? "۰ دقیقه",
        cellRenderer: (params) => {
          const row = params.data;

          return (
            <span
              style={{
                display: "inline-block",
                width: "100%",
                color: row?.isValid ? (isDark ? "#86efac" : "#15803d") : isDark ? "#fca5a5" : "#b91c1c",
                fontWeight: 900,
                textAlign: "center",
                whiteSpace: "nowrap",
              }}
            >
              {row?.durationText ?? "۰ دقیقه"}
            </span>
          );
        },
      },
      {
        field: "statusDisplay",
        headerName: "وضعیت",
        minWidth: 210,
        flex: 1,
        filter: true,
        sortable: true,
        cellRenderer: (params) => (
          <span
            style={{
              color: params.data?.isValid ? (isDark ? "#86efac" : "#15803d") : isDark ? "#fca5a5" : "#b91c1c",
              fontWeight: 800,
            }}
          >
            {params.value || "نامعتبر"}
          </span>
        ),
      },
    ],
    [isDark],
  );

  useEffect(() => {
    if (!middleDetailsRow) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeMiddleDetails();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [closeMiddleDetails, middleDetailsRow]);

  const columns = useMemo<AGGridColumn<DailySummary>[]>(() => {
    const muted = isDark ? "#94a3b8" : "#64748b";
    const primaryText = isDark ? "#e2e8f0" : "#1e293b";

    const clockColumn = (field: "first_detection" | "last_detection", headerName: string): AGGridColumn<DailySummary> => ({
      field,
      headerName,
      width: 105,
      minWidth: 95,
      filter: "agNumberColumnFilter",
      fieldType: "number",
      sortable: true,
      valueGetter: (params) => hhmmToMinutes(params.data?.[field]),
      tooltipValueGetter: (params) => formatClock(params.data?.[field]),
      cellRenderer: (params) => {
        const originalValue = params.data?.[field];

        return (
          <span
            dir="ltr"
            style={{
              display: "inline-block",
              minWidth: "48px",
              color: originalValue ? "var(--accent)" : muted,
              fontFamily: "monospace",
              fontWeight: 700,
              textAlign: "center",
            }}
          >
            {formatClock(originalValue)}
          </span>
        );
      },
    });

    const durationColumn = (field: DurationField, headerName: string, activeColor: string, width = 155): AGGridColumn<DailySummary> => ({
      field,
      headerName,
      width: Math.max(width, 155),
      minWidth: Math.max(width, 145),
      filter: "agNumberColumnFilter",
      fieldType: "number",
      sortable: true,
      valueGetter: (params) => hhmmToMinutes(params.data?.[field]),
      tooltipValueGetter: (params) => {
        const originalValue = params.data?.[field];
        return originalValue ? formatDurationText(hhmmToMinutes(originalValue)) : "---";
      },
      cellRenderer: (params) => {
        const originalValue = params.data?.[field];
        const minutes = hhmmToMinutes(originalValue);

        return (
          <span
            style={{
              display: "inline-block",
              width: "100%",
              color: minutes > 0 ? activeColor : muted,
              fontWeight: minutes > 0 ? 800 : 600,
              textAlign: "center",
              whiteSpace: "nowrap",
            }}
          >
            {originalValue ? formatDurationText(minutes) : "---"}
          </span>
        );
      },
    });

    return [
      {
        field: "full_name",
        headerName: "پرسنل",
        width: 190,
        minWidth: 170,
        pinned: "right",
        filter: true,
        sortable: true,
        cellRenderer: (params) => (params.data ? <PersonnelCell row={params.data} isDark={isDark} /> : null),
      },
      {
        field: "person",
        headerName: "کد ملی",
        width: 125,
        minWidth: 115,
        filter: true,
        sortable: true,
      },
      {
        field: "section_name",
        headerName: "بخش",
        width: 145,
        minWidth: 125,
        pinned: "right",
        filter: true,
        sortable: true,
        cellRenderer: (params) => params.value || "---",
      },
      {
        field: "shift_name",
        headerName: "شیفت",
        width: 135,
        minWidth: 115,
        filter: true,
        sortable: true,
        cellRenderer: (params) => params.value || "---",
      },
      {
        field: "date_jalali",
        headerName: "تاریخ شمسی",
        width: 125,
        minWidth: 115,
        filter: "agNumberColumnFilter",
        fieldType: "number",
        sortable: true,
        valueGetter: (params) => jalaliSortValue(params.data?.date_jalali),
        cellRenderer: (params) => (
          <span
            dir="ltr"
            style={{
              color: primaryText,
              fontWeight: 700,
            }}
          >
            {params.data?.date_jalali || "---"}
          </span>
        ),
      },
      {
        field: "is_workday",
        headerName: "نوع روز",
        width: 110,
        minWidth: 100,
        filter: "agSetColumnFilter",
        sortable: true,
        valueGetter: (params) => (params.data?.is_workday ? "روز کاری" : "غیرکاری"),
        cellRenderer: (params) => {
          const isWorkday = Boolean(params.data?.is_workday);

          return (
            <span
              style={{
                color: isWorkday ? "#16a34a" : muted,
                fontWeight: 700,
              }}
            >
              {isWorkday ? "روز کاری" : "غیرکاری"}
            </span>
          );
        },
      },
      {
        field: "status",
        headerName: "وضعیت",
        width: 155,
        minWidth: 140,
        filter: "agSetColumnFilter",
        sortable: true,
        valueGetter: (params) => getStatusPresentation(params.data?.status).label,
        cellRenderer: (params) => renderStatusBadge(params.data?.status ?? ""),
      },
      {
        field: "message",
        headerName: "توضیحات",
        width: 245,
        minWidth: 180,
        filter: true,
        sortable: true,
        tooltipValueGetter: (params) => params.data?.message || "بدون توضیح",
        cellRenderer: (params) => (
          <span
            title={params.data?.message || undefined}
            style={{
              display: "block",
              overflow: "hidden",
              color: params.data?.message ? primaryText : muted,
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {params.data?.message || "---"}
          </span>
        ),
      },

      clockColumn("first_detection", "اولین تردد"),

      {
        field: "middle_detections",
        headerName: "ترددهای میانی",
        width: 255,
        minWidth: 225,
        filter: "agNumberColumnFilter",
        fieldType: "number",
        sortable: true,
        valueGetter: (params) => calculateMiddleDetectionSummary(params.data?.middle_detections ?? []).totalMinutes,
        tooltipValueGetter: (params) => {
          const summary = calculateMiddleDetectionSummary(params.data?.middle_detections ?? []);

          return `مجموع خروج‌های میانی: ${formatDurationText(summary.totalMinutes)}`;
        },
        cellRenderer: (params) => {
          const row = params.data;
          const summary = calculateMiddleDetectionSummary(row?.middle_detections ?? []);
          const hasDetails = Boolean(row?.middle_detections.length);

          return (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "7px",
                width: "100%",
                height: "100%",
              }}
            >
              <span
                style={{
                  minWidth: "112px",
                  color: hasDetails ? (summary.isComplete ? (isDark ? "#86efac" : "#15803d") : isDark ? "#fca5a5" : "#b91c1c") : muted,
                  fontWeight: hasDetails ? 800 : 600,
                  textAlign: "center",
                  whiteSpace: "nowrap",
                }}
              >
                {formatDurationText(summary.totalMinutes)}
              </span>

              {hasDetails && row && (
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    setSelectedMiddleIntervals([]);
                    setMiddleDetailsRow(row);
                  }}
                  style={{
                    height: "26px",
                    padding: "0 8px",
                    border: `1px solid ${isDark ? "rgba(96, 165, 250, 0.36)" : "rgba(37, 99, 235, 0.24)"}`,
                    borderRadius: "7px",
                    background: isDark ? "rgba(59, 130, 246, 0.14)" : "rgba(37, 99, 235, 0.08)",
                    color: isDark ? "#93c5fd" : "#2563eb",
                    cursor: "pointer",
                    fontFamily: "inherit",
                    fontSize: "var(--app-font-size-sm)",
                    fontWeight: 800,
                    whiteSpace: "nowrap",
                  }}
                >
                  جزئیات
                </button>
              )}
            </div>
          );
        },
      },

      clockColumn("last_detection", "آخرین تردد"),

      durationColumn("first_last_span_time", "کارکرد خام", "#0ea5e9"),
      durationColumn("net_worked_time", "کارکرد خالص مجاز", "#16a34a"),
      durationColumn("net_worked_time_with_overtime", "خالص با اضافه‌کاری", "#7c3aed", 155),
      durationColumn("delay_minutes", "تأخیر", "#dc2626", 105),
      durationColumn("early_leave_minutes", "تعجیل", "#ea580c", 135),
      durationColumn("overtime_minutes", "اضافه‌کاری", "#7c3aed", 115),
      durationColumn("illegal_presence_minutes", "حضور غیرمجاز", "#d97706", 125),
      durationColumn("in_between_absence_minutes", "غیبت بین ترددها", "#dc2626", 145),
      durationColumn("total_absence_time", "مجموع غیبت", "#dc2626", 120),
      durationColumn("earned_leave_minutes", "استحقاقی ساعتی", "#0284c7", 135),
      durationColumn("sick_leave_minutes", "استعلاجی ساعتی", "#db2777", 135),
      durationColumn("unpaid_leave_minutes", "بدون حقوق ساعتی", "#d97706", 145),
      durationColumn("mission_minutes", "مأموریت ساعتی", "#0891b2", 135),
      durationColumn("holiday_overtime_minutes", "اضافه‌کاری تعطیل", "#f59e0b", 140),
    ];
  }, [isDark]);

  const toggleStyle = useMemo(
    () => ({
      display: "inline-flex",
      alignItems: "center",
      gap: "6px",
      height: "30px",
      padding: "0 9px",
      border: `1px solid ${isDark ? "rgba(148,163,184,0.22)" : "rgba(100,116,139,0.18)"}`,
      borderRadius: "8px",
      background: isDark ? "rgba(15,23,42,0.58)" : "rgba(255,255,255,0.78)",
      color: isDark ? "#cbd5e1" : "#475569",
      fontSize: "var(--app-font-size-sm)",
      fontWeight: 700,
      whiteSpace: "nowrap" as const,
      cursor: "pointer",
    }),
    [isDark],
  );

  const exportButtonStyle = useMemo(
    () => ({
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      gap: "6px",
      minWidth: "104px",
      height: "30px",
      padding: "0 10px",
      border: `1px solid ${isDark ? "rgba(148, 163, 184, 0.3)" : "rgba(15, 23, 42, 0.14)"}`,
      borderRadius: "8px",
      background: isDark ? "rgba(30, 41, 59, 0.8)" : "rgba(255, 255, 255, 0.94)",
      color: isDark ? "#e2e8f0" : "#334155",
      boxShadow: isDark ? "0 1px 2px rgba(0, 0, 0, 0.2)" : "0 1px 2px rgba(15, 23, 42, 0.08)",
      fontFamily: "inherit",
      fontSize: "var(--app-font-size-xs)",
      fontWeight: 800,
      whiteSpace: "nowrap" as const,
      transition: "opacity 140ms ease, transform 140ms ease",
    }),
    [isDark],
  );

  const reportButtonDisabled = loading || !gridReady || reportExporting;

  const content = (
    <div className="attendance-timesheet-shell">
      <div
        style={{
          position: "relative",
          zIndex: 30,
          overflow: "visible",
        }}
      >
        <div
          className="attendance-filters"
          aria-label="فیلترهای گزارش روزانه"
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            overflow: "visible",
          }}
        >
          <div className="attendance-compact-combo attendance-filter-period">
            <ComboBox options={PERIOD_OPTIONS} value={periodValue} onChange={setPeriodValue} placeholder="دوره" />
          </div>

          <label style={toggleStyle}>
            <input type="checkbox" checked={includeNonWorkdays} onChange={(event) => setIncludeNonWorkdays(event.target.checked)} />
            نمایش روزهای غیرکاری
          </label>

          <label style={toggleStyle}>
            <input type="checkbox" checked={includeAbsent} onChange={(event) => setIncludeAbsent(event.target.checked)} />
            نمایش افراد غایب
          </label>

          <button type="button" onClick={refetch} className="attendance-refresh-button" aria-label="به‌روزرسانی گزارش">
            به‌روزرسانی
          </button>

          <button
            type="button"
            onClick={() => setReportModalOpen(true)}
            disabled={reportButtonDisabled}
            aria-label="باز کردن تنظیمات گزارش‌گیری تایم‌شیت"
            title={filteredRowCount === 0 ? "تنظیمات گزارش باز می‌شود؛ پس از اعمال فیلترها داده‌ای برای خروجی وجود ندارد" : "ساخت گزارش سفارشی Excel، PDF یا چاپ مستقیم"}
            style={{
              ...exportButtonStyle,
              cursor: reportButtonDisabled ? "not-allowed" : "pointer",
              opacity: reportButtonDisabled ? 0.55 : 1,
            }}
          >
            {reportExporting ? <LoaderCircle size={17} className="animate-spin" aria-hidden /> : <FileOutput size={17} aria-hidden />}
            {reportExporting ? "در حال ساخت گزارش..." : "گزارش‌گیری"}
          </button>

          {error && (
            <span
              role="alert"
              title={error}
              style={{
                maxWidth: "320px",
                overflow: "hidden",
                color: "#dc2626",
                fontSize: "var(--app-font-size-sm)",
                fontWeight: 700,
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {error}
            </span>
          )}
        </div>

        {periodValue === PERIODS.CUSTOM && (
          <div
            aria-label="انتخاب بازه سفارشی"
            style={{
              position: "relative",
              zIndex: 40,
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              maxWidth: "680px",
              justifyContent: "start",
              alignItems: "end",
              gap: "12px",
              width: "100%",
              marginTop: "10px",
              padding: "12px",
              overflow: "visible",
              border: `1px solid ${isDark ? "rgba(148, 163, 184, 0.18)" : "rgba(15, 23, 42, 0.09)"}`,
              borderRadius: "12px",
              background: isDark ? "rgba(15, 23, 42, 0.72)" : "rgba(248, 250, 252, 0.96)",
            }}
          >
            <PersianDatePicker value={fromDate} onChange={(value) => setFromDate(normalizeJalaliDateForApi(value))} label="از تاریخ" placeholder="انتخاب تاریخ شروع" />

            <PersianDatePicker value={toDate} onChange={(value) => setToDate(normalizeJalaliDateForApi(value))} label="تا تاریخ" placeholder="انتخاب تاریخ پایان" />
          </div>
        )}
      </div>

      <div className="attendance-table-container">
        <AGGridTable<DailySummary>
          data={sortedData}
          columns={columns}
          getRowId={(row) => `${row.person}:${row.date_jalali}`}
          loading={loading}
          onRefresh={refetch}
          {...sharedTableProps(isDark, "timesheet-tab-v3-pinned")}
          onGridReady={handleMainGridReady}
          rowHeight={44}
          headerHeight={36}
          visualDensity="compact"
          designVariant="minimal"
          withStats={false}
        />
      </div>

      <TimesheetReportModal
        open={reportModalOpen}
        sourceRows={reportSourceRows}
        initialDateRange={initialReportDateRange}
        currentJalaliDate={currentDateStr}
        sourceDataOptions={{ includeNonWorkdays, includeAbsent }}
        initialConfig={{ includeNonWorkdays, includeAbsent }}
        loadRowsForDateRange={loadReportRowsForDateRange}
        isGenerating={reportExporting}
        generationProgress={reportProgress}
        onClose={() => {
          if (!reportExporting) {
            setReportModalOpen(false);
          }
        }}
        onGenerate={handleReportExport}
      />

      {middleDetailsRow && middleDetailsSummary && (
        <div
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeMiddleDetails();
            }
          }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 10000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "18px",
            background: "rgba(15, 23, 42, 0.58)",
            backdropFilter: "blur(5px)",
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-label="جزئیات ترددهای میانی"
            dir="rtl"
            style={{
              width: "min(1380px, 96vw)",
              height: "min(900px, 92vh)",
              maxHeight: "92vh",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
              border: `1px solid ${isDark ? "rgba(148, 163, 184, 0.22)" : "rgba(15, 23, 42, 0.12)"}`,
              borderRadius: "16px",
              background: isDark ? "#111827" : "#ffffff",
              color: isDark ? "#f8fafc" : "#0f172a",
              boxShadow: "0 24px 70px rgba(15, 23, 42, 0.36)",
            }}
          >
            <header
              style={{
                position: "sticky",
                top: 0,
                zIndex: 1,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "12px",
                padding: "16px 18px",
                borderBottom: `1px solid ${isDark ? "rgba(148, 163, 184, 0.16)" : "rgba(15, 23, 42, 0.08)"}`,
                background: isDark ? "#111827" : "#ffffff",
              }}
            >
              <div>
                <h3
                  style={{
                    margin: 0,
                    fontSize: "1rem",
                    fontWeight: 900,
                  }}
                >
                  جزئیات ترددهای میانی
                </h3>
                <p
                  style={{
                    margin: "5px 0 0",
                    color: isDark ? "#94a3b8" : "#64748b",
                    fontSize: "var(--app-font-size-sm)",
                  }}
                >
                  {middleDetailsRow.full_name} ـ {middleDetailsRow.date_jalali}
                </p>
              </div>

              <button
                type="button"
                onClick={() => closeMiddleDetails()}
                aria-label="بستن"
                style={{
                  width: "34px",
                  height: "34px",
                  border: `1px solid ${isDark ? "rgba(148, 163, 184, 0.22)" : "rgba(15, 23, 42, 0.12)"}`,
                  borderRadius: "9px",
                  background: "transparent",
                  color: "inherit",
                  cursor: "pointer",
                  fontSize: "1rem",
                }}
              >
                ✕
              </button>
            </header>

            <div
              style={{
                flex: 1,
                minHeight: 0,
                overflowY: "auto",
                padding: "18px",
              }}
            >
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))",
                  gap: "9px",
                }}
              >
                {[
                  ["نام پرسنل", middleDetailsRow.full_name || "—"],
                  ["کد ملی", middleDetailsRow.person || "—"],
                  ["تاریخ شمسی", middleDetailsRow.date_jalali || "—"],
                  ["اولین تردد", formatClock(middleDetailsRow.first_detection)],
                  ["آخرین تردد", formatClock(middleDetailsRow.last_detection)],
                  ["مجموع خروج‌های میانی", formatDurationText(middleDetailsSummary.totalMinutes)],
                  ["تعداد زوج‌های کامل", String(middleDetailsSummary.validPairCount)],
                  ["وضعیت ترددها", middleDetailsSummary.isComplete ? "کامل" : "ناقص یا نامعتبر"],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    style={{
                      padding: "10px 11px",
                      border: `1px solid ${isDark ? "rgba(148, 163, 184, 0.14)" : "rgba(15, 23, 42, 0.08)"}`,
                      borderRadius: "10px",
                      background: isDark ? "rgba(30, 41, 59, 0.64)" : "rgba(248, 250, 252, 0.92)",
                    }}
                  >
                    <div
                      style={{
                        marginBottom: "5px",
                        color: isDark ? "#94a3b8" : "#64748b",
                        fontSize: "var(--app-font-size-sm)",
                        fontWeight: 700,
                      }}
                    >
                      {label}
                    </div>
                    <div
                      dir={label.includes("تردد") ? "ltr" : undefined}
                      style={{
                        fontSize: "0.82rem",
                        fontWeight: 800,
                      }}
                    >
                      {value}
                    </div>
                  </div>
                ))}
              </div>

              <div
                style={{
                  height: "540px",
                  minHeight: "540px",
                  marginTop: "16px",
                  overflow: "hidden",
                  border: `1px solid ${isDark ? "rgba(148, 163, 184, 0.16)" : "rgba(15, 23, 42, 0.09)"}`,
                  borderRadius: "11px",
                }}
              >
                <AGGridTable<MiddleDetectionDetailRow>
                  data={middleDetailsGridRows}
                  columns={middleDetailsColumns}
                  getRowId={(row) => row.rowNumber}
                  title=""
                  loading={false}
                  lang="fa"
                  withPagination={true}
                  pageSize={5}
                  pageSizeOptions={[5, 10, 20]}
                  withSearch={true}
                  withExcelExport={false}
                  withCsvExport={false}
                  withRefresh={false}
                  withColumnFit={false}
                  withSidebar={false}
                  withGrouping={false}
                  withPivot={false}
                  withSavedViews={false}
                  withSelection
                  rowSelectionMode="multiple"
                  onSelectionChange={(rows) => {
                    setSelectedMiddleIntervals(
                      rows.map((row) => ({
                        rowNumber: row.rowNumber,
                        startTime: row.exitTime,
                        endTime: row.returnTime,
                        isValid: row.isValid,
                        statusDisplay: row.statusDisplay,
                      })),
                    );
                  }}
                  withStats={false}
                  rowHeight={46}
                  headerHeight={38}
                  minGridHeight={510}
                  className="h-full"
                  storageKey="timesheet-middle-details-grid-v4-request-selection"
                  autoPersistColumnState={false}
                  autoRestoreColumnState={false}
                  persistQuickFilter={false}
                  themeMode={isDark ? "dark" : "light"}
                  visualDensity="compact"
                  designVariant="minimal"
                />
              </div>

              <MiddleAttendanceRequestForm
                isDark={isDark}
                nationalCode={middleDetailsRow.person}
                dateJalali={middleDetailsRow.date_jalali}
                selectedIntervals={selectedMiddleIntervals}
                onCreated={async () => {
                  setSelectedMiddleIntervals([]);
                  await refetch();
                  closeMiddleDetails();
                }}
              />

              {middleDetailsSummary.unmatchedDetection && (
                <div
                  role="alert"
                  style={{
                    marginTop: "13px",
                    padding: "11px 12px",
                    border: "1px solid rgba(245, 158, 11, 0.3)",
                    borderRadius: "10px",
                    background: "rgba(245, 158, 11, 0.1)",
                    color: isDark ? "#fcd34d" : "#b45309",
                    fontSize: "var(--app-font-size-xs)",
                    fontWeight: 800,
                    lineHeight: 1.8,
                  }}
                >
                  تردد ناقص: خروج در ساعت <span dir="ltr">{middleDetailsSummary.unmatchedDetection}</span> ثبت شده اما بازگشت متناظر وجود ندارد.
                </div>
              )}

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "12px",
                  marginTop: "15px",
                  padding: "12px 13px",
                  borderRadius: "11px",
                  background: isDark ? "rgba(37, 99, 235, 0.13)" : "rgba(37, 99, 235, 0.07)",
                  color: isDark ? "#bfdbfe" : "#1d4ed8",
                  fontWeight: 900,
                }}
              >
                <span>مجموع خروج‌های میانی</span>
                <span>{formatDurationText(middleDetailsSummary.totalMinutes)}</span>
              </div>
            </div>

            <footer
              style={{
                display: "flex",
                justifyContent: "flex-end",
                padding: "0 18px 18px",
              }}
            >
              <button
                type="button"
                onClick={() => closeMiddleDetails()}
                style={{
                  minWidth: "92px",
                  height: "36px",
                  border: `1px solid ${isDark ? "rgba(148, 163, 184, 0.24)" : "rgba(15, 23, 42, 0.14)"}`,
                  borderRadius: "9px",
                  background: "transparent",
                  color: "inherit",
                  cursor: "pointer",
                  fontFamily: "inherit",
                  fontWeight: 800,
                }}
              >
                بستن
              </button>
            </footer>
          </section>
        </div>
      )}
    </div>
  );

  if (!embedded) {
    return (
      <Layout title="گزارش روزانه" subtitle="گزارش تردد، کارکرد، کسری کار و درخواست‌های ساعتی پرسنل" showHeader showFooter={false}>
        {content}
      </Layout>
    );
  }

  return content;
});

TimesheetTab.displayName = "TimesheetTab";

export default TimesheetTab;
