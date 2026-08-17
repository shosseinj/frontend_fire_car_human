"use client";

import { useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import {
  BarChart3,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  FileText,
  Printer,
  Gauge,
  Layers3,
  LoaderCircle,
  Search,
  SlidersHorizontal,
  Text,
  Users,
  X,
} from "lucide-react";
import PersianDatePicker from "../../components/ui/PersianDatePicker";
import {
  filterTimesheetReportRows,
  formatReportDateRange,
  formatReportJalaliDate,
  getTimesheetReportEmployeeId,
  isTimesheetReportRowInDateRange,
  normalizeJalaliDate,
  validateReportDateRange,
  type EmployeeScopeMode,
  type PdfLayoutDensity,
  type PdfQuality,
  type ReportDatePreset,
  type ReportDateRange,
  type ReportDisplayMode,
  type ReportExportKind,
  type ReportGenerationProgress,
  type TimesheetReportConfig,
  type TimesheetReportSection,
  type TimesheetReportSourceRow,
} from "../utils/timesheetReportExport";
import { resolveTimesheetReportDatePreset } from "../utils/timesheetReportDates";
import styles from "./TimesheetReportModal.module.css";

export type TimesheetReportWizardStep = "kind" | "scope" | "display" | "pdf" | "sections" | "review";
type WizardStep = TimesheetReportWizardStep;

export type TimesheetReportInitialConfig = {
  kind?: ReportExportKind;
  displayMode?: ReportDisplayMode;
  pdfQuality?: PdfQuality;
  pdfLayoutDensity?: PdfLayoutDensity;
  datePreset?: ReportDatePreset;
  employeeScopeMode?: EmployeeScopeMode;
  employeeSections?: string[];
  employeeShifts?: string[];
  sections?: TimesheetReportSection[];
  dateRange?: ReportDateRange;
  includeNonWorkdays?: boolean;
  includeAbsent?: boolean;
  initialStep?: TimesheetReportWizardStep;
};

type TimesheetReportModalProps = {
  open: boolean;
  sourceRows: readonly TimesheetReportSourceRow[];
  initialDateRange: ReportDateRange;
  currentJalaliDate: string;
  sourceDataOptions?: { includeNonWorkdays: boolean; includeAbsent: boolean };
  initialConfig?: TimesheetReportInitialConfig | null;
  loadRowsForDateRange: (
    range: ReportDateRange,
    options: { includeNonWorkdays: boolean; includeAbsent: boolean },
    signal: AbortSignal,
  ) => Promise<readonly TimesheetReportSourceRow[]>;
  isGenerating: boolean;
  generationProgress: ReportGenerationProgress | null;
  onClose: () => void;
  onGenerate: (config: TimesheetReportConfig, rows: readonly TimesheetReportSourceRow[]) => Promise<void> | void;
};

type EmployeeOption = {
  id: string;
  fullName: string;
  personCode: string;
  sections: string[];
  shifts: string[];
  recordCount: number;
};

const SECTION_OPTIONS: readonly {
  id: TimesheetReportSection;
  title: string;
  description: string;
}[] = [
  {
    id: "attendance",
    title: "اطلاعات حضور و تردد",
    description: "تاریخ، نوع روز، وضعیت، توضیحات و اولین/میانی/آخرین تردد",
  },
  {
    id: "work",
    title: "کارکرد و اضافه‌کاری",
    description: "کارکرد خام و خالص، تأخیر، تعجیل، اضافه‌کاری و اضافه‌کاری تعطیل",
  },
  {
    id: "absence",
    title: "غیبت، مرخصی و مأموریت",
    description: "حضور غیرمجاز، غیبت‌ها، مرخصی‌های ساعتی و مأموریت",
  },
  {
    id: "summary",
    title: "جمع‌بندی",
    description: "خلاصه روزها و مجموع تمام Durationهای پرسنل به صورت مستقل",
  },
];

const QUALITY_OPTIONS: readonly {
  id: PdfQuality;
  title: string;
  description: string;
  badge?: string;
}[] = [
  { id: "compact", title: "کم‌حجم", description: "حجم کمتر برای ارسال سریع و آرشیو" },
  { id: "balanced", title: "متعادل", description: "تعادل مناسب کیفیت و حجم فایل", badge: "پیشنهادی" },
  { id: "high", title: "باکیفیت", description: "وضوح بیشتر برای چاپ یا مشاهده دقیق" },
];

const DENSITY_OPTIONS: readonly {
  id: PdfLayoutDensity;
  title: string;
  description: string;
}[] = [
  {
    id: "standard",
    title: "چیدمان استاندارد",
    description: "برای جمع‌بندی، هر پرسنل از صفحه مستقل شروع می‌شود؛ مناسب چاپ و خوانایی.",
  },
  {
    id: "compact",
    title: "چیدمان فشرده",
    description: "از فضای خالی صفحه استفاده می‌کند و فقط در صورت جا شدن کامل، جمع‌بندی نفر بعدی را همان صفحه قرار می‌دهد.",
  },
];

const DATE_PRESETS: readonly { id: ReportDatePreset; label: string }[] = [
  { id: "today", label: "امروز" },
  { id: "this_week", label: "این هفته" },
  { id: "previous_week", label: "هفته قبل" },
  { id: "this_month", label: "این ماه" },
  { id: "previous_month", label: "ماه قبل" },
  { id: "custom", label: "بازه سفارشی" },
];

const EMPLOYEE_SCOPE_OPTIONS: readonly { id: EmployeeScopeMode; label: string; description: string }[] = [
  { id: "all", label: "همه کارکنان", description: "تمام کارکنان موجود در بازه گزارش" },
  { id: "sections", label: "بر اساس واحد", description: "یک یا چند واحد سازمانی" },
  { id: "shifts", label: "بر اساس شیفت", description: "یک یا چند شیفت کاری" },
  { id: "sections_and_shifts", label: "واحد + شیفت", description: "تقاطع واحدهای انتخابی و شیفت‌ها" },
];

const NO_SECTION_KEY = "__timesheet_no_section__";
const NO_SHIFT_KEY = "__timesheet_no_shift__";
const NO_SECTION_LABEL = "بدون واحد";
const NO_SHIFT_LABEL = "بدون شیفت";

const DISPLAY_MODE_LABELS: Readonly<Record<ReportDisplayMode, string>> = {
  descriptive: "توضیحی",
  statistical: "عددی",
};

const QUALITY_LABELS: Readonly<Record<PdfQuality, string>> = {
  compact: "کم‌حجم",
  balanced: "متعادل",
  high: "باکیفیت",
};

const DENSITY_LABELS: Readonly<Record<PdfLayoutDensity, string>> = {
  standard: "استاندارد",
  compact: "فشرده",
};

const ALL_SECTIONS = SECTION_OPTIONS.map((section) => section.id);

const toPersianDigits = (value: string | number): string => String(value).replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);

const resolveDatePreset = resolveTimesheetReportDatePreset;

const buildEmployeeOptions = (rows: readonly TimesheetReportSourceRow[]): EmployeeOption[] => {
  const map = new Map<string, { fullName: string; personCode: string; sections: Set<string>; shifts: Set<string>; recordCount: number }>();
  rows.forEach((row) => {
    const id = getTimesheetReportEmployeeId(row);
    const existing = map.get(id);
    const section = row.section_name?.trim();
    const shift = row.shift_name?.trim();
    if (existing) {
      existing.recordCount += 1;
      if (section) existing.sections.add(section);
      if (shift) existing.shifts.add(shift);
      return;
    }
    map.set(id, {
      fullName: row.full_name.trim() || "بدون نام",
      personCode: row.person.trim() || "—",
      sections: new Set(section ? [section] : []),
      shifts: new Set(shift ? [shift] : []),
      recordCount: 1,
    });
  });
  return Array.from(map.entries())
    .map(([id, value]) => ({
      id,
      fullName: value.fullName,
      personCode: value.personCode,
      sections: Array.from(value.sections),
      shifts: Array.from(value.shifts),
      recordCount: value.recordCount,
    }))
    .sort((first, second) => first.fullName.localeCompare(second.fullName, "fa", { sensitivity: "base" }));
};

const dateRangeKey = (range: ReportDateRange, includeNonWorkdays: boolean, includeAbsent: boolean): string =>
  `${normalizeJalaliDate(range.from)}:${normalizeJalaliDate(range.to)}:${includeNonWorkdays ? "1" : "0"}:${includeAbsent ? "1" : "0"}`;
const dateRangeValue = (value: string): number => Number(normalizeJalaliDate(value).replace(/-/g, "")) || 0;
const isRangeInside = (inner: ReportDateRange, outer: ReportDateRange): boolean =>
  dateRangeValue(inner.from) >= dateRangeValue(outer.from) && dateRangeValue(inner.to) <= dateRangeValue(outer.to);

const sectionKeyForRow = (row: TimesheetReportSourceRow): string => row.section_name?.trim() || NO_SECTION_KEY;
const shiftKeyForRow = (row: TimesheetReportSourceRow): string => row.shift_name?.trim() || NO_SHIFT_KEY;
const sectionLabel = (key: string): string => (key === NO_SECTION_KEY ? NO_SECTION_LABEL : key);
const shiftLabel = (key: string): string => (key === NO_SHIFT_KEY ? NO_SHIFT_LABEL : key);
const sectionKeyFromLabel = (label: string): string => (label === NO_SECTION_LABEL ? NO_SECTION_KEY : label);
const shiftKeyFromLabel = (label: string): string => (label === NO_SHIFT_LABEL ? NO_SHIFT_KEY : label);

const uniqueSortedKeys = (values: Iterable<string>): string[] =>
  Array.from(new Set(values)).sort((first, second) => first.localeCompare(second, "fa", { sensitivity: "base" }));

const summarizeLabels = (labels: readonly string[]): string => {
  if (!labels.length) return "—";
  if (labels.length <= 2) return labels.join("، ");
  return `${labels.slice(0, 2).join("، ")} و ${toPersianDigits(labels.length - 2)} مورد دیگر`;
};

const TimesheetReportModal = ({
  open,
  sourceRows,
  initialDateRange,
  currentJalaliDate,
  sourceDataOptions = { includeNonWorkdays: true, includeAbsent: true },
  initialConfig = null,
  loadRowsForDateRange,
  isGenerating,
  generationProgress,
  onClose,
  onGenerate,
}: TimesheetReportModalProps) => {
  const [kind, setKind] = useState<ReportExportKind | null>(null);
  const [displayMode, setDisplayMode] = useState<ReportDisplayMode>("descriptive");
  const [pdfQuality, setPdfQuality] = useState<PdfQuality>("balanced");
  const [pdfLayoutDensity, setPdfLayoutDensity] = useState<PdfLayoutDensity>("standard");
  const [sections, setSections] = useState<TimesheetReportSection[]>([...ALL_SECTIONS]);
  const [dateRange, setDateRange] = useState<ReportDateRange>(initialDateRange);
  const [includeNonWorkdays, setIncludeNonWorkdays] = useState(true);
  const [includeAbsent, setIncludeAbsent] = useState(true);
  const [reportRows, setReportRows] = useState<readonly TimesheetReportSourceRow[]>(sourceRows);
  const [reportRowsLoading, setReportRowsLoading] = useState(false);
  const [reportRowsError, setReportRowsError] = useState<string | null>(null);
  const [employeeScopeMode, setEmployeeScopeMode] = useState<EmployeeScopeMode>("all");
  const [selectedSectionKeys, setSelectedSectionKeys] = useState<string[]>([]);
  const [selectedShiftKeys, setSelectedShiftKeys] = useState<string[]>([]);
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState<string[]>([]);
  const [employeeSearch, setEmployeeSearch] = useState("");
  const [employeesTouched, setEmployeesTouched] = useState(false);
  const [activeStep, setActiveStep] = useState<WizardStep>("kind");
  const dialogRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);
  const reportCacheRef = useRef<Map<string, readonly TimesheetReportSourceRow[]>>(new Map());
  const reportRequestRef = useRef(0);
  const reportAbortRef = useRef<AbortController | null>(null);
  const previousEmployeeScopeRef = useRef("");
  const sourceDataOptionsRef = useRef({ includeNonWorkdays: true, includeAbsent: true });

  const steps = useMemo<readonly { id: WizardStep; label: string }[]>(
    () =>
      kind === "pdf"
        ? [
            { id: "kind", label: "نوع خروجی" },
            { id: "scope", label: "محدوده گزارش" },
            { id: "display", label: "نوع گزارش" },
            { id: "pdf", label: "تنظیمات PDF" },
            { id: "sections", label: "بخش‌ها" },
            { id: "review", label: "بررسی و ساخت" },
          ]
        : [
            { id: "kind", label: "نوع خروجی" },
            { id: "scope", label: "محدوده گزارش" },
            { id: "display", label: "نوع گزارش" },
            { id: "sections", label: "بخش‌ها" },
            { id: "review", label: "بررسی و ساخت" },
          ],
    [kind],
  );

  const dateValidation = useMemo(() => validateReportDateRange(dateRange), [dateRange]);
  const rowsForSelectedRange = useMemo(
    () => (dateValidation ? [] : reportRows.filter((row) => isTimesheetReportRowInDateRange(row, dateRange))),
    [dateRange, dateValidation, reportRows],
  );

  const availableSectionKeys = useMemo(
    () => uniqueSortedKeys(rowsForSelectedRange.map(sectionKeyForRow)),
    [rowsForSelectedRange],
  );
  const selectedSectionSet = useMemo(() => new Set(selectedSectionKeys), [selectedSectionKeys]);
  const rowsMatchingSelectedSections = useMemo(
    () =>
      selectedSectionKeys.length
        ? rowsForSelectedRange.filter((row) => selectedSectionSet.has(sectionKeyForRow(row)))
        : rowsForSelectedRange,
    [rowsForSelectedRange, selectedSectionKeys.length, selectedSectionSet],
  );
  const availableShiftKeys = useMemo(
    () =>
      uniqueSortedKeys(
        (employeeScopeMode === "sections_and_shifts" ? rowsMatchingSelectedSections : rowsForSelectedRange).map(shiftKeyForRow),
      ),
    [employeeScopeMode, rowsForSelectedRange, rowsMatchingSelectedSections],
  );
  const selectedShiftSet = useMemo(() => new Set(selectedShiftKeys), [selectedShiftKeys]);

  const candidateRows = useMemo(() => {
    if (employeeScopeMode === "all") return rowsForSelectedRange;
    if (employeeScopeMode === "sections") {
      if (!selectedSectionKeys.length) return [];
      return rowsForSelectedRange.filter((row) => selectedSectionSet.has(sectionKeyForRow(row)));
    }
    if (employeeScopeMode === "shifts") {
      if (!selectedShiftKeys.length) return [];
      return rowsForSelectedRange.filter((row) => selectedShiftSet.has(shiftKeyForRow(row)));
    }
    if (!selectedSectionKeys.length || !selectedShiftKeys.length) return [];
    return rowsForSelectedRange.filter(
      (row) => selectedSectionSet.has(sectionKeyForRow(row)) && selectedShiftSet.has(shiftKeyForRow(row)),
    );
  }, [employeeScopeMode, rowsForSelectedRange, selectedSectionKeys.length, selectedSectionSet, selectedShiftKeys.length, selectedShiftSet]);

  const employeeOptions = useMemo(() => buildEmployeeOptions(candidateRows), [candidateRows]);
  const candidateEmployeeIds = useMemo(() => employeeOptions.map((employee) => employee.id), [employeeOptions]);
  const candidateEmployeeSet = useMemo(() => new Set(candidateEmployeeIds), [candidateEmployeeIds]);
  const activeSelectedEmployeeIds = useMemo(
    () => selectedEmployeeIds.filter((id) => candidateEmployeeSet.has(id)),
    [candidateEmployeeSet, selectedEmployeeIds],
  );
  const selectedEmployeeSet = useMemo(() => new Set(activeSelectedEmployeeIds), [activeSelectedEmployeeIds]);
  const scopedRows = useMemo(
    () =>
      kind
        ? filterTimesheetReportRows(candidateRows, {
            dateRange,
            employeeIds: activeSelectedEmployeeIds,
          })
        : [],
    [activeSelectedEmployeeIds, candidateRows, dateRange, kind],
  );
  const visibleEmployees = useMemo(() => {
    const query = employeeSearch.trim().toLocaleLowerCase("fa");
    if (!query) return employeeOptions;
    return employeeOptions.filter((employee) =>
      [employee.fullName, employee.personCode, employee.sections.join(" "), employee.shifts.join(" ")]
        .join(" ")
        .toLocaleLowerCase("fa")
        .includes(query),
    );
  }, [employeeOptions, employeeSearch]);

  const activeStepIndex = Math.max(0, steps.findIndex((step) => step.id === activeStep));
  const isLastStep = activeStepIndex === steps.length - 1;
  const hasSections = sections.length > 0;
  const hasSelectedEmployees = activeSelectedEmployeeIds.length > 0;
  const hasScopedData = scopedRows.length > 0;

  const employeeScopeSignature = `${dateRangeKey(dateRange, includeNonWorkdays, includeAbsent)}|${employeeScopeMode}|${selectedSectionKeys.join(";")}|${selectedShiftKeys.join(";")}`;

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      reportAbortRef.current?.abort();
      reportRequestRef.current += 1;
      const resolvedInitialDateRange = initialConfig?.dateRange
        ? { ...initialConfig.dateRange, from: normalizeJalaliDate(initialConfig.dateRange.from), to: normalizeJalaliDate(initialConfig.dateRange.to) }
        : initialConfig?.datePreset
          ? resolveDatePreset(initialConfig.datePreset, currentJalaliDate, initialDateRange)
          : initialDateRange;
      const initialIncludeNonWorkdays = initialConfig?.includeNonWorkdays ?? true;
      const initialIncludeAbsent = initialConfig?.includeAbsent ?? true;
      const resolvedKind = initialConfig?.kind ?? null;
      const requestedInitialStep = initialConfig?.initialStep ?? "kind";
      const safeInitialStep = requestedInitialStep === "pdf" && resolvedKind !== "pdf" ? "display" : requestedInitialStep;
      const baseRows = sourceRows.filter((row) => isTimesheetReportRowInDateRange(row, initialDateRange));
      const sourceMatchesInitialOptions =
        sourceDataOptions.includeNonWorkdays === initialIncludeNonWorkdays && sourceDataOptions.includeAbsent === initialIncludeAbsent;
      const resolvedRows = sourceMatchesInitialOptions
        ? sourceRows.filter((row) => isTimesheetReportRowInDateRange(row, resolvedInitialDateRange))
        : [];

      setKind(resolvedKind);
      setDisplayMode(initialConfig?.displayMode ?? "descriptive");
      setPdfQuality(initialConfig?.pdfQuality ?? "balanced");
      setPdfLayoutDensity(initialConfig?.pdfLayoutDensity ?? "standard");
      setSections(initialConfig?.sections?.length ? [...initialConfig.sections] : [...ALL_SECTIONS]);
      setActiveStep(safeInitialStep);
      setDateRange(resolvedInitialDateRange);
      setIncludeNonWorkdays(initialIncludeNonWorkdays);
      setIncludeAbsent(initialIncludeAbsent);
      sourceDataOptionsRef.current = { ...sourceDataOptions };
      setEmployeeScopeMode(initialConfig?.employeeScopeMode ?? "all");
      setSelectedSectionKeys((initialConfig?.employeeSections ?? []).map(sectionKeyFromLabel));
      setSelectedShiftKeys((initialConfig?.employeeShifts ?? []).map(shiftKeyFromLabel));
      setEmployeeSearch("");
      setEmployeesTouched(false);
      setReportRowsError(null);
      setReportRowsLoading(false);
      setReportRows(resolvedRows);
      reportCacheRef.current = new Map([[dateRangeKey(initialDateRange, sourceDataOptions.includeNonWorkdays, sourceDataOptions.includeAbsent), baseRows]]);
      setSelectedEmployeeIds(buildEmployeeOptions(resolvedRows).map((employee) => employee.id));
      previousEmployeeScopeRef.current = "";
    }
    if (!open && wasOpenRef.current) {
      reportAbortRef.current?.abort();
      reportAbortRef.current = null;
      reportRequestRef.current += 1;
    }
    wasOpenRef.current = open;
  }, [currentJalaliDate, initialConfig, initialDateRange, open, sourceDataOptions, sourceRows]);

  useEffect(() => {
    if (!open) return;
    if (dateValidation) {
      reportAbortRef.current?.abort();
      reportAbortRef.current = null;
      reportRequestRef.current += 1;
      setReportRowsLoading(false);
      setReportRowsError(null);
      setReportRows([]);
      return;
    }
    const requestedKey = dateRangeKey(dateRange, includeNonWorkdays, includeAbsent);
    const requestId = reportRequestRef.current + 1;
    reportRequestRef.current = requestId;
    reportAbortRef.current?.abort();
    reportAbortRef.current = null;
    setReportRowsError(null);

    const sourceMatchesDataOptions =
      includeNonWorkdays === sourceDataOptionsRef.current.includeNonWorkdays &&
      includeAbsent === sourceDataOptionsRef.current.includeAbsent;
    if (sourceMatchesDataOptions && isRangeInside(dateRange, initialDateRange)) {
      const localRows = sourceRows.filter((row) => isTimesheetReportRowInDateRange(row, dateRange));
      reportCacheRef.current.set(requestedKey, localRows);
      setReportRows(localRows);
      setReportRowsLoading(false);
      return;
    }

    const cached = reportCacheRef.current.get(requestedKey);
    if (cached) {
      setReportRows(cached);
      setReportRowsLoading(false);
      return;
    }

    const controller = new AbortController();
    reportAbortRef.current = controller;
    setReportRowsLoading(true);
    setReportRows([]);

    void loadRowsForDateRange(dateRange, { includeNonWorkdays, includeAbsent }, controller.signal)
      .then((rows) => {
        if (controller.signal.aborted || reportRequestRef.current !== requestId) return;
        const exactRows = rows.filter((row) => isTimesheetReportRowInDateRange(row, dateRange));
        reportCacheRef.current.set(requestedKey, exactRows);
        setReportRows(exactRows);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted || reportRequestRef.current !== requestId) return;
        setReportRows([]);
        setReportRowsError(error instanceof Error ? error.message : "خطا در دریافت اطلاعات بازه گزارش");
      })
      .finally(() => {
        if (!controller.signal.aborted && reportRequestRef.current === requestId) {
          setReportRowsLoading(false);
          reportAbortRef.current = null;
        }
      });

    return () => controller.abort();
  }, [dateRange, dateValidation, includeAbsent, includeNonWorkdays, initialDateRange, loadRowsForDateRange, open, sourceRows]);

  useEffect(() => {
    if (!open || reportRowsLoading) return;
    setSelectedSectionKeys((current) => {
      const retained = current.filter((key) => availableSectionKeys.includes(key));
      if ((employeeScopeMode === "sections" || employeeScopeMode === "sections_and_shifts") && availableSectionKeys.length && !retained.length) {
        return [...availableSectionKeys];
      }
      return retained;
    });
  }, [availableSectionKeys, employeeScopeMode, open, reportRowsLoading]);

  useEffect(() => {
    if (!open || reportRowsLoading) return;
    setSelectedShiftKeys((current) => {
      const retained = current.filter((key) => availableShiftKeys.includes(key));
      if ((employeeScopeMode === "shifts" || employeeScopeMode === "sections_and_shifts") && availableShiftKeys.length && !retained.length) {
        return [...availableShiftKeys];
      }
      return retained;
    });
  }, [availableShiftKeys, employeeScopeMode, open, reportRowsLoading]);

  useEffect(() => {
    if (!open) return;
    const scopeChanged = previousEmployeeScopeRef.current !== employeeScopeSignature;
    previousEmployeeScopeRef.current = employeeScopeSignature;
    if (scopeChanged) {
      setEmployeesTouched(false);
      setEmployeeSearch("");
      setSelectedEmployeeIds(candidateEmployeeIds);
      return;
    }
    if (!employeesTouched) {
      setSelectedEmployeeIds(candidateEmployeeIds);
      return;
    }
    setSelectedEmployeeIds((current) => current.filter((id) => candidateEmployeeSet.has(id)));
  }, [candidateEmployeeIds, candidateEmployeeSet, employeeScopeSignature, employeesTouched, open]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusTimer = window.setTimeout(() => dialogRef.current?.focus(), 0);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isGenerating) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isGenerating, onClose, open]);

  if (!open) return null;

  const organizationValidation =
    employeeScopeMode === "sections" && !selectedSectionKeys.length
      ? "حداقل یک واحد را انتخاب کنید."
      : employeeScopeMode === "shifts" && !selectedShiftKeys.length
        ? "حداقل یک شیفت را انتخاب کنید."
        : employeeScopeMode === "sections_and_shifts" && !selectedSectionKeys.length
          ? "حداقل یک واحد را انتخاب کنید."
          : employeeScopeMode === "sections_and_shifts" && !selectedShiftKeys.length
            ? "حداقل یک شیفت را انتخاب کنید."
            : null;

  const scopeValidation = dateValidation
    ? dateValidation
    : reportRowsError
      ? reportRowsError
      : !reportRowsLoading && rowsForSelectedRange.length === 0
        ? "برای این بازه زمانی هیچ رکوردی وجود ندارد."
        : organizationValidation
          ? organizationValidation
          : !reportRowsLoading && employeeOptions.length === 0
            ? "هیچ کارمندی مطابق واحد و شیفت انتخاب‌شده پیدا نشد."
            : !reportRowsLoading && !hasSelectedEmployees
              ? "حداقل یک کارمند را برای گزارش انتخاب کنید."
              : null;

  const canMoveNext =
    activeStep === "kind"
      ? kind !== null
      : activeStep === "scope"
        ? !reportRowsLoading && !scopeValidation
        : activeStep === "sections"
          ? hasSections
          : true;
  const canGenerate = Boolean(kind && hasSections && !reportRowsLoading && !scopeValidation && hasScopedData && !isGenerating);
  const progress = generationProgress ?? { percent: 0, stage: "preparing" as const, message: "در حال آماده‌سازی گزارش..." };

  const handleNext = () => {
    if (!canMoveNext || isLastStep || isGenerating) return;
    const next = steps[activeStepIndex + 1];
    if (next) setActiveStep(next.id);
  };

  const handlePrevious = () => {
    if (activeStepIndex <= 0 || isGenerating) return;
    const previous = steps[activeStepIndex - 1];
    if (previous) setActiveStep(previous.id);
  };

  const toggleSection = (section: TimesheetReportSection) => {
    if (isGenerating) return;
    setSections((current) => (current.includes(section) ? current.filter((item) => item !== section) : [...current, section]));
  };

  const handleEmployeeScopeModeChange = (mode: EmployeeScopeMode) => {
    if (isGenerating || reportRowsLoading) return;
    setEmployeeScopeMode(mode);
    setEmployeesTouched(false);
    setEmployeeSearch("");
    if (mode === "all") return;
    if (mode === "sections") {
      setSelectedSectionKeys((current) => (current.length ? current.filter((key) => availableSectionKeys.includes(key)) : [...availableSectionKeys]));
      return;
    }
    if (mode === "shifts") {
      setSelectedShiftKeys((current) => (current.length ? current.filter((key) => availableShiftKeys.includes(key)) : [...availableShiftKeys]));
      return;
    }
    setSelectedSectionKeys((current) => (current.length ? current.filter((key) => availableSectionKeys.includes(key)) : [...availableSectionKeys]));
    setSelectedShiftKeys([]);
  };

  const toggleOrganizationSection = (key: string) => {
    if (isGenerating || reportRowsLoading) return;
    setSelectedSectionKeys((current) => (current.includes(key) ? current.filter((item) => item !== key) : [...current, key]));
  };

  const toggleOrganizationShift = (key: string) => {
    if (isGenerating || reportRowsLoading) return;
    setSelectedShiftKeys((current) => (current.includes(key) ? current.filter((item) => item !== key) : [...current, key]));
  };

  const toggleEmployee = (employeeId: string) => {
    if (isGenerating || reportRowsLoading) return;
    setEmployeesTouched(true);
    setSelectedEmployeeIds((current) => (current.includes(employeeId) ? current.filter((id) => id !== employeeId) : [...current, employeeId]));
  };

  const selectAllEmployees = () => {
    if (isGenerating || reportRowsLoading) return;
    setEmployeesTouched(true);
    setSelectedEmployeeIds(candidateEmployeeIds);
  };

  const clearEmployees = () => {
    if (isGenerating || reportRowsLoading) return;
    setEmployeesTouched(true);
    setSelectedEmployeeIds([]);
  };

  const handlePresetChange = (preset: ReportDatePreset) => {
    if (isGenerating) return;
    setDateRange((current) => resolveDatePreset(preset, currentJalaliDate, current));
  };

  const selectedEmployeeSectionLabels =
    employeeScopeMode === "sections" || employeeScopeMode === "sections_and_shifts"
      ? selectedSectionKeys.map(sectionLabel)
      : [];
  const selectedEmployeeShiftLabels =
    employeeScopeMode === "shifts" || employeeScopeMode === "sections_and_shifts"
      ? selectedShiftKeys.map(shiftLabel)
      : [];

  const handleGenerate = async () => {
    if (!canGenerate || !kind) return;
    await onGenerate(
      {
        kind,
        displayMode,
        pdfQuality,
        pdfLayoutDensity,
        dateRange,
        employeeIds: activeSelectedEmployeeIds,
        employeeScopeMode,
        employeeSections: selectedEmployeeSectionLabels,
        employeeShifts: selectedEmployeeShiftLabels,
        sections,
        includeNonWorkdays,
        includeAbsent,
      },
      scopedRows,
    );
  };

  const selectedReportSectionLabels = SECTION_OPTIONS.filter((section) => sections.includes(section.id)).map((section) => section.title);
  const dateLabel = formatReportDateRange(dateRange);
  const normalizedDateFrom = formatReportJalaliDate(dateRange.from);
  const normalizedDateTo = formatReportJalaliDate(dateRange.to);
  const dateRangeDisplay = normalizedDateFrom === normalizedDateTo ? (
    <bdi dir="ltr">{normalizedDateFrom}</bdi>
  ) : (
    <>
      <bdi dir="ltr">{normalizedDateFrom}</bdi>
      <span aria-hidden> تا </span>
      <bdi dir="ltr">{normalizedDateTo}</bdi>
    </>
  );
  const employeeScopeLabel =
    employeeScopeMode === "all"
      ? `همه کارکنان • ${toPersianDigits(activeSelectedEmployeeIds.length)} نفر`
      : employeeScopeMode === "sections"
        ? `${summarizeLabels(selectedEmployeeSectionLabels)} • ${toPersianDigits(activeSelectedEmployeeIds.length)} نفر`
        : employeeScopeMode === "shifts"
          ? `${summarizeLabels(selectedEmployeeShiftLabels)} • ${toPersianDigits(activeSelectedEmployeeIds.length)} نفر`
          : `${summarizeLabels(selectedEmployeeSectionLabels)} • ${summarizeLabels(selectedEmployeeShiftLabels)} • ${toPersianDigits(activeSelectedEmployeeIds.length)} نفر`;

  return (
    <>

      <style>{`
        button[aria-label="بستن پنجره گزارش‌گیری"] {
          min-width: 118px !important;
          height: 44px !important;
          padding: 0 12px !important;
          display: inline-flex !important;
          align-items: center !important;
          justify-content: center !important;
          gap: 8px !important;
          border-radius: 10px !important;
          border: 1px solid rgba(239, 68, 68, 0.45) !important;
          background: rgba(239, 68, 68, 0.12) !important;
          color: #dc2626 !important;
          box-shadow: 0 6px 18px rgba(127, 29, 29, 0.14) !important;
          cursor: pointer !important;
          font-family: inherit !important;
          white-space: nowrap !important;
          opacity: 1 !important;
          visibility: visible !important;
        }

        button[aria-label="بستن پنجره گزارش‌گیری"]::after {
          content: "خروج";
          font-size: 13px;
          font-weight: 800;
          line-height: 1;
        }

        button[aria-label="بستن پنجره گزارش‌گیری"]::before {
          content: "ESC";
          order: 3;
          direction: ltr;
          min-width: 30px;
          padding: 3px 5px;
          border-radius: 6px;
          border: 1px solid currentColor;
          font-size: 9px;
          font-weight: 800;
          line-height: 1;
          opacity: 0.8;
        }

        button[aria-label="بستن پنجره گزارش‌گیری"] svg {
          width: 20px !important;
          height: 20px !important;
          flex: 0 0 auto;
          stroke-width: 2.6;
        }

        button[aria-label="بستن پنجره گزارش‌گیری"]:hover {
          background: rgba(239, 68, 68, 0.2) !important;
          border-color: rgba(220, 38, 38, 0.7) !important;
        }

        button[aria-label="بستن پنجره گزارش‌گیری"]:focus-visible {
          outline: 3px solid rgba(239, 68, 68, 0.28) !important;
          outline-offset: 2px !important;
        }

        button[aria-label="بستن پنجره گزارش‌گیری"]:disabled {
          cursor: not-allowed !important;
          opacity: 0.55 !important;
        }
      `}</style>
    <div
      className={styles.overlay}
      role="presentation"
      onMouseDown={(event: MouseEvent<HTMLDivElement>) => {
        if (event.target === event.currentTarget && !isGenerating) onClose();
      }}
    >
      <section
        ref={dialogRef}
        className={`${styles.modal} app-modal-card`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="timesheet-report-modal-title"
        tabIndex={-1}
        dir="rtl"
      >
        <header className={styles.header}>
          <div className={styles.headerCopy}>
            <span className={styles.eyebrow}>گزارش‌گیری تایم‌شیت روزانه</span>
            <h2 id="timesheet-report-modal-title" className={styles.title}>ساخت گزارش سفارشی</h2>
            <p className={styles.description}>محدوده، کارکنان، فرمت و چیدمان گزارش را بدون تغییر دادن فیلترهای صفحه تنظیم کنید.</p>
          </div>
          <button
            type="button"
            className={styles.closeButton}
            onClick={onClose}
            disabled={isGenerating}
            aria-label="بستن پنجره گزارش‌گیری"
            title="خروج از گزارش‌گیری (Esc)"
          >
            <X size={20} aria-hidden />
          </button>
        </header>

        <nav className={styles.stepper} aria-label="مراحل گزارش‌گیری">
          {steps.map((step, index) => {
            const completed = index < activeStepIndex;
            const current = index === activeStepIndex;
            return (
              <div key={step.id} className={`${styles.step} ${current ? styles.stepCurrent : ""} ${completed ? styles.stepCompleted : ""}`} aria-current={current ? "step" : undefined}>
                <span className={styles.stepIndex}>{completed ? <Check size={14} aria-hidden /> : index + 1}</span>
                <span>{step.label}</span>
              </div>
            );
          })}
        </nav>

        <div className={styles.body}>
          {activeStep === "kind" && (
            <div className={styles.stepContent}>
              <div className={styles.sectionHeading}>
                <h3>نوع خروجی را انتخاب کنید</h3>
                <p>در این مرحله روش خروجی انتخاب می‌شود و هنوز گزارشی ساخته نخواهد شد.</p>
              </div>
              <div className={styles.choiceGrid}>
                <button type="button" className={`${styles.choiceCard} ${kind === "excel" ? styles.selected : ""}`} onClick={() => setKind("excel")} disabled={isGenerating} aria-pressed={kind === "excel"}>
                  <span className={styles.iconBox}><FileSpreadsheet size={28} aria-hidden /></span>
                  <span className={styles.choiceCopy}><strong>Excel</strong><small>مناسب تحلیل، آرشیو و پردازش عددی</small></span>
                  <span className={styles.selectionMark}>{kind === "excel" && <Check size={15} aria-hidden />}</span>
                </button>
                <button type="button" className={`${styles.choiceCard} ${kind === "pdf" ? styles.selected : ""}`} onClick={() => setKind("pdf")} disabled={isGenerating} aria-pressed={kind === "pdf"}>
                  <span className={styles.iconBox}><FileText size={28} aria-hidden /></span>
                  <span className={styles.choiceCopy}><strong>PDF</strong><small>مناسب مطالعه، ذخیره و اشتراک‌گذاری سازمانی</small></span>
                  <span className={styles.selectionMark}>{kind === "pdf" && <Check size={15} aria-hidden />}</span>
                </button>
                <button type="button" className={`${styles.choiceCard} ${kind === "print" ? styles.selected : ""}`} onClick={() => setKind("print")} disabled={isGenerating} aria-pressed={kind === "print"}>
                  <span className={styles.iconBox}><Printer size={28} aria-hidden /></span>
                  <span className={styles.choiceCopy}><strong>چاپگر</strong><small>پیش‌نمایش چاپ و انتخاب چاپگر، صفحات و تعداد نسخه</small></span>
                  <span className={styles.selectionMark}>{kind === "print" && <Check size={15} aria-hidden />}</span>
                </button>
              </div>
            </div>
          )}

          {activeStep === "scope" && (
            <div className={styles.stepContent}>
              <div className={styles.sectionHeading}>
                <h3>محدوده گزارش</h3>
                <p>ابتدا بازه زمانی را مشخص کنید، سپس محدوده سازمانی و در صورت نیاز افراد نهایی را انتخاب کنید.</p>
              </div>

              <section className={styles.scopePanel} aria-label="انتخاب بازه گزارش">
                <div className={styles.panelTitle}><CalendarDays size={20} aria-hidden /><div><strong>بازه گزارش</strong><small>اگر بازه خارج از دیتای فعلی صفحه باشد، همان API تایم‌شیت بدون تغییر دادن Grid اصلی دریافت می‌شود.</small></div></div>
                <div className={styles.presetGrid}>
                  {DATE_PRESETS.map((preset) => (
                    <button key={preset.id} type="button" className={`${styles.presetButton} ${dateRange.preset === preset.id ? styles.presetSelected : ""}`} onClick={() => handlePresetChange(preset.id)} disabled={isGenerating}>
                      {preset.label}
                    </button>
                  ))}
                </div>
                {dateRange.preset === "custom" && (
                  <div className={styles.datePickers}>
                    <PersianDatePicker
                      value={dateRange.from}
                      onChange={(value) => setDateRange((current) => ({ ...current, from: normalizeJalaliDate(value) }))}
                      label="از تاریخ"
                      placeholder="تاریخ شروع"
                      disabled={isGenerating}
                    />
                    <PersianDatePicker
                      value={dateRange.to}
                      onChange={(value) => setDateRange((current) => ({ ...current, to: normalizeJalaliDate(value) }))}
                      label="تا تاریخ"
                      placeholder="تاریخ پایان"
                      disabled={isGenerating}
                    />
                  </div>
                )}
                <div className={styles.rangeSummary}>
                  <span>بازه نهایی</span>
                  <span aria-label={dateLabel}>{dateRange.from && dateRange.to ? dateRangeDisplay : "—"}</span>
                </div>
                <label className={styles.dataOptionCard}>
                  <input
                    type="checkbox"
                    checked={includeNonWorkdays}
                    onChange={(event) => setIncludeNonWorkdays(event.target.checked)}
                    disabled={isGenerating || reportRowsLoading}
                  />
                  <span className={styles.dataOptionCheck}>{includeNonWorkdays && <Check size={14} aria-hidden />}</span>
                  <span className={styles.dataOptionText}>
                    <strong>نمایش روزهای غیرکاری در گزارش</strong>
                    <small>روزهای تعطیل یا غیرکاری نیز هنگام دریافت داده‌های گزارش لحاظ شوند.</small>
                  </span>
                </label>
                {reportRowsLoading ? (
                  <div className={styles.dataLoading} role="status"><LoaderCircle size={17} className={styles.spinner} aria-hidden /><span>در حال دریافت اطلاعات این بازه...</span></div>
                ) : reportRowsError ? (
                  <div className={styles.validation} role="alert">{reportRowsError}</div>
                ) : (
                  <div className={styles.infoBanner}>{toPersianDigits(rowsForSelectedRange.length)} رکورد در این بازه آماده شده است. فیلترهای فعال Grid نیز روی داده گزارش اعمال می‌شوند.</div>
                )}
              </section>

              <section className={styles.scopePanel} aria-label="محدوده کارکنان گزارش">
                <div className={styles.panelTitle}><Users size={20} aria-hidden /><div><strong>محدوده کارکنان</strong><small>ابتدا محدوده سازمانی را انتخاب کنید؛ سپس می‌توانید افراد خاص را از نتایج نهایی کم یا زیاد کنید.</small></div></div>
                <div className={styles.scopeModeGrid}>
                  {EMPLOYEE_SCOPE_OPTIONS.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      className={`${styles.scopeModeCard} ${employeeScopeMode === option.id ? styles.scopeModeSelected : ""}`}
                      onClick={() => handleEmployeeScopeModeChange(option.id)}
                      disabled={isGenerating || reportRowsLoading || rowsForSelectedRange.length === 0}
                      aria-pressed={employeeScopeMode === option.id}
                    >
                      <strong>{option.label}</strong>
                      <small>{option.description}</small>
                    </button>
                  ))}
                </div>

                {(employeeScopeMode === "sections" || employeeScopeMode === "sections_and_shifts") && (
                  <div className={styles.filterBlock}>
                    <div className={styles.filterBlockHeader}>
                      <div><strong>واحدها</strong><small>{toPersianDigits(selectedSectionKeys.length)} واحد انتخاب شده</small></div>
                      <div className={styles.bulkActions}>
                        <button type="button" onClick={() => setSelectedSectionKeys([...availableSectionKeys])} disabled={isGenerating || reportRowsLoading || selectedSectionKeys.length === availableSectionKeys.length}>انتخاب همه</button>
                        <button type="button" onClick={() => setSelectedSectionKeys([])} disabled={isGenerating || reportRowsLoading || selectedSectionKeys.length === 0}>پاک کردن</button>
                      </div>
                    </div>
                    <div className={styles.chipGrid}>
                      {availableSectionKeys.map((key) => {
                        const checked = selectedSectionKeys.includes(key);
                        return (
                          <button key={key} type="button" className={`${styles.filterChip} ${checked ? styles.filterChipSelected : ""}`} onClick={() => toggleOrganizationSection(key)} disabled={isGenerating || reportRowsLoading} aria-pressed={checked}>
                            {checked && <Check size={14} aria-hidden />}{sectionLabel(key)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {(employeeScopeMode === "shifts" || employeeScopeMode === "sections_and_shifts") && (
                  <div className={styles.filterBlock}>
                    <div className={styles.filterBlockHeader}>
                      <div><strong>شیفت‌ها</strong><small>{toPersianDigits(selectedShiftKeys.length)} شیفت انتخاب شده</small></div>
                      <div className={styles.bulkActions}>
                        <button type="button" onClick={() => setSelectedShiftKeys([...availableShiftKeys])} disabled={isGenerating || reportRowsLoading || selectedShiftKeys.length === availableShiftKeys.length}>انتخاب همه</button>
                        <button type="button" onClick={() => setSelectedShiftKeys([])} disabled={isGenerating || reportRowsLoading || selectedShiftKeys.length === 0}>پاک کردن</button>
                      </div>
                    </div>
                    <div className={styles.chipGrid}>
                      {availableShiftKeys.map((key) => {
                        const checked = selectedShiftKeys.includes(key);
                        return (
                          <button key={key} type="button" className={`${styles.filterChip} ${checked ? styles.filterChipSelected : ""}`} onClick={() => toggleOrganizationShift(key)} disabled={isGenerating || reportRowsLoading} aria-pressed={checked}>
                            {checked && <Check size={14} aria-hidden />}{shiftLabel(key)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className={styles.employeeResultHeader}>
                  <div>
                    <strong>کارکنان مطابق فیلتر</strong>
                    <small>{toPersianDigits(employeeOptions.length)} کارمند پیدا شد • {toPersianDigits(activeSelectedEmployeeIds.length)} نفر انتخاب شده</small>
                  </div>
                  <span className={styles.recordBadge}>{toPersianDigits(scopedRows.length)} رکورد قابل گزارش</span>
                </div>

                <div className={styles.employeeToolbar}>
                  <label className={styles.searchBox}>
                    <Search size={17} aria-hidden />
                    <input value={employeeSearch} onChange={(event) => setEmployeeSearch(event.target.value)} placeholder="جست‌وجوی نام، کد ملی، واحد یا شیفت" disabled={isGenerating || reportRowsLoading || employeeOptions.length === 0} />
                  </label>
                  <div className={styles.bulkActions}>
                    <button type="button" onClick={selectAllEmployees} disabled={isGenerating || reportRowsLoading || activeSelectedEmployeeIds.length === employeeOptions.length}>انتخاب همه</button>
                    <button type="button" onClick={clearEmployees} disabled={isGenerating || reportRowsLoading || activeSelectedEmployeeIds.length === 0}>پاک کردن</button>
                  </div>
                </div>

                <div className={styles.employeeList} aria-busy={reportRowsLoading}>
                  {reportRowsLoading ? (
                    <div className={styles.emptyState}>در حال آماده‌سازی فهرست کارکنان...</div>
                  ) : visibleEmployees.length ? (
                    visibleEmployees.map((employee) => {
                      const checked = selectedEmployeeSet.has(employee.id);
                      return (
                        <label key={employee.id} className={`${styles.employeeRow} ${checked ? styles.employeeSelected : ""}`}>
                          <input type="checkbox" checked={checked} onChange={() => toggleEmployee(employee.id)} disabled={isGenerating} />
                          <span className={styles.checkboxVisual}>{checked && <Check size={14} aria-hidden />}</span>
                          <span className={styles.employeeIdentity}>
                            <strong>{employee.fullName}</strong>
                            <small>کد ملی: <bdi>{employee.personCode}</bdi></small>
                          </span>
                          <span className={styles.employeeMeta}>
                            <small>{employee.sections.join("، ") || NO_SECTION_LABEL}</small>
                            <small>{employee.shifts.join("، ") || NO_SHIFT_LABEL}</small>
                          </span>
                          <span className={styles.recordBadge}>{toPersianDigits(employee.recordCount)} رکورد</span>
                        </label>
                      );
                    })
                  ) : (
                    <div className={styles.emptyState}>{employeeSearch ? "کارمندی مطابق جست‌وجوی شما پیدا نشد." : "هیچ کارمندی مطابق محدوده انتخاب‌شده وجود ندارد."}</div>
                  )}
                </div>
              </section>

              {scopeValidation && !reportRowsLoading && <div className={styles.validation} role="alert">{scopeValidation}</div>}
            </div>
          )}

          {activeStep === "display" && (
            <div className={styles.stepContent}>
              <div className={styles.sectionHeading}>
                <h3>نوع نمایش اطلاعات</h3>
                <p>نحوه نمایش Durationها در سطرهای روزانه و جمع‌بندی را مشخص کنید.</p>
              </div>
              <div className={styles.choiceGrid}>
                <button type="button" className={`${styles.choiceCard} ${displayMode === "descriptive" ? styles.selected : ""}`} onClick={() => setDisplayMode("descriptive")} disabled={isGenerating} aria-pressed={displayMode === "descriptive"}>
                  <span className={styles.iconBox}><Text size={27} aria-hidden /></span>
                  <span className={styles.choiceCopy}><strong>نسخه توضیحی</strong><small>مثال: ۳ ساعت و ۲۰ دقیقه — مناسب خواندن روزمره</small></span>
                  <span className={styles.selectionMark}>{displayMode === "descriptive" && <Check size={15} aria-hidden />}</span>
                </button>
                <button type="button" className={`${styles.choiceCard} ${displayMode === "statistical" ? styles.selected : ""}`} onClick={() => setDisplayMode("statistical")} disabled={isGenerating} aria-pressed={displayMode === "statistical"}>
                  <span className={styles.iconBox}><BarChart3 size={27} aria-hidden /></span>
                  <span className={styles.choiceCopy}><strong>نسخه عددی</strong><small>مثال: 27:30 — نمایش فشرده و عددی بدون برگشت ساعت‌های بیشتر از ۲۴</small></span>
                  <span className={styles.selectionMark}>{displayMode === "statistical" && <Check size={15} aria-hidden />}</span>
                </button>
              </div>
              {kind === "excel" && displayMode === "statistical" && (
                <div className={styles.infoBanner}>Durationهای غیرمنفی در Excel به‌صورت مقدار عددی با فرمت <bdi>[h]:mm</bdi> ساخته می‌شوند؛ مقادیر منفی به‌صورت signed text حفظ می‌شوند.</div>
              )}
            </div>
          )}

          {activeStep === "pdf" && kind === "pdf" && (
            <div className={styles.stepContent}>
              <div className={styles.sectionHeading}>
                <h3>تنظیمات PDF</h3>
                <p>کیفیت فایل و نحوه استفاده از فضای صفحات دو تنظیم مستقل هستند.</p>
              </div>
              <div className={styles.settingsBlock}>
                <div className={styles.subheading}><Gauge size={19} aria-hidden /><div><strong>کیفیت PDF</strong><small>فقط Resolution و فشرده‌سازی JPEG تغییر می‌کند و هیچ داده‌ای حذف نمی‌شود.</small></div></div>
                <div className={styles.qualityGrid}>
                  {QUALITY_OPTIONS.map((option) => (
                    <button key={option.id} type="button" className={`${styles.qualityCard} ${pdfQuality === option.id ? styles.selected : ""}`} onClick={() => setPdfQuality(option.id)} disabled={isGenerating} aria-pressed={pdfQuality === option.id}>
                      <span className={styles.iconBox}><Gauge size={24} aria-hidden /></span>
                      <span className={styles.choiceCopy}>
                        <span className={styles.qualityTitle}><strong>{option.title}</strong>{option.badge && <em>{option.badge}</em>}</span>
                        <small>{option.description}</small>
                      </span>
                      <span className={styles.selectionMark}>{pdfQuality === option.id && <Check size={15} aria-hidden />}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className={styles.settingsBlock}>
                <div className={styles.subheading}><SlidersHorizontal size={19} aria-hidden /><div><strong>چیدمان صفحات</strong><small>این گزینه فقط نحوه چیدن محتوا را کنترل می‌کند و به کیفیت تصویر ارتباطی ندارد.</small></div></div>
                <div className={styles.choiceGrid}>
                  {DENSITY_OPTIONS.map((option) => (
                    <button key={option.id} type="button" className={`${styles.choiceCard} ${pdfLayoutDensity === option.id ? styles.selected : ""}`} onClick={() => setPdfLayoutDensity(option.id)} disabled={isGenerating} aria-pressed={pdfLayoutDensity === option.id}>
                      <span className={styles.iconBox}><Layers3 size={25} aria-hidden /></span>
                      <span className={styles.choiceCopy}><strong>{option.title}</strong><small>{option.description}</small></span>
                      <span className={styles.selectionMark}>{pdfLayoutDensity === option.id && <Check size={15} aria-hidden />}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeStep === "sections" && (
            <div className={styles.stepContent}>
              <div className={styles.sectionHeadingRow}>
                <div className={styles.sectionHeading}>
                  <h3>بخش‌های گزارش</h3>
                  <p>حداقل یک بخش را انتخاب کنید. «جمع‌بندی» یک Section مستقل است.</p>
                </div>
                <div className={styles.bulkActions}>
                  <button type="button" onClick={() => setSections([...ALL_SECTIONS])} disabled={isGenerating || sections.length === ALL_SECTIONS.length}>انتخاب همه</button>
                  <button type="button" onClick={() => setSections([])} disabled={isGenerating || sections.length === 0}>پاک کردن انتخاب‌ها</button>
                </div>
              </div>
              <div className={styles.sectionsGrid}>
                {SECTION_OPTIONS.map((option) => {
                  const checked = sections.includes(option.id);
                  return (
                    <label key={option.id} className={`${styles.sectionCard} ${checked ? styles.sectionSelected : ""}`}>
                      <input type="checkbox" checked={checked} onChange={() => toggleSection(option.id)} disabled={isGenerating} />
                      <span className={styles.checkboxVisual}>{checked && <Check size={14} aria-hidden />}</span>
                      <span className={styles.sectionIcon}><Layers3 size={21} aria-hidden /></span>
                      <span className={styles.sectionText}><strong>{option.title}</strong><small>{option.description}</small></span>
                    </label>
                  );
                })}
              </div>
              {kind === "print" && hasSections && <div className={styles.infoBanner}>فقط بخش‌های انتخاب‌شده وارد نسخه چاپی می‌شوند؛ انتخاب چاپگر، صفحات و تعداد نسخه در پنجره چاپ مرورگر انجام می‌شود.</div>}
              {!hasSections && <div className={styles.validation} role="alert">حداقل یک بخش برای ساخت گزارش انتخاب کنید.</div>}
            </div>
          )}

          {activeStep === "review" && (
            <div className={styles.stepContent}>
              <div className={styles.sectionHeading}>
                <h3>بررسی و ساخت گزارش</h3>
                <p>تنظیمات نهایی را بررسی کنید. خروجی فقط بعد از کلیک روی دکمه نهایی آماده می‌شود.</p>
              </div>
              <div className={styles.reviewGrid}>
                <div className={styles.reviewItem}><span>نوع خروجی</span><strong>{kind === "pdf" ? "PDF" : kind === "print" ? "چاپگر" : "Excel"}</strong></div>
                <div className={styles.reviewItem}><span>نوع گزارش</span><strong>{DISPLAY_MODE_LABELS[displayMode]}</strong></div>
                <div className={styles.reviewItem}><span>بازه</span><strong aria-label={dateLabel}>{dateRangeDisplay}</strong></div>
                <div className={styles.reviewItem}><span>محدوده کارکنان</span><strong>{employeeScopeLabel}</strong></div>
                <div className={styles.reviewItem}><span>رکوردها</span><strong>{toPersianDigits(scopedRows.length)} رکورد</strong></div>
                <div className={styles.reviewItem}><span>روزهای غیرکاری</span><strong>{includeNonWorkdays ? "نمایش داده شوند" : "حذف شوند"}</strong></div>
                {kind === "pdf" && <div className={styles.reviewItem}><span>کیفیت PDF</span><strong>{QUALITY_LABELS[pdfQuality]}</strong></div>}
                {kind === "pdf" && <div className={styles.reviewItem}><span>چیدمان</span><strong>{DENSITY_LABELS[pdfLayoutDensity]}</strong></div>}
              </div>
              {(selectedEmployeeSectionLabels.length > 0 || selectedEmployeeShiftLabels.length > 0) && (
                <div className={styles.reviewScope}>
                  {selectedEmployeeSectionLabels.length > 0 && <div><span>واحدها</span><strong>{summarizeLabels(selectedEmployeeSectionLabels)}</strong></div>}
                  {selectedEmployeeShiftLabels.length > 0 && <div><span>شیفت‌ها</span><strong>{summarizeLabels(selectedEmployeeShiftLabels)}</strong></div>}
                </div>
              )}
              <div className={styles.reviewSections}>
                <span>بخش‌های انتخاب‌شده گزارش</span>
                <div>{selectedReportSectionLabels.map((label) => <em key={label}>{label}</em>)}</div>
              </div>

              {isGenerating && (
                <div className={styles.progressPanel} aria-live="polite">
                  <div className={styles.progressHeader}>
                    <div><LoaderCircle size={18} className={styles.spinner} aria-hidden /><strong>{progress.message}</strong></div>
                    <bdi>{toPersianDigits(Math.round(progress.percent))}٪</bdi>
                  </div>
                  <div className={styles.progressTrack} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress.percent)}>
                    <span style={{ width: `${Math.max(0, Math.min(100, progress.percent))}%` }} />
                  </div>
                  <small>تا پایان ساخت فایل، پنجره را باز نگه دارید. کنترل‌ها برای جلوگیری از دانلود تکراری موقتاً غیرفعال شده‌اند.</small>
                </div>
              )}

              {!hasScopedData && <div className={styles.validation} role="alert">پس از اعمال بازه و کارکنان انتخاب‌شده، داده‌ای برای خروجی وجود ندارد.</div>}
            </div>
          )}
        </div>

        <footer className={styles.footer}>
          <div className={styles.footerStatus}>
            <span>{isGenerating ? "ساخت گزارش در حال انجام است؛ جزئیات پیشرفت در همین مرحله نمایش داده می‌شود." : `مرحله ${toPersianDigits(activeStepIndex + 1)} از ${toPersianDigits(steps.length)}`}</span>
          </div>
          <div className={styles.footerActions}>
            <button type="button" className={styles.secondaryButton} onClick={handlePrevious} disabled={activeStepIndex === 0 || isGenerating}>
              <ChevronRight size={17} aria-hidden /> مرحله قبل
            </button>
            {!isLastStep ? (
              <button type="button" className={styles.primaryButton} onClick={handleNext} disabled={!canMoveNext || isGenerating}>
                مرحله بعد <ChevronLeft size={17} aria-hidden />
              </button>
            ) : (
              <button type="button" className={styles.primaryButton} onClick={() => void handleGenerate()} disabled={!canGenerate}>
                {isGenerating ? <LoaderCircle size={17} className={styles.spinner} aria-hidden /> : <Layers3 size={17} aria-hidden />}
                {isGenerating ? (kind === "print" ? "در حال آماده‌سازی چاپ..." : "در حال ساخت گزارش...") : (kind === "print" ? "پیش‌نمایش و چاپ" : "ساخت گزارش")}
              </button>
            )}
          </div>
        </footer>
      </section>
    </div>
    </>
  );
};

export default TimesheetReportModal;