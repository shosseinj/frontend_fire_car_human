"use client";

export type TimesheetReportSourceRow = {
  person: string;
  full_name: string;
  section_name: string | null;
  shift_name: string | null;
  date_jalali: string;
  is_workday: boolean;
  status: string;
  message: string | null;
  first_detection: string | null;
  last_detection: string | null;
  middle_detections: string[];
  first_last_span_time: string | null;
  net_worked_time: string | null;
  net_worked_time_with_overtime: string | null;
  delay_minutes: string | null;
  early_leave_minutes: string | null;
  overtime_minutes: string | null;
  illegal_presence_minutes: string | null;
  in_between_absence_minutes: string | null;
  total_absence_time: string | null;
  earned_leave_minutes: string | null;
  sick_leave_minutes: string | null;
  unpaid_leave_minutes: string | null;
  mission_minutes: string | null;
  holiday_overtime_minutes: string | null;
};

export type ReportExportKind = "excel" | "pdf" | "print";
export type ReportDisplayMode = "descriptive" | "statistical";
export type PdfQuality = "compact" | "balanced" | "high";
export type PdfLayoutDensity = "standard" | "compact";
export type ReportDatePreset = "today" | "this_week" | "previous_week" | "this_month" | "previous_month" | "custom";
export type TimesheetReportSection = "attendance" | "work" | "absence" | "summary";
export type EmployeeScopeMode = "all" | "sections" | "shifts" | "sections_and_shifts";

export type ReportDateRange = {
  preset: ReportDatePreset;
  from: string;
  to: string;
};

export type ReportGenerationStage = "preparing" | "processing" | "rendering" | "finalizing" | "done";

export type ReportGenerationProgress = {
  percent: number;
  stage: ReportGenerationStage;
  message: string;
};

export type ReportProgressCallback = (progress: ReportGenerationProgress) => void;

export type TimesheetReportConfig = {
  kind: ReportExportKind;
  displayMode: ReportDisplayMode;
  pdfQuality: PdfQuality;
  pdfLayoutDensity: PdfLayoutDensity;
  dateRange: ReportDateRange;
  employeeIds: string[];
  employeeScopeMode: EmployeeScopeMode;
  employeeSections: string[];
  employeeShifts: string[];
  sections: TimesheetReportSection[];
  includeNonWorkdays: boolean;
  includeAbsent: boolean;
};

export type TimesheetReportMetadata = {
  periodLabel: string;
  generatedAtJalali: string;
  includeNonWorkdays: boolean;
  includeAbsent: boolean;
  fileBaseName: string;
  activeFiltersLabel: string;
};

export type TimesheetReportBuildOptions = {
  getStatusLabel: (status: string) => string;
  formatClock: (value: string | null | undefined) => string;
  formatMiddleDetections: (values: string[]) => string;
};

export type TimesheetReportField = keyof TimesheetReportSourceRow;

type DurationReportField =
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

type DailyReportSection = Exclude<TimesheetReportSection, "summary">;
type ReportDailyRow = Record<TimesheetReportField, string>;
type ReportTotals = Record<DurationReportField, number>;

type PdfColumnPlacement = {
  section: DailyReportSection;
  weight: number;
};

export type TimesheetReportColumnDefinition = {
  field: TimesheetReportField;
  headerName: string;
  valueType: "text" | "date" | "clock" | "middle" | "duration";
  sections: readonly DailyReportSection[];
  excelWidth: number;
  statisticalExcelWidth?: number;
  pdf?: readonly PdfColumnPlacement[];
  total?: boolean;
  align?: CanvasTextAlign;
  direction?: CanvasDirection;
  formatValue: (row: TimesheetReportSourceRow, options: TimesheetReportBuildOptions, mode: ReportDisplayMode) => string;
};

type PersonnelReportSummary = {
  totalDays: number;
  workdays: number;
  presentDays: number;
  absentDays: number;
  incompleteDays: number;
  totals: ReportTotals;
};

type PersonnelReportGroup = {
  nationalCode: string;
  fullName: string;
  sections: string[];
  shifts: string[];
  rows: ReportDailyRow[];
  sourceRows: TimesheetReportSourceRow[];
  summary: PersonnelReportSummary;
};

type TimesheetReportModel = {
  metadata: TimesheetReportMetadata;
  config: TimesheetReportConfig;
  totalRows: number;
  groups: PersonnelReportGroup[];
};

type ExcelCell = {
  value: string | number;
  numericDuration?: boolean;
  direction?: 1 | 2;
};

type ExcelRowKind = "title" | "metadata" | "filters" | "spacer" | "person" | "header" | "data" | "summaryTitle" | "summary";

type ExcelRowDefinition = {
  values: ExcelCell[];
  kind: ExcelRowKind;
  dataIndex?: number;
};

type ExcelMergeRange = {
  startRow: number;
  startColumn: number;
  endRow: number;
  endColumn: number;
};

type ExcelSheetDefinition = {
  rows: ExcelRowDefinition[];
  merges: ExcelMergeRange[];
  columnWidths: number[];
  freezeRow: number;
};

const EXCEL_FONT_NAME = "Vazir";
const BORDER_COLOR = "CBD5E1";
const PRIMARY_COLOR = "1E3A5F";
const LIGHT_FILL = "F8FAFC";
const ACCENT_FILL = "DDEBF7";
const SUMMARY_FILL = "E2F0D9";

const SECTION_TITLES: Readonly<Record<TimesheetReportSection, string>> = {
  attendance: "اطلاعات حضور و تردد",
  work: "کارکرد و اضافه‌کاری",
  absence: "غیبت، مرخصی و مأموریت",
  summary: "جمع‌بندی",
};

const PDF_SECTION_TITLES: Readonly<Record<DailyReportSection, string>> = {
  attendance: "بخش اول: اطلاعات حضور و تردد",
  work: "بخش دوم: کارکرد و اضافه‌کاری",
  absence: "بخش سوم: غیبت، مرخصی و مأموریت",
};

const DISPLAY_MODE_TITLES: Readonly<Record<ReportDisplayMode, string>> = {
  descriptive: "توضیحی",
  statistical: "عددی",
};

const PDF_QUALITY_TITLES: Readonly<Record<PdfQuality, string>> = {
  compact: "کم‌حجم",
  balanced: "متعادل",
  high: "باکیفیت",
};

const PDF_LAYOUT_TITLES: Readonly<Record<PdfLayoutDensity, string>> = {
  standard: "استاندارد",
  compact: "فشرده",
};

const toPersianDigits = (value: string | number): string => String(value).replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);

export const normalizeJalaliDate = (value: string | null | undefined): string => {
  const normalized = String(value ?? "")
    .trim()
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)));
  if (!normalized) return "—";

  const parts = normalized.split(/[\/-]/).map((part) => part.trim());
  if (parts.length !== 3 || parts.some((part) => !/^\d+$/.test(part))) return normalized;

  const [first, second, third] = parts.map(Number);
  let year: number;
  let month: number;
  let day: number;

  if (parts[0].length === 4 || first > 31) {
    year = first;
    month = second;
    day = third;
  } else if (parts[2].length === 4 || third > 31) {
    year = third;
    month = second;
    day = first;
  } else {
    return normalized.replace(/\//g, "-");
  }

  if (month < 1 || month > 12 || day < 1 || day > 31) return normalized.replace(/\//g, "-");
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
};

export const formatReportJalaliDate = (value: string | null | undefined): string => {
  const normalized = normalizeJalaliDate(value);
  return /^\d{4}-\d{2}-\d{2}$/.test(normalized) ? normalized : "—";
};

export const formatReportDateRange = (range: Pick<ReportDateRange, "from" | "to">): string => {
  const from = formatReportJalaliDate(range.from);
  const to = formatReportJalaliDate(range.to);
  if (from === "—" || to === "—") return "—";
  return from === to ? from : `${from} تا ${to}`;
};

export const validateReportDateRange = (range: ReportDateRange): string | null => {
  const from = normalizeJalaliDate(range.from);
  const to = normalizeJalaliDate(range.to);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)) {
    return "تاریخ شروع و پایان گزارش را کامل انتخاب کنید.";
  }
  const fromValue = Number(from.replace(/-/g, ""));
  const toValue = Number(to.replace(/-/g, ""));
  if (fromValue > toValue) return "تاریخ شروع گزارش نمی‌تواند بعد از تاریخ پایان باشد.";
  return null;
};

export const getTimesheetReportEmployeeId = (row: TimesheetReportSourceRow): string => {
  const person = row.person.trim();
  if (person) return person;
  const fullName = row.full_name.trim();
  return fullName ? `name:${fullName}` : "person:unknown";
};

export const isTimesheetReportRowInDateRange = (row: TimesheetReportSourceRow, range: ReportDateRange): boolean => {
  if (validateReportDateRange(range)) return false;
  const date = normalizeJalaliDate(row.date_jalali);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const value = Number(date.replace(/-/g, ""));
  const fromValue = Number(normalizeJalaliDate(range.from).replace(/-/g, ""));
  const toValue = Number(normalizeJalaliDate(range.to).replace(/-/g, ""));
  return value >= fromValue && value <= toValue;
};

export const filterTimesheetReportRows = (
  rows: readonly TimesheetReportSourceRow[],
  config: Pick<TimesheetReportConfig, "dateRange" | "employeeIds">,
): TimesheetReportSourceRow[] => {
  if (validateReportDateRange(config.dateRange) || !config.employeeIds.length) return [];
  const selectedEmployees = new Set(config.employeeIds);
  return rows.filter(
    (row) => isTimesheetReportRowInDateRange(row, config.dateRange) && selectedEmployees.has(getTimesheetReportEmployeeId(row)),
  );
};

const isolateLtr = (value: string): string => `\u2066${value}\u2069`;
const normalizeDatesInText = (value: string): string => value.replace(/(?:\d{4}[\/-]\d{1,2}[\/-]\d{1,2}|\d{1,2}[\/-]\d{1,2}[\/-]\d{4})/g, (date) => normalizeJalaliDate(date));
const isolateDatesInText = (value: string): string => normalizeDatesInText(value).replace(/\d{4}-\d{2}-\d{2}/g, (date) => isolateLtr(date));

export const sanitizeExcelText = (value: unknown): string =>
  String(value ?? "")
    .replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, "")
    .replace(/\b(?:lri|pdi|lre|rle|lro|rlo)\b/gi, "")
    .trim();

const sanitizeFileName = (value: string): string =>
  value
    .replace(/[\\/:*?"<>|]/g, "-")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

const toExcelDateDisplay = (value: string): string => toPersianDigits(normalizeJalaliDate(sanitizeExcelText(value)));
const toExcelMetadataDisplay = (value: string): string => toPersianDigits(sanitizeExcelText(normalizeDatesInText(value)));

const downloadBlob = (blob: Blob, fileName: string) => {
  if (typeof document === "undefined" || typeof URL === "undefined") throw new Error("دانلود فایل فقط در مرورگر قابل انجام است.");
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = fileName;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
};

const jalaliSortValue = (value: string): number => Number(normalizeJalaliDate(value).replace(/[^0-9]/g, "")) || 0;

const durationToMinutes = (value: string | null | undefined): number => {
  const match = String(value ?? "")
    .trim()
    .match(/^(-)?(\d+):([0-5]\d)(?::[0-5]\d)?$/);
  if (!match) return 0;
  const sign = match[1] ? -1 : 1;
  return sign * (Number(match[2]) * 60 + Number(match[3]));
};

const hasDurationValue = (value: string | null | undefined): boolean => /^-?\d+:[0-5]\d(?::[0-5]\d)?$/.test(String(value ?? "").trim());

export const formatReportDurationMinutes = (value: number): string => {
  const rounded = Number.isFinite(value) ? Math.trunc(value) : 0;
  const sign = rounded < 0 ? "منفی " : "";
  const absolute = Math.abs(rounded);
  const hours = Math.floor(absolute / 60);
  const minutes = absolute % 60;
  if (hours > 0 && minutes > 0) return `${sign}${toPersianDigits(hours)} ساعت و ${toPersianDigits(minutes)} دقیقه`;
  if (hours > 0) return `${sign}${toPersianDigits(hours)} ساعت`;
  return `${sign}${toPersianDigits(minutes)} دقیقه`;
};

export const formatStatisticalDurationMinutes = (value: number): string => {
  const rounded = Number.isFinite(value) ? Math.trunc(value) : 0;
  const sign = rounded < 0 ? "-" : "";
  const absolute = Math.abs(rounded);
  return `${sign}${Math.floor(absolute / 60)}:${String(absolute % 60).padStart(2, "0")}`;
};

export const formatReportDurationMinutesForMode = (value: number, mode: ReportDisplayMode): string =>
  mode === "statistical" ? formatStatisticalDurationMinutes(value) : formatReportDurationMinutes(value);

export const formatReportDuration = (value: string | null | undefined): string => {
  if (!String(value ?? "").trim()) return "—";
  return formatReportDurationMinutes(durationToMinutes(value));
};

export const formatReportDurationForMode = (value: string | null | undefined, mode: ReportDisplayMode): string => {
  if (!hasDurationValue(value)) return "—";
  return formatReportDurationMinutesForMode(durationToMinutes(value), mode);
};

export const TIMESHEET_REPORT_COLUMNS: readonly TimesheetReportColumnDefinition[] = [
  {
    field: "full_name",
    headerName: "پرسنل",
    valueType: "text",
    sections: [],
    excelWidth: 24,
    formatValue: (row) => row.full_name.trim() || "—",
  },
  {
    field: "person",
    headerName: "کد ملی",
    valueType: "text",
    sections: [],
    excelWidth: 16,
    direction: "ltr",
    formatValue: (row) => row.person.trim() || "—",
  },
  {
    field: "section_name",
    headerName: "بخش",
    valueType: "text",
    sections: [],
    excelWidth: 18,
    formatValue: (row) => row.section_name?.trim() || "—",
  },
  {
    field: "shift_name",
    headerName: "شیفت",
    valueType: "text",
    sections: [],
    excelWidth: 18,
    formatValue: (row) => row.shift_name?.trim() || "—",
  },
  {
    field: "date_jalali",
    headerName: "تاریخ شمسی",
    valueType: "date",
    sections: ["attendance", "work", "absence"],
    excelWidth: 15,
    statisticalExcelWidth: 14,
    direction: "ltr",
    pdf: [
      { section: "attendance", weight: 1.1 },
      { section: "work", weight: 1 },
      { section: "absence", weight: 1 },
    ],
    formatValue: (row) => normalizeJalaliDate(row.date_jalali),
  },
  {
    field: "is_workday",
    headerName: "نوع روز",
    valueType: "text",
    sections: ["attendance"],
    excelWidth: 13,
    pdf: [{ section: "attendance", weight: 1 }],
    formatValue: (row) => (row.is_workday ? "روز کاری" : "غیرکاری"),
  },
  {
    field: "status",
    headerName: "وضعیت",
    valueType: "text",
    sections: ["attendance"],
    excelWidth: 19,
    pdf: [{ section: "attendance", weight: 1.2 }],
    formatValue: (row, options) => options.getStatusLabel(row.status),
  },
  {
    field: "message",
    headerName: "توضیحات",
    valueType: "text",
    sections: ["attendance"],
    excelWidth: 38,
    align: "right",
    pdf: [{ section: "attendance", weight: 4.2 }],
    formatValue: (row) => row.message?.trim() || "—",
  },
  {
    field: "first_detection",
    headerName: "اولین تردد",
    valueType: "clock",
    sections: ["attendance"],
    excelWidth: 13,
    direction: "ltr",
    pdf: [{ section: "attendance", weight: 1 }],
    formatValue: (row, options) => options.formatClock(row.first_detection),
  },
  {
    field: "middle_detections",
    headerName: "ترددهای میانی",
    valueType: "middle",
    sections: ["attendance"],
    excelWidth: 48,
    align: "right",
    pdf: [{ section: "attendance", weight: 3.5 }],
    formatValue: (row, options) => options.formatMiddleDetections(row.middle_detections),
  },
  {
    field: "last_detection",
    headerName: "آخرین تردد",
    valueType: "clock",
    sections: ["attendance"],
    excelWidth: 13,
    direction: "ltr",
    pdf: [{ section: "attendance", weight: 1 }],
    formatValue: (row, options) => options.formatClock(row.last_detection),
  },
  {
    field: "first_last_span_time",
    headerName: "کارکرد خام",
    valueType: "duration",
    sections: ["work"],
    excelWidth: 18,
    statisticalExcelWidth: 13,
    pdf: [{ section: "work", weight: 1.2 }],
    total: true,
    formatValue: (row, _options, mode) => formatReportDurationForMode(row.first_last_span_time, mode),
  },
  {
    field: "net_worked_time",
    headerName: "کارکرد خالص مجاز",
    valueType: "duration",
    sections: ["work"],
    excelWidth: 20,
    statisticalExcelWidth: 15,
    pdf: [{ section: "work", weight: 1.3 }],
    total: true,
    formatValue: (row, _options, mode) => formatReportDurationForMode(row.net_worked_time, mode),
  },
  {
    field: "net_worked_time_with_overtime",
    headerName: "خالص با اضافه‌کاری",
    valueType: "duration",
    sections: ["work"],
    excelWidth: 22,
    statisticalExcelWidth: 16,
    pdf: [{ section: "work", weight: 1.4 }],
    total: true,
    formatValue: (row, _options, mode) => formatReportDurationForMode(row.net_worked_time_with_overtime, mode),
  },
  {
    field: "delay_minutes",
    headerName: "تأخیر",
    valueType: "duration",
    sections: ["work"],
    excelWidth: 15,
    statisticalExcelWidth: 11,
    pdf: [{ section: "work", weight: 0.9 }],
    total: true,
    formatValue: (row, _options, mode) => formatReportDurationForMode(row.delay_minutes, mode),
  },
  {
    field: "early_leave_minutes",
    headerName: "تعجیل",
    valueType: "duration",
    sections: ["work"],
    excelWidth: 19,
    statisticalExcelWidth: 11,
    pdf: [{ section: "work", weight: 0.9 }],
    total: true,
    formatValue: (row, _options, mode) => formatReportDurationForMode(row.early_leave_minutes, mode),
  },
  {
    field: "overtime_minutes",
    headerName: "اضافه‌کاری",
    valueType: "duration",
    sections: ["work"],
    excelWidth: 17,
    statisticalExcelWidth: 12,
    pdf: [{ section: "work", weight: 1 }],
    total: true,
    formatValue: (row, _options, mode) => formatReportDurationForMode(row.overtime_minutes, mode),
  },
  {
    field: "holiday_overtime_minutes",
    headerName: "اضافه‌کاری تعطیل",
    valueType: "duration",
    sections: ["work"],
    excelWidth: 20,
    statisticalExcelWidth: 14,
    pdf: [{ section: "work", weight: 1.1 }],
    total: true,
    formatValue: (row, _options, mode) => formatReportDurationForMode(row.holiday_overtime_minutes, mode),
  },
  {
    field: "illegal_presence_minutes",
    headerName: "حضور غیرمجاز",
    valueType: "duration",
    sections: ["absence"],
    excelWidth: 18,
    statisticalExcelWidth: 13,
    pdf: [{ section: "absence", weight: 1.2 }],
    total: true,
    formatValue: (row, _options, mode) => formatReportDurationForMode(row.illegal_presence_minutes, mode),
  },
  {
    field: "in_between_absence_minutes",
    headerName: "غیبت بین ترددها",
    valueType: "duration",
    sections: ["absence"],
    excelWidth: 21,
    statisticalExcelWidth: 15,
    pdf: [{ section: "absence", weight: 1.3 }],
    total: true,
    formatValue: (row, _options, mode) => formatReportDurationForMode(row.in_between_absence_minutes, mode),
  },
  {
    field: "total_absence_time",
    headerName: "مجموع غیبت",
    valueType: "duration",
    sections: ["absence"],
    excelWidth: 18,
    statisticalExcelWidth: 13,
    pdf: [{ section: "absence", weight: 1.1 }],
    total: true,
    formatValue: (row, _options, mode) => formatReportDurationForMode(row.total_absence_time, mode),
  },
  {
    field: "earned_leave_minutes",
    headerName: "استحقاقی ساعتی",
    valueType: "duration",
    sections: ["absence"],
    excelWidth: 21,
    statisticalExcelWidth: 15,
    pdf: [{ section: "absence", weight: 1.1 }],
    total: true,
    formatValue: (row, _options, mode) => formatReportDurationForMode(row.earned_leave_minutes, mode),
  },
  {
    field: "sick_leave_minutes",
    headerName: "استعلاجی ساعتی",
    valueType: "duration",
    sections: ["absence"],
    excelWidth: 21,
    statisticalExcelWidth: 15,
    pdf: [{ section: "absence", weight: 1.1 }],
    total: true,
    formatValue: (row, _options, mode) => formatReportDurationForMode(row.sick_leave_minutes, mode),
  },
  {
    field: "unpaid_leave_minutes",
    headerName: "بدون حقوق ساعتی",
    valueType: "duration",
    sections: ["absence"],
    excelWidth: 23,
    statisticalExcelWidth: 16,
    pdf: [{ section: "absence", weight: 1.2 }],
    total: true,
    formatValue: (row, _options, mode) => formatReportDurationForMode(row.unpaid_leave_minutes, mode),
  },
  {
    field: "mission_minutes",
    headerName: "مأموریت ساعتی",
    valueType: "duration",
    sections: ["absence"],
    excelWidth: 21,
    statisticalExcelWidth: 14,
    pdf: [{ section: "absence", weight: 1.1 }],
    total: true,
    formatValue: (row, _options, mode) => formatReportDurationForMode(row.mission_minutes, mode),
  },
];

export const TIMESHEET_REPORT_COLUMN_LABELS = Object.freeze(
  Object.fromEntries(TIMESHEET_REPORT_COLUMNS.map((column) => [column.field, column.headerName])) as Readonly<Record<TimesheetReportField, string>>,
);

const TOTAL_COLUMNS = TIMESHEET_REPORT_COLUMNS.filter((column): column is TimesheetReportColumnDefinition & { field: DurationReportField; total: true } => Boolean(column.total));

const getDailySections = (config: TimesheetReportConfig): DailyReportSection[] =>
  (["attendance", "work", "absence"] as const).filter((section) => config.sections.includes(section));

const getSelectedDailyColumns = (config: TimesheetReportConfig): TimesheetReportColumnDefinition[] => {
  const selected = new Set(getDailySections(config));
  return TIMESHEET_REPORT_COLUMNS.filter((column) => column.sections.some((section) => selected.has(section)));
};

const uniqueDisplayValues = (rows: readonly TimesheetReportSourceRow[], field: "section_name" | "shift_name"): string[] => {
  const values = new Set<string>();
  rows.forEach((row) => {
    const value = row[field]?.trim();
    if (value) values.add(value);
  });
  return values.size ? Array.from(values) : ["—"];
};

const createEmptyTotals = (): ReportTotals => Object.fromEntries(TOTAL_COLUMNS.map((column) => [column.field, 0])) as ReportTotals;

const createReportDailyRow = (row: TimesheetReportSourceRow, options: TimesheetReportBuildOptions, mode: ReportDisplayMode): ReportDailyRow => {
  const result = {} as ReportDailyRow;
  TIMESHEET_REPORT_COLUMNS.forEach((column) => {
    result[column.field] = column.formatValue(row, options, mode);
  });
  return result;
};

const normalizeReportConfig = (config: TimesheetReportConfig): TimesheetReportConfig => {
  const allowedSections = new Set<TimesheetReportSection>(["attendance", "work", "absence", "summary"]);
  const sections = Array.from(new Set(config.sections.filter((section) => allowedSections.has(section))));
  if (!sections.length) throw new Error("حداقل یک بخش برای گزارش باید انتخاب شود.");
  const employeeIds = Array.from(new Set(config.employeeIds.map((id) => id.trim()).filter(Boolean)));
  if (!employeeIds.length) throw new Error("حداقل یک کارمند برای گزارش باید انتخاب شود.");
  const employeeSections = Array.from(new Set(config.employeeSections.map((value) => value.trim()).filter(Boolean)));
  const employeeShifts = Array.from(new Set(config.employeeShifts.map((value) => value.trim()).filter(Boolean)));
  const dateError = validateReportDateRange(config.dateRange);
  if (dateError) throw new Error(dateError);
  return {
    ...config,
    sections,
    employeeIds,
    employeeSections,
    employeeShifts,
    dateRange: {
      ...config.dateRange,
      from: normalizeJalaliDate(config.dateRange.from),
      to: normalizeJalaliDate(config.dateRange.to),
    },
  };
};

const buildReportModel = (
  rows: readonly TimesheetReportSourceRow[],
  metadata: TimesheetReportMetadata,
  options: TimesheetReportBuildOptions,
  inputConfig: TimesheetReportConfig,
): TimesheetReportModel => {
  const config = normalizeReportConfig(inputConfig);
  const groupedRows = new Map<string, TimesheetReportSourceRow[]>();

  rows.forEach((row) => {
    const key = row.person.trim() || row.full_name.trim() || "پرسنل-نامشخص";
    const current = groupedRows.get(key);
    if (current) current.push(row);
    else groupedRows.set(key, [row]);
  });

  const groups: PersonnelReportGroup[] = [];
  groupedRows.forEach((sourceRows, key) => {
    const sortedRows = [...sourceRows].sort((first, second) => jalaliSortValue(first.date_jalali) - jalaliSortValue(second.date_jalali));
    const first = sortedRows[0];
    const totals = createEmptyTotals();
    let workdays = 0;
    let presentDays = 0;
    let absentDays = 0;
    let incompleteDays = 0;

    const reportRows = sortedRows.map((row) => {
      TOTAL_COLUMNS.forEach((column) => {
        totals[column.field] += durationToMinutes(row[column.field]);
      });
      if (row.is_workday) workdays += 1;
      if (row.status === "present") presentDays += 1;
      if (row.status === "absent") absentDays += 1;
      if (row.status === "absence") incompleteDays += 1;
      return createReportDailyRow(row, options, config.displayMode);
    });

    groups.push({
      nationalCode: first.person || key,
      fullName: first.full_name || "بدون نام",
      sections: uniqueDisplayValues(sortedRows, "section_name"),
      shifts: uniqueDisplayValues(sortedRows, "shift_name"),
      rows: reportRows,
      sourceRows: sortedRows,
      summary: { totalDays: sortedRows.length, workdays, presentDays, absentDays, incompleteDays, totals },
    });
  });

  groups.sort((first, second) => first.fullName.localeCompare(second.fullName, "fa", { sensitivity: "base" }));

  return {
    metadata: {
      ...metadata,
      periodLabel: normalizeDatesInText(metadata.periodLabel),
      generatedAtJalali: normalizeJalaliDate(metadata.generatedAtJalali),
      fileBaseName: sanitizeFileName(metadata.fileBaseName),
      activeFiltersLabel: normalizeDatesInText(metadata.activeFiltersLabel),
    },
    config,
    totalRows: rows.length,
    groups,
  };
};

const describeSections = (sections: readonly TimesheetReportSection[]): string => sections.map((section) => SECTION_TITLES[section]).join("، ");
const summarizeScopeValues = (values: readonly string[], emptyLabel: string): string => {
  if (!values.length) return emptyLabel;
  if (values.length <= 2) return values.join("، ");
  return `${values.slice(0, 2).join("، ")} و ${toPersianDigits(values.length - 2)} مورد دیگر`;
};
const describeEmployeeScope = (config: TimesheetReportConfig): string => {
  if (config.employeeScopeMode === "all") return `همه کارکنان (${toPersianDigits(config.employeeIds.length)} نفر)`;
  if (config.employeeScopeMode === "sections") return `واحدها: ${summarizeScopeValues(config.employeeSections, "—")} | ${toPersianDigits(config.employeeIds.length)} نفر`;
  if (config.employeeScopeMode === "shifts") return `شیفت‌ها: ${summarizeScopeValues(config.employeeShifts, "—")} | ${toPersianDigits(config.employeeIds.length)} نفر`;
  return `واحدها: ${summarizeScopeValues(config.employeeSections, "—")} | شیفت‌ها: ${summarizeScopeValues(config.employeeShifts, "—")} | ${toPersianDigits(config.employeeIds.length)} نفر`;
};
const describeReportConfig = (config: TimesheetReportConfig): string => {
  const pdfSettings =
    config.kind === "pdf"
      ? ` | کیفیت PDF: ${PDF_QUALITY_TITLES[config.pdfQuality]} | چیدمان PDF: ${PDF_LAYOUT_TITLES[config.pdfLayoutDensity]}`
      : "";
  return `نوع گزارش: ${DISPLAY_MODE_TITLES[config.displayMode]} | محدوده کارکنان: ${describeEmployeeScope(config)} | بخش‌ها: ${describeSections(config.sections)} | روزهای غیرکاری: ${config.includeNonWorkdays ? "نمایش" : "حذف"}${pdfSettings}`;
};

const yieldToBrowser = async (): Promise<void> => {
  await new Promise<void>((resolve) => globalThis.setTimeout(resolve, 0));
};

const emitProgress = (
  onProgress: ReportProgressCallback | undefined,
  percent: number,
  stage: ReportGenerationStage,
  message: string,
) => {
  onProgress?.({ percent: Math.max(0, Math.min(100, Math.round(percent))), stage, message });
};

const textCell = (value: unknown, direction: 1 | 2 = 2): ExcelCell => ({ value: sanitizeExcelText(value), direction });
const numberDurationCell = (minutes: number): ExcelCell => ({ value: minutes / 1440, numericDuration: true, direction: 1 });

const createExcelDataCell = (
  sourceRow: TimesheetReportSourceRow,
  displayRow: ReportDailyRow,
  column: TimesheetReportColumnDefinition,
  mode: ReportDisplayMode,
): ExcelCell => {
  const displayValue = displayRow[column.field];
  if (column.valueType === "date") return textCell(toExcelDateDisplay(displayValue), 1);
  if (column.valueType === "middle") return textCell(toPersianDigits(sanitizeExcelText(displayValue)), 2);
  if (column.valueType === "clock") return textCell(displayValue, 1);
  if (column.valueType === "duration" && mode === "statistical") {
    const rawValue = sourceRow[column.field];
    if (!hasDurationValue(typeof rawValue === "string" ? rawValue : null)) return textCell("—", 1);
    const minutes = durationToMinutes(typeof rawValue === "string" ? rawValue : null);
    return minutes >= 0 ? numberDurationCell(minutes) : textCell(formatStatisticalDurationMinutes(minutes), 1);
  }
  return textCell(displayValue, 2);
};

type ExcelColumnSegment = { start: number; end: number };

const createExcelColumnSegments = (columnCount: number, segmentCount: number): ExcelColumnSegment[] => {
  const safeSegmentCount = Math.max(1, Math.min(segmentCount, columnCount));
  const baseSize = Math.floor(columnCount / safeSegmentCount);
  const remainder = columnCount % safeSegmentCount;
  const segments: ExcelColumnSegment[] = [];
  let start = 0;
  for (let index = 0; index < safeSegmentCount; index += 1) {
    const size = baseSize + (index < remainder ? 1 : 0);
    segments.push({ start, end: start + size - 1 });
    start += size;
  }
  return segments;
};

const addSegmentMerges = (merges: ExcelMergeRange[], row: number, segments: readonly ExcelColumnSegment[]) => {
  segments.forEach((segment) => {
    if (segment.end > segment.start) merges.push({ startRow: row, startColumn: segment.start, endRow: row, endColumn: segment.end });
  });
};

const getSummaryItems = (group: PersonnelReportGroup, mode: ReportDisplayMode): string[] => [
  `روزهای گزارش: ${toPersianDigits(group.summary.totalDays)}`,
  `روزهای کاری: ${toPersianDigits(group.summary.workdays)}`,
  `روزهای حضور: ${toPersianDigits(group.summary.presentDays)}`,
  `روزهای غیبت: ${toPersianDigits(group.summary.absentDays)}`,
  `تردد ناقص: ${toPersianDigits(group.summary.incompleteDays)}`,
  ...TOTAL_COLUMNS.map((column) => `${column.headerName}: ${formatReportDurationMinutesForMode(group.summary.totals[column.field], mode)}`),
];

const buildExcelRows = async (report: TimesheetReportModel, onProgress?: ReportProgressCallback): Promise<ExcelSheetDefinition> => {
  const dailyColumns = getSelectedDailyColumns(report.config);
  const columnCount = Math.max(dailyColumns.length, 8);
  const lastColumn = columnCount - 1;
  const columnWidths = Array.from({ length: columnCount }, (_, index) => {
    const column = dailyColumns[index];
    if (!column) return 18;
    return report.config.displayMode === "statistical" ? column.statisticalExcelWidth ?? Math.min(column.excelWidth, 16) : column.excelWidth;
  });
  const rows: ExcelRowDefinition[] = [];
  const merges: ExcelMergeRange[] = [];
  const metadataSegments = createExcelColumnSegments(columnCount, 3);
  const personnelSegments = createExcelColumnSegments(columnCount, 4);
  const summarySegments = createExcelColumnSegments(columnCount, Math.min(3, columnCount));
  const totalUnits = Math.max(1, (dailyColumns.length ? report.totalRows : 0) + report.groups.length);
  let completedUnits = 0;
  let lastProgress = -1;
  const updateProgress = (message: string) => {
    const percent = 20 + Math.round((completedUnits / totalUnits) * 50);
    if (percent === lastProgress) return;
    lastProgress = percent;
    emitProgress(onProgress, percent, "rendering", message);
  };

  const pushRow = (values: ExcelCell[], kind: ExcelRowKind, dataIndex?: number) => {
    rows.push({
      values: Array.from({ length: columnCount }, (_, index) => values[index] ?? textCell("")),
      kind,
      dataIndex,
    });
  };

  const pushSegmentedRow = (values: readonly string[], kind: ExcelRowKind, segments = metadataSegments) => {
    const target = Array.from({ length: columnCount }, () => textCell(""));
    segments.forEach((segment, index) => {
      target[segment.start] = textCell(values[index] ?? "");
    });
    const rowIndex = rows.length;
    pushRow(target, kind);
    addSegmentMerges(merges, rowIndex, segments);
  };

  pushRow([textCell("گزارش کارکرد روزانه پرسنل")], "title");
  merges.push({ startRow: 0, startColumn: 0, endRow: 0, endColumn: lastColumn });

  pushSegmentedRow(
    [
      `بازه گزارش: ${toExcelMetadataDisplay(report.metadata.periodLabel)}`,
      `تعداد پرسنل: ${toPersianDigits(report.groups.length)}`,
      `روزهای غیرکاری: ${report.metadata.includeNonWorkdays ? "نمایش داده شده" : "نمایش داده نشده"}`,
    ],
    "metadata",
  );
  pushSegmentedRow(
    [
      `تاریخ تولید: ${toExcelDateDisplay(report.metadata.generatedAtJalali)}`,
      `تعداد رکوردها: ${toPersianDigits(report.totalRows)}`,
      `افراد غایب: ${report.metadata.includeAbsent ? "نمایش داده شده" : "نمایش داده نشده"}`,
    ],
    "metadata",
  );

  const configRow = rows.length;
  pushRow([textCell(toExcelMetadataDisplay(describeReportConfig(report.config)))], "filters");
  merges.push({ startRow: configRow, startColumn: 0, endRow: configRow, endColumn: lastColumn });
  const filterRow = rows.length;
  pushRow([textCell(toExcelMetadataDisplay(report.metadata.activeFiltersLabel))], "filters");
  merges.push({ startRow: filterRow, startColumn: 0, endRow: filterRow, endColumn: lastColumn });
  pushRow([], "spacer");

  for (let groupIndex = 0; groupIndex < report.groups.length; groupIndex += 1) {
    const group = report.groups[groupIndex];
    const nationalCode = toPersianDigits(sanitizeExcelText(group.nationalCode));
    const personnelValues = [
      `${TIMESHEET_REPORT_COLUMN_LABELS.full_name}: ${group.fullName}`,
      `${TIMESHEET_REPORT_COLUMN_LABELS.person}: ${nationalCode}`,
      `${TIMESHEET_REPORT_COLUMN_LABELS.section_name}: ${group.sections.join("، ")}`,
      `${TIMESHEET_REPORT_COLUMN_LABELS.shift_name}: ${group.shifts.join("، ")}`,
    ];
    const personnelRow = rows.length;
    const personnelCells = Array.from({ length: columnCount }, () => textCell(""));
    personnelSegments.forEach((segment, index) => {
      personnelCells[segment.start] = textCell(personnelValues[index] ?? "");
    });
    pushRow(personnelCells, "person");
    addSegmentMerges(merges, personnelRow, personnelSegments);

    if (dailyColumns.length) {
      pushRow(dailyColumns.map((column) => textCell(column.headerName)), "header");
      for (let dataIndex = 0; dataIndex < group.rows.length; dataIndex += 1) {
        pushRow(
          dailyColumns.map((column) => createExcelDataCell(group.sourceRows[dataIndex], group.rows[dataIndex], column, report.config.displayMode)),
          "data",
          dataIndex,
        );
        completedUnits += 1;
        if (dataIndex === group.rows.length - 1 || dataIndex % 200 === 0) {
          updateProgress(`در حال ساخت ردیف‌های Excel برای ${group.fullName}...`);
        }
        if (dataIndex > 0 && dataIndex % 300 === 0) await yieldToBrowser();
      }
    }

    if (report.config.sections.includes("summary")) {
      const summaryTitleRow = rows.length;
      pushRow([textCell(`جمع‌بندی پرسنل: ${group.fullName} ـ ${TIMESHEET_REPORT_COLUMN_LABELS.person}: ${nationalCode}`)], "summaryTitle");
      merges.push({ startRow: summaryTitleRow, startColumn: 0, endRow: summaryTitleRow, endColumn: lastColumn });

      const items = getSummaryItems(group, report.config.displayMode);
      for (let index = 0; index < items.length; index += summarySegments.length) {
        pushSegmentedRow(items.slice(index, index + summarySegments.length), "summary", summarySegments);
      }
    }

    completedUnits += 1;
    updateProgress(`در حال تکمیل گزارش Excel برای ${group.fullName}...`);
    pushRow([], "spacer");
    if (groupIndex > 0 && groupIndex % 20 === 0) await yieldToBrowser();
  }

  return { rows, merges, columnWidths, freezeRow: 6 };
};

const xmlEscape = (value: string): string => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

const getExcelStyleId = (row: ExcelRowDefinition, cell: ExcelCell): number => {
  switch (row.kind) {
    case "title":
      return 1;
    case "metadata":
    case "filters":
      return 2;
    case "person":
      return 3;
    case "header":
      return 4;
    case "data": {
      const alternate = (row.dataIndex ?? 0) % 2 === 1;
      if (cell.numericDuration) return alternate ? 14 : 13;
      if (cell.direction === 1) return alternate ? 8 : 7;
      return alternate ? 6 : 5;
    }
    case "summaryTitle":
      return 9;
    case "summary":
      return 10;
    case "spacer":
    default:
      return 12;
  }
};

const getExcelRowHeight = (kind: ExcelRowKind): number => {
  switch (kind) {
    case "title":
      return 32;
    case "filters":
      return 30;
    case "person":
      return 30;
    case "header":
      return 38;
    case "summaryTitle":
      return 29;
    case "data":
      return 42;
    case "spacer":
      return 10;
    default:
      return 25;
  }
};

const buildStylesXml = (): string => {
  const fontXml = (size: number, bold: boolean, color: string) => `<font><name val="${EXCEL_FONT_NAME}"/><sz val="${size}"/>${bold ? "<b/>" : ""}<color rgb="FF${color}"/><family val="2"/><charset val="178"/></font>`;
  const fillXml = (color: string) => `<fill><patternFill patternType="solid"><fgColor rgb="FF${color}"/><bgColor indexed="64"/></patternFill></fill>`;
  const xfXml = (fontId: number, fillId: number, borderId: number, readingOrder: 1 | 2, numFmtId = 0) =>
    `<xf numFmtId="${numFmtId}" fontId="${fontId}" fillId="${fillId}" borderId="${borderId}" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"${numFmtId ? ' applyNumberFormat="1"' : ""}><alignment horizontal="center" vertical="center" wrapText="1" readingOrder="${readingOrder}"/></xf>`;

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="1"><numFmt numFmtId="164" formatCode="[h]:mm"/></numFmts>
  <fonts count="8">
    ${fontXml(10, false, "1E293B")}
    ${fontXml(16, true, "FFFFFF")}
    ${fontXml(10, true, "334155")}
    ${fontXml(11, true, "1E293B")}
    ${fontXml(10, true, "FFFFFF")}
    ${fontXml(9.5, false, "1E293B")}
    ${fontXml(11, true, "365314")}
    ${fontXml(9.5, true, "365314")}
  </fonts>
  <fills count="6">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    ${fillXml(PRIMARY_COLOR)}
    ${fillXml(LIGHT_FILL)}
    ${fillXml(ACCENT_FILL)}
    ${fillXml(SUMMARY_FILL)}
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border><left style="thin"><color rgb="FF${BORDER_COLOR}"/></left><right style="thin"><color rgb="FF${BORDER_COLOR}"/></right><top style="thin"><color rgb="FF${BORDER_COLOR}"/></top><bottom style="thin"><color rgb="FF${BORDER_COLOR}"/></bottom><diagonal/></border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="15">
    ${xfXml(0, 0, 0, 2)}
    ${xfXml(1, 2, 1, 2)}
    ${xfXml(2, 3, 1, 2)}
    ${xfXml(3, 4, 1, 2)}
    ${xfXml(4, 2, 1, 2)}
    ${xfXml(5, 0, 1, 2)}
    ${xfXml(5, 3, 1, 2)}
    ${xfXml(5, 0, 1, 1)}
    ${xfXml(5, 3, 1, 1)}
    ${xfXml(6, 5, 1, 2)}
    ${xfXml(7, 5, 1, 2)}
    ${xfXml(0, 0, 0, 2)}
    ${xfXml(0, 0, 0, 2)}
    ${xfXml(5, 0, 1, 1, 164)}
    ${xfXml(5, 3, 1, 1, 164)}
  </cellXfs>
  <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
  <dxfs count="0"/>
  <tableStyles count="0" defaultTableStyle="TableStyleMedium2" defaultPivotStyle="PivotStyleLight16"/>
</styleSheet>`;
};

const buildWorksheetXml = (sheet: ExcelSheetDefinition, encodeColumn: (column: number) => string): string => {
  const lastColumnIndex = sheet.columnWidths.length - 1;
  const lastColumn = encodeColumn(lastColumnIndex);
  const rowXml = sheet.rows
    .map((row, rowIndex) => {
      const cells = Array.from({ length: sheet.columnWidths.length }, (_, columnIndex) => {
        const reference = `${encodeColumn(columnIndex)}${rowIndex + 1}`;
        const cell = row.values[columnIndex] ?? textCell("");
        const styleId = getExcelStyleId(row, cell);
        if (typeof cell.value === "number" && Number.isFinite(cell.value)) {
          return `<c r="${reference}" s="${styleId}" t="n"><v>${cell.value}</v></c>`;
        }
        const value = xmlEscape(sanitizeExcelText(cell.value));
        return `<c r="${reference}" s="${styleId}" t="inlineStr"><is><t xml:space="preserve">${value}</t></is></c>`;
      }).join("");
      return `<row r="${rowIndex + 1}" ht="${getExcelRowHeight(row.kind)}" customHeight="1">${cells}</row>`;
    })
    .join("");
  const columnXml = sheet.columnWidths.map((width, index) => `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`).join("");
  const mergeXml = sheet.merges.map((merge) => `<mergeCell ref="${encodeColumn(merge.startColumn)}${merge.startRow + 1}:${encodeColumn(merge.endColumn)}${merge.endRow + 1}"/>`).join("");
  const freezeRow = Math.min(sheet.freezeRow, Math.max(1, sheet.rows.length));

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>
  <dimension ref="A1:${lastColumn}${sheet.rows.length}"/>
  <sheetViews><sheetView workbookViewId="0" rightToLeft="1" showGridLines="0"><pane ySplit="${freezeRow}" topLeftCell="A${freezeRow + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
  <sheetFormatPr defaultRowHeight="22"/>
  <cols>${columnXml}</cols>
  <sheetData>${rowXml}</sheetData>
  <mergeCells count="${sheet.merges.length}">${mergeXml}</mergeCells>
  <printOptions horizontalCentered="1" gridLines="0"/>
  <pageMargins left="0.25" right="0.25" top="0.45" bottom="0.45" header="0.2" footer="0.2"/>
  <pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/>
</worksheet>`;
};

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let index = 0; index < 256; index += 1) {
    let current = index;
    for (let bit = 0; bit < 8; bit += 1) current = (current & 1) !== 0 ? 0xedb88320 ^ (current >>> 1) : current >>> 1;
    table[index] = current >>> 0;
  }
  return table;
})();

const crc32 = (data: Uint8Array): number => {
  let value = 0xffffffff;
  for (let index = 0; index < data.length; index += 1) value = CRC32_TABLE[(value ^ data[index]) & 0xff] ^ (value >>> 8);
  return (value ^ 0xffffffff) >>> 0;
};

const writeUint16 = (view: DataView, offset: number, value: number) => view.setUint16(offset, value, true);
const writeUint32 = (view: DataView, offset: number, value: number) => view.setUint32(offset, value >>> 0, true);

const concatBytes = (parts: readonly Uint8Array[]): Uint8Array => {
  const totalLength = parts.reduce((sum, part) => sum + part.length, 0);
  const result = new Uint8Array(totalLength);
  let offset = 0;
  parts.forEach((part) => {
    result.set(part, offset);
    offset += part.length;
  });
  return result;
};

const buildStoredZip = (files: readonly { name: string; data: Uint8Array }[]): Uint8Array => {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let localOffset = 0;

  files.forEach((file) => {
    const nameBytes = encoder.encode(file.name);
    const checksum = crc32(file.data);
    const localHeader = new Uint8Array(30);
    const localView = new DataView(localHeader.buffer);
    writeUint32(localView, 0, 0x04034b50);
    writeUint16(localView, 4, 20);
    writeUint16(localView, 6, 0x0800);
    writeUint16(localView, 8, 0);
    writeUint32(localView, 14, checksum);
    writeUint32(localView, 18, file.data.length);
    writeUint32(localView, 22, file.data.length);
    writeUint16(localView, 26, nameBytes.length);
    localParts.push(localHeader, nameBytes, file.data);

    const centralHeader = new Uint8Array(46);
    const centralView = new DataView(centralHeader.buffer);
    writeUint32(centralView, 0, 0x02014b50);
    writeUint16(centralView, 4, 20);
    writeUint16(centralView, 6, 20);
    writeUint16(centralView, 8, 0x0800);
    writeUint32(centralView, 16, checksum);
    writeUint32(centralView, 20, file.data.length);
    writeUint32(centralView, 24, file.data.length);
    writeUint16(centralView, 28, nameBytes.length);
    writeUint32(centralView, 42, localOffset);
    centralParts.push(centralHeader, nameBytes);
    localOffset += localHeader.length + nameBytes.length + file.data.length;
  });

  const localData = concatBytes(localParts);
  const centralData = concatBytes(centralParts);
  const endRecord = new Uint8Array(22);
  const endView = new DataView(endRecord.buffer);
  writeUint32(endView, 0, 0x06054b50);
  writeUint16(endView, 8, files.length);
  writeUint16(endView, 10, files.length);
  writeUint32(endView, 12, centralData.length);
  writeUint32(endView, 16, localData.length);
  return concatBytes([localData, centralData, endRecord]);
};

const createXlsxPackage = (worksheetXml: string, generatedAt: Date): Uint8Array => {
  const encoder = new TextEncoder();
  const timestamp = generatedAt.toISOString();
  const files = [
    {
      name: "[Content_Types].xml",
      data: encoder.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>`),
    },
    {
      name: "_rels/.rels",
      data: encoder.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>`),
    },
    {
      name: "docProps/app.xml",
      data: encoder.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes"><Application>سامانه حضور و غیاب</Application><DocSecurity>0</DocSecurity><ScaleCrop>false</ScaleCrop><HeadingPairs><vt:vector size="2" baseType="variant"><vt:variant><vt:lpstr>Worksheets</vt:lpstr></vt:variant><vt:variant><vt:i4>1</vt:i4></vt:variant></vt:vector></HeadingPairs><TitlesOfParts><vt:vector size="1" baseType="lpstr"><vt:lpstr>گزارش کارکرد روزانه</vt:lpstr></vt:vector></TitlesOfParts><Company></Company><LinksUpToDate>false</LinksUpToDate><SharedDoc>false</SharedDoc><HyperlinksChanged>false</HyperlinksChanged><AppVersion>16.0300</AppVersion></Properties>`),
    },
    {
      name: "docProps/core.xml",
      data: encoder.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>گزارش کارکرد روزانه پرسنل</dc:title><dc:subject>گزارش حضور و غیاب</dc:subject><dc:creator>سامانه حضور و غیاب</dc:creator><cp:lastModifiedBy>سامانه حضور و غیاب</cp:lastModifiedBy><dcterms:created xsi:type="dcterms:W3CDTF">${timestamp}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${timestamp}</dcterms:modified></cp:coreProperties>`),
    },
    {
      name: "xl/workbook.xml",
      data: encoder.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView activeTab="0"/></bookViews><sheets><sheet name="گزارش کارکرد روزانه" sheetId="1" r:id="rId1"/></sheets><calcPr calcId="191029"/></workbook>`),
    },
    {
      name: "xl/_rels/workbook.xml.rels",
      data: encoder.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`),
    },
    { name: "xl/styles.xml", data: encoder.encode(buildStylesXml()) },
    { name: "xl/worksheets/sheet1.xml", data: encoder.encode(worksheetXml) },
  ];
  return buildStoredZip(files);
};

export async function buildTimesheetExcelWorkbook(
  sourceRows: readonly TimesheetReportSourceRow[],
  metadata: TimesheetReportMetadata,
  options: TimesheetReportBuildOptions,
  config: TimesheetReportConfig,
  onProgress?: ReportProgressCallback,
): Promise<ArrayBuffer> {
  if (!sourceRows.length) throw new Error("داده‌ای برای خروجی اکسل وجود ندارد.");
  emitProgress(onProgress, 4, "preparing", "در حال آماده‌سازی اطلاعات گزارش Excel...");
  await yieldToBrowser();
  const report = buildReportModel(sourceRows, metadata, options, { ...config, kind: "excel" });
  emitProgress(onProgress, 15, "processing", "اطلاعات پرسنل آماده شد؛ در حال ساخت جدول Excel...");
  await yieldToBrowser();
  const xlsxModule = (await import("xlsx")) as typeof import("xlsx") & { default?: typeof import("xlsx") };
  const XLSX = xlsxModule.default ?? xlsxModule;
  const sheet = await buildExcelRows(report, onProgress);
  emitProgress(onProgress, 78, "rendering", "در حال تبدیل جدول به ساختار فایل Excel...");
  await yieldToBrowser();
  const worksheetXml = buildWorksheetXml(sheet, XLSX.utils.encode_col);
  emitProgress(onProgress, 88, "finalizing", "در حال بسته‌بندی فایل Excel...");
  await yieldToBrowser();
  const packageBytes = createXlsxPackage(worksheetXml, new Date());
  const buffer = new ArrayBuffer(packageBytes.byteLength);
  new Uint8Array(buffer).set(packageBytes);
  emitProgress(onProgress, 96, "finalizing", "فایل Excel آماده دانلود است...");
  return buffer;
}

export async function exportTimesheetExcel(
  sourceRows: readonly TimesheetReportSourceRow[],
  metadata: TimesheetReportMetadata,
  options: TimesheetReportBuildOptions,
  config: TimesheetReportConfig,
  onProgress?: ReportProgressCallback,
): Promise<void> {
  const workbookData = await buildTimesheetExcelWorkbook(sourceRows, metadata, options, config, onProgress);
  downloadBlob(new Blob([workbookData], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), `${sanitizeFileName(metadata.fileBaseName)}.xlsx`);
  emitProgress(onProgress, 100, "done", "گزارش Excel ساخته و دانلود شد.");
}


const escapePrintHtml = (value: unknown): string =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const buildPrintReportHtml = (report: TimesheetReportModel): string => {
  const selectedDailySections = getDailySections(report.config);
  const hasSummary = report.config.sections.includes("summary");
  const metadataRows = [
    ["دوره گزارش", report.metadata.periodLabel],
    ["تاریخ تولید", report.metadata.generatedAtJalali],
    ["تعداد کارکنان", `${toPersianDigits(report.groups.length)} نفر`],
    ["تعداد رکوردها", `${toPersianDigits(report.totalRows)} رکورد`],
  ];

  const renderPersonnel = (group: PersonnelReportGroup): string => {
    const personnelInfo = `
      <div class="person-card">
        <div><span>نام و نام خانوادگی</span><strong>${escapePrintHtml(group.fullName)}</strong></div>
        <div><span>شناسه پرسنلی</span><strong>${escapePrintHtml(group.nationalCode)}</strong></div>
        <div><span>واحد</span><strong>${escapePrintHtml(group.sections.join("، "))}</strong></div>
        <div><span>شیفت</span><strong>${escapePrintHtml(group.shifts.join("، "))}</strong></div>
      </div>`;

    const sectionTables = selectedDailySections
      .map((section) => {
        const columns = TIMESHEET_REPORT_COLUMNS.filter((column) => column.sections.includes(section));
        if (!columns.length) return "";
        const header = columns.map((column) => `<th>${escapePrintHtml(column.headerName)}</th>`).join("");
        const body = group.rows
          .map(
            (row) =>
              `<tr>${columns
                .map((column) => {
                  const direction = column.valueType === "duration" && report.config.displayMode === "statistical" ? "ltr" : column.direction === "ltr" ? "ltr" : "rtl";
                  return `<td dir="${direction}">${escapePrintHtml(row[column.field])}</td>`;
                })
                .join("")}</tr>`,
          )
          .join("");
        return `
          <section class="report-section">
            <h3>${escapePrintHtml(PDF_SECTION_TITLES[section])}</h3>
            <table>
              <thead><tr>${header}</tr></thead>
              <tbody>${body}</tbody>
            </table>
          </section>`;
      })
      .join("");

    const summary = hasSummary
      ? `<section class="summary-block"><h3>جمع‌بندی</h3><div class="summary-grid">${getSummaryItems(group, report.config.displayMode)
          .map((item) => `<div>${escapePrintHtml(item)}</div>`)
          .join("")}</div></section>`
      : "";

    return `<article class="person-report">${personnelInfo}${sectionTables}${summary}</article>`;
  };

  return `<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8" />
<title>${escapePrintHtml(report.metadata.fileBaseName)}</title>
<style>
  @page { size: A4 landscape; margin: 10mm; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: #fff; color: #111827; font-family: Tahoma, Arial, sans-serif; }
  body { direction: rtl; font-size: 10px; line-height: 1.6; }
  .report-header { margin-bottom: 10mm; border: 1px solid #cbd5e1; border-radius: 10px; padding: 12px 14px; }
  .report-header h1 { margin: 0 0 6px; font-size: 18px; }
  .report-header p { margin: 2px 0; color: #475569; }
  .meta-grid, .person-card, .summary-grid { display: grid; gap: 6px; }
  .meta-grid { grid-template-columns: repeat(4, 1fr); margin-top: 10px; }
  .meta-grid > div, .person-card > div, .summary-grid > div { border: 1px solid #e2e8f0; border-radius: 6px; padding: 6px 8px; background: #f8fafc; }
  .meta-grid span, .person-card span { display: block; color: #64748b; font-size: 9px; }
  .person-report { break-before: page; }
  .person-report:first-of-type { break-before: auto; }
  .person-card { grid-template-columns: repeat(4, 1fr); margin-bottom: 8mm; break-inside: avoid; }
  .report-section { margin: 0 0 8mm; }
  .report-section h3, .summary-block h3 { margin: 0 0 5px; font-size: 12px; }
  table { width: 100%; border-collapse: collapse; table-layout: fixed; }
  thead { display: table-header-group; }
  th, td { border: 1px solid #cbd5e1; padding: 4px 5px; vertical-align: middle; word-break: break-word; }
  th { background: #e2e8f0; font-weight: 700; }
  tbody tr:nth-child(even) td { background: #f8fafc; }
  .summary-block { break-inside: avoid; margin-top: 6mm; }
  .summary-grid { grid-template-columns: repeat(3, 1fr); }
  .footer-note { margin-top: 8mm; color: #64748b; font-size: 9px; }
  @media print {
    .person-report { break-before: page; }
    .person-report:first-of-type { break-before: auto; }
  }
</style>
</head>
<body>
  <header class="report-header">
    <h1>گزارش تایم‌شیت روزانه</h1>
    <p>${escapePrintHtml(describeReportConfig(report.config))}</p>
    <p>${escapePrintHtml(report.metadata.activeFiltersLabel)}</p>
    <div class="meta-grid">${metadataRows.map(([label, value]) => `<div><span>${escapePrintHtml(label)}</span><strong>${escapePrintHtml(value)}</strong></div>`).join("")}</div>
  </header>
  ${report.groups.map(renderPersonnel).join("")}
  <div class="footer-note">این نسخه برای چاپ مستقیم تولید شده است. انتخاب چاپگر، صفحات، تعداد نسخه و تنظیمات نهایی در پنجره چاپ مرورگر انجام می‌شود.</div>
</body>
</html>`;
};

export async function printTimesheetReport(
  sourceRows: readonly TimesheetReportSourceRow[],
  metadata: TimesheetReportMetadata,
  options: TimesheetReportBuildOptions,
  config: TimesheetReportConfig,
  onProgress?: ReportProgressCallback,
): Promise<void> {
  if (!sourceRows.length) throw new Error("داده‌ای برای چاپ وجود ندارد.");
  if (typeof window === "undefined" || typeof document === "undefined") throw new Error("چاپ مستقیم فقط در مرورگر قابل استفاده است.");

  emitProgress(onProgress, 5, "preparing", "در حال آماده‌سازی نسخه چاپی...");
  await yieldToBrowser();
  const report = buildReportModel(sourceRows, metadata, options, { ...config, kind: "print" });
  emitProgress(onProgress, 35, "processing", "در حال آماده‌سازی جداول و جمع‌بندی برای چاپ...");
  await yieldToBrowser();
  const html = buildPrintReportHtml(report);
  emitProgress(onProgress, 72, "rendering", "در حال ساخت پیش‌نمایش چاپ...");

  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.position = "fixed";
  iframe.style.width = "1px";
  iframe.style.height = "1px";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.opacity = "0";
  iframe.style.pointerEvents = "none";
  document.body.appendChild(iframe);

  try {
    const printDocument = iframe.contentDocument;
    const printWindow = iframe.contentWindow;
    if (!printDocument || !printWindow) throw new Error("مرورگر امکان ساخت پیش‌نمایش چاپ را ندارد.");
    printDocument.open();
    printDocument.write(html);
    printDocument.close();
    await new Promise<void>((resolve) => window.setTimeout(resolve, 80));
    emitProgress(onProgress, 92, "finalizing", "پیش‌نمایش آماده است؛ پنجره چاپ در حال باز شدن است...");
    printWindow.focus();
    printWindow.print();
    emitProgress(onProgress, 100, "done", "پنجره چاپ باز شد.");
  } finally {
    window.setTimeout(() => iframe.remove(), 250);
  }
}

type PdfQualityProfile = {
  rasterScale: number;
  jpegQuality: number;
};

const PDF_QUALITY_PROFILES: Readonly<Record<PdfQuality, PdfQualityProfile>> = {
  compact: { rasterScale: 0.78, jpegQuality: 0.72 },
  balanced: { rasterScale: 1, jpegQuality: 0.84 },
  high: { rasterScale: 1.25, jpegQuality: 0.94 },
};

type CanvasPage = {
  canvas: HTMLCanvasElement;
  context: CanvasRenderingContext2D;
  y: number;
  pageNumber: number;
};

type TableColumn<T> = {
  title: string;
  width: number;
  getValue: (row: T) => string;
  align?: CanvasTextAlign;
  direction?: CanvasDirection;
};

const PAGE_WIDTH = 1684;
const PAGE_HEIGHT = 1191;
const PAGE_MARGIN = 58;
const CONTENT_WIDTH = PAGE_WIDTH - PAGE_MARGIN * 2;
const FOOTER_HEIGHT = 42;
const FONT_FAMILY = 'Vazir, "Vazirmatn", Tahoma, Arial, sans-serif';

const wrapText = (context: CanvasRenderingContext2D, text: string, maxWidth: number): string[] => {
  const normalized = text.trim() || "—";
  const words = normalized.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  words.forEach((word) => {
    const candidate = current ? `${current} ${word}` : word;
    if (context.measureText(candidate).width <= maxWidth || !current) current = candidate;
    else {
      lines.push(current);
      current = word;
    }
  });
  if (current) lines.push(current);
  return lines.length ? lines : ["—"];
};

const drawRoundedRect = (context: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number, fill: string, stroke: string) => {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
  context.fillStyle = fill;
  context.fill();
  context.strokeStyle = stroke;
  context.lineWidth = 1;
  context.stroke();
};

const createCanvasPage = (pageNumber: number, quality: PdfQuality): CanvasPage => {
  const profile = PDF_QUALITY_PROFILES[quality];
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(PAGE_WIDTH * profile.rasterScale));
  canvas.height = Math.max(1, Math.round(PAGE_HEIGHT * profile.rasterScale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("مرورگر امکان ساخت صفحه PDF را ندارد.");
  context.scale(profile.rasterScale, profile.rasterScale);
  context.fillStyle = "#FFFFFF";
  context.fillRect(0, 0, PAGE_WIDTH, PAGE_HEIGHT);
  context.direction = "rtl";
  context.textBaseline = "middle";
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = quality === "compact" ? "medium" : "high";
  return { canvas, context, y: PAGE_MARGIN, pageNumber };
};

const drawPageFooter = (page: CanvasPage, generatedAt: string) => {
  const { context } = page;
  const y = PAGE_HEIGHT - 24;
  context.strokeStyle = "#CBD5E1";
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(PAGE_MARGIN, PAGE_HEIGHT - FOOTER_HEIGHT);
  context.lineTo(PAGE_WIDTH - PAGE_MARGIN, PAGE_HEIGHT - FOOTER_HEIGHT);
  context.stroke();
  context.font = `18px ${FONT_FAMILY}`;
  context.fillStyle = "#64748B";
  context.textAlign = "right";
  context.fillText(`تاریخ تولید: ${isolateLtr(normalizeJalaliDate(generatedAt))}`, PAGE_WIDTH - PAGE_MARGIN, y);
};

type PdfJpegPage = { bytes: Uint8Array; width: number; height: number };
const encodePdfText = (value: string): Uint8Array => new TextEncoder().encode(value);

const canvasToJpegPage = async (canvas: HTMLCanvasElement, quality: PdfQuality): Promise<PdfJpegPage> => {
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (value) => (value ? resolve(value) : reject(new Error("مرورگر امکان تبدیل صفحه گزارش به تصویر PDF را ندارد."))),
      "image/jpeg",
      PDF_QUALITY_PROFILES[quality].jpegQuality,
    );
  });
  return { bytes: new Uint8Array(await blob.arrayBuffer()), width: canvas.width, height: canvas.height };
};

const buildPdfFromJpegPages = (pages: readonly PdfJpegPage[]): Uint8Array => {
  if (!pages.length) throw new Error("هیچ صفحه‌ای برای ساخت PDF ایجاد نشده است.");
  const pageWidthPoints = 841.89;
  const pageHeightPoints = 595.28;
  const objectCount = 3 + pages.length * 3;
  const chunks: Uint8Array[] = [];
  const offsets = new Array<number>(objectCount + 1).fill(0);
  let byteLength = 0;

  const append = (value: string | Uint8Array) => {
    const bytes = typeof value === "string" ? encodePdfText(value) : value;
    chunks.push(bytes);
    byteLength += bytes.length;
  };
  const appendObject = (objectNumber: number, body: string) => {
    offsets[objectNumber] = byteLength;
    append(`${objectNumber} 0 obj\n${body}\nendobj\n`);
  };
  const appendStreamObject = (objectNumber: number, dictionary: string, stream: Uint8Array) => {
    offsets[objectNumber] = byteLength;
    append(`${objectNumber} 0 obj\n<< ${dictionary} /Length ${stream.length} >>\nstream\n`);
    append(stream);
    append("\nendstream\nendobj\n");
  };

  append("%PDF-1.4\n%âãÏÓ\n");
  appendObject(1, "<< /Type /Catalog /Pages 2 0 R >>");
  appendObject(3, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  const pageObjectNumbers = pages.map((_, index) => 4 + index * 3);
  appendObject(2, `<< /Type /Pages /Count ${pages.length} /Kids [${pageObjectNumbers.map((number) => `${number} 0 R`).join(" ")}] >>`);

  pages.forEach((page, index) => {
    const pageObjectNumber = 4 + index * 3;
    const contentObjectNumber = pageObjectNumber + 1;
    const imageObjectNumber = pageObjectNumber + 2;
    const imageName = `Im${index + 1}`;
    appendObject(
      pageObjectNumber,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidthPoints} ${pageHeightPoints}] /Resources << /ProcSet [/PDF /Text /ImageC] /Font << /F1 3 0 R >> /XObject << /${imageName} ${imageObjectNumber} 0 R >> >> /Contents ${contentObjectNumber} 0 R >>`,
    );
    const content = encodePdfText(`q\n${pageWidthPoints} 0 0 ${pageHeightPoints} 0 0 cm\n/${imageName} Do\nQ\nBT /F1 9 Tf 30 14 Td (${index + 1} / ${pages.length}) Tj ET`);
    appendStreamObject(contentObjectNumber, "", content);
    appendStreamObject(imageObjectNumber, `/Type /XObject /Subtype /Image /Width ${page.width} /Height ${page.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`, page.bytes);
  });

  const xrefOffset = byteLength;
  append(`xref\n0 ${objectCount + 1}\n`);
  append("0000000000 65535 f \n");
  for (let objectNumber = 1; objectNumber <= objectCount; objectNumber += 1) append(`${String(offsets[objectNumber]).padStart(10, "0")} 00000 n \n`);
  append(`trailer\n<< /Size ${objectCount + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);

  const result = new Uint8Array(byteLength);
  let cursor = 0;
  chunks.forEach((chunk) => {
    result.set(chunk, cursor);
    cursor += chunk.length;
  });
  return result;
};

const drawReportHeader = (page: CanvasPage, report: TimesheetReportModel) => {
  const { context } = page;
  drawRoundedRect(context, PAGE_MARGIN, page.y, CONTENT_WIDTH, 122, 18, "#1E3A5F", "#1E3A5F");
  context.fillStyle = "#FFFFFF";
  context.textAlign = "center";
  context.font = `bold 34px ${FONT_FAMILY}`;
  context.fillText("گزارش کارکرد روزانه پرسنل", PAGE_WIDTH / 2, page.y + 38);
  context.font = `20px ${FONT_FAMILY}`;
  context.fillText(isolateDatesInText(report.metadata.periodLabel), PAGE_WIDTH / 2, page.y + 79);
  context.textAlign = "right";
  context.font = `18px ${FONT_FAMILY}`;
  context.fillText(`تعداد پرسنل: ${toPersianDigits(report.groups.length)}   |   تعداد رکوردها: ${toPersianDigits(report.totalRows)}`, PAGE_WIDTH - PAGE_MARGIN - 24, page.y + 104);
  page.y += 134;

  const infoText = `${describeReportConfig(report.config)} | ${report.metadata.activeFiltersLabel}`;
  context.font = `17px ${FONT_FAMILY}`;
  const lines = wrapText(context, isolateDatesInText(infoText), CONTENT_WIDTH - 36).slice(0, 3);
  const boxHeight = Math.max(58, 22 + lines.length * 21);
  drawRoundedRect(context, PAGE_MARGIN, page.y, CONTENT_WIDTH, boxHeight, 12, "#F8FAFC", "#CBD5E1");
  context.fillStyle = "#334155";
  context.textAlign = "right";
  lines.forEach((line, index) => context.fillText(line, PAGE_WIDTH - PAGE_MARGIN - 18, page.y + 20 + index * 21));
  page.y += boxHeight + 16;
};

const drawContinuationHeader = (page: CanvasPage, title: string) => {
  const { context } = page;
  drawRoundedRect(context, PAGE_MARGIN, page.y, CONTENT_WIDTH, 58, 12, "#E8F0F7", "#B6C7D8");
  context.fillStyle = "#1E3A5F";
  context.textAlign = "right";
  context.font = `bold 22px ${FONT_FAMILY}`;
  context.fillText(title, PAGE_WIDTH - PAGE_MARGIN - 20, page.y + 30);
  page.y += 74;
};

const drawPersonnelCard = (page: CanvasPage, group: PersonnelReportGroup) => {
  const { context } = page;
  const gap = 12;
  const cardWidth = (CONTENT_WIDTH - gap * 3) / 4;
  const items = [
    ["نام و نام خانوادگی", group.fullName],
    ["کد ملی", group.nationalCode],
    ["بخش", group.sections.join("، ")],
    ["شیفت", group.shifts.join("، ")],
  ];

  items.forEach(([label, value], index) => {
    const x = PAGE_WIDTH - PAGE_MARGIN - cardWidth - index * (cardWidth + gap);
    drawRoundedRect(context, x, page.y, cardWidth, 92, 12, "#F8FAFC", "#CBD5E1");
    context.textAlign = "right";
    context.fillStyle = "#64748B";
    context.font = `17px ${FONT_FAMILY}`;
    context.fillText(label, x + cardWidth - 16, page.y + 25);
    context.fillStyle = "#0F172A";
    context.font = `bold 20px ${FONT_FAMILY}`;
    const previousDirection = context.direction;
    if (index === 1) context.direction = "ltr";
    wrapText(context, value, cardWidth - 32)
      .slice(0, 2)
      .forEach((line, lineIndex) => context.fillText(line, x + cardWidth - 16, page.y + 57 + lineIndex * 22));
    context.direction = previousDirection;
  });
  page.y += 110;
};

const tableHeaderHeight = 70;

const drawTableHeader = <T>(page: CanvasPage, columns: readonly TableColumn<T>[], sectionTitle: string) => {
  const { context } = page;
  context.fillStyle = "#1E3A5F";
  context.textAlign = "right";
  context.font = `bold 22px ${FONT_FAMILY}`;
  context.fillText(sectionTitle, PAGE_WIDTH - PAGE_MARGIN, page.y + 18);
  page.y += 36;

  let right = PAGE_WIDTH - PAGE_MARGIN;
  columns.forEach((column) => {
    const left = right - column.width;
    context.fillStyle = "#DDEBF7";
    context.fillRect(left, page.y, column.width, tableHeaderHeight);
    context.strokeStyle = "#9FB3C8";
    context.strokeRect(left, page.y, column.width, tableHeaderHeight);
    context.font = `bold 17px ${FONT_FAMILY}`;
    context.fillStyle = "#1E3A5F";
    context.textAlign = "center";
    const lines = wrapText(context, column.title, column.width - 14).slice(0, 3);
    const totalHeight = lines.length * 19;
    lines.forEach((line, index) => context.fillText(line, left + column.width / 2, page.y + (tableHeaderHeight - totalHeight) / 2 + 10 + index * 19));
    right = left;
  });
  page.y += tableHeaderHeight;
};

const measureTableRowHeight = <T>(context: CanvasRenderingContext2D, row: T, columns: readonly TableColumn<T>[]): number => {
  context.font = `16px ${FONT_FAMILY}`;
  const maxLines = Math.max(...columns.map((column) => wrapText(context, column.getValue(row), column.width - 14).length));
  return Math.max(42, maxLines * 20 + 14);
};

const drawTableRow = <T>(page: CanvasPage, row: T, columns: readonly TableColumn<T>[], rowIndex: number, height: number) => {
  const { context } = page;
  let right = PAGE_WIDTH - PAGE_MARGIN;
  columns.forEach((column) => {
    const left = right - column.width;
    context.fillStyle = rowIndex % 2 === 0 ? "#FFFFFF" : "#F8FAFC";
    context.fillRect(left, page.y, column.width, height);
    context.strokeStyle = "#CBD5E1";
    context.strokeRect(left, page.y, column.width, height);
    context.font = `16px ${FONT_FAMILY}`;
    context.fillStyle = "#1E293B";
    context.textAlign = column.align ?? "center";
    const previousDirection = context.direction;
    context.direction = column.direction ?? "rtl";
    const lines = wrapText(context, column.getValue(row), column.width - 14);
    const totalHeight = lines.length * 20;
    lines.forEach((line, index) => {
      const x = column.align === "right" ? right - 8 : column.align === "left" ? left + 8 : left + column.width / 2;
      context.fillText(line, x, page.y + (height - totalHeight) / 2 + 10 + index * 20);
    });
    context.direction = previousDirection;
    right = left;
  });
  page.y += height;
};

const createPdfTableColumns = (section: DailyReportSection, mode: ReportDisplayMode): readonly TableColumn<ReportDailyRow>[] => {
  const placedColumns = TIMESHEET_REPORT_COLUMNS.flatMap((column) =>
    (column.pdf ?? []).filter((placement) => placement.section === section).map((placement) => ({ column, placement })),
  );
  const totalWeight = placedColumns.reduce((sum, item) => sum + item.placement.weight, 0);
  let usedWidth = 0;
  return placedColumns.map((item, index) => {
    const isLast = index === placedColumns.length - 1;
    const width = isLast ? CONTENT_WIDTH - usedWidth : Math.round((CONTENT_WIDTH * item.placement.weight) / totalWeight);
    usedWidth += width;
    return {
      title: item.column.headerName,
      width,
      getValue: (row: ReportDailyRow) => row[item.column.field],
      align: item.column.align,
      direction: item.column.valueType === "duration" && mode === "statistical" ? "ltr" : item.column.direction,
    };
  });
};

const getSummaryHeight = (group: PersonnelReportGroup, mode: ReportDisplayMode): number => {
  const columns = 3;
  const rowCount = Math.ceil(getSummaryItems(group, mode).length / columns);
  return 82 + rowCount * 30;
};

const drawSummary = (page: CanvasPage, group: PersonnelReportGroup, mode: ReportDisplayMode) => {
  const { context } = page;
  const items = getSummaryItems(group, mode);
  const summaryHeight = getSummaryHeight(group, mode);
  drawRoundedRect(context, PAGE_MARGIN, page.y, CONTENT_WIDTH, summaryHeight, 14, "#F0F7EC", "#A7C68A");
  context.fillStyle = "#365314";
  context.textAlign = "right";
  context.font = `bold 22px ${FONT_FAMILY}`;
  context.fillText(`جمع‌بندی پرسنل: ${group.fullName} ـ ${TIMESHEET_REPORT_COLUMN_LABELS.person}: ${isolateLtr(group.nationalCode)}`, PAGE_WIDTH - PAGE_MARGIN - 18, page.y + 27);

  const columns = 3;
  const itemWidth = CONTENT_WIDTH / columns;
  context.font = `16px ${FONT_FAMILY}`;
  items.forEach((item, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    context.fillText(item, PAGE_WIDTH - PAGE_MARGIN - 18 - column * itemWidth, page.y + 65 + row * 30);
  });
  page.y += summaryHeight + 18;
};

export async function exportTimesheetPdf(
  sourceRows: readonly TimesheetReportSourceRow[],
  metadata: TimesheetReportMetadata,
  options: TimesheetReportBuildOptions,
  config: TimesheetReportConfig,
  onProgress?: ReportProgressCallback,
): Promise<void> {
  if (!sourceRows.length) throw new Error("داده‌ای برای خروجی PDF وجود ندارد.");
  if (typeof window === "undefined" || typeof document === "undefined") throw new Error("خروجی PDF فقط در مرورگر قابل تولید است.");

  emitProgress(onProgress, 4, "preparing", "در حال آماده‌سازی اطلاعات گزارش PDF...");
  await yieldToBrowser();
  const report = buildReportModel(sourceRows, metadata, options, { ...config, kind: "pdf" });
  emitProgress(onProgress, 10, "processing", "اطلاعات پرسنل آماده شد؛ در حال آماده‌سازی فونت‌ها...");
  await document.fonts.ready;
  await document.fonts.load(`20px ${FONT_FAMILY}`).catch(() => undefined);
  await yieldToBrowser();

  const pdfPages: PdfJpegPage[] = [];
  let page = createCanvasPage(1, report.config.pdfQuality);
  const pageLimit = PAGE_HEIGHT - FOOTER_HEIGHT - PAGE_MARGIN;
  const selectedSections = getDailySections(report.config).map((section) => ({
    section,
    title: PDF_SECTION_TITLES[section],
    columns: createPdfTableColumns(section, report.config.displayMode),
  }));
  const hasSummary = report.config.sections.includes("summary");
  const summaryOnly = selectedSections.length === 0 && hasSummary;
  const totalRenderUnits = Math.max(
    1,
    report.totalRows * selectedSections.length + (hasSummary ? report.groups.length : 0),
  );
  let completedRenderUnits = 0;
  let lastRenderProgress = -1;

  const updateRenderProgress = (message: string) => {
    const percent = 14 + Math.round((completedRenderUnits / totalRenderUnits) * 70);
    if (percent === lastRenderProgress) return;
    lastRenderProgress = percent;
    emitProgress(onProgress, percent, "rendering", message);
  };

  const flushPage = async () => {
    drawPageFooter(page, report.metadata.generatedAtJalali);
    pdfPages.push(await canvasToJpegPage(page.canvas, report.config.pdfQuality));
    page.canvas.width = 1;
    page.canvas.height = 1;
    await yieldToBrowser();
  };

  const nextPage = async (continuationTitle?: string) => {
    await flushPage();
    page = createCanvasPage(page.pageNumber + 1, report.config.pdfQuality);
    if (continuationTitle) drawContinuationHeader(page, continuationTitle);
  };

  drawReportHeader(page, report);
  emitProgress(onProgress, 14, "rendering", "در حال ساخت صفحات PDF...");

  for (let groupIndex = 0; groupIndex < report.groups.length; groupIndex += 1) {
    const group = report.groups[groupIndex];

    if (summaryOnly) {
      const requiredHeight = 110 + getSummaryHeight(group, report.config.displayMode) + 18;
      if (report.config.pdfLayoutDensity === "standard") {
        if (groupIndex > 0) await nextPage(`جمع‌بندی گزارش ـ ${group.fullName}`);
        if (page.y + requiredHeight > pageLimit) await nextPage(`جمع‌بندی گزارش ـ ${group.fullName}`);
      } else if (page.y + requiredHeight > pageLimit) {
        await nextPage("ادامه جمع‌بندی پرسنل");
      }

      drawPersonnelCard(page, group);
      drawSummary(page, group, report.config.displayMode);
      completedRenderUnits += 1;
      updateRenderProgress(`در حال ساخت جمع‌بندی ${group.fullName}...`);
      if (groupIndex > 0 && groupIndex % 8 === 0) await yieldToBrowser();
      continue;
    }

    if (groupIndex > 0) await nextPage();
    if (page.y + 120 > pageLimit) await nextPage();
    drawPersonnelCard(page, group);

    const drawTable = async (title: string, columns: readonly TableColumn<ReportDailyRow>[]) => {
      const continuationTitle = `ادامه گزارش ${group.fullName}`;
      if (page.y + 36 + tableHeaderHeight > pageLimit) await nextPage(continuationTitle);
      drawTableHeader(page, columns, title);
      for (let rowIndex = 0; rowIndex < group.rows.length; rowIndex += 1) {
        const row = group.rows[rowIndex];
        const height = measureTableRowHeight(page.context, row, columns);
        if (page.y + height > pageLimit) {
          await nextPage(continuationTitle);
          drawTableHeader(page, columns, title);
        }
        drawTableRow(page, row, columns, rowIndex, height);
        completedRenderUnits += 1;
        if (rowIndex === group.rows.length - 1 || rowIndex % 40 === 0) {
          updateRenderProgress(`در حال ساخت صفحات گزارش ${group.fullName}...`);
        }
        if (rowIndex > 0 && rowIndex % 150 === 0) await yieldToBrowser();
      }
      page.y += 24;
    };

    for (const section of selectedSections) await drawTable(section.title, section.columns);

    if (hasSummary) {
      const summaryHeight = getSummaryHeight(group, report.config.displayMode);
      if (report.config.pdfLayoutDensity === "standard") {
        await nextPage(`جمع‌بندی گزارش ـ ${group.fullName}`);
      } else if (page.y + summaryHeight + 18 > pageLimit) {
        await nextPage(`جمع‌بندی گزارش ـ ${group.fullName}`);
      }
      drawSummary(page, group, report.config.displayMode);
      completedRenderUnits += 1;
      updateRenderProgress(`در حال تکمیل جمع‌بندی ${group.fullName}...`);
    }
    if (groupIndex > 0 && groupIndex % 10 === 0) await yieldToBrowser();
  }

  emitProgress(onProgress, 87, "finalizing", "در حال فشرده‌سازی آخرین صفحه PDF...");
  await flushPage();
  emitProgress(onProgress, 93, "finalizing", `در حال نهایی‌سازی ${toPersianDigits(pdfPages.length)} صفحه PDF...`);
  await yieldToBrowser();
  const pdfBytes = buildPdfFromJpegPages(pdfPages);
  const pdfBuffer = new ArrayBuffer(pdfBytes.byteLength);
  new Uint8Array(pdfBuffer).set(pdfBytes);
  emitProgress(onProgress, 98, "finalizing", "فایل PDF آماده دانلود است...");
  downloadBlob(new Blob([pdfBuffer], { type: "application/pdf" }), `${sanitizeFileName(report.metadata.fileBaseName)}.pdf`);
  emitProgress(onProgress, 100, "done", "گزارش PDF ساخته و دانلود شد.");
}
