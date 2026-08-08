import {
  getTimesheetReportEmployeeId,
  normalizeJalaliDate,
  type ReportDateRange,
  type TimesheetReportSourceRow,
} from "./timesheetReportExport";
import {
  getJalaliMonthLabel,
  getJalaliWeekBucket,
  getTimeGranularityLabel,
  getTimesheetReportTimeGranularity,
  type TimeGranularity,
} from "./timesheetReportDates";

export type TimesheetKpis = {
  employeeCount: number;
  presentRecords: number;
  absentRecords: number;
  incompleteRecords: number;
  totalWorkedMinutes: number;
  totalOvertimeMinutes: number;
  totalDelayMinutes: number;
};

export type AttendanceTrendPoint = {
  key: string;
  label: string;
  axisLabel: string;
  present: number;
  absent: number;
  incomplete: number;
};

export type OvertimeTrendPoint = {
  key: string;
  label: string;
  axisLabel: string;
  overtimeMinutes: number;
  delayMinutes: number;
};

export type WorkTrendPoint = {
  key: string;
  label: string;
  axisLabel: string;
  workedMinutes: number;
};

export type MetricPoint = { label: string; value: number };

export type EmployeeSummaryRow = {
  id: string;
  fullName: string;
  section: string;
  shift: string;
  workedMinutes: number;
  overtimeMinutes: number;
  delayMinutes: number;
  absenceMinutes: number;
};

export type TimesheetReportAnalytics = {
  kpis: TimesheetKpis;
  granularity: TimeGranularity;
  granularityLabel: string;
  attendanceTrend: AttendanceTrendPoint[];
  overtimeTrend: OvertimeTrendPoint[];
  workTrend: WorkTrendPoint[];
  statusDistribution: MetricPoint[];
  sectionOvertime: MetricPoint[];
  sectionWorked: MetricPoint[];
  sectionEmployeeDistribution: MetricPoint[];
  shiftDistribution: MetricPoint[];
  employeeSummary: EmployeeSummaryRow[];
  insights: string[];
};

const STATUS_LABELS: Readonly<Record<string, string>> = {
  present: "حاضر",
  absence: "تردد ناقص",
  absent: "غایب",
  approved_request: "درخواست تأییدشده",
  holiday: "تعطیل",
  non_workday: "روز غیرکاری",
  no_shift: "بدون شیفت",
};

export const getTimesheetStatusLabel = (status: string | null | undefined): string => {
  const normalized = String(status ?? "").trim();
  return STATUS_LABELS[normalized] ?? (normalized || "نامشخص");
};

export const parseTimesheetDurationMinutes = (value: string | null | undefined): number => {
  const normalized = String(value ?? "").trim();
  if (!normalized) return 0;
  const match = /^(-)?(\d+):([0-5]\d)(?::[0-5]\d)?$/.exec(normalized);
  if (!match) return 0;
  const sign = match[1] ? -1 : 1;
  return sign * (Number(match[2]) * 60 + Number(match[3]));
};

export const formatAnalyticsDuration = (minutes: number): string => {
  const sign = minutes < 0 ? "-" : "";
  const absolute = Math.abs(Math.trunc(minutes));
  const hours = Math.floor(absolute / 60);
  const remainder = absolute % 60;
  return `${sign}${hours}:${String(remainder).padStart(2, "0")}`;
};

const safeLabel = (value: string | null | undefined, fallback: string): string => {
  const normalized = String(value ?? "").trim();
  return normalized || fallback;
};

const resolveTrendBucket = (
  date: string,
  range: ReportDateRange,
  granularity: TimeGranularity,
): { key: string; label: string; axisLabel: string } => {
  const normalized = normalizeJalaliDate(date);
  if (granularity === "day") return { key: normalized, label: normalized, axisLabel: normalized.slice(5) };
  if (granularity === "month") {
    const key = normalized.slice(0, 7);
    const label = getJalaliMonthLabel(`${key}-01`);
    return { key, label, axisLabel: label.replace(/\s+\d{4}$/, "") };
  }
  const bucket = getJalaliWeekBucket(normalized, range.from);
  const clippedTo = normalizeJalaliDate(bucket.to) > normalizeJalaliDate(range.to) ? normalizeJalaliDate(range.to) : bucket.to;
  return {
    key: bucket.key,
    label: `${bucket.from} تا ${clippedTo}`,
    axisLabel: `${bucket.from.slice(5)}–${clippedTo.slice(5)}`,
  };
};

export const buildTimesheetReportAnalytics = (
  rows: readonly TimesheetReportSourceRow[],
  range: ReportDateRange,
): TimesheetReportAnalytics => {
  const granularity = getTimesheetReportTimeGranularity(range);
  const employees = new Set<string>();
  const attendanceBuckets = new Map<string, AttendanceTrendPoint>();
  const overtimeBuckets = new Map<string, OvertimeTrendPoint>();
  const workBuckets = new Map<string, WorkTrendPoint>();
  const statusCounts = new Map<string, number>();
  const sectionOvertime = new Map<string, number>();
  const sectionWorked = new Map<string, number>();
  const sectionEmployees = new Map<string, Set<string>>();
  const shiftEmployees = new Map<string, Set<string>>();
  const employeeMap = new Map<string, EmployeeSummaryRow>();

  let presentRecords = 0;
  let absentRecords = 0;
  let incompleteRecords = 0;
  let totalWorkedMinutes = 0;
  let totalOvertimeMinutes = 0;
  let totalDelayMinutes = 0;

  rows.forEach((row) => {
    const employeeId = getTimesheetReportEmployeeId(row);
    employees.add(employeeId);
    const status = String(row.status ?? "").trim();
    if (status === "present") presentRecords += 1;
    if (status === "absent") absentRecords += 1;
    if (status === "absence") incompleteRecords += 1;

    const worked = parseTimesheetDurationMinutes(row.net_worked_time);
    const overtime = parseTimesheetDurationMinutes(row.overtime_minutes) + parseTimesheetDurationMinutes(row.holiday_overtime_minutes);
    const delay = parseTimesheetDurationMinutes(row.delay_minutes);
    const absence = parseTimesheetDurationMinutes(row.total_absence_time);
    totalWorkedMinutes += worked;
    totalOvertimeMinutes += overtime;
    totalDelayMinutes += delay;

    const bucket = resolveTrendBucket(row.date_jalali, range, granularity);
    const attendancePoint = attendanceBuckets.get(bucket.key) ?? { key: bucket.key, label: bucket.label, axisLabel: bucket.axisLabel, present: 0, absent: 0, incomplete: 0 };
    if (status === "present") attendancePoint.present += 1;
    if (status === "absent") attendancePoint.absent += 1;
    if (status === "absence") attendancePoint.incomplete += 1;
    attendanceBuckets.set(bucket.key, attendancePoint);

    const overtimePoint = overtimeBuckets.get(bucket.key) ?? { key: bucket.key, label: bucket.label, axisLabel: bucket.axisLabel, overtimeMinutes: 0, delayMinutes: 0 };
    overtimePoint.overtimeMinutes += overtime;
    overtimePoint.delayMinutes += delay;
    overtimeBuckets.set(bucket.key, overtimePoint);

    const workPoint = workBuckets.get(bucket.key) ?? { key: bucket.key, label: bucket.label, axisLabel: bucket.axisLabel, workedMinutes: 0 };
    workPoint.workedMinutes += worked;
    workBuckets.set(bucket.key, workPoint);

    const statusLabel = getTimesheetStatusLabel(status);
    statusCounts.set(statusLabel, (statusCounts.get(statusLabel) ?? 0) + 1);

    const section = safeLabel(row.section_name, "بدون واحد");
    sectionOvertime.set(section, (sectionOvertime.get(section) ?? 0) + overtime);
    sectionWorked.set(section, (sectionWorked.get(section) ?? 0) + worked);
    const sectionEmployeeSet = sectionEmployees.get(section) ?? new Set<string>();
    sectionEmployeeSet.add(employeeId);
    sectionEmployees.set(section, sectionEmployeeSet);

    const shift = safeLabel(row.shift_name, "بدون شیفت");
    const shiftSet = shiftEmployees.get(shift) ?? new Set<string>();
    shiftSet.add(employeeId);
    shiftEmployees.set(shift, shiftSet);

    const employee = employeeMap.get(employeeId) ?? {
      id: employeeId,
      fullName: safeLabel(row.full_name, "بدون نام"),
      section,
      shift,
      workedMinutes: 0,
      overtimeMinutes: 0,
      delayMinutes: 0,
      absenceMinutes: 0,
    };
    employee.workedMinutes += worked;
    employee.overtimeMinutes += overtime;
    employee.delayMinutes += delay;
    employee.absenceMinutes += absence;
    employeeMap.set(employeeId, employee);
  });

  const sortByKey = <T extends { key: string }>(items: T[]): T[] => items.sort((first, second) => first.key.localeCompare(second.key, "en"));
  const sortMetrics = (map: Map<string, number>): MetricPoint[] =>
    Array.from(map.entries()).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);

  const sectionMetrics = sortMetrics(sectionOvertime);
  const employeeSummary = Array.from(employeeMap.values()).sort((a, b) => b.overtimeMinutes - a.overtimeMinutes || b.workedMinutes - a.workedMinutes);
  const employeesWithOvertime = employeeSummary.filter((employee) => employee.overtimeMinutes > 0).length;
  const insights: string[] = [];
  if (sectionMetrics[0]?.value > 0) insights.push(`بیشترین اضافه‌کاری این بازه مربوط به واحد «${sectionMetrics[0].label}» است.`);
  if (employeesWithOvertime > 0) insights.push(`${employeesWithOvertime} کارمند در این بازه اضافه‌کاری ثبت‌شده دارند.`);
  if (incompleteRecords > 0) insights.push(`${incompleteRecords} رکورد با وضعیت تردد ناقص ثبت شده است.`);
  if (absentRecords > 0) insights.push(`${absentRecords} رکورد غیبت در بازه انتخاب‌شده ثبت شده است.`);

  return {
    kpis: {
      employeeCount: employees.size,
      presentRecords,
      absentRecords,
      incompleteRecords,
      totalWorkedMinutes,
      totalOvertimeMinutes,
      totalDelayMinutes,
    },
    granularity,
    granularityLabel: getTimeGranularityLabel(granularity),
    attendanceTrend: sortByKey(Array.from(attendanceBuckets.values())),
    overtimeTrend: sortByKey(Array.from(overtimeBuckets.values())),
    workTrend: sortByKey(Array.from(workBuckets.values())),
    statusDistribution: sortMetrics(statusCounts),
    sectionOvertime: sectionMetrics,
    sectionWorked: sortMetrics(sectionWorked),
    sectionEmployeeDistribution: Array.from(sectionEmployees.entries())
      .map(([label, employeeSet]) => ({ label, value: employeeSet.size }))
      .sort((a, b) => b.value - a.value),
    shiftDistribution: Array.from(shiftEmployees.entries())
      .map(([label, employeeSet]) => ({ label, value: employeeSet.size }))
      .sort((a, b) => b.value - a.value),
    employeeSummary,
    insights: insights.slice(0, 4),
  };
};
