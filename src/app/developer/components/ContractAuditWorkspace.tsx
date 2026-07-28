"use client";

import {
  AlertOctagon,
  Ban,
  CheckCircle2,
  ClipboardCheck,
  DatabaseZap,
  Download,
  FileJson,
  FileText,
  History,
  ListChecks,
  PauseCircle,
  Play,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  TriangleAlert,
  XCircle,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import AGGridTable from "../../components/ui/ag-grid-table";
import type { AGGridColumn } from "../../components/ui/ag-grid-table/types";
import ComboBox from "../../components/ui/ComboBox";
import { toastError, toastInfo, toastSuccess } from "../../utils/alerts";
import { formatBrowserLocalDateTime } from "../../utils/dateUtils";
import type { DeveloperEndpoint } from "../types";
import styles from "../Developer.module.css";
import { backendContractSnapshot } from "../contracts/backend-contract.generated";
import {
  auditFrontendContracts,
  calculateAuditSummary,
  issuesToCsv,
  issuesToMarkdown,
  issueToDetailRows,
} from "../contracts/audit";
import { createDeveloperGridDataVersion } from "../utils";
import { normalizeAuditRowsForGrid } from "../contracts/auditGrid";
import {
  runCrudModule,
  runSafeAuditQueue,
  type ContractRequestExecutor,
} from "../contracts/crud";
import { frontendContractRegistry } from "../contracts/registry";
import {
  buildBackendAuditModules,
  mapLegacyContractKeysToBackendModules,
  selectFrontendContractsForBackendModules,
  type BackendAuditModule,
} from "../contracts/backendModules";
import { executeDeveloperEndpointRequest, executeDeveloperWebSocketSmoke } from "../request";
import { maskSensitiveValue } from "../contracts/sensitive";
import type {
  AuditCategory,
  AuditIssue,
  AuditPhase,
  AuditRun,
  AuditSeverity,
  FrontendModuleContract,
} from "../contracts/types";

const ALL = "__all__";
const HISTORY_KEY = "developer-contract-audit-history-v1";
const MAX_AUDIT_HISTORY = 5;

type AuditTab = "contract" | "crud" | "report" | "history";
type AuditScope = "full" | "contract-only" | "safe-crud-only";
type IssueDetailRow = { id: string; label: string; value: string };

type Props = {
  endpoints: DeveloperEndpoint[];
  isDark: boolean;
  apiReady: boolean;
};

const AUDIT_TABS: Array<{ value: AuditTab; label: string; icon: LucideIcon }> = [
  { value: "contract", label: "تطبیق فرانت‌اند و backend", icon: ClipboardCheck },
  { value: "crud", label: "تست CRUD صفحات", icon: DatabaseZap },
  { value: "report", label: "گزارش نهایی", icon: ListChecks },
  { value: "history", label: "تاریخچه اجراها", icon: History },
];

const AUDIT_SCOPE_OPTIONS: Array<{ value: AuditScope; label: string }> = [
  { value: "full", label: "قرارداد + CRUD امن" },
  { value: "contract-only", label: "فقط تطبیق قرارداد" },
  { value: "safe-crud-only", label: "فقط CRUD امن" },
];

const AUDIT_CONCURRENCY_OPTIONS = ["1", "2", "3", "4"].map((value) => ({
  value,
  label: `${value} ماژول همزمان`,
}));

const phaseLabels: Record<AuditPhase, string> = {
  idle: "آماده اجرا",
  "loading-contracts": "دریافت و تطبیق قراردادها",
  "page-coverage": "بررسی پوشش صفحات",
  "field-comparison": "مقایسه فیلدها و mappingها",
  "crud-create": "آزمایش ایجاد رکورد موقت",
  "crud-read": "آزمایش list و detail",
  "crud-update": "آزمایش ویرایش و persistence",
  "crud-delete": "حذف رکورد موقت",
  cleanup: "پاک‌سازی اجباری",
  report: "ساخت گزارش نهایی",
  completed: "اجرای کامل شد",
  cancelled: "اجرا لغو شد",
};

const severityLabels: Record<AuditSeverity, string> = {
  critical: "بحرانی",
  error: "خطا",
  warning: "هشدار",
  info: "اطلاعات",
};

const categoryLabels: Partial<Record<AuditCategory, string>> = {
  "endpoint-mismatch": "عدم تطابق endpoint",
  "backend-field-missing-frontend": "فیلد backend در frontend نیست",
  "frontend-field-missing-backend": "فیلد frontend در backend نیست",
  "field-name-mismatch": "نام‌گذاری ناسازگار",
  "type-mismatch": "نوع ناسازگار",
  "required-field-mismatch": "فیلد الزامی مفقود",
  "optional-field-coverage": "پوشش فیلد اختیاری",
  "nullability-mismatch": "nullability ناسازگار",
  "enum-mismatch": "enum ناسازگار",
  "relation-mismatch": "رابطه ناسازگار",
  "table-coverage": "پوشش جدول",
  "form-coverage": "پوشش فرم",
  "create-update-inconsistency": "ناسازگاری فرم و payload",
  "response-mapping": "mapping پاسخ",
  "crud-coverage": "پوشش CRUD",
  "crud-runtime": "تست runtime CRUD",
  "cleanup-failure": "شکست پاک‌سازی",
  "intentional-ignore": "حذف عمدی ثبت‌شده",
  "page-smoke": "Smoke test صفحه",
};

const SEVERITY_FILTER_OPTIONS = [
  { value: ALL, label: "همه شدت‌ها" },
  ...Object.entries(severityLabels).map(([value, label]) => ({ value, label })),
];

const RESULT_FILTER_OPTIONS = [
  { value: ALL, label: "همه نتایج" },
  { value: "passed", label: "موفق" },
  { value: "failed", label: "ناموفق" },
  { value: "skipped", label: "رد شده" },
  { value: "info", label: "اطلاعات" },
];

const createRunId = () => `audit-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const downloadText = (content: string, fileName: string, mime: string) => {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
};

const safeHistoryRun = (run: AuditRun): AuditRun => ({
  ...run,
  issues: run.issues.map((issue) => ({ ...issue, details: undefined })),
});

const readHistory = (): AuditRun[] => {
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, MAX_AUDIT_HISTORY) as AuditRun[] : [];
  } catch {
    return [];
  }
};

const persistHistory = (history: AuditRun[]) => {
  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(history.map(safeHistoryRun).slice(0, MAX_AUDIT_HISTORY)));
  } catch {
    // Audit history is optional and must not break the run.
  }
};

const statusBadgeClass = (severity: AuditSeverity) => `${styles.auditSeverity} ${styles[`auditSeverity${severity}`] ?? ""}`;

const makeExecutor = (): ContractRequestExecutor => async (endpoint, options) => {
  const startedAt = performance.now();
  const result = await executeDeveloperEndpointRequest({
    method: endpoint.method,
    path: endpoint.path,
    query: {},
    headers: {},
    body: options.body ?? null,
  }, { signal: options.signal });
  return {
    status: result.response.status_code,
    body: maskSensitiveValue(result.response.body),
    durationMs: Math.max(0, Math.round(performance.now() - startedAt)),
  };
};

const backendModuleIssue = (
  module: BackendAuditModule,
  values: Omit<AuditIssue, "id" | "moduleKey" | "moduleTitle" | "frontendRoute" | "createdAt">,
): AuditIssue => ({
  ...values,
  id: `backend-${module.key}-${values.category}-${values.phase}-${Math.random().toString(36).slice(2, 8)}`,
  moduleKey: `backend:${module.key}`,
  moduleTitle: module.title,
  frontendRoute: "/developer",
  createdAt: new Date().toISOString(),
});

const backendSmokeSeverity = (status: number): AuditSeverity => {
  if (status >= 500) return "critical";
  if (status === 401 || status === 403 || status === 404 || status === 405) return "error";
  if (status >= 400) return "warning";
  return "info";
};

const runBackendModuleSmoke = async (
  module: BackendAuditModule,
  signal: AbortSignal,
  onIssue: (issue: AuditIssue) => void,
) => {
  const endpoint = module.smokeEndpoint;
  if (!endpoint) {
    onIssue(backendModuleIssue(module, {
      severity: "info",
      category: "page-smoke",
      phase: "backend-module-smoke",
      result: "skipped",
      message: "این ماژول endpoint خواندنیِ بدون پارامتر مسیر برای smoke test خودکار ندارد.",
      suggestion: "endpointهای این ماژول از جدول اصلی یا Request Tester به‌صورت دستی قابل اجرا هستند.",
    }));
    return;
  }

  const startedAt = performance.now();
  try {
    if (endpoint.method === "WEBSOCKET") {
      const durationMs = await executeDeveloperWebSocketSmoke(endpoint.path, { signal });
      onIssue(backendModuleIssue(module, {
        severity: "info",
        category: "page-smoke",
        phase: "backend-module-smoke",
        endpoint: endpoint.path,
        method: endpoint.method,
        result: "passed",
        durationMs,
        message: "اتصال WebSocket ماژول با موفقیت برقرار شد.",
      }));
      return;
    }

    const response = await executeDeveloperEndpointRequest({
      method: "GET",
      path: endpoint.path,
      query: endpoint.test_request.query ?? {},
      headers: {},
      body: null,
    }, { signal });
    const status = response.response.status_code;
    const passed = status >= 200 && status < 400;
    onIssue(backendModuleIssue(module, {
      severity: backendSmokeSeverity(status),
      category: "page-smoke",
      phase: "backend-module-smoke",
      endpoint: endpoint.path,
      method: endpoint.method,
      result: passed ? "passed" : "failed",
      durationMs: Math.max(0, Math.round(performance.now() - startedAt)),
      message: passed
        ? `smoke test ماژول با کد ${status} موفق بود.`
        : `smoke test ماژول با کد ${status} پاسخ ناموفق دریافت کرد.`,
      suggestion: passed ? undefined : "پاسخ، سطح دسترسی، داده‌های الزامی و وضعیت runtime backend را بررسی کنید.",
      details: maskSensitiveValue(response.response.body),
    }));
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    onIssue(backendModuleIssue(module, {
      severity: "critical",
      category: "page-smoke",
      phase: "backend-module-smoke",
      endpoint: endpoint.path,
      method: endpoint.method,
      result: "failed",
      durationMs: Math.max(0, Math.round(performance.now() - startedAt)),
      message: error instanceof Error ? error.message : "اجرای smoke test ماژول با exception شکست خورد.",
      suggestion: "اتصال frontend به backend، CORS و در دسترس بودن endpoint را بررسی کنید.",
    }));
  }
};

const SummaryCard = memo(function SummaryCard({
  icon: Icon,
  label,
  value,
  tone = "neutral",
}: {
  icon: LucideIcon;
  label: string;
  value: string | number;
  tone?: "neutral" | "good" | "warn" | "bad";
}) {
  return (
    <article className={`${styles.auditSummaryCard} ${styles[`auditSummary${tone}`] ?? ""}`}>
      <span className={styles.auditSummaryIcon}><Icon size={18} /></span>
      <div>
        <span>{label}</span>
        <strong>{typeof value === "number" ? value.toLocaleString("fa-IR") : value}</strong>
      </div>
    </article>
  );
});

export default function ContractAuditWorkspace({ endpoints, isDark, apiReady }: Props) {
  const [activeTab, setActiveTab] = useState<AuditTab>("contract");
  const [scope, setScope] = useState<AuditScope>("full");
  const [concurrency, setConcurrency] = useState("2");
  const [selectedModules, setSelectedModules] = useState<string[]>([]);
  const [issues, setIssues] = useState<AuditIssue[]>([]);
  // Keep the finalized grid rows separate from the live execution stream.
  // AG Grid must never mount from a transient/partially batched issues array.
  const [reportRows, setReportRows] = useState<AuditIssue[]>([]);
  const [hasPublishedReport, setHasPublishedReport] = useState(false);
  const [reportModuleCount, setReportModuleCount] = useState(0);
  const [reportEndpointCount, setReportEndpointCount] = useState(0);
  const [reportSelectedModuleKeys, setReportSelectedModuleKeys] = useState<string[]>([]);
  const [phase, setPhase] = useState<AuditPhase>("idle");
  const [activeModule, setActiveModule] = useState<string>("");
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [runStartedAt, setRunStartedAt] = useState<string | null>(null);
  const [runFinishedAt, setRunFinishedAt] = useState<string | null>(null);
  const [activeRunId, setActiveRunId] = useState("initial");
  const [reportGridRevision, setReportGridRevision] = useState(0);
  const abortRef = useRef<AbortController | null>(null);
  const [history, setHistory] = useState<AuditRun[]>(() => typeof window === "undefined" ? [] : readHistory());

  const [moduleFilter, setModuleFilter] = useState(ALL);
  const [severityFilter, setSeverityFilter] = useState(ALL);
  const [categoryFilter, setCategoryFilter] = useState(ALL);
  const [resultFilter, setResultFilter] = useState(ALL);


  const backendModules: BackendAuditModule[] = useMemo(
    () => buildBackendAuditModules(endpoints, frontendContractRegistry),
    [endpoints],
  );
  const backendModuleKeys: string[] = useMemo(() => backendModules.map((module: BackendAuditModule) => module.key), [backendModules]);
  const previousBackendModuleKeysRef = useRef<string[]>([]);

  useEffect(() => {
    const available = new Set(backendModuleKeys);
    const previous = previousBackendModuleKeysRef.current;
    setSelectedModules((current: string[]) => {
      const previousWasFullySelected = previous.length === 0 || previous.every((key: string) => current.includes(key));
      const validCurrent = current.filter((key: string) => available.has(key));
      return previousWasFullySelected ? [...backendModuleKeys] : validCurrent;
    });
    previousBackendModuleKeysRef.current = [...backendModuleKeys];
  }, [backendModuleKeys]);

  const selectedBackendModules: BackendAuditModule[] = useMemo(() => {
    const selected = new Set(selectedModules);
    return backendModules.filter((module: BackendAuditModule) => selected.has(module.key));
  }, [backendModules, selectedModules]);

  const selectedContracts: FrontendModuleContract[] = useMemo(
    () => selectFrontendContractsForBackendModules(backendModules, selectedModules, frontendContractRegistry),
    [backendModules, selectedModules],
  );

  const auditEndpointCount: number = useMemo(
    () => selectedBackendModules.reduce((total: number, module: BackendAuditModule) => total + module.endpointCount, 0),
    [selectedBackendModules],
  );

  const summary = useMemo(
    () => calculateAuditSummary(
      hasPublishedReport ? reportModuleCount : selectedBackendModules.length,
      hasPublishedReport ? reportEndpointCount : auditEndpointCount,
      issues,
    ),
    [
      auditEndpointCount,
      hasPublishedReport,
      issues,
      reportEndpointCount,
      reportModuleCount,
      selectedBackendModules.length,
    ],
  );

  const filteredIssues = useMemo(() => reportRows.filter((issue) => {
    if (moduleFilter !== ALL && issue.moduleKey !== moduleFilter) return false;
    if (severityFilter !== ALL && issue.severity !== severityFilter) return false;
    if (categoryFilter !== ALL && issue.category !== categoryFilter) return false;
    if (resultFilter !== ALL && issue.result !== resultFilter) return false;
    return true;
  }), [categoryFilter, moduleFilter, reportRows, resultFilter, severityFilter]);

  // filteredIssues already receives a new reference whenever report data or
  // filters change. Reuse its row objects to avoid cloning the complete report
  // on every filter interaction.
  const gridIssues = filteredIssues;

  const auditReportGridDataVersion = useMemo(
    () => createDeveloperGridDataVersion(gridIssues, reportGridRevision),
    [gridIssues, reportGridRevision],
  );

  const resetReportFilters = useCallback(() => {
    setModuleFilter(ALL);
    setSeverityFilter(ALL);
    setCategoryFilter(ALL);
    setResultFilter(ALL);
  }, []);

  const publishReportRows = useCallback((
    rows: AuditIssue[],
    moduleCount: number,
    endpointCount: number,
    selectedModuleKeys: string[],
  ) => {
    const normalizedRows = normalizeAuditRowsForGrid([...rows]);
    const batchId = createRunId();

    // Guarantee a non-empty, unique string id for every AG Grid row.
    const seenIds = new Map<string, number>();
    const displayRows = normalizedRows.map((row, index) => {
      const baseId = String(row.id ?? "").trim() || `${batchId}-row-${index}`;
      const duplicateIndex = seenIds.get(baseId) ?? 0;
      seenIds.set(baseId, duplicateIndex + 1);

      return {
        ...row,
        id: duplicateIndex === 0 ? baseId : `${baseId}-${duplicateIndex}`,
      };
    });

    setIssues(displayRows);
    setReportRows(displayRows.map((row) => ({ ...row })));
    setReportModuleCount(moduleCount);
    setReportEndpointCount(endpointCount);
    setReportSelectedModuleKeys([...selectedModuleKeys]);
    setHasPublishedReport(true);
    setReportGridRevision((current) => current + 1);
    return displayRows;
  }, []);


  const issueColumns = useMemo<AGGridColumn<AuditIssue>[]>(() => [
    {
      field: "severity", headerName: "شدت", width: 105,
      cellRenderer: ({ value }) => <span className={statusBadgeClass(value as AuditSeverity)}>{severityLabels[value as AuditSeverity] ?? String(value)}</span>,
    },
    { field: "moduleTitle", headerName: "ماژول", width: 150 },
    { field: "frontendRoute", headerName: "صفحه", width: 155 },
    { field: "endpoint", headerName: "endpoint", minWidth: 235, tooltipField: "endpoint" },
    { field: "method", headerName: "متد", width: 90 },
    {
      field: "category", headerName: "دسته", minWidth: 190,
      valueFormatter: ({ value }) => categoryLabels[value as AuditCategory] ?? String(value ?? "—"),
    },
    { field: "phase", headerName: "فاز", minWidth: 150 },
    { field: "field", headerName: "فیلد", minWidth: 145 },
    {
      field: "result", headerName: "نتیجه", width: 105,
      cellRenderer: ({ value }) => value === "passed"
        ? <span className={styles.auditResultPassed}><CheckCircle2 size={16} /> موفق</span>
        : value === "failed"
          ? <span className={styles.auditResultFailed}><XCircle size={16} /> ناموفق</span>
          : <span className={styles.auditResultSkipped}><PauseCircle size={16} /> {value === "info" ? "اطلاعات" : "رد شده"}</span>,
    },
    { field: "message", headerName: "پیام", minWidth: 360, wrapText: true, autoHeight: true, tooltipField: "message" },
    { field: "suggestion", headerName: "پیشنهاد اصلاح", minWidth: 320, wrapText: true, autoHeight: true, tooltipField: "suggestion" },
    { field: "durationMs", headerName: "زمان", width: 100, valueFormatter: ({ value }) => value == null ? "—" : `${value} ms` },
  ], []);

  const detailColumns = useMemo<AGGridColumn<IssueDetailRow>[]>(() => [
    { field: "label", headerName: "عنوان", width: 170 },
    { field: "value", headerName: "مقدار", minWidth: 700, wrapText: true, autoHeight: true },
  ], []);

  const auditMasterDetail = useMemo(() => ({
    enabled: true,
    detailColumns,
    getDetailRows: issueToDetailRows,
    getDetailRowId: (row: IssueDetailRow) => row.id,
    detailTitle: (issue: AuditIssue) => `جزئیات فنی: ${issue.moduleTitle}${issue.field ? ` / ${issue.field}` : ""}`,
    detailDescription: "تعریف backend و frontend، پیام دقیق و پیشنهاد اصلاح",
    detailEntityLabel: "مورد",
    getDetailCount: () => 7,
    detailIcon: "details" as const,
    emptyMessage: "جزئیات بیشتری ثبت نشده است.",
    detailRowAutoHeight: true,
  }), [detailColumns]);

  const moduleOptions = useMemo(() => {
    const options = new Map<string, string>();
    for (const module of backendModules) options.set(`backend:${module.key}`, `${module.title} (backend)`);
    for (const module of frontendContractRegistry) options.set(module.key, `${module.title} (frontend)`);
    for (const issue of reportRows) options.set(issue.moduleKey, issue.moduleTitle);
    return [
      { value: ALL, label: "همه ماژول‌ها" },
      ...Array.from(options, ([value, label]) => ({ value, label })).sort((left, right) => left.label.localeCompare(right.label, "fa")),
    ];
  }, [backendModules, reportRows]);

  const categories = useMemo(() => Array.from(new Set(reportRows.map((issue: AuditIssue) => issue.category))), [reportRows]);
  const categoryOptions = useMemo(() => [
    { value: ALL, label: "همه دسته‌ها" },
    ...categories.map((value) => ({ value, label: categoryLabels[value] ?? value })),
  ], [categories]);

  const activeFilterCount = useMemo(() => [moduleFilter, severityFilter, categoryFilter, resultFilter]
    .filter((value) => value !== ALL).length, [categoryFilter, moduleFilter, resultFilter, severityFilter]);

  const toggleModule = useCallback((key: string) => {
    if (running) return;
    setSelectedModules((current: string[]) => current.includes(key) ? current.filter((item: string) => item !== key) : [...current, key]);
  }, [running]);

  const saveRun = useCallback((
    finalIssues: AuditIssue[],
    cancelled: boolean,
    startedAt: string | undefined,
    moduleCount: number,
    endpointCount: number,
    selectedModuleKeys: string[],
  ) => {
    const run: AuditRun = {
      id: createRunId(),
      startedAt: startedAt ?? runStartedAt ?? new Date().toISOString(),
      finishedAt: new Date().toISOString(),
      cancelled,
      selectedModules: [...selectedModuleKeys],
      issues: finalIssues,
      summary: calculateAuditSummary(moduleCount, endpointCount, finalIssues),
    };
    setHistory((current) => {
      const next = [safeHistoryRun(run), ...current].slice(0, MAX_AUDIT_HISTORY);
      persistHistory(next);
      return next;
    });
  }, [runStartedAt]);

  const runAudit = async () => {
    if (running) return;
    if (!apiReady || endpoints.length === 0) {
      toastError("ابتدا داده‌های Developer API را بارگذاری کنید.");
      return;
    }
    if (!selectedBackendModules.length) {
      toastError("حداقل یک ماژول backend را برای تست انتخاب کنید.");
      return;
    }

    const controller = new AbortController();
    const runModuleKeys = selectedBackendModules.map((module: BackendAuditModule) => module.key);
    const runModuleCount = selectedBackendModules.length;
    const runEndpointCount = auditEndpointCount;
    abortRef.current = controller;
    const startedAt = new Date().toISOString();
    setActiveRunId(createRunId());
    setRunStartedAt(startedAt);
    setRunFinishedAt(null);
    resetReportFilters();
    setIssues([]);
    setReportRows([]);
    setHasPublishedReport(false);
    setRunning(true);
    setProgress(3);
    setPhase("loading-contracts");
    setActiveModule("");

    const contractTitleByKey = new Map(frontendContractRegistry.map((module: FrontendModuleContract) => [module.key, module.title]));
    let accumulated: AuditIssue[] = selectedBackendModules.map((module: BackendAuditModule) => {
      const contractTitles = module.contractKeys.map((key: string) => contractTitleByKey.get(key) ?? key);
      return backendModuleIssue(module, {
        severity: "info",
        category: "crud-coverage",
        phase: "backend-module-catalog",
        result: contractTitles.length ? "passed" : "info",
        message: contractTitles.length
          ? `${module.endpointCount.toLocaleString("fa-IR")} endpoint زنده و ${contractTitles.length.toLocaleString("fa-IR")} قرارداد frontend برای این ماژول پیدا شد.`
          : `${module.endpointCount.toLocaleString("fa-IR")} endpoint زنده پیدا شد؛ این ماژول صفحه یا قرارداد اختصاصی frontend ندارد.`,
        suggestion: contractTitles.length
          ? `قراردادهای مرتبط: ${contractTitles.join("، ")}`
          : "ماژول backend-only است و بدون افزودن صفحه جدید، فقط با smoke test و Request Tester بررسی می‌شود.",
      });
    });
    setIssues(accumulated);

    try {
      if (scope !== "safe-crud-only" && selectedContracts.length > 0) {
        setPhase("field-comparison");
        const contractIssues = auditFrontendContracts(selectedContracts, backendContractSnapshot, endpoints);
        accumulated = [...accumulated, ...contractIssues];
        setIssues(accumulated);
        setProgress(scope === "contract-only" ? 85 : 38);
      } else if (scope === "contract-only") {
        setProgress(85);
      }

      if (scope !== "contract-only") {
        const executor = makeExecutor();
        const crudModules = selectedContracts.filter((module: FrontendModuleContract) => module.crud.mode !== "contract-only" || scope === "full");
        type RuntimeTask =
          | { kind: "crud"; module: (typeof crudModules)[number] }
          | { kind: "smoke"; module: BackendAuditModule };
        const crudTasks: RuntimeTask[] = crudModules.map(
          (module: FrontendModuleContract) => ({ kind: "crud", module }),
        );
        const smokeTasks: RuntimeTask[] = selectedBackendModules.map(
          (module: BackendAuditModule) => ({ kind: "smoke", module }),
        );
        const runtimeTaskCount = crudTasks.length + smokeTasks.length;
        let completed = 0;
        const base = scope === "safe-crud-only" ? 10 : 38;

        await runSafeAuditQueue(
          crudTasks,
          smokeTasks,
          Number(concurrency),
          async (task) => {
            if (controller.signal.aborted) return;
            setActiveModule(task.module.title);
            if (task.kind === "crud") {
              await runCrudModule(task.module, executor, controller.signal, {
                onPhase: (nextPhase) => setPhase(nextPhase),
                onIssue: (issue) => {
                  accumulated = [...accumulated, issue];
                  setIssues((current: AuditIssue[]) => [...current, issue]);
                },
              });
            } else {
              setPhase("crud-read");
              await runBackendModuleSmoke(
                task.module,
                controller.signal,
                (issue) => {
                  accumulated = [...accumulated, issue];
                  setIssues((current: AuditIssue[]) => [...current, issue]);
                },
              );
            }
            completed += 1;
            setProgress(
              Math.min(
                92,
                base +
                  Math.round(
                    (completed / Math.max(1, runtimeTaskCount)) * (92 - base),
                  ),
              ),
            );
          },
        );
      }

      setPhase("report");
      setProgress(97);
      const finalIssues = publishReportRows(accumulated, runModuleCount, runEndpointCount, runModuleKeys);
      setPhase("completed");
      setProgress(100);
      setRunFinishedAt(new Date().toISOString());
      saveRun(finalIssues, false, startedAt, runModuleCount, runEndpointCount, runModuleKeys);
      setActiveTab("report");
      toastSuccess("ممیزی ماژول‌های منتخب backend و قراردادهای frontend کامل شد.");
    } catch (error) {
      if (controller.signal.aborted || (error instanceof DOMException && error.name === "AbortError")) {
        const partialIssues = publishReportRows(accumulated, runModuleCount, runEndpointCount, runModuleKeys);
        setPhase("cancelled");
        saveRun(partialIssues, true, startedAt, runModuleCount, runEndpointCount, runModuleKeys);
        setActiveTab("report");
        toastInfo("اجرای تست لغو شد؛ نتایج جزئی حفظ شدند.");
      } else {
        toastError(error instanceof Error ? error.message : "اجرای ممیزی ناموفق بود.");
      }
    } finally {
      setRunning(false);
      setActiveModule("");
      abortRef.current = null;
    }
  };

  const cancelAudit = () => abortRef.current?.abort();

  const exportJson = () => {
    const payload = maskSensitiveValue({
      generated_at: new Date().toISOString(),
      frontend_version: "0.1.0",
      backend_contract_generated_at: backendContractSnapshot.generatedAt,
      selected_modules: backendModules
        .filter((module: BackendAuditModule) => (hasPublishedReport ? reportSelectedModuleKeys : selectedModules).includes(module.key))
        .map((module: BackendAuditModule) => ({
          key: module.key,
          title: module.title,
          endpoint_count: module.endpointCount,
          frontend_contracts: module.contractKeys,
        })),
      summary,
      issues,
    });
    downloadText(JSON.stringify(payload, null, 2), `frontend-contract-audit-${Date.now()}.json`, "application/json;charset=utf-8");
  };

  const exportCsv = () => downloadText(issuesToCsv(filteredIssues), `frontend-contract-audit-${Date.now()}.csv`, "text/csv;charset=utf-8");
  const exportMarkdown = () => downloadText(issuesToMarkdown(summary, filteredIssues), `frontend-contract-audit-${Date.now()}.md`, "text/markdown;charset=utf-8");

  const loadHistoryRun = (run: AuditRun) => {
    const availableKeys = new Set(backendModuleKeys);
    const currentBackendKeys = run.selectedModules.filter((key) => availableKeys.has(key));
    const legacyMappedKeys = mapLegacyContractKeysToBackendModules(backendModules, run.selectedModules);
    const restoredModuleKeys = Array.from(new Set([...currentBackendKeys, ...legacyMappedKeys]));
    const completeCatalogRun = backendModules.length > 0 && restoredModuleKeys.length === backendModules.length;
    const restoredEndpointCount = completeCatalogRun && endpoints.length
      ? endpoints.length
      : run.summary.endpointsChecked;

    setActiveRunId(run.id || createRunId());
    resetReportFilters();
    publishReportRows(run.issues, run.summary.modules, restoredEndpointCount, restoredModuleKeys);
    setRunStartedAt(run.startedAt);
    setRunFinishedAt(run.finishedAt ?? null);
    setSelectedModules(restoredModuleKeys);
    setProgress(100);
    setPhase(run.cancelled ? "cancelled" : "completed");
    setActiveTab("report");
  };

  const clearHistory = () => {
    setHistory([]);
    window.localStorage.removeItem(HISTORY_KEY);
    toastInfo("تاریخچه ممیزی پاک شد.");
  };

  return (
    <section id="frontend-audit" className={`${styles.section} ${styles.auditWorkspace}`}>
      <div className={styles.auditHero}>
        <div>
          <span className={styles.sectionEyebrow}>Frontend Contract QA</span>
          <h2>ممیزی کامل فرانت‌اند، قرارداد backend و CRUD امن</h2>
          <p>فیلدهای اختیاری مفقود، mappingهای قدیمی، enum و type ناسازگار، پوشش جدول و فرم، endpointهای اشتباه و شکست‌های runtime را در یک اجرای کنترل‌شده پیدا می‌کند.</p>
          <div className={styles.auditHeroMeta}>
            <span><DatabaseZap size={17} /> {selectedBackendModules.length.toLocaleString("fa-IR")} ماژول backend منتخب</span>
            <span><ListChecks size={17} /> {auditEndpointCount.toLocaleString("fa-IR")} endpoint در دامنه اجرا</span>
            <span className={apiReady ? styles.auditApiReady : styles.auditApiUnavailable}>
              {apiReady ? <CheckCircle2 size={17} /> : <AlertOctagon size={17} />}
              {apiReady ? "Developer API آماده" : "Developer API در دسترس نیست"}
            </span>
          </div>
        </div>
        <div className={styles.auditHeroActions}>
          {running ? (
            <button type="button" className={styles.auditCancelButton} onClick={cancelAudit}><Ban size={18} /> لغو اجرای فعال</button>
          ) : (
            <button type="button" className={styles.auditRunButton} onClick={() => void runAudit()} disabled={!apiReady}><Play size={19} /> اجرای تست کامل فرانت‌اند و backend</button>
          )}
        </div>
      </div>

      <div className={styles.auditTabs} role="tablist">
        {AUDIT_TABS.map(({ value, label, icon: Icon }) => (
          <button key={value} type="button" role="tab" aria-selected={activeTab === value} className={activeTab === value ? styles.auditTabActive : ""} onClick={() => setActiveTab(value)}>
            <Icon size={16} />
            <span>{label}</span>
            {value === "report" && reportRows.length > 0 && <small className={styles.auditTabBadge}>{reportRows.length.toLocaleString("fa-IR")}</small>}
            {value === "history" && history.length > 0 && <small className={styles.auditTabBadge}>{history.length.toLocaleString("fa-IR")}</small>}
          </button>
        ))}
      </div>

      <div className={styles.auditControlBar}>
        <ComboBox<AuditScope>
          options={AUDIT_SCOPE_OPTIONS}
          value={scope}
          onChange={setScope}
          label="نوع اجرا"
          width="230px"
        />
        <ComboBox<string>
          options={AUDIT_CONCURRENCY_OPTIONS}
          value={concurrency}
          onChange={setConcurrency}
          label="همزمانی"
          width="190px"
        />
        <div className={styles.auditContractMeta}>
          <span>snapshot backend</span>
          <strong>{Object.keys(backendContractSnapshot.schemas).length.toLocaleString("fa-IR")} schema</strong>
          <small>تولیدشده از {backendContractSnapshot.source}؛ بدون openapi-summary</small>
        </div>
      </div>

      <div className={styles.auditModulePicker}>
        <div className={styles.auditPickerHeader}>
          <div><strong>همه ماژول‌های زنده backend</strong><span>{selectedBackendModules.length.toLocaleString("fa-IR")} از {backendModules.length.toLocaleString("fa-IR")}</span></div>
          <div>
            <button type="button" onClick={() => setSelectedModules(backendModuleKeys)} disabled={running}>انتخاب همه</button>
            <button type="button" onClick={() => setSelectedModules([])} disabled={running}>پاک‌کردن</button>
          </div>
        </div>
        <div className={styles.auditModuleChips}>
          {backendModules.map((module: BackendAuditModule) => (
            <button key={module.key} type="button" aria-pressed={selectedModules.includes(module.key)} onClick={() => toggleModule(module.key)} className={selectedModules.includes(module.key) ? styles.auditModuleSelected : ""} disabled={running}>
              <span>{module.title}</span>
              <small>{module.endpointCount.toLocaleString("fa-IR")} endpoint · {module.contractKeys.length ? `${module.contractKeys.length.toLocaleString("fa-IR")} قرارداد frontend` : "backend-only"}</small>
              {selectedModules.includes(module.key) ? <CheckCircle2 size={17} /> : <span className={styles.auditUnchecked} />}
            </button>
          ))}
        </div>
      </div>

      {(running || phase !== "idle") && (
        <div className={`${styles.auditProgressPanel} ${running ? styles.auditProgressRunning : phase === "completed" ? styles.auditProgressCompleted : phase === "cancelled" ? styles.auditProgressCancelled : ""}`} aria-live="polite">
          <div className={styles.auditProgressCopy}>
            <div>
              {running ? <RefreshCw size={18} className={styles.spin} /> : phase === "completed" ? <CheckCircle2 size={18} /> : <PauseCircle size={18} />}
              <span><strong>{phaseLabels[phase]}</strong>{activeModule && <small>ماژول جاری: {activeModule}</small>}</span>
            </div>
            <strong>{progress.toLocaleString("fa-IR")}%</strong>
          </div>
          <div className={styles.auditProgressTrack}><span style={{ width: `${progress}%` }} /></div>
          <div className={styles.auditProgressTimes}>
            <span>شروع: {formatBrowserLocalDateTime(runStartedAt, { placeholder: "—" })}</span>
            <span>پایان: {formatBrowserLocalDateTime(runFinishedAt, { placeholder: "—" })}</span>
          </div>
        </div>
      )}

      {activeTab === "contract" && (
        <div className={styles.auditInfoGrid}>
          <article><ShieldCheck size={25} /><h3>ممیزی فیلدهای اختیاری</h3><p>هر فیلد backend باید در فرم، payload، جدول، detail یا فهرست ignore دارای دلیل باشد؛ موفق بودن HTTP به‌تنهایی کافی نیست.</p></article>
          <article><ClipboardCheck size={25} /><h3>registry تایپ‌شده frontend</h3><p>قرارداد هر صفحه شامل endpoint، ستون‌ها، فرم ایجاد و ویرایش، payload، mapping پاسخ، enum و روابط foreign key است.</p></article>
          <article><ShieldAlert size={25} /><h3>کنترل عدم تطابق خاموش</h3><p>required/optional، nullability، type، enum، relation و تفاوت create/update به‌صورت مستقل گزارش می‌شوند.</p></article>
          <article><DatabaseZap size={25} /><h3>قرارداد backend قابل بازتولید</h3><p>snapshot با اسکریپت AST از schemaهای backend تولید شده و در مرورگر هیچ فایل TypeScript یا Python خوانده نمی‌شود.</p></article>
        </div>
      )}

      {activeTab === "crud" && (
        <div className={styles.auditCrudGrid}>
          {selectedBackendModules.map((module: BackendAuditModule) => (
            <article key={module.key} className={styles.auditCrudCard}>
              <div>
                <strong>{module.title}</strong>
                <span className={module.contractKeys.length ? styles.auditModefull : styles.auditModecontractonly}>
                  {module.contractKeys.length ? "frontend + backend" : "backend-only"}
                </span>
              </div>
              <p>
                {module.endpointCount.toLocaleString("fa-IR")} endpoint زنده؛ {module.smokeEndpoint
                  ? module.smokeEndpoint.method === "WEBSOCKET"
                    ? `smoke test خودکار اتصال ${module.smokeEndpoint.path}`
                    : `smoke test خودکار با GET ${module.smokeEndpoint.path}`
                  : "endpoint امن خودکار ندارد و از Request Tester قابل اجرای دستی است."}
              </p>
              <ul>
                {module.endpoints.slice(0, 8).map((endpoint: DeveloperEndpoint) => (
                  <li key={`${endpoint.method}:${endpoint.path}`}><code dir="ltr">{endpoint.method} {endpoint.path}</code><span>{endpoint.auth_required ? "auth" : "public"}</span></li>
                ))}
                {module.endpoints.length > 8 && <li><span>+ {(module.endpoints.length - 8).toLocaleString("fa-IR")} endpoint دیگر در جدول اصلی</span></li>}
              </ul>
            </article>
          ))}
        </div>
      )}

      {activeTab === "report" && (
        <>
          <div className={styles.auditScorePanel}>
            <div className={styles.auditScoreRing} style={{ "--audit-score": `${summary.score * 3.6}deg` } as React.CSSProperties}>
              <div><strong>{summary.score.toLocaleString("fa-IR")}</strong><span>از ۱۰۰</span></div>
            </div>
            <div className={styles.auditScoreCopy}>
              <span className={styles.sectionEyebrow}>Compatibility Score</span>
              <h3>{summary.critical ? "ناسازگاری بحرانی وجود دارد" : summary.errors ? "نیازمند اصلاح" : summary.warnings ? "سازگار با هشدار" : "سازگار"}</h3>
              <p>امتیاز با وجود خطای بحرانی حداکثر ۴۹ است تا گزارش عددی خطاهای جدی را پنهان نکند.</p>
              <div className={styles.auditScoreSignals}>
                <span className={styles.auditSignalCritical}><AlertOctagon size={16} /> {summary.critical.toLocaleString("fa-IR")} بحرانی</span>
                <span className={styles.auditSignalError}><XCircle size={16} /> {summary.errors.toLocaleString("fa-IR")} خطا</span>
                <span className={styles.auditSignalWarning}><TriangleAlert size={16} /> {summary.warnings.toLocaleString("fa-IR")} هشدار</span>
              </div>
            </div>
            <div className={styles.auditExportButtons}>
              <button type="button" onClick={exportJson} disabled={!reportRows.length}><FileJson size={16} /> JSON</button>
              <button type="button" onClick={exportCsv} disabled={!reportRows.length}><Download size={16} /> CSV</button>
              <button type="button" onClick={exportMarkdown} disabled={!reportRows.length}><FileText size={16} /> Markdown</button>
            </div>
          </div>

          <div className={styles.auditSummaryGrid}>
            <SummaryCard icon={DatabaseZap} label="ماژول" value={summary.modules} />
            <SummaryCard icon={ListChecks} label="endpoint بررسی‌شده" value={summary.endpointsChecked} />
            <SummaryCard icon={AlertOctagon} label="بحرانی" value={summary.critical} tone={summary.critical ? "bad" : "good"} />
            <SummaryCard icon={XCircle} label="خطا" value={summary.errors} tone={summary.errors ? "bad" : "good"} />
            <SummaryCard icon={TriangleAlert} label="هشدار" value={summary.warnings} tone={summary.warnings ? "warn" : "good"} />
            <SummaryCard icon={CheckCircle2} label="CRUD موفق" value={summary.crudPassed} tone="good" />
            <SummaryCard icon={ShieldAlert} label="CRUD ناموفق" value={summary.crudFailed} tone={summary.crudFailed ? "bad" : "neutral"} />
            <SummaryCard icon={Trash2} label="شکست پاک‌سازی" value={summary.cleanupFailures} tone={summary.cleanupFailures ? "bad" : "good"} />
          </div>

          <div className={styles.auditFilters}>
            <ComboBox<string> options={moduleOptions} value={moduleFilter} onChange={setModuleFilter} label="ماژول" />
            <ComboBox<string> options={SEVERITY_FILTER_OPTIONS} value={severityFilter} onChange={setSeverityFilter} label="شدت" />
            <ComboBox<string> options={categoryOptions} value={categoryFilter} onChange={setCategoryFilter} label="دسته" />
            <ComboBox<string> options={RESULT_FILTER_OPTIONS} value={resultFilter} onChange={setResultFilter} label="نتیجه" />
            <div className={styles.auditFilterStatus}>
              <span>
                <strong>{gridIssues.length.toLocaleString("fa-IR")}</strong> از {reportRows.length.toLocaleString("fa-IR")} نتیجه
                {activeFilterCount > 0 && <small className={styles.auditActiveFilterBadge}>{activeFilterCount.toLocaleString("fa-IR")} فیلتر فعال</small>}
              </span>
              <button type="button" onClick={resetReportFilters} disabled={activeFilterCount === 0}>بازنشانی فیلترها</button>
            </div>
          </div>

          <div className={`${styles.gridShell} ${styles.auditGridShell}`}>
            <AGGridTable<AuditIssue, IssueDetailRow>
              data={gridIssues}
              columns={issueColumns}
              loading={false}
              title=""
              lang="fa"
              withPagination
              pageSize={25}
              pageSizeOptions={[10, 25, 50, 100]}
              withSearch
              withColumnFit
              withSidebar
              withGrouping
              withPivot={false}
              withSavedViews={false}
              withExcelExport={false}
              withCsvExport={false}
              withRefresh={false}
              withSelection={false}
              withStats={false}
              rowHeight={48}
              headerHeight={40}
              dataVersion={`${activeRunId}:${auditReportGridDataVersion}`}
              autoPersistColumnState={false}
              autoRestoreColumnState={false}
              className={styles.developerGrid}
              themeMode={isDark ? "dark" : "light"}
              visualDensity="compact"
              designVariant="minimal"
              minGridHeight={570}
              masterDetail={auditMasterDetail}
              emptyState={<div className={styles.emptyState}><CheckCircle2 size={38} /><h3>{reportRows.length ? "موردی مطابق فیلترهای فعلی وجود ندارد" : "هنوز نتیجه‌ای ثبت نشده است"}</h3><p>{reportRows.length ? "فیلترها را بازنشانی کنید تا همه نتایج نمایش داده شوند." : "ممیزی را اجرا کنید تا نتایج در جدول نمایش داده شوند."}</p></div>}
            />
          </div>
        </>
      )}

      {activeTab === "history" && (
        <div className={styles.auditHistoryPanel}>
          <div className={styles.auditHistoryHeader}>
            <div><h3>تاریخچه امن محلی</h3><p>فقط خلاصه و issueهای بدون payload حساس، حداکثر برای پنج اجرا ذخیره می‌شوند.</p></div>
            <button type="button" onClick={clearHistory} disabled={!history.length}><Trash2 size={16} /> حذف تاریخچه</button>
          </div>
          {!history.length ? (
            <div className={styles.emptyState}><History size={36} /><h3>تاریخچه‌ای وجود ندارد</h3><p>پس از اولین اجرای کامل، خلاصه امن در این قسمت ثبت می‌شود.</p></div>
          ) : (
            <div className={styles.auditHistoryList}>
              {history.map((run) => (
                <button type="button" key={run.id} onClick={() => loadHistoryRun(run)}>
                  <span className={run.cancelled ? styles.auditHistoryCancelled : styles.auditHistoryDone}>{run.cancelled ? <PauseCircle size={18} /> : <CheckCircle2 size={18} />}</span>
                  <span><strong>{formatBrowserLocalDateTime(run.startedAt, { placeholder: "—" })}</strong><small>{run.selectedModules.length.toLocaleString("fa-IR")} ماژول · {run.summary.issues.toLocaleString("fa-IR")} مغایرت</small></span>
                  <span className={styles.auditHistoryScore}>{run.summary.score.toLocaleString("fa-IR")}/100</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {!reportRows.length && activeTab === "report" && (
        <div className={styles.auditEmptyReport}>
          <AlertOctagon size={42} />
          <h3>هنوز گزارش ممیزی ساخته نشده است</h3>
          <p>نوع اجرا و ماژول‌ها را انتخاب کنید و دکمه اجرای تست کامل را بزنید.</p>
        </div>
      )}

      {summary.cleanupFailures > 0 && (
        <div className={styles.auditCleanupAlert} role="alert">
          <TriangleAlert size={20} />
          <div><strong>پاک‌سازی یک یا چند رکورد موقت شکست خورد</strong><p>issueهای دسته cleanup-failure را بررسی و شناسه ثبت‌شده را در backend به‌صورت دستی پاک کنید.</p></div>
        </div>
      )}
    </section>
  );
}