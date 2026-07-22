import type {
  DeveloperEndpoint,
  DeveloperStats,
  DeveloperTestPayload,
  JsonObject,
  JsonValue,
  TestExecution,
} from "./types";

export const FORBIDDEN_DEVELOPER_PATH = "/api/v1/developer/openapi-summary";
export const RECURSIVE_TEST_PATH = "/api/v1/developer/test-request";

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

export const filterDeveloperEndpoints = (items: DeveloperEndpoint[] = []) =>
  items.filter((item) => item.path !== FORBIDDEN_DEVELOPER_PATH);

export const isJsonValue = (value: unknown): value is JsonValue => {
  if (value === null || typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return true;
  }
  if (Array.isArray(value)) return value.every(isJsonValue);
  if (isPlainObject(value)) return Object.values(value).every(isJsonValue);
  return false;
};

export const parseJsonValue = (text: string, label: string): JsonValue => {
  const trimmed = text.trim();
  if (!trimmed) return null;
  try {
    const value: unknown = JSON.parse(trimmed);
    if (!isJsonValue(value)) throw new Error();
    return value;
  } catch {
    throw new Error(`${label} دارای JSON معتبر نیست.`);
  }
};

export const parseJsonObject = (text: string, label: string): JsonObject => {
  const value = parseJsonValue(text, label);
  if (value === null) return {};
  if (!isPlainObject(value) || !isJsonValue(value)) {
    throw new Error(`${label} باید یک شیء JSON باشد.`);
  }
  return value as JsonObject;
};

export const formatJson = (value: JsonValue | undefined) => JSON.stringify(value ?? null, null, 2);

export const replacePathParameters = (
  template: string,
  values: Record<string, string>,
  requiredNames: string[] = [],
) => {
  for (const name of requiredNames) {
    if (!values[name]?.trim()) throw new Error(`پارامتر مسیر «${name}» الزامی است.`);
  }
  return template.replace(/\{([^}]+)\}/g, (match, name: string) => {
    const value = values[name]?.trim();
    return value ? encodeURIComponent(value) : match;
  });
};

export const maskSensitiveHeaders = (headers: Record<string, string> = {}) =>
  Object.fromEntries(
    Object.entries(headers).map(([key, value]) => [
      key,
      key.toLowerCase() === "authorization" ? "***" : value,
    ]),
  );

export const sanitizeTestPayload = (payload: DeveloperTestPayload): DeveloperTestPayload => ({
  ...payload,
  headers: maskSensitiveHeaders(payload.headers),
});

export const sanitizeTestExecution = (execution: TestExecution): TestExecution => ({
  ...execution,
  result: {
    ...execution.result,
    request: sanitizeTestPayload(execution.result.request),
  },
});

export const buildEndpointOptionValue = (endpoint: Pick<DeveloperEndpoint, "method" | "path">) =>
  `${endpoint.method}::${endpoint.path}`;

export const buildEndpointOptionLabel = (endpoint: DeveloperEndpoint) =>
  `${endpoint.method} — ${endpoint.path} — ${endpoint.summary}`;

type GridRowWithId = { id: string };

/**
 * AG Grid requires every row to have a stable, non-empty and unique id.
 * The developer page receives data from several independent sources, so all
 * table rows pass through the same presentation-boundary normalizer.
 */
export const normalizeDeveloperGridRows = <T extends GridRowWithId>(
  rows: T[],
  namespace: string,
): T[] => {
  const occurrences = new Map<string, number>();

  return rows.map((row, index) => {
    const rawId = String(row.id ?? "").trim();
    const baseId = rawId || `${namespace}-row-${index}`;
    const occurrence = occurrences.get(baseId) ?? 0;
    occurrences.set(baseId, occurrence + 1);

    return {
      ...row,
      id: occurrence === 0 ? baseId : `${baseId}--${occurrence}-${index}`,
    };
  });
};

/**
 * Produces a compact content-aware version string. Using only row ids leaves
 * AG Grid stale when a row keeps its id but its displayed values change.
 */
export const createDeveloperGridDataVersion = <T extends GridRowWithId>(
  rows: T[],
  revision = 0,
) => {
  const serialized = JSON.stringify(rows);
  let hash = 2166136261;

  for (let index = 0; index < serialized.length; index += 1) {
    hash ^= serialized.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return `${revision}:${rows.length}:${(hash >>> 0).toString(36)}`;
};

export const isEndpointTestable = (endpoint: DeveloperEndpoint) =>
  endpoint.method !== "WEBSOCKET" && endpoint.path !== RECURSIVE_TEST_PATH && endpoint.path !== FORBIDDEN_DEVELOPER_PATH;

export const calculateDeveloperStats = (endpoints: DeveloperEndpoint[]): DeveloperStats => {
  const methodCounts: Record<string, number> = {};
  const appCounts: Record<string, number> = {};
  let authenticated = 0;
  let deprecated = 0;
  let websocket = 0;
  let withBody = 0;
  let withPathParameters = 0;
  let withQueryParameters = 0;

  for (const endpoint of endpoints) {
    methodCounts[endpoint.method] = (methodCounts[endpoint.method] ?? 0) + 1;
    appCounts[endpoint.app_title] = (appCounts[endpoint.app_title] ?? 0) + 1;
    if (endpoint.auth_required) authenticated += 1;
    if (endpoint.deprecated) deprecated += 1;
    if (endpoint.method === "WEBSOCKET") websocket += 1;
    if (endpoint.request_body_required || endpoint.request_schema) withBody += 1;
    if (endpoint.parameters.path.length > 0) withPathParameters += 1;
    if (endpoint.parameters.query.length > 0) withQueryParameters += 1;
  }

  const appKeys = new Set(endpoints.map((endpoint) => endpoint.app_key));
  return {
    totalApps: appKeys.size,
    totalEndpoints: endpoints.length,
    authenticated,
    publicEndpoints: endpoints.length - authenticated,
    deprecated,
    active: endpoints.length - deprecated,
    websocket,
    withBody,
    withPathParameters,
    withQueryParameters,
    methodCounts,
    appCounts,
  };
};

const csvEscape = (value: unknown) => {
  const text = typeof value === "string" ? value : JSON.stringify(value ?? "");
  return `"${text.replace(/"/g, '""')}"`;
};

export const endpointsToCsv = (endpoints: DeveloperEndpoint[]) => {
  const headers = [
    "app_key",
    "app_title",
    "method",
    "path",
    "summary",
    "auth_required",
    "deprecated",
    "operation_id",
    "tags",
  ];
  const rows = endpoints.map((endpoint) =>
    [
      endpoint.app_key,
      endpoint.app_title,
      endpoint.method,
      endpoint.path,
      endpoint.summary,
      endpoint.auth_required,
      endpoint.deprecated,
      endpoint.operation_id ?? "",
      endpoint.tags.join("|"),
    ]
      .map(csvEscape)
      .join(","),
  );
  return [headers.join(","), ...rows].join("\n");
};

export const createTimestampedFileName = (prefix: string, extension: string) => {
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  return `${prefix}-${stamp}.${extension}`;
};
