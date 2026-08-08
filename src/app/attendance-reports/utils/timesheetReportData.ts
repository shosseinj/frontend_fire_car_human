import { URLs } from "../../config/urls";
import { authFetch } from "../../providers/AuthProvider";
import type { TimesheetReportSourceRow } from "./timesheetReportExport";

export type TimesheetDailySummaryRequest = {
  period: "today" | "last_week" | "last_month" | "custom";
  from?: string;
  to?: string;
  includeNonWorkdays?: boolean;
  includeAbsent?: boolean;
};

const normalizeApiDetail = (detail: unknown): string => {
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail.map((item) => normalizeApiDetail(item)).filter(Boolean).join("، ");
  }
  if (detail && typeof detail === "object") {
    const record = detail as Record<string, unknown>;
    if (record.detail !== undefined) return normalizeApiDetail(record.detail);
    if (typeof record.msg === "string") return record.msg;
    if (typeof record.message === "string") return record.message;
    return Object.values(record).map((value) => normalizeApiDetail(value)).filter(Boolean).join("، ");
  }
  return "";
};

const readApiError = async (response: Response, fallback: string): Promise<string> => {
  const payload: unknown = await response.json().catch(() => null);
  return normalizeApiDetail(payload) || fallback;
};

const toNullableString = (value: unknown): string | null => {
  if (value === null || value === undefined) return null;
  const normalized = String(value).trim();
  return normalized === "" ? null : normalized;
};

export const normalizeTimesheetReportRows = (payload: unknown): TimesheetReportSourceRow[] => {
  if (!Array.isArray(payload)) return [];

  return payload
    .filter((row): row is Record<string, unknown> => typeof row === "object" && row !== null)
    .map((row) => ({
      person: toNullableString(row.person) ?? "",
      full_name: toNullableString(row.full_name) ?? "",
      section_name: toNullableString(row.section_name),
      shift_name: toNullableString(row.shift_name),
      date_jalali: toNullableString(row.date_jalali) ?? "",
      is_workday: Boolean(row.is_workday),
      status: toNullableString(row.status) ?? "",
      message: toNullableString(row.message),
      first_detection: toNullableString(row.first_detection),
      last_detection: toNullableString(row.last_detection),
      middle_detections: Array.isArray(row.middle_detections)
        ? row.middle_detections.map((value) => toNullableString(value)).filter((value): value is string => value !== null)
        : [],
      first_last_span_time: toNullableString(row.first_last_span_time),
      net_worked_time: toNullableString(row.net_worked_time),
      net_worked_time_with_overtime: toNullableString(row.net_worked_time_with_overtime),
      delay_minutes: toNullableString(row.delay_minutes),
      early_leave_minutes: toNullableString(row.early_leave_minutes),
      overtime_minutes: toNullableString(row.overtime_minutes),
      illegal_presence_minutes: toNullableString(row.illegal_presence_minutes),
      in_between_absence_minutes: toNullableString(row.in_between_absence_minutes),
      total_absence_time: toNullableString(row.total_absence_time),
      earned_leave_minutes: toNullableString(row.earned_leave_minutes),
      sick_leave_minutes: toNullableString(row.sick_leave_minutes),
      unpaid_leave_minutes: toNullableString(row.unpaid_leave_minutes),
      mission_minutes: toNullableString(row.mission_minutes),
      holiday_overtime_minutes: toNullableString(row.holiday_overtime_minutes),
    }));
};

const normalizeDateForApi = (value: string): string => value.replace(/\//g, "-");

export const fetchTimesheetReportRows = async (
  request: TimesheetDailySummaryRequest,
  signal?: AbortSignal,
): Promise<TimesheetReportSourceRow[]> => {
  const params: Record<string, string> = {
    period: request.period,
    include_non_workdays: String(request.includeNonWorkdays ?? true),
    include_absent: String(request.includeAbsent ?? true),
  };

  if (request.period === "custom") {
    if (request.from) params.from_date_jalali = normalizeDateForApi(request.from);
    if (request.to) params.to_date_jalali = normalizeDateForApi(request.to);
  }

  const response = await authFetch(`${URLs.fastapi.logs}/daily-summary?${new URLSearchParams(params).toString()}`, {
    cache: "no-store",
    signal,
  });

  if (!response.ok) {
    throw new Error(await readApiError(response, "خطا در دریافت تایم‌شیت روزانه"));
  }

  const payload: unknown = await response.json();
  return normalizeTimesheetReportRows(payload);
};
