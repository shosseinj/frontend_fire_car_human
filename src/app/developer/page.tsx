"use client";

import {
  Activity,
  AppWindow,
  Braces,
  CheckCircle2,
  ChevronDown,
  Clipboard,
  CloudOff,
  Code2,
  Download,
  FileJson,
  Filter,
  Gauge,
  History,
  KeyRound,
  Layers3,
  Link2,
  LockKeyhole,
  Network,
  Play,
  RefreshCw,
  Route,
  Search,
  ServerCog,
  ShieldCheck,
  ShieldX,
  TableProperties,
  Terminal,
  Timer,
  Trash2,
  TriangleAlert,
  UploadCloud,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Layout from "../components/layout/Layout";
import ComboBox from "../components/ui/ComboBox";
import AGGridTable from "../components/ui/ag-grid-table";
import type { AGGridColumn } from "../components/ui/ag-grid-table/types";
import { URLs } from "../config/urls";
import { authFetch, useAuth } from "../providers/AuthProvider";
import { useTheme } from "../providers/ThemeProvider";
import { hasRoleAtLeast } from "../utils/permissions";
import { toastError, toastInfo, toastSuccess } from "../utils/alerts";
import { formatBrowserLocalDateTime } from "../utils/dateUtils";
import EndpointDetails from "./components/EndpointDetails";
import ContractAuditWorkspace from "./components/ContractAuditWorkspace";
import JsonEditor from "./components/JsonEditor";
import { buildDeveloperCurlCommand, buildDeveloperEndpointUrl, executeDeveloperEndpointRequest } from "./request";
import type { DeveloperApp, DeveloperAppsResponse, DeveloperAppUrlsResponse, DeveloperEndpoint, DeveloperTestPayload, DeveloperUrlsResponse, HttpMethod, JsonObject, JsonValue, TestExecution } from "./types";
import {
  buildEndpointOptionLabel,
  buildEndpointOptionValue,
  calculateDeveloperStats,
  createDeveloperGridDataVersion,
  createTimestampedFileName,
  endpointsToCsv,
  filterDeveloperEndpoints,
  formatJson,
  isEndpointTestable,
  maskSensitiveHeaders,
  normalizeDeveloperGridRows,
  parseJsonObject,
  parseJsonValue,
  replacePathParameters,
  sanitizeTestExecution,
} from "./utils";
import styles from "./Developer.module.css";

const HTTP_METHODS: Array<Exclude<HttpMethod, "WEBSOCKET">> = ["GET", "POST", "PUT", "PATCH", "DELETE"];
const ALL_VALUE = "__all__";
const MAX_HISTORY = 20;

const REQUEST_TIMEOUT_OPTIONS = [
  { value: "0", label: "بدون محدودیت" },
  { value: "5000", label: "۵ ثانیه" },
  { value: "10000", label: "۱۰ ثانیه" },
  { value: "30000", label: "۳۰ ثانیه" },
  { value: "60000", label: "۶۰ ثانیه" },
];

type ApiState = "idle" | "loading" | "available" | "unavailable";
type HistoryStatusFilter = "all" | "success" | "error";
type ResponseDisplayMode = "body" | "full";
type RequestInputMode = "fields" | "json";

type RequestFormField = {
  name: string;
  required: boolean;
  description?: string | null;
  schema: JsonObject;
  sampleValue?: JsonValue;
};

const TESTER_METHOD_OPTIONS = HTTP_METHODS.map((method) => ({ value: method, label: method }));
const HISTORY_METHOD_OPTIONS = [{ value: ALL_VALUE, label: "همه متدها" }, ...TESTER_METHOD_OPTIONS];
const AUTH_FILTER_OPTIONS = [
  { value: ALL_VALUE, label: "همه وضعیت‌ها" },
  { value: "required", label: "نیازمند احراز هویت" },
  { value: "public", label: "عمومی" },
];
const DEPRECATED_FILTER_OPTIONS = [
  { value: ALL_VALUE, label: "فعال و منسوخ" },
  { value: "active", label: "فقط فعال" },
  { value: "deprecated", label: "فقط منسوخ" },
];
const RESPONSE_DISPLAY_OPTIONS: Array<{ value: ResponseDisplayMode; label: string }> = [
  { value: "body", label: "فقط پاسخ" },
  { value: "full", label: "نمای کامل" },
];
const HISTORY_STATUS_OPTIONS: Array<{ value: HistoryStatusFilter; label: string }> = [
  { value: "all", label: "همه نتایج" },
  { value: "success", label: "موفق و Redirect" },
  { value: "error", label: "خطاهای 4xx و 5xx" },
];

type EndpointGridRow = {
  id: string;
  method: HttpMethod;
  appTitle: string;
  path: string;
  summary: string;
  authRequired: boolean;
  deprecated: boolean;
  operationId: string;
  tags: string;
  pathParameterCount: number;
  queryParameterCount: number;
};

type HistoryGridRow = {
  id: string;
  timestamp: string;
  method: Exclude<HttpMethod, "WEBSOCKET">;
  path: string;
  statusCode: number;
  durationMs: number;
};

type MetricCardProps = {
  icon: LucideIcon;
  label: string;
  value: number;
  hint: string;
};

const MetricCard = memo(function MetricCard({ icon: Icon, label, value, hint }: MetricCardProps) {
  return (
    <article className={styles.metricCard}>
      <div className={styles.metricIcon}>
        <Icon size={22} />
      </div>
      <div className={styles.metricCopy}>
        <span>{label}</span>
        <strong>{value.toLocaleString("fa-IR")}</strong>
        <small>{hint}</small>
      </div>
    </article>
  );
});

const safeResponseMessage = async (response: Response) => {
  try {
    const payload = (await response.json()) as { detail?: unknown; message?: unknown };
    if (typeof payload.detail === "string") return payload.detail;
    if (typeof payload.message === "string") return payload.message;
  } catch {
    // The response body may be empty or non-JSON.
  }
  if (response.status === 401) return "نشست کاربری معتبر نیست یا منقضی شده است.";
  if (response.status === 403) return "دسترسی لازم برای بخش توسعه‌دهندگان وجود ندارد.";
  if (response.status === 404) return "منبع درخواستی پیدا نشد.";
  return `خطای سرور با کد ${response.status}`;
};

const groupAppsFromEndpoints = (sourceApps: DeveloperApp[], endpoints: DeveloperEndpoint[]) => {
  const sourceByKey = new Map(sourceApps.map((app) => [app.app_key, app]));
  const grouped = new Map<string, DeveloperApp>();
  for (const endpoint of endpoints) {
    const current = grouped.get(endpoint.app_key) ?? {
      app_key: endpoint.app_key,
      title: sourceByKey.get(endpoint.app_key)?.title ?? endpoint.app_title,
      endpoint_count: 0,
      methods: [],
      paths: [],
    };
    current.endpoint_count += 1;
    if (!current.methods.includes(endpoint.method)) current.methods.push(endpoint.method);
    if (!current.paths.includes(endpoint.path)) current.paths.push(endpoint.path);
    grouped.set(endpoint.app_key, current);
  }
  return Array.from(grouped.values())
    .map((app) => ({ ...app, methods: [...app.methods].sort(), paths: [...app.paths].sort() }))
    .sort((a, b) => a.title.localeCompare(b.title, "fa"));
};

const downloadText = (content: string, fileName: string, type: string) => {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
};

const normalizeHeadersObject = (value: JsonObject): Record<string, string> => {
  const headers: Record<string, string> = {};
  for (const [key, rawValue] of Object.entries(value)) {
    if (rawValue === null) continue;
    if (!["string", "number", "boolean"].includes(typeof rawValue)) {
      throw new Error(`مقدار هدر «${key}» باید رشته، عدد یا مقدار منطقی باشد.`);
    }
    headers[key] = String(rawValue);
  }
  return headers;
};

const getStatusClass = (status: number) => {
  if (status >= 500) return styles.statusServerError;
  if (status >= 400) return styles.statusClientError;
  if (status >= 300) return styles.statusRedirect;
  return styles.statusSuccess;
};

const isJsonObjectValue = (value: JsonValue | undefined): value is JsonObject => Boolean(value && typeof value === "object" && !Array.isArray(value));

const getSchemaType = (schema: JsonObject, sampleValue?: JsonValue) => {
  const directType = typeof schema.type === "string" ? schema.type : "";
  if (directType) return directType;
  const alternatives = Array.isArray(schema.anyOf) ? schema.anyOf : Array.isArray(schema.oneOf) ? schema.oneOf : [];
  for (const alternative of alternatives) {
    if (alternative && typeof alternative === "object" && !Array.isArray(alternative)) {
      const candidate = (alternative as JsonObject).type;
      if (typeof candidate === "string" && candidate !== "null") return candidate;
    }
  }
  if (Array.isArray(sampleValue)) return "array";
  if (sampleValue !== null && typeof sampleValue === "object") return "object";
  if (typeof sampleValue === "boolean") return "boolean";
  if (typeof sampleValue === "number") return Number.isInteger(sampleValue) ? "integer" : "number";
  return "string";
};

const serializeFormValue = (value: JsonValue | undefined) => {
  if (value === undefined || value === null) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return JSON.stringify(value, null, 2);
};

const parseFormValue = (field: RequestFormField, rawValue: string): JsonValue | undefined => {
  const trimmed = rawValue.trim();
  if (!trimmed) {
    if (field.required) throw new Error(`فیلد «${field.name}» الزامی است.`);
    return undefined;
  }
  const type = getSchemaType(field.schema, field.sampleValue);
  if (type === "integer") {
    const value = Number(trimmed);
    if (!Number.isInteger(value)) throw new Error(`فیلد «${field.name}» باید عدد صحیح باشد.`);
    return value;
  }
  if (type === "number") {
    const value = Number(trimmed);
    if (!Number.isFinite(value)) throw new Error(`فیلد «${field.name}» باید عدد معتبر باشد.`);
    return value;
  }
  if (type === "boolean") {
    if (trimmed === "true") return true;
    if (trimmed === "false") return false;
    throw new Error(`فیلد «${field.name}» باید true یا false باشد.`);
  }
  if (type === "array" || type === "object") {
    try {
      const parsed = JSON.parse(trimmed) as JsonValue;
      if (type === "array" && !Array.isArray(parsed)) throw new Error();
      if (type === "object" && !isJsonObjectValue(parsed)) throw new Error();
      return parsed;
    } catch {
      throw new Error(`JSON فیلد «${field.name}» معتبر نیست.`);
    }
  }
  return rawValue;
};

const getBodyFormFields = (endpoint: DeveloperEndpoint | null): RequestFormField[] => {
  if (!endpoint) return [];
  const schema = endpoint.request_schema ?? {};
  const properties = isJsonObjectValue(schema.properties as JsonValue | undefined) ? (schema.properties as JsonObject) : {};
  const requiredNames = new Set(Array.isArray(schema.required) ? schema.required.filter((item): item is string => typeof item === "string") : []);
  const sample = isJsonObjectValue(endpoint.test_request.body) ? endpoint.test_request.body : isJsonObjectValue(endpoint.sample_request_body) ? endpoint.sample_request_body : {};
  const names = new Set([...Object.keys(properties), ...Object.keys(sample)]);
  return Array.from(names).map((name) => {
    const propertySchema = isJsonObjectValue(properties[name]) ? (properties[name] as JsonObject) : {};
    return {
      name,
      required: requiredNames.has(name),
      description: typeof propertySchema.description === "string" ? propertySchema.description : null,
      schema: propertySchema,
      sampleValue: sample[name],
    };
  });
};

const buildObjectFromFormFields = (fields: RequestFormField[], values: Record<string, string>): JsonObject => {
  const result: JsonObject = {};
  for (const field of fields) {
    const parsed = parseFormValue(field, values[field.name] ?? "");
    if (parsed !== undefined) result[field.name] = parsed;
  }
  return result;
};

type RequestFieldInputProps = {
  field: RequestFormField;
  value: string;
  onChange: (value: string) => void;
};

const RequestFieldInput = memo(function RequestFieldInput({ field, value, onChange }: RequestFieldInputProps) {
  const fieldType = getSchemaType(field.schema, field.sampleValue);
  const fieldFormat = typeof field.schema.format === "string" ? field.schema.format : "";
  const enumValues = Array.isArray(field.schema.enum) ? field.schema.enum.filter((item): item is string | number | boolean => ["string", "number", "boolean"].includes(typeof item)) : [];
  const placeholderValue = field.schema.example ?? field.schema.default ?? field.sampleValue;
  const placeholder = placeholderValue === undefined || placeholderValue === null ? field.description || field.name : serializeFormValue(placeholderValue as JsonValue);
  const complex = fieldType === "array" || fieldType === "object";

  return (
    <label className={`${styles.requestField} ${complex ? styles.requestFieldWide : ""}`}>
      <span className={styles.requestFieldHeader}>
        <span>
          <code dir="ltr">{field.name}</code>
          {field.required && <b>*</b>}
        </span>
        <small dir="ltr">
          {fieldType}
          {fieldFormat ? ` · ${fieldFormat}` : ""}
        </small>
      </span>
      {enumValues.length > 0 ? (
        <select dir="ltr" value={value} onChange={(event) => onChange(event.target.value)}>
          <option value="">— بدون مقدار —</option>
          {enumValues.map((option) => (
            <option key={String(option)} value={String(option)}>
              {String(option)}
            </option>
          ))}
        </select>
      ) : fieldType === "boolean" ? (
        <select dir="ltr" value={value} onChange={(event) => onChange(event.target.value)}>
          <option value="">— بدون مقدار —</option>
          <option value="true">true</option>
          <option value="false">false</option>
        </select>
      ) : complex ? (
        <textarea dir="ltr" rows={4} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} spellCheck={false} />
      ) : (
        <input
          dir="ltr"
          type={fieldType === "integer" || fieldType === "number" ? "number" : fieldFormat === "email" ? "email" : "text"}
          step={fieldType === "integer" ? 1 : fieldType === "number" ? "any" : undefined}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          autoComplete="off"
        />
      )}
      {field.description && <span className={styles.requestFieldDescription}>{field.description}</span>}
    </label>
  );
});

export default function DeveloperPage() {
  const { theme } = useTheme();
  const { user, isLoading: authLoading } = useAuth();
  const isDark = theme === "dark";
  const canAccess = hasRoleAtLeast(user?.role, "admin");

  const [apps, setApps] = useState<DeveloperApp[]>([]);
  const [endpoints, setEndpoints] = useState<DeveloperEndpoint[]>([]);
  const [apiState, setApiState] = useState<ApiState>("idle");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const [catalogGridRevision, setCatalogGridRevision] = useState(0);
  const mainAbortRef = useRef<AbortController | null>(null);

  const [selectedAppKey, setSelectedAppKey] = useState("");
  const selectedAppKeyRef = useRef("");
  const [selectedAppEndpoints, setSelectedAppEndpoints] = useState<DeveloperEndpoint[]>([]);
  const [appLoading, setAppLoading] = useState(false);
  const [appError, setAppError] = useState<string | null>(null);
  const appCacheRef = useRef<Record<string, DeveloperEndpoint[]>>({});
  const appAbortRef = useRef<AbortController | null>(null);

  const [appFilter, setAppFilter] = useState(ALL_VALUE);
  const [methodFilter, setMethodFilter] = useState(ALL_VALUE);
  const [authFilter, setAuthFilter] = useState(ALL_VALUE);
  const [deprecatedFilter, setDeprecatedFilter] = useState(ALL_VALUE);
  const [tagFilter, setTagFilter] = useState(ALL_VALUE);

  const [detailsEndpoint, setDetailsEndpoint] = useState<DeveloperEndpoint | null>(null);
  const [selectedRows, setSelectedRows] = useState<EndpointGridRow[]>([]);

  const [selectedEndpointValue, setSelectedEndpointValue] = useState("");
  const [testerMethod, setTesterMethod] = useState<Exclude<HttpMethod, "WEBSOCKET">>("GET");
  const [pathTemplate, setPathTemplate] = useState("");
  const [pathValues, setPathValues] = useState<Record<string, string>>({});
  const [queryText, setQueryText] = useState("{}");
  const [headersText, setHeadersText] = useState("{}");
  const [bodyText, setBodyText] = useState("null");
  const [queryInputMode, setQueryInputMode] = useState<RequestInputMode>("fields");
  const [headersInputMode, setHeadersInputMode] = useState<RequestInputMode>("fields");
  const [bodyInputMode, setBodyInputMode] = useState<RequestInputMode>("fields");
  const [queryFieldValues, setQueryFieldValues] = useState<Record<string, string>>({});
  const [headerFieldValues, setHeaderFieldValues] = useState<Record<string, string>>({});
  const [bodyFieldValues, setBodyFieldValues] = useState<Record<string, string>>({});
  const [requestTimeoutMs, setRequestTimeoutMs] = useState("0");
  const [requestRunning, setRequestRunning] = useState(false);
  const [testResult, setTestResult] = useState<TestExecution | null>(null);
  const [history, setHistory] = useState<TestExecution[]>([]);
  const [historyMethodFilter, setHistoryMethodFilter] = useState(ALL_VALUE);
  const [historyStatusFilter, setHistoryStatusFilter] = useState<HistoryStatusFilter>("all");
  const [responseDisplayMode, setResponseDisplayMode] = useState<ResponseDisplayMode>("body");
  const testerSectionRef = useRef<HTMLElement>(null);

  const loadDeveloperData = useCallback(async () => {
    if (!canAccess) return;
    mainAbortRef.current?.abort();
    const controller = new AbortController();
    mainAbortRef.current = controller;
    setApiState("loading");
    setLoadError(null);

    try {
      const [appsResponse, urlsResponse] = await Promise.all([authFetch(URLs.fastapi.developer.apps, { signal: controller.signal }), authFetch(URLs.fastapi.developer.urls, { signal: controller.signal })]);
      if (!appsResponse.ok) throw new Error(await safeResponseMessage(appsResponse));
      if (!urlsResponse.ok) throw new Error(await safeResponseMessage(urlsResponse));

      const appsPayload = (await appsResponse.json()) as DeveloperAppsResponse;
      const urlsPayload = (await urlsResponse.json()) as DeveloperUrlsResponse;
      const allowedEndpoints = filterDeveloperEndpoints(urlsPayload.items ?? []);
      const safeApps = groupAppsFromEndpoints(appsPayload.items ?? [], allowedEndpoints);

      setEndpoints(allowedEndpoints);
      setApps(safeApps);
      setCatalogGridRevision((current) => current + 1);
      setApiState("available");
      setLastRefresh(new Date());
      appCacheRef.current = {};
      const currentSelectedAppKey = selectedAppKeyRef.current;
      if (currentSelectedAppKey && !safeApps.some((app) => app.app_key === currentSelectedAppKey)) {
        selectedAppKeyRef.current = "";
        setSelectedAppKey("");
        setSelectedAppEndpoints([]);
      }
    } catch (error) {
      if (controller.signal.aborted) return;
      const message = error instanceof Error ? error.message : "دریافت اطلاعات توسعه‌دهندگان انجام نشد.";
      setLoadError(message);
      setApiState("unavailable");
    }
  }, [canAccess]);

  useEffect(() => {
    if (authLoading || !canAccess) return;
    void loadDeveloperData();
    return () => {
      mainAbortRef.current?.abort();
    };
  }, [authLoading, canAccess, loadDeveloperData]);

  const handleSelectedAppChange = useCallback((value: string) => {
    selectedAppKeyRef.current = value;
    setSelectedAppKey(value);
  }, []);

  const loadAppEndpoints = useCallback(async (appKey: string) => {
    if (!appKey) {
      setSelectedAppEndpoints([]);
      return;
    }
    const cached = appCacheRef.current[appKey];
    if (cached) {
      setSelectedAppEndpoints(cached);
      setAppError(null);
      return;
    }

    appAbortRef.current?.abort();
    const controller = new AbortController();
    appAbortRef.current = controller;
    setAppLoading(true);
    setAppError(null);
    try {
      const response = await authFetch(URLs.fastapi.developer.appUrls(appKey), { signal: controller.signal });
      if (!response.ok) throw new Error(await safeResponseMessage(response));
      const payload = (await response.json()) as DeveloperAppUrlsResponse;
      const allowed = filterDeveloperEndpoints(payload.items ?? []);
      appCacheRef.current[appKey] = allowed;
      setSelectedAppEndpoints(allowed);
    } catch (error) {
      if (controller.signal.aborted) return;
      setSelectedAppEndpoints([]);
      setAppError(error instanceof Error ? error.message : "دریافت endpointهای ماژول انجام نشد.");
    } finally {
      if (!controller.signal.aborted) setAppLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAppEndpoints(selectedAppKey);
    return () => {
      appAbortRef.current?.abort();
    };
  }, [selectedAppKey, loadAppEndpoints]);

  const stats = useMemo(() => calculateDeveloperStats(endpoints), [endpoints]);
  const tags = useMemo(() => Array.from(new Set(endpoints.flatMap((endpoint) => endpoint.tags))).sort((a, b) => a.localeCompare(b, "fa")), [endpoints]);

  const filteredEndpoints = useMemo(
    () =>
      endpoints.filter((endpoint) => {
        if (appFilter !== ALL_VALUE && endpoint.app_key !== appFilter) return false;
        if (methodFilter !== ALL_VALUE && endpoint.method !== methodFilter) return false;
        if (authFilter === "required" && !endpoint.auth_required) return false;
        if (authFilter === "public" && endpoint.auth_required) return false;
        if (deprecatedFilter === "deprecated" && !endpoint.deprecated) return false;
        if (deprecatedFilter === "active" && endpoint.deprecated) return false;
        if (tagFilter !== ALL_VALUE && !endpoint.tags.includes(tagFilter)) return false;
        return true;
      }),
    [appFilter, authFilter, deprecatedFilter, endpoints, methodFilter, tagFilter],
  );

  const endpointByGridId = useMemo(() => new Map(endpoints.map((endpoint) => [`${endpoint.app_key}::${buildEndpointOptionValue(endpoint)}`, endpoint])), [endpoints]);

  const endpointGridRows = useMemo<EndpointGridRow[]>(
    () =>
      normalizeDeveloperGridRows(
        filteredEndpoints.map((endpoint) => ({
          id: `${endpoint.app_key}::${buildEndpointOptionValue(endpoint)}`,
          method: endpoint.method,
          appTitle: endpoint.app_title,
          path: endpoint.path,
          summary: endpoint.summary,
          authRequired: endpoint.auth_required,
          deprecated: endpoint.deprecated,
          operationId: endpoint.operation_id ?? "",
          tags: endpoint.tags.join(", "),
          pathParameterCount: endpoint.parameters.path.length,
          queryParameterCount: endpoint.parameters.query.length,
        })),
        "developer-endpoint",
      ),
    [filteredEndpoints],
  );

  const endpointGridDataVersion = useMemo(() => createDeveloperGridDataVersion(endpointGridRows, catalogGridRevision), [catalogGridRevision, endpointGridRows]);

  useEffect(() => {
    setSelectedRows([]);
  }, [endpointGridDataVersion]);

  const endpointByOptionValue = useMemo(() => new Map(endpoints.map((endpoint) => [buildEndpointOptionValue(endpoint), endpoint])), [endpoints]);

  const selectedEndpoint = useMemo(() => endpointByOptionValue.get(selectedEndpointValue) ?? null, [endpointByOptionValue, selectedEndpointValue]);

  const queryFormFields = useMemo<RequestFormField[]>(
    () =>
      (selectedEndpoint?.parameters.query ?? []).map((parameter) => ({
        name: parameter.name,
        required: parameter.required,
        description: parameter.description,
        schema: parameter.schema ?? {},
        sampleValue: selectedEndpoint?.test_request.query?.[parameter.name],
      })),
    [selectedEndpoint],
  );

  const headerFormFields = useMemo<RequestFormField[]>(
    () =>
      (selectedEndpoint?.parameters.header ?? [])
        .filter((parameter) => parameter.name.toLowerCase() !== "authorization")
        .map((parameter) => ({
          name: parameter.name,
          required: parameter.required,
          description: parameter.description,
          schema: parameter.schema ?? {},
          sampleValue: selectedEndpoint?.test_request.headers?.[parameter.name],
        })),
    [selectedEndpoint],
  );

  const bodyFormFields = useMemo<RequestFormField[]>(() => getBodyFormFields(selectedEndpoint), [selectedEndpoint]);
  const headersFieldsAvailable = headerFormFields.length > 0;
  const bodyFieldsAvailable = bodyFormFields.length > 0;

  const testerOptions = useMemo(
    () =>
      endpoints.filter(isEndpointTestable).map((endpoint) => ({
        value: buildEndpointOptionValue(endpoint),
        label: buildEndpointOptionLabel(endpoint),
      })),
    [endpoints],
  );

  const populateTester = useCallback((endpoint: DeveloperEndpoint) => {
    if (!isEndpointTestable(endpoint)) {
      toastError("این endpoint از طریق تستر داخلی قابل اجرا نیست.");
      return;
    }
    const initialPathValues = Object.fromEntries(endpoint.parameters.path.map((parameter) => [parameter.name, ""]));
    const sampleHeaders = maskSensitiveHeaders(endpoint.test_request.headers ?? {});
    delete sampleHeaders.Authorization;
    delete sampleHeaders.authorization;
    setSelectedEndpointValue(buildEndpointOptionValue(endpoint));
    setTesterMethod(endpoint.method as Exclude<HttpMethod, "WEBSOCKET">);
    setPathTemplate(endpoint.path);
    const sampleQuery = endpoint.test_request.query ?? {};
    const sampleBody = endpoint.test_request.body ?? endpoint.sample_request_body ?? null;
    const endpointQueryFields: RequestFormField[] = endpoint.parameters.query.map((parameter) => ({
      name: parameter.name,
      required: parameter.required,
      description: parameter.description,
      schema: parameter.schema ?? {},
      sampleValue: sampleQuery[parameter.name],
    }));
    const endpointHeaderFields: RequestFormField[] = endpoint.parameters.header
      .filter((parameter) => parameter.name.toLowerCase() !== "authorization")
      .map((parameter) => ({
        name: parameter.name,
        required: parameter.required,
        description: parameter.description,
        schema: parameter.schema ?? {},
        sampleValue: sampleHeaders[parameter.name],
      }));
    const endpointBodyFields = getBodyFormFields(endpoint);
    setPathValues(initialPathValues);
    setQueryText(formatJson(sampleQuery));
    setQueryFieldValues(Object.fromEntries(endpointQueryFields.map((field) => [field.name, serializeFormValue(sampleQuery[field.name])])));
    setHeadersText(formatJson(sampleHeaders));
    setHeaderFieldValues(Object.fromEntries(endpointHeaderFields.map((field) => [field.name, serializeFormValue(sampleHeaders[field.name])])));
    setBodyText(formatJson(sampleBody));
    setBodyFieldValues(Object.fromEntries(endpointBodyFields.map((field) => [field.name, serializeFormValue(isJsonObjectValue(sampleBody) ? sampleBody[field.name] : field.sampleValue)])));
    setQueryInputMode("fields");
    setHeadersInputMode(endpointHeaderFields.length > 0 ? "fields" : "json");
    setBodyInputMode(endpointBodyFields.length > 0 ? "fields" : "json");
    testerSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const resetTesterToSample = useCallback(() => {
    if (selectedEndpoint) populateTester(selectedEndpoint);
  }, [populateTester, selectedEndpoint]);

  const formatEditor = useCallback((value: string, label: string, setter: (next: string) => void, objectOnly = false) => {
    try {
      const parsed = objectOnly ? parseJsonObject(value, label) : parseJsonValue(value, label);
      setter(formatJson(parsed));
    } catch (error) {
      toastError(error instanceof Error ? error.message : "JSON معتبر نیست.");
    }
  }, []);

  const formatQueryEditor = useCallback(() => {
    formatEditor(queryText, "Query", setQueryText, true);
  }, [formatEditor, queryText]);

  const formatHeadersEditor = useCallback(() => {
    formatEditor(headersText, "Headers", setHeadersText, true);
  }, [formatEditor, headersText]);

  const formatBodyEditor = useCallback(() => {
    formatEditor(bodyText, "Body", setBodyText);
  }, [bodyText, formatEditor]);

  const clearQueryEditor = useCallback(() => setQueryText("{}"), []);
  const clearHeadersEditor = useCallback(() => setHeadersText("{}"), []);
  const clearBodyEditor = useCallback(() => setBodyText("null"), []);

  const switchQueryInputMode = useCallback(
    (nextMode: RequestInputMode) => {
      if (nextMode === queryInputMode) return;
      try {
        if (nextMode === "json") {
          setQueryText(formatJson(buildObjectFromFormFields(queryFormFields, queryFieldValues)));
        } else {
          const parsed = parseJsonObject(queryText, "Query");
          setQueryFieldValues(Object.fromEntries(queryFormFields.map((field) => [field.name, serializeFormValue(parsed[field.name])])));
        }
        setQueryInputMode(nextMode);
      } catch (error) {
        toastError(error instanceof Error ? error.message : "تبدیل Query انجام نشد.");
      }
    },
    [queryFieldValues, queryFormFields, queryInputMode, queryText],
  );

  const switchHeadersInputMode = useCallback(
    (nextMode: RequestInputMode) => {
      if (nextMode === headersInputMode) return;
      if (nextMode === "fields" && !headersFieldsAvailable) {
        toastInfo("برای این endpoint پارامتر Header تعریف‌شده‌ای وجود ندارد؛ از حالت JSON استفاده کنید.");
        return;
      }
      try {
        if (nextMode === "json") {
          const currentHeaders = parseJsonObject(headersText, "Headers");
          const fieldHeaders = buildObjectFromFormFields(headerFormFields, headerFieldValues);
          for (const field of headerFormFields) {
            if (field.name in fieldHeaders) currentHeaders[field.name] = fieldHeaders[field.name];
            else delete currentHeaders[field.name];
          }
          setHeadersText(formatJson(currentHeaders));
        } else {
          const parsed = parseJsonObject(headersText, "Headers");
          setHeaderFieldValues(Object.fromEntries(headerFormFields.map((field) => [field.name, serializeFormValue(parsed[field.name])])));
        }
        setHeadersInputMode(nextMode);
      } catch (error) {
        toastError(error instanceof Error ? error.message : "تبدیل Headers انجام نشد.");
      }
    },
    [headerFieldValues, headerFormFields, headersFieldsAvailable, headersInputMode, headersText],
  );

  const switchBodyInputMode = useCallback(
    (nextMode: RequestInputMode) => {
      if (nextMode === bodyInputMode) return;
      if (nextMode === "fields" && !bodyFieldsAvailable) {
        toastInfo("برای این بدنه schema فیلدی قابل نمایش نیست؛ از حالت JSON استفاده کنید.");
        return;
      }
      try {
        if (nextMode === "json") {
          const formBody = buildObjectFromFormFields(bodyFormFields, bodyFieldValues);
          const nextBody: JsonValue = Object.keys(formBody).length === 0 && !selectedEndpoint?.request_body_required ? null : formBody;
          setBodyText(formatJson(nextBody));
        } else {
          const parsed = parseJsonValue(bodyText, "Body");
          if (!isJsonObjectValue(parsed)) throw new Error("برای نمایش فیلدی، Body باید یک شیء JSON باشد.");
          setBodyFieldValues(Object.fromEntries(bodyFormFields.map((field) => [field.name, serializeFormValue(parsed[field.name])])));
        }
        setBodyInputMode(nextMode);
      } catch (error) {
        toastError(error instanceof Error ? error.message : "تبدیل Body انجام نشد.");
      }
    },
    [bodyFieldValues, bodyFieldsAvailable, bodyFormFields, bodyInputMode, bodyText, selectedEndpoint?.request_body_required],
  );

  const copyText = useCallback(async (value: string, message: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toastInfo(message);
    } catch {
      toastError("کپی انجام نشد.");
    }
  }, []);

  const buildCurrentRequestPayload = useCallback(
    (includeRuntimeAuth: boolean): DeveloperTestPayload => {
      if (!pathTemplate.trim()) throw new Error("ابتدا یک endpoint را انتخاب کنید.");
      if (testerMethod === "GET" && selectedEndpoint?.method === "WEBSOCKET") {
        throw new Error("WebSocket از طریق این تستر HTTP قابل اجرا نیست.");
      }

      const query = queryInputMode === "fields" ? buildObjectFromFormFields(queryFormFields, queryFieldValues) : parseJsonObject(queryText, "Query");
      const headerObject = parseJsonObject(headersText, "Headers");
      if (headersInputMode === "fields" && headersFieldsAvailable) {
        const fieldHeaders = buildObjectFromFormFields(headerFormFields, headerFieldValues);
        for (const field of headerFormFields) {
          if (field.name in fieldHeaders) headerObject[field.name] = fieldHeaders[field.name];
          else delete headerObject[field.name];
        }
      }
      const headers = normalizeHeadersObject(headerObject);
      const bodyFromFields = bodyInputMode === "fields" && bodyFieldsAvailable ? buildObjectFromFormFields(bodyFormFields, bodyFieldValues) : null;
      const body = bodyInputMode === "fields" && bodyFieldsAvailable ? (bodyFromFields && Object.keys(bodyFromFields).length === 0 && !selectedEndpoint?.request_body_required ? null : bodyFromFields) : parseJsonValue(bodyText, "Body");
      const requiredNames = selectedEndpoint?.parameters.path.filter((parameter) => parameter.required).map((parameter) => parameter.name) ?? [];
      const executedPath = replacePathParameters(pathTemplate, pathValues, requiredNames);
      if (/\{[^}]+\}/.test(executedPath)) throw new Error("همه پارامترهای مسیر باید تکمیل شوند.");

      if (includeRuntimeAuth && selectedEndpoint?.auth_required) {
        const token = window.localStorage.getItem("access_token");
        if (!token) throw new Error("برای اجرای endpoint احراز هویت‌شده، توکن دسترسی موجود نیست.");
        headers.Authorization = `Bearer ${token}`;
      }

      return { method: testerMethod, path: executedPath, query, headers, body };
    },
    [
      bodyFieldValues,
      bodyFieldsAvailable,
      bodyFormFields,
      bodyInputMode,
      bodyText,
      headerFieldValues,
      headerFormFields,
      headersFieldsAvailable,
      headersInputMode,
      headersText,
      pathTemplate,
      pathValues,
      queryFieldValues,
      queryFormFields,
      queryInputMode,
      queryText,
      selectedEndpoint,
      testerMethod,
    ],
  );

  const executeRequest = async () => {
    let timeoutId: number | undefined;
    const controller = new AbortController();
    try {
      const payload = buildCurrentRequestPayload(true);
      const timeoutMs = Number(requestTimeoutMs);
      if (timeoutMs > 0) timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

      setRequestRunning(true);
      const startedAt = performance.now();
      const result = await executeDeveloperEndpointRequest(payload, { signal: controller.signal });
      const durationMs = Math.max(0, Math.round(performance.now() - startedAt));
      const execution = sanitizeTestExecution({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        timestamp: new Date().toISOString(),
        durationMs,
        result,
      });
      setTestResult(execution);
      setHistory((current) => [execution, ...current].slice(0, MAX_HISTORY));
      toastSuccess(`درخواست با کد ${result.response.status_code} اجرا شد.`);
    } catch (error) {
      if (controller.signal.aborted) {
        toastError("مهلت اجرای درخواست به پایان رسید.");
      } else {
        toastError(error instanceof Error ? error.message : "اجرای درخواست انجام نشد.");
      }
    } finally {
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
      setRequestRunning(false);
    }
  };

  const copyCurrentRequestUrl = useCallback(async () => {
    try {
      const payload = buildCurrentRequestPayload(false);
      await copyText(buildDeveloperEndpointUrl(payload.path, payload.query), "URL نهایی درخواست کپی شد.");
    } catch (error) {
      toastError(error instanceof Error ? error.message : "ساخت URL انجام نشد.");
    }
  }, [buildCurrentRequestPayload, copyText]);

  const copyCurrentCurl = useCallback(async () => {
    try {
      const payload = buildCurrentRequestPayload(false);
      const curl = buildDeveloperCurlCommand(payload, { includeAuthorizationPlaceholder: Boolean(selectedEndpoint?.auth_required) });
      await copyText(curl, "دستور cURL کپی شد.");
    } catch (error) {
      toastError(error instanceof Error ? error.message : "ساخت cURL انجام نشد.");
    }
  }, [buildCurrentRequestPayload, copyText, selectedEndpoint?.auth_required]);

  const reuseExecution = useCallback((execution: TestExecution) => {
    const request = execution.result.request;
    setSelectedEndpointValue("");
    setTesterMethod(request.method);
    setPathTemplate(request.path);
    setPathValues({});
    setQueryText(formatJson(request.query));
    setHeadersText(formatJson(maskSensitiveHeaders(request.headers)));
    setBodyText(formatJson(request.body));
    setQueryFieldValues({});
    setHeaderFieldValues({});
    setBodyFieldValues({});
    setQueryInputMode("json");
    setHeadersInputMode("json");
    setBodyInputMode("json");
    setTestResult(execution);
    testerSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const filteredHistory = useMemo(
    () =>
      history.filter((execution) => {
        if (historyMethodFilter !== ALL_VALUE && execution.result.request.method !== historyMethodFilter) return false;
        const status = execution.result.response.status_code;
        if (historyStatusFilter === "success" && status >= 400) return false;
        if (historyStatusFilter === "error" && status < 400) return false;
        return true;
      }),
    [history, historyMethodFilter, historyStatusFilter],
  );

  const historyById = useMemo(() => new Map(history.map((execution) => [execution.id, execution])), [history]);

  const historyGridRows = useMemo<HistoryGridRow[]>(
    () =>
      normalizeDeveloperGridRows(
        filteredHistory.map((execution) => ({
          id: execution.id,
          timestamp: execution.timestamp,
          method: execution.result.request.method,
          path: execution.result.request.path,
          statusCode: execution.result.response.status_code,
          durationMs: execution.durationMs,
        })),
        "developer-history",
      ),
    [filteredHistory],
  );

  const historyGridDataVersion = useMemo(() => createDeveloperGridDataVersion(historyGridRows), [historyGridRows]);

  const exportEndpointsJson = () => {
    downloadText(JSON.stringify(filteredEndpoints, null, 2), createTimestampedFileName("developer-endpoints", "json"), "application/json;charset=utf-8");
  };

  const exportEndpointsCsv = () => {
    downloadText(`\uFEFF${endpointsToCsv(filteredEndpoints)}`, createTimestampedFileName("developer-endpoints", "csv"), "text/csv;charset=utf-8");
  };

  const exportHistory = () => {
    const safeHistory = history.map(sanitizeTestExecution);
    downloadText(JSON.stringify(safeHistory, null, 2), createTimestampedFileName("developer-test-history", "json"), "application/json;charset=utf-8");
  };

  const responseDisplayText = useMemo(() => {
    if (!testResult) return "";
    const value = responseDisplayMode === "body" ? testResult.result.response.body : (testResult.result as unknown as JsonValue);
    return formatJson(value);
  }, [responseDisplayMode, testResult]);

  const handleTesterEndpointChange = useCallback(
    (value: string) => {
      const endpoint = endpointByOptionValue.get(value);
      if (endpoint) populateTester(endpoint);
    },
    [endpointByOptionValue, populateTester],
  );

  const closeEndpointDetails = useCallback(() => {
    setDetailsEndpoint(null);
  }, []);

  const loadEndpointInTester = useCallback(
    (endpoint: DeveloperEndpoint) => {
      setDetailsEndpoint(null);
      populateTester(endpoint);
    },
    [populateTester],
  );

  const endpointColumns = useMemo<AGGridColumn<EndpointGridRow>[]>(
    () => [
      {
        field: "method",
        headerName: "متد",
        width: 108,
        minWidth: 100,
        filter: "agSetColumnFilter",
        checkboxSelection: true,
        headerCheckboxSelection: true,
        cellRenderer: ({ value }) => <span className={`${styles.methodBadge} ${styles[`method${String(value)}`] ?? ""}`}>{String(value)}</span>,
      },
      { field: "appTitle", headerName: "ماژول", minWidth: 150, filter: "agSetColumnFilter" },
      {
        field: "path",
        headerName: "مسیر",
        minWidth: 330,
        flex: 1,
        cellStyle: { direction: "ltr", textAlign: "left", fontFamily: "ui-monospace, SFMono-Regular, Consolas, monospace" },
      },
      { field: "summary", headerName: "خلاصه", minWidth: 220, flex: 1 },
      {
        field: "authRequired",
        headerName: "احراز هویت",
        width: 130,
        filter: "agSetColumnFilter",
        cellRenderer: ({ value }) =>
          value ? (
            <span className={styles.booleanTrue}>
              <LockKeyhole size={16} /> الزامی
            </span>
          ) : (
            <span className={styles.booleanFalse}>
              <ShieldCheck size={16} /> عمومی
            </span>
          ),
      },
      {
        field: "deprecated",
        headerName: "وضعیت",
        width: 115,
        filter: "agSetColumnFilter",
        cellRenderer: ({ value }) => (value ? <span className={styles.deprecatedBadge}>منسوخ</span> : <span className={styles.activeBadge}>فعال</span>),
      },
      { field: "operationId", headerName: "Operation ID", minWidth: 210, cellStyle: { direction: "ltr", textAlign: "left" } },
      {
        field: "tags",
        headerName: "برچسب‌ها",
        minWidth: 160,
        valueFormatter: ({ value }) => String(value || "—"),
      },
      {
        field: "pathParameterCount",
        headerName: "Path params",
        width: 125,
        fieldType: "number",
      },
      {
        field: "queryParameterCount",
        headerName: "Query params",
        width: 130,
        fieldType: "number",
      },
      {
        field: "actions",
        headerName: "عملیات",
        pinned: "left",
        width: 180,
        sortable: false,
        filter: false,
        cellRenderer: ({ data }) => {
          const endpoint = data ? endpointByGridId.get(data.id) : undefined;
          return endpoint ? (
            <div className={styles.gridActions}>
              <button type="button" onClick={() => void copyText(endpoint.path, "مسیر کپی شد.")} aria-label="کپی مسیر" title="کپی مسیر">
                <Clipboard size={17} />
              </button>
              <button type="button" onClick={() => setDetailsEndpoint(endpoint)} aria-label="نمایش جزئیات" title="جزئیات">
                <Search size={17} />
              </button>
              <button type="button" disabled={!isEndpointTestable(endpoint)} onClick={() => populateTester(endpoint)} aria-label="انتقال به تستر" title="تست endpoint">
                <Play size={17} />
              </button>
            </div>
          ) : null;
        },
      },
    ],
    [copyText, endpointByGridId, populateTester],
  );

  const historyColumns = useMemo<AGGridColumn<HistoryGridRow>[]>(
    () => [
      {
        field: "timestamp",
        headerName: "زمان",
        minWidth: 170,
        fieldType: "date",
        valueFormatter: ({ value }) => formatBrowserLocalDateTime(value, { placeholder: "—" }),
      },
      {
        field: "method",
        headerName: "متد",
        width: 100,
        cellRenderer: ({ value }) => <span className={`${styles.methodBadge} ${styles[`method${String(value)}`] ?? ""}`}>{String(value)}</span>,
      },
      {
        field: "path",
        headerName: "مسیر",
        minWidth: 340,
        flex: 1,
        cellStyle: { direction: "ltr", textAlign: "left", fontFamily: "ui-monospace, SFMono-Regular, Consolas, monospace" },
      },
      {
        field: "statusCode",
        headerName: "کد",
        width: 90,
        cellRenderer: ({ value }) => <span className={`${styles.statusBadge} ${getStatusClass(Number(value))}`}>{String(value)}</span>,
      },
      { field: "durationMs", headerName: "مدت", width: 105, valueFormatter: ({ value }) => `${Number(value ?? 0)} ms` },
      {
        field: "actions",
        headerName: "عملیات",
        width: 130,
        sortable: false,
        filter: false,
        cellRenderer: ({ data }) => {
          const execution = data ? historyById.get(data.id) : undefined;
          return execution ? (
            <div className={styles.gridActions}>
              <button type="button" onClick={() => setTestResult(execution)} aria-label="مشاهده نتیجه" title="مشاهده">
                <Search size={17} />
              </button>
              <button type="button" onClick={() => reuseExecution(execution)} aria-label="استفاده مجدد" title="استفاده مجدد">
                <UploadCloud size={17} />
              </button>
            </div>
          ) : null;
        },
      },
    ],
    [historyById, reuseExecution],
  );

  const appOptions = useMemo(() => apps.map((app) => ({ value: app.app_key, label: `${app.title} (${app.endpoint_count.toLocaleString("fa-IR")})` })), [apps]);
  const filterAppOptions = useMemo(() => [{ value: ALL_VALUE, label: "همه ماژول‌ها" }, ...appOptions], [appOptions]);
  const methodOptions = useMemo(
    () => [
      { value: ALL_VALUE, label: "همه متدها" },
      ...Object.keys(stats.methodCounts)
        .sort()
        .map((method) => ({ value: method, label: `${method} (${stats.methodCounts[method].toLocaleString("fa-IR")})` })),
    ],
    [stats.methodCounts],
  );
  const tagOptions = useMemo(() => [{ value: ALL_VALUE, label: "همه برچسب‌ها" }, ...tags.map((tag) => ({ value: tag, label: tag }))], [tags]);
  const maxAppCount = Math.max(1, ...Object.values(stats.appCounts));
  const maxMethodCount = Math.max(1, ...Object.values(stats.methodCounts));
  const selectedApp = apps.find((app) => app.app_key === selectedAppKey) ?? null;
  const selectedAppStats = useMemo(() => calculateDeveloperStats(selectedAppEndpoints), [selectedAppEndpoints]);
  const showBodyEditor = Boolean(selectedEndpoint?.request_schema || selectedEndpoint?.request_body_required || !["GET", "DELETE"].includes(testerMethod));

  if (authLoading) {
    return (
      <Layout title="مرکز توسعه‌دهندگان" subtitle="در حال بررسی دسترسی">
        <div className={styles.statePage}>
          <div className={styles.spinner} />
          <p>در حال بررسی نشست کاربری...</p>
        </div>
      </Layout>
    );
  }

  if (!canAccess) {
    return (
      <Layout title="مرکز توسعه‌دهندگان" subtitle="دسترسی محدود">
        <div className={styles.statePage}>
          <ShieldX size={48} />
          <h1>دسترسی مجاز نیست</h1>
          <p>این بخش فقط برای مدیران و ابرمدیران سامانه در دسترس است.</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout title="مرکز توسعه‌دهندگان" subtitle="آزمایش، پایش و مستندسازی API">
      <div className={`${styles.page} ${isDark ? styles.pageDark : styles.pageLight}`} dir="rtl">
        <header className={styles.hero}>
          <div className={styles.heroCopy}>
            <span className={styles.eyebrow}>
              <ServerCog size={17} /> Developer Center
            </span>
            <h1>مرکز یکپارچه توسعه‌دهندگان</h1>
            <p>نمای زنده endpointها، گزارش‌های فنی، کاوش ماژول‌ها و اجرای امن درخواست‌های داخلی در یک صفحه.</p>
            <div className={styles.heroBadges}>
              <code dir="ltr">/api/v1/developer</code>
              <span className={`${styles.availabilityBadge} ${apiState === "available" ? styles.available : apiState === "unavailable" ? styles.unavailable : styles.checking}`}>
                {apiState === "available" ? <CheckCircle2 size={17} /> : apiState === "unavailable" ? <CloudOff size={17} /> : <Activity size={17} />}
                {apiState === "available" ? "API در دسترس" : apiState === "unavailable" ? "API خارج از دسترس" : "در حال بررسی"}
              </span>
            </div>
          </div>
          <div className={styles.heroActions}>
            <div className={styles.heroStatusGrid} aria-label="خلاصه وضعیت Developer API">
              <div>
                <span className={styles.heroStatusIcon}>
                  <Route size={17} />
                </span>
                <span>endpoint زنده</span>
                <strong>{stats.totalEndpoints.toLocaleString("fa-IR")}</strong>
              </div>
              <div>
                <span className={styles.heroStatusIcon}>
                  <Layers3 size={17} />
                </span>
                <span>ماژول فعال</span>
                <strong>{stats.totalApps.toLocaleString("fa-IR")}</strong>
              </div>
            </div>
            <div className={styles.lastRefresh}>
              <span>آخرین بروزرسانی موفق</span>
              <strong>{lastRefresh ? lastRefresh.toLocaleString("fa-IR") : "هنوز انجام نشده"}</strong>
            </div>
            <button type="button" className={styles.primaryButton} onClick={() => void loadDeveloperData()} disabled={apiState === "loading"}>
              <RefreshCw size={18} className={apiState === "loading" ? styles.spin : ""} />
              بروزرسانی داده‌ها
            </button>
          </div>
        </header>

        {loadError && (
          <section className={styles.errorBanner} role="alert">
            <TriangleAlert size={21} />
            <div>
              <strong>دریافت اطلاعات ناموفق بود</strong>
              <p>{loadError}</p>
            </div>
            <button type="button" onClick={() => void loadDeveloperData()}>
              تلاش مجدد
            </button>
          </section>
        )}

        <nav className={styles.localNav} aria-label="بخش‌های مرکز توسعه‌دهندگان">
          <a href="#frontend-audit">
            <ShieldCheck size={16} /> تست کامل فرانت‌اند
          </a>
          <a href="#overview">
            <Gauge size={16} /> نمای کلی backend
          </a>
          <a href="#apps">
            <Layers3 size={16} /> ماژول‌ها
          </a>
          <a href="#catalog">
            <TableProperties size={16} /> کاتالوگ API
          </a>
          <a href="#tester">
            <Play size={16} /> تست درخواست
          </a>
          <a href="#history">
            <History size={16} /> تاریخچه
          </a>
        </nav>

        <ContractAuditWorkspace endpoints={endpoints} isDark={isDark} apiReady={apiState === "available"} />

        <section id="overview" className={styles.section}>
          <div className={styles.sectionHeader}>
            <div>
              <span className={styles.sectionEyebrow}>گزارش زنده</span>
              <h2>نمای کلی سامانه API</h2>
              <p>آمار از پاسخ‌های واقعی Developer API محاسبه شده است.</p>
            </div>
          </div>
          {apiState === "loading" && endpoints.length === 0 ? (
            <div className={styles.skeletonGrid}>
              {Array.from({ length: 8 }).map((_, index) => (
                <div key={index} className={styles.skeletonCard} />
              ))}
            </div>
          ) : (
            <div className={styles.metricsGrid}>
              <MetricCard icon={AppWindow} label="ماژول‌ها" value={stats.totalApps} hint="ماژول دارای endpoint مجاز" />
              <MetricCard icon={Route} label="کل endpointها" value={stats.totalEndpoints} hint="HTTP و WebSocket" />
              <MetricCard icon={LockKeyhole} label="احراز هویت‌شده" value={stats.authenticated} hint="نیازمند access token" />
              <MetricCard icon={ShieldCheck} label="عمومی" value={stats.publicEndpoints} hint="بدون الزام احراز هویت" />
              <MetricCard icon={TriangleAlert} label="منسوخ" value={stats.deprecated} hint="علامت‌گذاری‌شده در قرارداد API" />
              <MetricCard icon={Network} label="WebSocket" value={stats.websocket} hint="مسیرهای ارتباط بلادرنگ" />
              <MetricCard icon={Braces} label="دارای بدنه" value={stats.withBody} hint="schema یا بدنه الزامی" />
              <MetricCard icon={KeyRound} label="دارای پارامتر مسیر" value={stats.withPathParameters} hint="مسیرهای پویا" />
            </div>
          )}

          <div className={styles.reportsGrid}>
            <article className={styles.reportCard}>
              <div className={styles.reportHeader}>
                <h3>endpoint بر اساس ماژول</h3>
                <span>{stats.totalApps.toLocaleString("fa-IR")} ماژول</span>
              </div>
              <div className={styles.barList}>
                {Object.entries(stats.appCounts)
                  .sort((a, b) => b[1] - a[1])
                  .slice(0, 12)
                  .map(([label, value]) => (
                    <div className={styles.barRow} key={label}>
                      <div>
                        <span>{label}</span>
                        <strong>{value.toLocaleString("fa-IR")}</strong>
                      </div>
                      <div className={styles.barTrack}>
                        <span style={{ width: `${(value / maxAppCount) * 100}%` }} />
                      </div>
                    </div>
                  ))}
              </div>
            </article>
            <article className={styles.reportCard}>
              <div className={styles.reportHeader}>
                <h3>توزیع متدهای HTTP</h3>
                <span>{stats.totalEndpoints.toLocaleString("fa-IR")} مسیر</span>
              </div>
              <div className={styles.barList}>
                {Object.entries(stats.methodCounts)
                  .sort((a, b) => b[1] - a[1])
                  .map(([label, value]) => (
                    <div className={styles.barRow} key={label}>
                      <div>
                        <span className={`${styles.methodBadge} ${styles[`method${label}`] ?? ""}`}>{label}</span>
                        <strong>{value.toLocaleString("fa-IR")}</strong>
                      </div>
                      <div className={styles.barTrack}>
                        <span style={{ width: `${(value / maxMethodCount) * 100}%` }} />
                      </div>
                    </div>
                  ))}
              </div>
            </article>
            <article className={styles.reportCard}>
              <div className={styles.reportHeader}>
                <h3>امنیت و چرخه عمر</h3>
                <span>تحلیل قراردادها</span>
              </div>
              <div className={styles.ratioList}>
                <div>
                  <span>
                    <LockKeyhole size={16} /> احراز هویت
                  </span>
                  <strong>{stats.authenticated.toLocaleString("fa-IR")}</strong>
                </div>
                <div>
                  <span>
                    <ShieldCheck size={16} /> عمومی
                  </span>
                  <strong>{stats.publicEndpoints.toLocaleString("fa-IR")}</strong>
                </div>
                <div>
                  <span>
                    <CheckCircle2 size={16} /> فعال
                  </span>
                  <strong>{stats.active.toLocaleString("fa-IR")}</strong>
                </div>
                <div>
                  <span>
                    <TriangleAlert size={16} /> منسوخ
                  </span>
                  <strong>{stats.deprecated.toLocaleString("fa-IR")}</strong>
                </div>
                <div>
                  <span>
                    <Filter size={16} /> Query parameter
                  </span>
                  <strong>{stats.withQueryParameters.toLocaleString("fa-IR")}</strong>
                </div>
              </div>
            </article>
          </div>
        </section>

        <section id="apps" className={styles.section}>
          <div className={styles.sectionHeader}>
            <div>
              <span className={styles.sectionEyebrow}>Application Explorer</span>
              <h2>کاوشگر ماژول‌ها</h2>
              <p>یک ماژول را انتخاب کنید تا endpointهای همان بخش مستقیماً از API دریافت شوند.</p>
            </div>
          </div>
          <div className={styles.appExplorer}>
            <div className={styles.appSelectorPanel}>
              <ComboBox<string> options={appOptions} value={selectedAppKey} onChange={handleSelectedAppChange} label="انتخاب ماژول" placeholder="یک ماژول را جستجو و انتخاب کنید" icon="◫" />
              {appError && (
                <div className={styles.inlineError}>
                  <TriangleAlert size={17} />
                  <span>{appError}</span>
                  <button type="button" onClick={() => void loadAppEndpoints(selectedAppKey)}>
                    تلاش مجدد
                  </button>
                </div>
              )}
              {!selectedAppKey && (
                <div className={styles.emptyState}>
                  <Layers3 size={34} />
                  <h3>ماژولی انتخاب نشده است</h3>
                  <p>برای مشاهده مسیرها و آمار اختصاصی، یک گزینه را از ComboBox انتخاب کنید.</p>
                </div>
              )}
              {appLoading && (
                <div className={styles.loadingBlock}>
                  <div className={styles.spinner} />
                  <span>در حال دریافت endpointهای ماژول...</span>
                </div>
              )}
              {selectedApp && !appLoading && (
                <div className={styles.appSummary}>
                  <div className={styles.appIdentity}>
                    <span className={styles.appIcon}>
                      <AppWindow size={24} />
                    </span>
                    <div>
                      <h3>{selectedApp.title}</h3>
                      <code dir="ltr">{selectedApp.app_key}</code>
                    </div>
                  </div>
                  <div className={styles.appStats}>
                    <div>
                      <span>endpoint</span>
                      <strong>{selectedAppStats.totalEndpoints.toLocaleString("fa-IR")}</strong>
                    </div>
                    <div>
                      <span>متد</span>
                      <strong>{Object.keys(selectedAppStats.methodCounts).length.toLocaleString("fa-IR")}</strong>
                    </div>
                    <div>
                      <span>احراز هویت</span>
                      <strong>{selectedAppStats.authenticated.toLocaleString("fa-IR")}</strong>
                    </div>
                    <div>
                      <span>منسوخ</span>
                      <strong>{selectedAppStats.deprecated.toLocaleString("fa-IR")}</strong>
                    </div>
                  </div>
                  <div className={styles.methodChips}>
                    {Object.keys(selectedAppStats.methodCounts).map((method) => (
                      <span key={method} className={`${styles.methodBadge} ${styles[`method${method}`] ?? ""}`}>
                        {method} · {selectedAppStats.methodCounts[method].toLocaleString("fa-IR")}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className={styles.pathListPanel}>
              <div className={styles.panelTitle}>
                <div>
                  <h3>مسیرهای ماژول</h3>
                  <p>{selectedAppEndpoints.length ? `${selectedAppEndpoints.length.toLocaleString("fa-IR")} endpoint مجاز` : "برای نمایش مسیرها ماژول را انتخاب کنید"}</p>
                </div>
              </div>
              <div className={styles.endpointMiniList}>
                {selectedAppEndpoints.map((endpoint) => (
                  <button type="button" key={buildEndpointOptionValue(endpoint)} onClick={() => setDetailsEndpoint(endpoint)} className={styles.endpointMiniItem}>
                    <span className={`${styles.methodBadge} ${styles[`method${endpoint.method}`] ?? ""}`}>{endpoint.method}</span>
                    <span>
                      <code dir="ltr">{endpoint.path}</code>
                      <small>{endpoint.summary}</small>
                    </span>
                    <ChevronDown size={16} />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="catalog" className={styles.section}>
          <div className={styles.sectionHeaderWithActions}>
            <div>
              <span className={styles.sectionEyebrow}>API Catalog</span>
              <h2>کاتالوگ کامل endpointها</h2>
              <p>فیلتر، مرتب‌سازی، انتخاب ردیف، خروجی و انتقال مستقیم به تستر.</p>
            </div>
            <div className={styles.exportActions}>
              <button type="button" className={styles.secondaryButton} onClick={exportEndpointsJson}>
                <FileJson size={17} /> خروجی JSON
              </button>
              <button type="button" className={styles.secondaryButton} onClick={exportEndpointsCsv}>
                <Download size={17} /> خروجی CSV
              </button>
            </div>
          </div>
          <div className={styles.filterGrid}>
            <ComboBox<string> options={filterAppOptions} value={appFilter} onChange={setAppFilter} label="ماژول" />
            <ComboBox<string> options={methodOptions} value={methodFilter} onChange={setMethodFilter} label="متد" />
            <ComboBox<string> options={AUTH_FILTER_OPTIONS} value={authFilter} onChange={setAuthFilter} label="احراز هویت" />
            <ComboBox<string> options={DEPRECATED_FILTER_OPTIONS} value={deprecatedFilter} onChange={setDeprecatedFilter} label="چرخه عمر" />
            <ComboBox<string> options={tagOptions} value={tagFilter} onChange={setTagFilter} label="برچسب" />
          </div>
          <div className={styles.tableMeta}>
            <span>
              {filteredEndpoints.length.toLocaleString("fa-IR")} ردیف از {endpoints.length.toLocaleString("fa-IR")}
            </span>
            <span>{selectedRows.length.toLocaleString("fa-IR")} ردیف انتخاب شده</span>
          </div>
          <div className={`${styles.gridShell} ${styles.catalogGridShell}`}>
            <AGGridTable<EndpointGridRow>
              data={endpointGridRows}
              columns={endpointColumns}
              title=""
              loading={apiState === "loading"}
              lang="fa"
              withPagination
              pageSize={20}
              pageSizeOptions={[10, 20, 50, 100]}
              withSearch
              withExcelExport={false}
              withCsvExport={false}
              withRefresh
              withColumnFit
              withSidebar
              withGrouping
              withSelection
              enableRowSelection
              rowSelectionMode="multiple"
              onSelectionChange={setSelectedRows}
              withStats={false}
              rowHeight={44}
              headerHeight={38}
              onRefresh={loadDeveloperData}
              dataVersion={endpointGridDataVersion}
              autoPersistColumnState={false}
              autoRestoreColumnState={false}
              className={styles.developerGrid}
              themeMode={isDark ? "dark" : "light"}
              visualDensity="compact"
              designVariant="minimal"
              minGridHeight={520}
              emptyState={
                <div className={styles.emptyState}>
                  <Search size={34} />
                  <h3>endpoint مطابق فیلتر یافت نشد</h3>
                  <p>فیلترها را تغییر دهید یا داده‌ها را بروزرسانی کنید.</p>
                </div>
              }
            />
          </div>
        </section>

        <section id="tester" ref={testerSectionRef} className={styles.section}>
          <div className={styles.sectionHeader}>
            <div>
              <span className={styles.sectionEyebrow}>Request Tester</span>
              <h2>کنسول تست درخواست</h2>
              <p>مسیرها از Developer API بارگذاری می‌شوند و درخواست انتخاب‌شده مستقیماً به endpoint واقعی backend ارسال می‌شود؛ بنابراین مسیرهای خارج از /api/v1 نیز قابل تست هستند.</p>
            </div>
          </div>
          <div className={styles.testerGrid}>
            <div className={styles.testerPanel}>
              <div className={styles.formGridWide}>
                <ComboBox<string> options={testerOptions} value={selectedEndpointValue} onChange={handleTesterEndpointChange} label="مسیر endpoint" placeholder="جستجو در مسیرهای قابل تست" icon="⌘" />
                <ComboBox<Exclude<HttpMethod, "WEBSOCKET">> options={TESTER_METHOD_OPTIONS} value={testerMethod} onChange={setTesterMethod} label="متد HTTP" />
              </div>

              <div className={styles.pathTemplateBox}>
                <div>
                  <span>مسیر انتخاب‌شده</span>
                  <code dir="ltr">{pathTemplate || "/api/v1/..."}</code>
                </div>
                {selectedEndpoint?.auth_required && (
                  <span className={styles.authNotice}>
                    <LockKeyhole size={17} /> توکن هنگام اجرا به‌صورت امن افزوده می‌شود
                  </span>
                )}
              </div>

              {selectedEndpoint && selectedEndpoint.parameters.path.length > 0 && (
                <div className={styles.pathParameters}>
                  <h3>پارامترهای مسیر</h3>
                  <div className={styles.dynamicFields}>
                    {selectedEndpoint.parameters.path.map((parameter) => (
                      <label key={parameter.name} className={styles.textField}>
                        <span>
                          {parameter.name} {parameter.required && <b>*</b>}
                        </span>
                        <input dir="ltr" value={pathValues[parameter.name] ?? ""} onChange={(event) => setPathValues((current) => ({ ...current, [parameter.name]: event.target.value }))} placeholder={parameter.description || parameter.name} />
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div className={styles.requestInputBlock}>
                <div className={styles.requestInputHeader}>
                  <div>
                    <span className={styles.fieldLabel}>Query parameters</span>
                    <p>پارامترهای Query را به‌صورت فیلد یا JSON وارد کنید.</p>
                  </div>
                  <div className={styles.inputModeSwitch} role="group" aria-label="حالت ورود Query">
                    <button type="button" className={queryInputMode === "fields" ? styles.inputModeActive : ""} onClick={() => switchQueryInputMode("fields")}>
                      <TableProperties size={15} /> فیلدها
                    </button>
                    <button type="button" className={queryInputMode === "json" ? styles.inputModeActive : ""} onClick={() => switchQueryInputMode("json")}>
                      <Braces size={15} /> JSON
                    </button>
                  </div>
                </div>
                {queryInputMode === "fields" ? (
                  queryFormFields.length > 0 ? (
                    <div className={styles.requestFieldsGrid}>
                      {queryFormFields.map((field) => (
                        <RequestFieldInput key={field.name} field={field} value={queryFieldValues[field.name] ?? ""} onChange={(value) => setQueryFieldValues((current) => ({ ...current, [field.name]: value }))} />
                      ))}
                    </div>
                  ) : (
                    <div className={styles.noRequestFields}>این endpoint پارامتر Query تعریف‌شده‌ای ندارد.</div>
                  )
                ) : (
                  <JsonEditor
                    id="developer-query"
                    label="Query JSON"
                    value={queryText}
                    onChange={setQueryText}
                    onFormat={formatQueryEditor}
                    onReset={resetTesterToSample}
                    onClear={clearQueryEditor}
                    rows={7}
                    description="مقدار نهایی باید یک شیء JSON باشد."
                  />
                )}
              </div>

              <div className={styles.requestInputBlock}>
                <div className={styles.requestInputHeader}>
                  <div>
                    <span className={styles.fieldLabel}>Headers</span>
                    <p>Headerهای تعریف‌شده در OpenAPI را به‌صورت فیلد یا JSON وارد کنید. Authorization کامل نمایش یا ذخیره نمی‌شود.</p>
                  </div>
                  <div className={styles.inputModeSwitch} role="group" aria-label="حالت ورود Headers">
                    <button
                      type="button"
                      className={headersInputMode === "fields" ? styles.inputModeActive : ""}
                      onClick={() => switchHeadersInputMode("fields")}
                      disabled={!headersFieldsAvailable}
                      title={headersFieldsAvailable ? "ورود فیلدی" : "Header پارامتری برای این endpoint تعریف نشده است"}
                    >
                      <TableProperties size={15} /> فیلدها
                    </button>
                    <button type="button" className={headersInputMode === "json" ? styles.inputModeActive : ""} onClick={() => switchHeadersInputMode("json")}>
                      <Braces size={15} /> JSON
                    </button>
                  </div>
                </div>
                {headersInputMode === "fields" && headersFieldsAvailable ? (
                  <div className={styles.requestFieldsGrid}>
                    {headerFormFields.map((field) => (
                      <RequestFieldInput key={field.name} field={field} value={headerFieldValues[field.name] ?? ""} onChange={(value) => setHeaderFieldValues((current) => ({ ...current, [field.name]: value }))} />
                    ))}
                  </div>
                ) : (
                  <JsonEditor
                    id="developer-headers"
                    label="Headers JSON"
                    value={headersText}
                    onChange={setHeadersText}
                    onFormat={formatHeadersEditor}
                    onReset={resetTesterToSample}
                    onClear={clearHeadersEditor}
                    rows={7}
                    description="مقدار نهایی باید یک شیء JSON باشد."
                  />
                )}
              </div>

              {showBodyEditor && (
                <div className={styles.requestInputBlock}>
                  <div className={styles.requestInputHeader}>
                    <div>
                      <span className={styles.fieldLabel}>Request body {selectedEndpoint?.request_body_required && <b>*</b>}</span>
                      <p>بدنه درخواست را مانند Swagger به‌صورت فیلد یا با JSON خام وارد کنید.</p>
                    </div>
                    <div className={styles.inputModeSwitch} role="group" aria-label="حالت ورود Body">
                      <button
                        type="button"
                        className={bodyInputMode === "fields" ? styles.inputModeActive : ""}
                        onClick={() => switchBodyInputMode("fields")}
                        disabled={!bodyFieldsAvailable}
                        title={bodyFieldsAvailable ? "ورود فیلدی" : "schema فیلدی برای این Body موجود نیست"}
                      >
                        <TableProperties size={15} /> فیلدها
                      </button>
                      <button type="button" className={bodyInputMode === "json" ? styles.inputModeActive : ""} onClick={() => switchBodyInputMode("json")}>
                        <Braces size={15} /> JSON
                      </button>
                    </div>
                  </div>
                  {bodyInputMode === "fields" && bodyFieldsAvailable ? (
                    <div className={styles.requestFieldsGrid}>
                      {bodyFormFields.map((field) => (
                        <RequestFieldInput key={field.name} field={field} value={bodyFieldValues[field.name] ?? ""} onChange={(value) => setBodyFieldValues((current) => ({ ...current, [field.name]: value }))} />
                      ))}
                    </div>
                  ) : (
                    <JsonEditor id="developer-body" label="Body JSON" value={bodyText} onChange={setBodyText} onFormat={formatBodyEditor} onReset={resetTesterToSample} onClear={clearBodyEditor} rows={11} />
                  )}
                </div>
              )}

              <div className={styles.requestOptions}>
                <div className={styles.requestOptionCopy}>
                  <span>ابزار درخواست</span>
                  <p>URL نهایی یا cURL امن را از همین مقادیر بسازید؛ توکن واقعی داخل cURL قرار نمی‌گیرد.</p>
                  <div>
                    <button type="button" className={styles.secondaryButton} onClick={() => void copyCurrentRequestUrl()} disabled={!pathTemplate}>
                      <Link2 size={16} /> کپی URL
                    </button>
                    <button type="button" className={styles.secondaryButton} onClick={() => void copyCurrentCurl()} disabled={!pathTemplate}>
                      <Terminal size={16} /> کپی cURL
                    </button>
                  </div>
                </div>
                <div className={styles.requestOptionControl}>
                  <ComboBox<string> options={REQUEST_TIMEOUT_OPTIONS} value={requestTimeoutMs} onChange={setRequestTimeoutMs} label="مهلت درخواست" width="180px" />
                  <small>پیش‌فرض بدون timeout است؛ بنابراین رفتار قبلی حفظ می‌شود.</small>
                </div>
              </div>

              <div className={styles.testerActions}>
                <button type="button" className={styles.secondaryButton} onClick={resetTesterToSample} disabled={!selectedEndpoint}>
                  <RefreshCw size={17} /> بازنشانی نمونه
                </button>
                <button type="button" className={styles.executeButton} onClick={() => void executeRequest()} disabled={requestRunning || !pathTemplate}>
                  {requestRunning ? <RefreshCw size={18} className={styles.spin} /> : <Play size={18} />}
                  {requestRunning ? "در حال اجرا..." : "اجرای درخواست"}
                </button>
              </div>
            </div>

            <div className={styles.responsePanel}>
              <div className={styles.responseHeader}>
                <div>
                  <span className={styles.sectionEyebrow}>Response</span>
                  <h3>نتیجه اجرای درخواست</h3>
                </div>
                <ComboBox<ResponseDisplayMode> options={RESPONSE_DISPLAY_OPTIONS} value={responseDisplayMode} onChange={setResponseDisplayMode} width="170px" />
              </div>
              {!testResult ? (
                <div className={styles.emptyState}>
                  <Code2 size={38} />
                  <h3>هنوز درخواستی اجرا نشده است</h3>
                  <p>یک endpoint را انتخاب و درخواست را اجرا کنید تا نتیجه در این بخش نمایش داده شود.</p>
                </div>
              ) : (
                <div className={styles.responseContent}>
                  <div className={styles.responseStats}>
                    <div>
                      <span>کد وضعیت</span>
                      <strong className={`${styles.statusBadge} ${getStatusClass(testResult.result.response.status_code)}`}>{testResult.result.response.status_code}</strong>
                    </div>
                    <div>
                      <span>مدت اجرا</span>
                      <strong>
                        <Timer size={16} /> {testResult.durationMs} ms
                      </strong>
                    </div>
                    <div>
                      <span>Content-Type</span>
                      <strong dir="ltr">{testResult.result.response.headers["content-type"] || "—"}</strong>
                    </div>
                    <div>
                      <span>Content-Length</span>
                      <strong dir="ltr">{testResult.result.response.headers["content-length"] || "—"}</strong>
                    </div>
                  </div>
                  <div className={styles.responseRequestLine}>
                    <span className={`${styles.methodBadge} ${styles[`method${testResult.result.request.method}`] ?? ""}`}>{testResult.result.request.method}</span>
                    <code dir="ltr">{testResult.result.request.path}</code>
                    <button type="button" className={styles.iconButton} onClick={() => void copyText(testResult.result.request.path, "مسیر کپی شد.")} aria-label="کپی مسیر درخواست" title="کپی مسیر">
                      <Clipboard size={17} />
                    </button>
                  </div>
                  <pre dir="ltr" className={styles.responseCode}>
                    {responseDisplayText}
                  </pre>
                  <div className={styles.responseActions}>
                    <button type="button" className={styles.secondaryButton} onClick={() => void copyText(formatJson(testResult.result.response.body), "بدنه پاسخ کپی شد.")}>
                      <Clipboard size={16} /> کپی پاسخ
                    </button>
                    <button type="button" className={styles.secondaryButton} onClick={() => void copyText(formatJson(testResult.result.request.body), "بدنه درخواست کپی شد.")}>
                      <Clipboard size={16} /> کپی درخواست
                    </button>
                    <button type="button" className={styles.secondaryButton} onClick={() => void copyText(formatJson(sanitizeTestExecution(testResult) as unknown as JsonValue), "نتیجه پاک‌سازی‌شده کپی شد.")}>
                      <FileJson size={16} /> کپی نتیجه کامل
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        <section id="history" className={styles.section}>
          <div className={styles.sectionHeaderWithActions}>
            <div>
              <span className={styles.sectionEyebrow}>Session History</span>
              <h2>تاریخچه اجرای موقت</h2>
              <p>حداکثر ۲۰ اجرای اخیر فقط در state همین صفحه نگهداری می‌شود.</p>
            </div>
            <div className={styles.exportActions}>
              <button type="button" className={styles.secondaryButton} onClick={exportHistory} disabled={!history.length}>
                <Download size={17} /> خروجی امن JSON
              </button>
              <button
                type="button"
                className={styles.dangerButton}
                onClick={() => {
                  setHistory([]);
                  setTestResult(null);
                }}
                disabled={!history.length}
              >
                <Trash2 size={17} /> پاک‌کردن تاریخچه
              </button>
            </div>
          </div>
          <div className={styles.historyFilters}>
            <ComboBox<string> options={HISTORY_METHOD_OPTIONS} value={historyMethodFilter} onChange={setHistoryMethodFilter} label="متد" />
            <ComboBox<HistoryStatusFilter> options={HISTORY_STATUS_OPTIONS} value={historyStatusFilter} onChange={setHistoryStatusFilter} label="نتیجه" />
          </div>
          <div className={`${styles.gridShell} ${styles.historyGridShell}`}>
            <AGGridTable<HistoryGridRow>
              data={historyGridRows}
              columns={historyColumns}
              title=""
              loading={false}
              lang="fa"
              withPagination
              pageSize={10}
              pageSizeOptions={[10, 20]}
              withSearch
              withColumnFit
              withSidebar={false}
              withGrouping={false}
              withSelection={false}
              withStats={false}
              rowHeight={44}
              headerHeight={38}
              dataVersion={historyGridDataVersion}
              autoPersistColumnState={false}
              autoRestoreColumnState={false}
              className={styles.developerGrid}
              themeMode={isDark ? "dark" : "light"}
              visualDensity="compact"
              designVariant="minimal"
              minGridHeight={360}
              emptyState={
                <div className={styles.emptyState}>
                  <History size={34} />
                  <h3>تاریخچه خالی است</h3>
                  <p>پس از اجرای درخواست، نتیجه امن آن در این جدول نمایش داده می‌شود.</p>
                </div>
              }
            />
          </div>
        </section>
      </div>

      {detailsEndpoint && (
        <div className={`${styles.drawerThemeScope} ${isDark ? styles.pageDark : styles.pageLight}`}>
          <EndpointDetails endpoint={detailsEndpoint} onClose={closeEndpointDetails} onLoadInTester={loadEndpointInTester} />
        </div>
      )}
    </Layout>
  );
}
