"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from "react";
import {
  Activity,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileOutput,
  Gauge,
  Layers3,
  RefreshCw,
  SearchCheck,
  TimerReset,
  Users,
  X,
  CalendarCheck2,
  CalendarClock,
  FileSpreadsheet,
  Printer,
  UserX,
} from "lucide-react";
import Layout from "../components/layout/Layout";
import PersianDatePicker from "../components/ui/PersianDatePicker";
import AGGridTable from "../components/ui/ag-grid-table";
import type { AGGridColumn } from "../components/ui/ag-grid-table/types";
import { toastError } from "../utils/alerts";
import { useCurrentJalali } from "../attendance-reports/hooks";
import TimesheetReportModal, { type TimesheetReportInitialConfig } from "../attendance-reports/components/TimesheetReportModal";
import {
  formatReportDateRange,
  normalizeJalaliDate,
  validateReportDateRange,
  type EmployeeScopeMode,
  type ReportDatePreset,
  type ReportDateRange,
  type ReportGenerationProgress,
  type TimesheetReportConfig,
  type TimesheetReportMetadata,
  type TimesheetReportSection,
  type TimesheetReportSourceRow,
} from "../attendance-reports/utils/timesheetReportExport";
import { fetchTimesheetReportRows } from "../attendance-reports/utils/timesheetReportData";
import { resolveTimesheetReportDatePreset } from "../attendance-reports/utils/timesheetReportDates";
import { buildTimesheetReportAnalytics, formatAnalyticsDuration } from "../attendance-reports/utils/timesheetReportAnalytics";
import {
  formatTimesheetMiddleDetectionsForReport,
  formatTimesheetReportClock,
  getTimesheetReportStatusLabel,
} from "../attendance-reports/utils/timesheetReportPresentation";
import { MetricBars } from "./ReportCenterCharts";
import styles from "./ReportCenter.module.css";

type QuickReportPreset =
  | "this_month"
  | "this_week_performance"
  | "previous_week_performance"
  | "today_attendance"
  | "absence"
  | "overtime"
  | "summary"
  | "attendance";
type DistributionLimit = 5 | 10 | "all";

type EmployeeSummaryGridRow = {
  gridRowId: string;
  fullName: string;
  section: string;
  shift: string;
  workedMinutes: number;
  overtimeMinutes: number;
  delayMinutes: number;
  absenceMinutes: number;
};

type QuickReport = {
  id: QuickReportPreset;
  title: string;
  description: string;
  meta: string;
  icon: typeof CalendarDays;
  sections: TimesheetReportSection[];
  useCurrentDashboardRange: boolean;
  useCurrentOrganizationScope: boolean;
  datePreset?: Exclude<ReportDatePreset, "custom">;
  kind?: TimesheetReportConfig["kind"];
  includeNonWorkdays?: boolean;
  includeAbsent?: boolean;
};

const DATE_PRESETS: readonly { id: Exclude<ReportDatePreset, "custom">; label: string }[] = [
  { id: "today", label: "امروز" },
  { id: "this_week", label: "این هفته" },
  { id: "previous_week", label: "هفته قبل" },
  { id: "this_month", label: "این ماه" },
  { id: "previous_month", label: "ماه قبل" },
];

const ALL_REPORT_SECTIONS: TimesheetReportSection[] = ["attendance", "work", "absence", "summary"];

const QUICK_REPORTS: readonly QuickReport[] = [
  {
    id: "this_month",
    title: "گزارش کامل ماه جاری",
    description: "تمام بخش‌های گزارش برای همه کارکنان در ماه جاری.",
    meta: "ماه جاری • کامل • Excel",
    icon: CalendarDays,
    sections: ALL_REPORT_SECTIONS,
    useCurrentDashboardRange: false,
    useCurrentOrganizationScope: false,
    datePreset: "this_month",
    kind: "excel",
  },
  {
    id: "today_attendance",
    title: "تردد امروز",
    description: "ورود، خروج و اطلاعات حضور امروز با محدوده سازمانی فعلی.",
    meta: "امروز • حضور و تردد • Excel",
    icon: CalendarCheck2,
    sections: ["attendance"],
    useCurrentDashboardRange: false,
    useCurrentOrganizationScope: true,
    datePreset: "today",
    kind: "excel",
  },
  {
    id: "this_week_performance",
    title: "عملکرد هفته جاری",
    description: "کارکرد و جمع‌بندی هفته جاری برای واحد و شیفت‌های انتخاب‌شده.",
    meta: "این هفته • کارکرد + جمع‌بندی • PDF",
    icon: BarChart3,
    sections: ["work", "summary"],
    useCurrentDashboardRange: false,
    useCurrentOrganizationScope: true,
    datePreset: "this_week",
    kind: "pdf",
  },
  {
    id: "previous_week_performance",
    title: "عملکرد هفته قبل",
    description: "کارکرد و جمع‌بندی هفته قبل برای مقایسه سریع با وضعیت جاری.",
    meta: "هفته قبل • کارکرد + جمع‌بندی • Excel",
    icon: CalendarClock,
    sections: ["work", "summary"],
    useCurrentDashboardRange: false,
    useCurrentOrganizationScope: true,
    datePreset: "previous_week",
    kind: "excel",
  },
  {
    id: "absence",
    title: "غیبت و مرخصی",
    description: "غیبت، مرخصی، مأموریت و جمع‌بندی در محدوده فعلی Dashboard.",
    meta: "محدوده فعلی • غیبت + جمع‌بندی • PDF",
    icon: UserX,
    sections: ["absence", "summary"],
    useCurrentDashboardRange: true,
    useCurrentOrganizationScope: true,
    kind: "pdf",
  },
  {
    id: "overtime",
    title: "کارکرد و اضافه‌کاری",
    description: "تمرکز روی ساعات کارکرد و اطلاعات مرتبط با اضافه‌کاری در محدوده فعلی.",
    meta: "محدوده فعلی • کارکرد • Excel",
    icon: Gauge,
    sections: ["work"],
    useCurrentDashboardRange: true,
    useCurrentOrganizationScope: true,
    kind: "excel",
  },
  {
    id: "attendance",
    title: "حضور و تردد محدوده فعلی",
    description: "فقط جزئیات حضور و تردد برای بازه، واحد و شیفت‌های انتخاب‌شده.",
    meta: "محدوده فعلی • حضور و تردد • چاپ",
    icon: Printer,
    sections: ["attendance"],
    useCurrentDashboardRange: true,
    useCurrentOrganizationScope: true,
    kind: "print",
  },
  {
    id: "summary",
    title: "خلاصه مدیریتی",
    description: "فقط بخش جمع‌بندی برای مرور سریع وضعیت محدوده انتخاب‌شده.",
    meta: "محدوده فعلی • جمع‌بندی • PDF",
    icon: FileSpreadsheet,
    sections: ["summary"],
    useCurrentDashboardRange: true,
    useCurrentOrganizationScope: true,
    kind: "pdf",
  },
];

const rangeKey = (
  range: Pick<ReportDateRange, "from" | "to">,
  includeNonWorkdays: boolean,
  includeAbsent: boolean,
): string => `${normalizeJalaliDate(range.from)}|${normalizeJalaliDate(range.to)}|${includeNonWorkdays ? "1" : "0"}|${includeAbsent ? "1" : "0"}`;

const normalizeFilterValue = (value: string | null | undefined, fallback: string): string => String(value ?? "").trim() || fallback;

const createEmployeeScopeMode = (sections: readonly string[], shifts: readonly string[]): EmployeeScopeMode => {
  if (sections.length && shifts.length) return "sections_and_shifts";
  if (sections.length) return "sections";
  if (shifts.length) return "shifts";
  return "all";
};

export default function ReportCenterPage() {
  const currentJalali = useCurrentJalali();
  const currentDate = `${currentJalali.year}-${String(currentJalali.month).padStart(2, "0")}-${String(currentJalali.day).padStart(2, "0")}`;
  const initialDateRange = useMemo<ReportDateRange>(
    () => resolveTimesheetReportDatePreset("this_month", currentDate, { preset: "today", from: currentDate, to: currentDate }),
    [currentDate],
  );

  const [dateRange, setDateRange] = useState<ReportDateRange>(initialDateRange);
  const [includeNonWorkdays, setIncludeNonWorkdays] = useState(true);
  const [rows, setRows] = useState<readonly TimesheetReportSourceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedSections, setSelectedSections] = useState<string[]>([]);
  const [selectedShifts, setSelectedShifts] = useState<string[]>([]);
  const [distributionLimit, setDistributionLimit] = useState<DistributionLimit>(5);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportInitialConfig, setReportInitialConfig] = useState<TimesheetReportInitialConfig | null>(null);
  const [reportExporting, setReportExporting] = useState(false);
  const [reportProgress, setReportProgress] = useState<ReportGenerationProgress | null>(null);
  const cacheRef = useRef<Map<string, readonly TimesheetReportSourceRow[]>>(new Map());
  const abortRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef(0);

  const fetchRange = useCallback(
    async (
      range: ReportDateRange,
      options: { includeNonWorkdays: boolean; includeAbsent: boolean },
      signal?: AbortSignal,
    ): Promise<readonly TimesheetReportSourceRow[]> =>
      fetchTimesheetReportRows(
        {
          period: "custom",
          from: normalizeJalaliDate(range.from),
          to: normalizeJalaliDate(range.to),
          includeNonWorkdays: options.includeNonWorkdays,
          includeAbsent: options.includeAbsent,
        },
        signal,
      ),
    [],
  );

  const loadDashboardRange = useCallback(
    async (range: ReportDateRange, nonWorkdays: boolean, force = false): Promise<void> => {
      const validation = validateReportDateRange(range);
      if (validation) {
        setRows([]);
        setLoadError(validation);
        setLoading(false);
        return;
      }

      const includeAbsent = true;
      const key = rangeKey(range, nonWorkdays, includeAbsent);
      const cached = !force ? cacheRef.current.get(key) : undefined;
      if (cached) {
        setRows(cached);
        setLoadError(null);
        setLoading(false);
        return;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      const requestId = requestIdRef.current + 1;
      requestIdRef.current = requestId;
      setLoading(true);
      setLoadError(null);

      try {
        const loadedRows = await fetchRange(range, { includeNonWorkdays: nonWorkdays, includeAbsent }, controller.signal);
        if (controller.signal.aborted || requestIdRef.current !== requestId) return;
        cacheRef.current.set(key, loadedRows);
        setRows(loadedRows);
      } catch (error: unknown) {
        if (controller.signal.aborted || requestIdRef.current !== requestId) return;
        const message = error instanceof Error ? error.message : "خطا در دریافت اطلاعات مرکز گزارش‌گیری";
        setRows([]);
        setLoadError(message);
        toastError(message, "مرکز گزارش‌گیری");
      } finally {
        if (!controller.signal.aborted && requestIdRef.current === requestId) setLoading(false);
      }
    },
    [fetchRange],
  );

  useEffect(() => {
    void loadDashboardRange(dateRange, includeNonWorkdays);
    return () => abortRef.current?.abort();
  }, [dateRange, includeNonWorkdays, loadDashboardRange]);

  const availableSections = useMemo(
    () => Array.from(new Set(rows.map((row) => normalizeFilterValue(row.section_name, "بدون واحد")))).sort((a, b) => a.localeCompare(b, "fa")),
    [rows],
  );
  const selectedSectionSet = useMemo(() => new Set(selectedSections), [selectedSections]);
  const rowsAfterSection = useMemo(
    () => selectedSections.length ? rows.filter((row) => selectedSectionSet.has(normalizeFilterValue(row.section_name, "بدون واحد"))) : rows,
    [rows, selectedSectionSet, selectedSections.length],
  );
  const availableShifts = useMemo(
    () => Array.from(new Set(rowsAfterSection.map((row) => normalizeFilterValue(row.shift_name, "بدون شیفت")))).sort((a, b) => a.localeCompare(b, "fa")),
    [rowsAfterSection],
  );
  const selectedShiftSet = useMemo(() => new Set(selectedShifts), [selectedShifts]);
  const dashboardRows = useMemo(
    () => selectedShifts.length ? rowsAfterSection.filter((row) => selectedShiftSet.has(normalizeFilterValue(row.shift_name, "بدون شیفت"))) : rowsAfterSection,
    [rowsAfterSection, selectedShiftSet, selectedShifts.length],
  );

  useEffect(() => {
    setSelectedSections((current) => current.filter((item) => availableSections.includes(item)));
  }, [availableSections]);
  useEffect(() => {
    setSelectedShifts((current) => current.filter((item) => availableShifts.includes(item)));
  }, [availableShifts]);

  const analytics = useMemo(() => buildTimesheetReportAnalytics(dashboardRows, dateRange), [dashboardRows, dateRange]);
  const reportDateLabel = formatReportDateRange(dateRange);

  const scopeStats = useMemo(() => {
    const dates = new Set<string>();
    const sections = new Set<string>();
    const shifts = new Set<string>();
    dashboardRows.forEach((row) => {
      const date = normalizeJalaliDate(row.date_jalali);
      if (date) dates.add(date);
      sections.add(normalizeFilterValue(row.section_name, "بدون واحد"));
      shifts.add(normalizeFilterValue(row.shift_name, "بدون شیفت"));
    });
    return {
      rowCount: dashboardRows.length,
      dateCount: dates.size,
      sectionCount: sections.size,
      shiftCount: shifts.size,
    };
  }, [dashboardRows]);

  const averageWorkedPerEmployee = analytics.kpis.employeeCount
    ? Math.round(analytics.kpis.totalWorkedMinutes / analytics.kpis.employeeCount)
    : 0;
  const averageWorkedPerDataDay = scopeStats.dateCount
    ? Math.round(analytics.kpis.totalWorkedMinutes / scopeStats.dateCount)
    : 0;

  const applyDistributionLimit = useCallback(<T,>(items: readonly T[]): readonly T[] => {
    if (distributionLimit === "all") return items;
    return items.slice(0, distributionLimit);
  }, [distributionLimit]);

  const visibleSectionWorked = useMemo(() => applyDistributionLimit(analytics.sectionWorked), [analytics.sectionWorked, applyDistributionLimit]);
  const visibleSectionEmployees = useMemo(() => applyDistributionLimit(analytics.sectionEmployeeDistribution), [analytics.sectionEmployeeDistribution, applyDistributionLimit]);
  const visibleShifts = useMemo(() => applyDistributionLimit(analytics.shiftDistribution), [analytics.shiftDistribution, applyDistributionLimit]);

  const employeeGridRows = useMemo<EmployeeSummaryGridRow[]>(
    () =>
      analytics.employeeSummary.map((employee, index) => ({
        gridRowId: `${String(employee.id ?? "employee")}-${index}`,
        fullName: employee.fullName || "—",
        section: employee.section || "—",
        shift: employee.shift || "—",
        workedMinutes: Number(employee.workedMinutes ?? 0),
        overtimeMinutes: Number(employee.overtimeMinutes ?? 0),
        delayMinutes: Number(employee.delayMinutes ?? 0),
        absenceMinutes: Number(employee.absenceMinutes ?? 0),
      })),
    [analytics.employeeSummary],
  );

  const employeeColumns = useMemo<AGGridColumn<EmployeeSummaryGridRow>[]>(
    () => [
      { field: "fullName", headerName: "کارمند", minWidth: 190, flex: 1.25, filter: true, sortable: true },
      { field: "section", headerName: "واحد", minWidth: 145, flex: 1, filter: true, sortable: true },
      { field: "shift", headerName: "شیفت", minWidth: 135, flex: 0.9, filter: true, sortable: true },
      {
        field: "workedMinutes",
        headerName: "کارکرد",
        minWidth: 125,
        fieldType: "number",
        filter: "agNumberColumnFilter",
        sortable: true,
        sort: "desc",
        valueFormatter: ({ value }) => formatAnalyticsDuration(Number(value ?? 0)),
      },
      {
        field: "overtimeMinutes",
        headerName: "اضافه‌کاری",
        minWidth: 125,
        fieldType: "number",
        filter: "agNumberColumnFilter",
        sortable: true,
        valueFormatter: ({ value }) => formatAnalyticsDuration(Number(value ?? 0)),
      },
      {
        field: "delayMinutes",
        headerName: "تأخیر",
        minWidth: 115,
        fieldType: "number",
        filter: "agNumberColumnFilter",
        sortable: true,
        valueFormatter: ({ value }) => formatAnalyticsDuration(Number(value ?? 0)),
      },
      {
        field: "absenceMinutes",
        headerName: "غیبت",
        minWidth: 115,
        fieldType: "number",
        filter: "agNumberColumnFilter",
        sortable: true,
        valueFormatter: ({ value }) => formatAnalyticsDuration(Number(value ?? 0)),
      },
    ],
    [],
  );

  const setPreset = (preset: Exclude<ReportDatePreset, "custom">) => {
    setDateRange((current) => resolveTimesheetReportDatePreset(preset, currentDate, current));
  };

  const buildOrganizationPreset = useCallback(
    (useCurrentScope: boolean): Pick<TimesheetReportInitialConfig, "employeeScopeMode" | "employeeSections" | "employeeShifts"> =>
      useCurrentScope
        ? {
            employeeScopeMode: createEmployeeScopeMode(selectedSections, selectedShifts),
            employeeSections: [...selectedSections],
            employeeShifts: [...selectedShifts],
          }
        : { employeeScopeMode: "all", employeeSections: [], employeeShifts: [] },
    [selectedSections, selectedShifts],
  );

  const openNewReport = useCallback(() => {
    setReportInitialConfig({
      datePreset: "this_month",
      employeeScopeMode: "all",
      employeeSections: [],
      employeeShifts: [],
      sections: [...ALL_REPORT_SECTIONS],
      includeNonWorkdays: true,
      includeAbsent: true,
      initialStep: "kind",
    });
    setReportModalOpen(true);
  }, []);

  const openReportFromDashboardScope = useCallback(() => {
    setReportInitialConfig({
      kind: "excel",
      dateRange: { ...dateRange },
      ...buildOrganizationPreset(true),
      sections: [...ALL_REPORT_SECTIONS],
      includeNonWorkdays,
      includeAbsent: true,
      initialStep: "review",
    });
    setReportModalOpen(true);
  }, [buildOrganizationPreset, dateRange, includeNonWorkdays]);

  const openQuickReport = useCallback(
    (quick: QuickReport) => {
      setReportInitialConfig({
        kind: quick.kind ?? "excel",
        ...(quick.useCurrentDashboardRange
          ? { dateRange: { ...dateRange } }
          : { datePreset: quick.datePreset ?? ("this_month" as const) }),
        ...buildOrganizationPreset(quick.useCurrentOrganizationScope),
        sections: [...quick.sections],
        includeNonWorkdays: quick.includeNonWorkdays ?? includeNonWorkdays,
        includeAbsent: quick.includeAbsent ?? true,
        initialStep: "review",
      });
      setReportModalOpen(true);
    },
    [buildOrganizationPreset, dateRange, includeNonWorkdays],
  );

  const loadRowsForModal = useCallback(
    async (
      range: ReportDateRange,
      options: { includeNonWorkdays: boolean; includeAbsent: boolean },
      signal: AbortSignal,
    ): Promise<readonly TimesheetReportSourceRow[]> => {
      const key = rangeKey(range, options.includeNonWorkdays, options.includeAbsent);
      const cached = cacheRef.current.get(key);
      if (cached) return cached;
      const loadedRows = await fetchRange(range, options, signal);
      cacheRef.current.set(key, loadedRows);
      return loadedRows;
    },
    [fetchRange],
  );

  const handleReportExport = async (config: TimesheetReportConfig, resolvedRows: readonly TimesheetReportSourceRow[]) => {
    if (reportExporting) return;
    setReportExporting(true);
    setReportProgress({ percent: 0, stage: "preparing", message: "در حال آماده‌سازی گزارش..." });
    try {
      const reportModule = await import("../attendance-reports/utils/timesheetReportExport");
      const scopedRows = reportModule.filterTimesheetReportRows(resolvedRows, config);
      if (!scopedRows.length) throw new Error("پس از اعمال محدوده گزارش، داده‌ای برای خروجی وجود ندارد.");

      const periodStart = normalizeJalaliDate(config.dateRange.from);
      const periodEnd = normalizeJalaliDate(config.dateRange.to);
      const periodLabel = periodStart === periodEnd ? `تاریخ ${formatReportDateRange(config.dateRange)}` : `بازه ${formatReportDateRange(config.dateRange)}`;
      const metadata: TimesheetReportMetadata = {
        periodLabel,
        generatedAtJalali: normalizeJalaliDate(currentDate),
        includeNonWorkdays: config.includeNonWorkdays,
        includeAbsent: config.includeAbsent,
        fileBaseName: periodStart === periodEnd ? `گزارش-کارکرد-روزانه-${periodStart}` : `گزارش-کارکرد-از-${periodStart}-تا-${periodEnd}`,
        activeFiltersLabel: `مرکز گزارش‌گیری | ${periodLabel}${config.employeeSections.length ? ` | واحد: ${config.employeeSections.join("، ")}` : ""}${config.employeeShifts.length ? ` | شیفت: ${config.employeeShifts.join("، ")}` : ""} | روزهای غیرکاری: ${config.includeNonWorkdays ? "نمایش" : "حذف"}`,
      };
      const options = {
        getStatusLabel: getTimesheetReportStatusLabel,
        formatClock: formatTimesheetReportClock,
        formatMiddleDetections: formatTimesheetMiddleDetectionsForReport,
      };

      if (config.kind === "excel") {
        await reportModule.exportTimesheetExcel(scopedRows, metadata, options, config, setReportProgress);
      } else if (config.kind === "pdf") {
        await reportModule.exportTimesheetPdf(scopedRows, metadata, options, config, setReportProgress);
      } else {
        await reportModule.printTimesheetReport(scopedRows, metadata, options, config, setReportProgress);
      }
      setReportModalOpen(false);
      setReportInitialConfig(null);
    } catch (error: unknown) {
      toastError(error instanceof Error ? error.message : "ساخت گزارش با خطا مواجه شد.", "گزارش‌گیری");
    } finally {
      setReportExporting(false);
      setReportProgress(null);
    }
  };

  const toggleFilter = (value: string, setter: Dispatch<SetStateAction<string[]>>) => {
    setter((current) => current.includes(value) ? current.filter((item) => item !== value) : [...current, value]);
  };

  const hasOrganizationFilters = selectedSections.length > 0 || selectedShifts.length > 0;

  return (
    <Layout title="مرکز گزارش‌گیری" subtitle="تحلیل وضعیت حضور و غیاب و ساخت گزارش‌های مدیریتی" showHeader showFooter={false}>
      <main className={styles.page} dir="rtl">
        <section className={styles.hero}>
          <div className={styles.heroCopy}>
            <span className={styles.eyebrow}>Reporting Dashboard</span>
            <h1>مرکز گزارش‌گیری</h1>
            <p>داده‌های واقعی حضور و غیاب را تحلیل کنید و بدون خروج از این صفحه، گزارش Excel، PDF یا نسخه چاپی بسازید.</p>
          </div>
          <button type="button" className={styles.primaryAction} onClick={openNewReport}>
            <FileOutput size={19} aria-hidden />
            ساخت گزارش جدید
          </button>
        </section>

        <section className={styles.filterPanel} aria-label="فیلترهای مرکز گزارش‌گیری">
          <div className={styles.filterHeading}>
            <div><SearchCheck size={20} aria-hidden /><span>محدوده تحلیل</span></div>
            <bdi dir="ltr">{reportDateLabel}</bdi>
          </div>
          <div className={styles.datePresets}>
            {DATE_PRESETS.map((preset) => (
              <button key={preset.id} type="button" className={dateRange.preset === preset.id ? styles.presetActive : styles.presetButton} onClick={() => setPreset(preset.id)} disabled={loading}>
                {preset.label}
              </button>
            ))}
            <button type="button" className={dateRange.preset === "custom" ? styles.presetActive : styles.presetButton} onClick={() => setDateRange((current) => ({ ...current, preset: "custom" }))} disabled={loading}>
              بازه سفارشی
            </button>
          </div>
          {dateRange.preset === "custom" && (
            <div className={styles.customDates}>
              <PersianDatePicker value={dateRange.from} onChange={(value) => setDateRange((current) => ({ ...current, preset: "custom", from: normalizeJalaliDate(value) }))} label="از تاریخ" />
              <PersianDatePicker value={dateRange.to} onChange={(value) => setDateRange((current) => ({ ...current, preset: "custom", to: normalizeJalaliDate(value) }))} label="تا تاریخ" />
            </div>
          )}
          <div className={styles.scopeFilters}>
            <details className={styles.filterDropdown}>
              <summary>واحد {selectedSections.length ? `(${selectedSections.length})` : "(همه)"}</summary>
              <div className={styles.filterMenu}>
                <button type="button" onClick={() => setSelectedSections([])}>همه واحدها</button>
                {availableSections.map((section) => (
                  <label key={section}><input type="checkbox" checked={selectedSections.includes(section)} onChange={() => toggleFilter(section, setSelectedSections)} /><span>{section}</span></label>
                ))}
              </div>
            </details>
            <details className={styles.filterDropdown}>
              <summary>شیفت {selectedShifts.length ? `(${selectedShifts.length})` : "(همه)"}</summary>
              <div className={styles.filterMenu}>
                <button type="button" onClick={() => setSelectedShifts([])}>همه شیفت‌ها</button>
                {availableShifts.map((shift) => (
                  <label key={shift}><input type="checkbox" checked={selectedShifts.includes(shift)} onChange={() => toggleFilter(shift, setSelectedShifts)} /><span>{shift}</span></label>
                ))}
              </div>
            </details>
            <label className={styles.dashboardToggle}>
              <input type="checkbox" checked={includeNonWorkdays} onChange={(event) => setIncludeNonWorkdays(event.target.checked)} disabled={loading} />
              <span className={styles.dashboardToggleBox}>{includeNonWorkdays && <CheckCircle2 size={14} aria-hidden />}</span>
              <span>نمایش روزهای غیرکاری</span>
            </label>
            <button type="button" className={styles.refreshButton} onClick={() => void loadDashboardRange(dateRange, includeNonWorkdays, true)} disabled={loading} title="دریافت مجدد داده‌های این بازه">
              <RefreshCw size={17} className={loading ? styles.spin : undefined} aria-hidden />
              بروزرسانی
            </button>
            <button type="button" className={styles.rangeReportButton} onClick={openReportFromDashboardScope} disabled={loading || !!loadError || !dashboardRows.length}>
              گزارش از این محدوده
            </button>
          </div>
          {hasOrganizationFilters && (
            <div className={styles.activeFilters} aria-label="فیلترهای فعال سازمانی">
              <span>فیلترهای فعال:</span>
              {selectedSections.map((section) => <button key={`section-${section}`} type="button" onClick={() => toggleFilter(section, setSelectedSections)}>واحد: {section} ×</button>)}
              {selectedShifts.map((shift) => <button key={`shift-${shift}`} type="button" onClick={() => toggleFilter(shift, setSelectedShifts)}>شیفت: {shift} ×</button>)}
              <button type="button" className={styles.clearFiltersButton} onClick={() => { setSelectedSections([]); setSelectedShifts([]); }}>پاک کردن همه</button>
            </div>
          )}
        </section>

        {loading ? (
          <section className={styles.dashboardSkeleton} aria-label="در حال دریافت اطلاعات">
            <div className={styles.skeletonKpis}>{Array.from({ length: 6 }, (_, index) => <span key={index} />)}</div>
            <div className={styles.skeletonCharts}><span /><span /><span /><span /></div>
            <div className={styles.skeletonTable} />
          </section>
        ) : loadError ? (
          <section className={styles.stateCard}>
            <Activity size={28} aria-hidden />
            <h2>دریافت اطلاعات انجام نشد</h2>
            <p>{loadError}</p>
            <button type="button" className={styles.secondaryAction} onClick={() => void loadDashboardRange(dateRange, includeNonWorkdays, true)}>تلاش مجدد</button>
          </section>
        ) : !dashboardRows.length ? (
          <section className={styles.stateCard}>
            <CalendarDays size={28} aria-hidden />
            <h2>داده‌ای برای تحلیل وجود ندارد</h2>
            <p>برای بازه و فیلترهای انتخاب‌شده اطلاعاتی پیدا نشد. بازه یا محدوده واحد و شیفت را تغییر دهید.</p>
          </section>
        ) : (
          <>
            <section className={styles.kpiGrid} aria-label="شاخص‌های کلیدی">
              <article className={styles.kpiCard}><span><Users size={19} aria-hidden /></span><div><small>کارکنان</small><strong>{analytics.kpis.employeeCount.toLocaleString("fa-IR")}</strong><em>نفر در محدوده تحلیل</em></div></article>
              <article className={styles.kpiCard}><span><CheckCircle2 size={19} aria-hidden /></span><div><small>رکوردهای حضور</small><strong>{analytics.kpis.presentRecords.toLocaleString("fa-IR")}</strong><em>وضعیت حاضر</em></div></article>
              <article className={styles.kpiCard}><span><Clock3 size={19} aria-hidden /></span><div><small>مجموع کارکرد</small><strong><bdi dir="ltr">{formatAnalyticsDuration(analytics.kpis.totalWorkedMinutes)}</bdi></strong><em>کارکرد خالص ثبت‌شده</em></div></article>
              <article className={styles.kpiCard}><span><Gauge size={19} aria-hidden /></span><div><small>مجموع اضافه‌کاری</small><strong><bdi dir="ltr">{formatAnalyticsDuration(analytics.kpis.totalOvertimeMinutes)}</bdi></strong><em>عادی + تعطیل</em></div></article>
              <article className={styles.kpiCard}><span><TimerReset size={19} aria-hidden /></span><div><small>میانگین کارکرد هر کارمند</small><strong><bdi dir="ltr">{formatAnalyticsDuration(averageWorkedPerEmployee)}</bdi></strong><em>در کل بازه انتخاب‌شده</em></div></article>
              <article className={styles.kpiCard}><span><Activity size={19} aria-hidden /></span><div><small>کارکرد سازمان / روز</small><strong><bdi dir="ltr">{formatAnalyticsDuration(averageWorkedPerDataDay)}</bdi></strong><em>میانگین مجموع کارکرد در روزهای دارای داده</em></div></article>
            </section>

            <section className={styles.scopeSnapshot} aria-label="خلاصه محدوده داده">
              <div><span>رکوردهای تحلیل</span><strong>{scopeStats.rowCount.toLocaleString("fa-IR")}</strong></div>
              <div><span>روزهای دارای داده</span><strong>{scopeStats.dateCount.toLocaleString("fa-IR")}</strong></div>
              <div><span>واحدهای پوشش‌داده‌شده</span><strong>{scopeStats.sectionCount.toLocaleString("fa-IR")}</strong></div>
              <div><span>شیفت‌های پوشش‌داده‌شده</span><strong>{scopeStats.shiftCount.toLocaleString("fa-IR")}</strong></div>
            </section>

            <div className={styles.visualToolbar}>
              <div>
                <strong>نمای تحلیلی</strong>
                <span>نمودارها فشرده شده‌اند تا مقایسه سریع‌تر باشد؛ اطلاعات دقیق با Hover در دسترس است.</span>
              </div>
              <div className={styles.segmentedControl} aria-label="تعداد موارد نمودارهای سازمانی">
                {([5, 10, "all"] as const).map((limit) => (
                  <button key={String(limit)} type="button" className={distributionLimit === limit ? styles.segmentedActive : undefined} onClick={() => setDistributionLimit(limit)}>
                    {limit === "all" ? "همه" : `${limit.toLocaleString("fa-IR")} برتر`}
                  </button>
                ))}
              </div>
            </div>

            <section className={styles.chartGrid}>
              <article className={styles.chartCard}>
                <div className={styles.cardHeading}><div><Users size={19} aria-hidden /><span><strong>ترکیب شیفت‌ها</strong><small>تعداد کارکنان یکتا در شیفت‌ها</small></span></div></div>
                <MetricBars data={visibleShifts} />
              </article>
              <article className={styles.chartCard}>
                <div className={styles.cardHeading}><div><Layers3 size={19} aria-hidden /><span><strong>کارکرد واحدها</strong><small>مجموع کارکرد خالص به تفکیک واحد</small></span></div></div>
                <MetricBars data={visibleSectionWorked} duration />
              </article>
              <article className={styles.chartCard}>
                <div className={styles.cardHeading}><div><Users size={19} aria-hidden /><span><strong>اندازه واحدها</strong><small>تعداد کارکنان یکتا در هر واحد</small></span></div></div>
                <MetricBars data={visibleSectionEmployees} />
              </article>
              <article className={`${styles.chartCard} ${styles.decisionCard}`}>
                <div className={styles.cardHeading}><div><SearchCheck size={19} aria-hidden /><span><strong>جمع‌بندی مدیریتی</strong><small>چهار عدد مستقیم از همین داده‌ها</small></span></div></div>
                <div className={styles.decisionStats}>
                  <div><span>میانگین کارکرد / کارمند</span><strong><bdi dir="ltr">{formatAnalyticsDuration(averageWorkedPerEmployee)}</bdi></strong></div>
                  <div><span>میانگین کارکرد سازمان / روز</span><strong><bdi dir="ltr">{formatAnalyticsDuration(averageWorkedPerDataDay)}</bdi></strong></div>
                  <div><span>بیشترین کارکرد واحد</span><strong>{analytics.sectionWorked[0]?.label ?? "—"}</strong></div>
                  <div><span>پرتعدادترین شیفت</span><strong>{analytics.shiftDistribution[0]?.label ?? "—"}</strong></div>
                </div>
              </article>
            </section>

            <section
              aria-label="جدول خلاصه کارکنان"
              style={{
                width: "100%",
                minWidth: 0,
                height: "clamp(600px, 72vh, 780px)",
                minHeight: 600,
                position: "relative",
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
                marginTop: 24,
              }}
            >
              <AGGridTable<EmployeeSummaryGridRow>
                key={`report-center-employee-grid-${normalizeJalaliDate(dateRange.from)}-${normalizeJalaliDate(dateRange.to)}-${selectedSections.join("|")}-${selectedShifts.join("|")}-${employeeGridRows.length}`}
                data={employeeGridRows}
                dataVersion={`${normalizeJalaliDate(dateRange.from)}|${normalizeJalaliDate(dateRange.to)}|${selectedSections.join("|")}|${selectedShifts.join("|")}|${employeeGridRows.length}`}
                columns={employeeColumns}
                getRowId={(row) => row.gridRowId}
                title=""
                lang="fa"
                loading={false}
                rowModelType="clientSide"
                withSearch={true}
                withPagination={true}
                pageSize={25}
                pageSizeOptions={[10, 25, 50, 100, 250]}
                withStats={false}
                withSelection={false}
                withPivot={false}
                withExcelExport={false}
                withCsvExport={false}
                withRefresh={false}
                withColumnFit={false}
                withSidebar={false}
                withGrouping={false}
                withSavedViews={false}
                showLayoutControls={false}
                showFontControls={false}
                autoPersistColumnState={false}
                autoRestoreColumnState={false}
                persistQuickFilter={false}
                minGridHeight={520}
                rowHeight={50}
                headerHeight={38}
                className="h-full min-h-0 w-full"
                onGridReady={(event) => {
                  event.api.setFilterModel?.(null);
                  event.api.setGridOption?.("quickFilterText", "");
                  event.api.setGridOption?.("rowData", employeeGridRows);
                  event.api.refreshClientSideRowModel?.("everything");
                  event.api.refreshCells?.({ force: true });
                  event.api.resetRowHeights?.();
                  window.requestAnimationFrame(() => {
                    (event.api as unknown as { doLayout?: () => void }).doLayout?.();
                    event.api.redrawRows?.();
                  });
                }}
                visualDensity="compact"
                designVariant="minimal"
                showGridWhenEmpty
              />
            </section>
          </>
        )}

        <section className={styles.section} style={{ position: "relative", zIndex: 0, marginTop: 24, clear: "both" }}>
          <div className={styles.sectionHeader}>
            <div><span className={styles.sectionKicker}>Presetهای واقعی</span><h2>گزارش‌های سریع</h2></div>
            <span className={styles.sectionNote}>هر میانبر Config مشخصی را اعمال می‌کند و مستقیماً مرحله «بررسی و ساخت» را باز می‌کند؛ با «مرحله قبل» می‌توانید هر گزینه را تغییر دهید.</span>
          </div>
          <div className={styles.quickGrid}>
            {QUICK_REPORTS.map((report) => {
              const Icon = report.icon;
              return (
                <button key={report.id} type="button" className={styles.quickCard} onClick={() => openQuickReport(report)}>
                  <span className={styles.quickIcon}><Icon size={21} aria-hidden /></span>
                  <span className={styles.quickCopy}>
                    <strong>{report.title}</strong>
                    <small>{report.description}</small>
                    <span style={{ marginTop: 6, fontSize: "var(--app-font-size-2xs)", opacity: 0.72, fontWeight: 700 }}>{report.meta}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {reportModalOpen && !reportExporting && (
          <button
            type="button"
            onClick={() => {
              setReportModalOpen(false);
              setReportInitialConfig(null);
            }}
            aria-label="بستن پنجره ساخت گزارش"
            title="خروج از ساخت گزارش"
            style={{
              position: "fixed",
              top: 18,
              left: 18,
              zIndex: 2147483647,
              width: 44,
              height: 44,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 12,
              border: "1px solid rgba(15,23,42,.18)",
              background: "#ffffff",
              color: "#0f172a",
              boxShadow: "0 10px 30px rgba(15,23,42,.22)",
              cursor: "pointer",
            }}
          >
            <X size={24} strokeWidth={2.4} aria-hidden />
          </button>
        )}

        <TimesheetReportModal
          open={reportModalOpen}
          sourceRows={rows}
          initialDateRange={dateRange}
          currentJalaliDate={currentDate}
          sourceDataOptions={{ includeNonWorkdays, includeAbsent: true }}
          initialConfig={reportInitialConfig}
          loadRowsForDateRange={loadRowsForModal}
          isGenerating={reportExporting}
          generationProgress={reportProgress}
          onClose={() => {
            if (!reportExporting) {
              setReportModalOpen(false);
              setReportInitialConfig(null);
            }
          }}
          onGenerate={handleReportExport}
        />
      </main>
    </Layout>
  );
}