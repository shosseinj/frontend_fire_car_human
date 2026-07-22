// src/components/ui/ag-grid-table/backendIntegration.ts
import type { StoredGridState } from './gridPersistence';
import type { StoredGridView } from './gridViews';
import type { AGGridTelemetryAdapter, AGGridTelemetryEvent } from './gridTelemetry';

export type AGGridBackendIntegrationSeverity = 'info' | 'warning' | 'error';

export interface AGGridBackendIntegrationContext {
  tableId: string;
  userId?: string;
  tenantId?: string;
  environment?: string;
  module?: string;
  route?: string;
  tags?: string[];
}

export interface AGGridBackendRequestConfig {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path: string;
  body?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
}

export interface AGGridBackendHttpClient {
  request: <T = unknown>(config: AGGridBackendRequestConfig) => Promise<T>;
}

export interface AGGridFetchBackendClientOptions {
  baseUrl: string;
  headers?: Record<string, string> | (() => Record<string, string> | Promise<Record<string, string>>);
  getAuthToken?: () => string | undefined | Promise<string | undefined>;
  credentials?: RequestCredentials;
}

export interface AGGridBackendEndpoints {
  savedViews?: string;
  preferences?: string;
  telemetry?: string;
}

export interface AGGridBackendIntegrationOptions {
  enabled?: boolean;
  httpClient?: AGGridBackendHttpClient;
  endpoints?: AGGridBackendEndpoints;
  context?: Partial<AGGridBackendIntegrationContext>;
  preferRemoteViews?: boolean;
  syncSavedViewsOnMount?: boolean;
  syncPreferencesOnMount?: boolean;
  autoSavePreferences?: boolean;
  telemetryBatchSize?: number;
  telemetryFlushIntervalMs?: number;
}

export interface AGGridPreferencePayload {
  version: 1;
  tableId: string;
  savedAt: string;
  state: StoredGridState;
  context?: Partial<AGGridBackendIntegrationContext>;
}

export interface AGGridPreferencesAdapter {
  load: (context: AGGridBackendIntegrationContext) => Promise<StoredGridState | null>;
  save: (state: StoredGridState, context: AGGridBackendIntegrationContext) => Promise<void>;
  delete?: (context: AGGridBackendIntegrationContext) => Promise<void>;
}

export interface AGGridBackendIntegrationIssue {
  code:
    | 'BACKEND_ENABLED_WITHOUT_HTTP_CLIENT'
    | 'SAVED_VIEWS_ENDPOINT_MISSING'
    | 'PREFERENCES_ENDPOINT_MISSING'
    | 'TELEMETRY_ENDPOINT_MISSING'
    | 'TABLE_ID_MISSING_FOR_BACKEND'
    | 'TELEMETRY_BATCH_TOO_LARGE'
    | 'TELEMETRY_FLUSH_TOO_FAST';
  severity: AGGridBackendIntegrationSeverity;
  message: string;
  suggestion?: string;
}

export interface AGGridBackendIntegrationReadinessInput {
  enabled?: boolean;
  hasHttpClient?: boolean;
  tableId?: string;
  withSavedViews?: boolean;
  syncSavedViewsOnMount?: boolean;
  syncPreferencesOnMount?: boolean;
  autoSavePreferences?: boolean;
  telemetryEnabled?: boolean;
  endpoints?: AGGridBackendEndpoints;
  telemetryBatchSize?: number;
  telemetryFlushIntervalMs?: number;
}

export interface AGGridBackendIntegrationReadinessResult {
  issues: AGGridBackendIntegrationIssue[];
  highestSeverity: AGGridBackendIntegrationSeverity | 'none';
}

function trimSlash(value: string) {
  return value.replace(/\/+$/, '');
}

function ensureLeadingSlash(value: string) {
  return value.startsWith('/') ? value : `/${value}`;
}

function joinUrl(baseUrl: string, path: string) {
  return `${trimSlash(baseUrl)}${ensureLeadingSlash(path)}`;
}

async function resolveHeaders(options: AGGridFetchBackendClientOptions): Promise<Record<string, string>> {
  const headers = typeof options.headers === 'function' ? await options.headers() : options.headers ?? {};
  const token = await options.getAuthToken?.();
  return {
    'Content-Type': 'application/json',
    ...headers,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export function createFetchAGGridBackendHttpClient(options: AGGridFetchBackendClientOptions): AGGridBackendHttpClient {
  return {
    async request<T = unknown>(config: AGGridBackendRequestConfig): Promise<T> {
      if (typeof fetch !== 'function') {
        throw new Error('fetch is not available in this runtime. Provide a custom AGGridBackendHttpClient.');
      }

      const response = await fetch(joinUrl(options.baseUrl, config.path), {
        method: config.method,
        headers: {
          ...(await resolveHeaders(options)),
          ...(config.headers ?? {}),
        },
        credentials: options.credentials,
        signal: config.signal,
        body: config.body === undefined ? undefined : JSON.stringify(config.body),
      });

      const text = await response.text();
      const payload = text ? JSON.parse(text) : undefined;

      if (!response.ok) {
        const message = payload && typeof payload === 'object' && 'message' in payload
          ? String((payload as { message?: unknown }).message)
          : `Backend request failed with HTTP ${response.status}`;
        throw new Error(message);
      }

      return payload as T;
    },
  };
}

export function normalizeBackendGridViewsResponse(value: unknown): StoredGridView[] {
  if (Array.isArray(value)) return value as StoredGridView[];
  if (value && typeof value === 'object') {
    const candidate = value as { data?: unknown; views?: unknown; items?: unknown };
    if (Array.isArray(candidate.views)) return candidate.views as StoredGridView[];
    if (Array.isArray(candidate.items)) return candidate.items as StoredGridView[];
    if (Array.isArray(candidate.data)) return candidate.data as StoredGridView[];
  }
  return [];
}

export function normalizeBackendPreferenceResponse(value: unknown): StoredGridState | null {
  if (!value || typeof value !== 'object') return null;
  const candidate = value as { state?: unknown; data?: unknown; preference?: unknown };
  if (candidate.state) return candidate.state as StoredGridState;
  if (candidate.preference && typeof candidate.preference === 'object' && 'state' in candidate.preference) {
    return (candidate.preference as { state: StoredGridState }).state;
  }
  if (candidate.data && typeof candidate.data === 'object' && 'state' in candidate.data) {
    return (candidate.data as { state: StoredGridState }).state;
  }
  return value as StoredGridState;
}

export function createBackendSavedViewsSyncAdapter(options: {
  httpClient: AGGridBackendHttpClient;
  endpoint: string;
  context: AGGridBackendIntegrationContext;
}) {
  const { httpClient, endpoint, context } = options;
  const query = `?tableId=${encodeURIComponent(context.tableId)}`;
  return {
    list: async () => normalizeBackendGridViewsResponse(await httpClient.request({ method: 'GET', path: `${endpoint}${query}` })),
    upsert: async (view: StoredGridView) => {
      const response = await httpClient.request<StoredGridView | { view?: StoredGridView }>({
        method: 'PUT',
        path: `${endpoint}/${encodeURIComponent(view.id)}`,
        body: { view, context },
      });
      return response && typeof response === 'object' && 'view' in response ? response.view : response as StoredGridView;
    },
    delete: async (viewId: string) => {
      await httpClient.request({ method: 'DELETE', path: `${endpoint}/${encodeURIComponent(viewId)}${query}` });
    },
  };
}

export function createBackendPreferencesAdapter(options: {
  httpClient: AGGridBackendHttpClient;
  endpoint: string;
}): AGGridPreferencesAdapter {
  const { httpClient, endpoint } = options;
  return {
    async load(context) {
      const response = await httpClient.request({ method: 'GET', path: `${endpoint}?tableId=${encodeURIComponent(context.tableId)}` });
      return normalizeBackendPreferenceResponse(response);
    },
    async save(state, context) {
      const payload: AGGridPreferencePayload = {
        version: 1,
        tableId: context.tableId,
        savedAt: new Date().toISOString(),
        state,
        context,
      };
      await httpClient.request({ method: 'PUT', path: `${endpoint}/${encodeURIComponent(context.tableId)}`, body: payload });
    },
    async delete(context) {
      await httpClient.request({ method: 'DELETE', path: `${endpoint}/${encodeURIComponent(context.tableId)}` });
    },
  };
}

export function createBackendTelemetryAdapter(options: {
  httpClient: AGGridBackendHttpClient;
  endpoint: string;
  context?: Partial<AGGridBackendIntegrationContext>;
  batchSize?: number;
  flushIntervalMs?: number;
  onError?: (error: Error) => void;
}): AGGridTelemetryAdapter {
  const batch: AGGridTelemetryEvent[] = [];
  const batchSize = Math.max(1, options.batchSize ?? 20);
  let timer: ReturnType<typeof setTimeout> | undefined;

  const clearTimer = () => {
    if (timer) clearTimeout(timer);
    timer = undefined;
  };

  const flush = async () => {
    clearTimer();
    if (batch.length === 0) return;
    const events = batch.splice(0, batch.length);
    try {
      await options.httpClient.request({
        method: 'POST',
        path: options.endpoint,
        body: { events, context: options.context, sentAt: new Date().toISOString() },
      });
    } catch (error) {
      const normalizedError = error instanceof Error ? error : new Error('Telemetry flush failed');
      options.onError?.(normalizedError);
    }
  };

  const scheduleFlush = () => {
    if (!options.flushIntervalMs || timer) return;
    timer = setTimeout(() => { void flush(); }, options.flushIntervalMs);
  };

  return {
    emit(event) {
      batch.push(event);
      if (batch.length >= batchSize) return flush();
      scheduleFlush();
    },
    flush,
  };
}

export function createBackendIntegrationContext(
  tableId: string,
  context: Partial<AGGridBackendIntegrationContext> = {},
): AGGridBackendIntegrationContext {
  return { ...context, tableId: context.tableId || tableId };
}

function severityRank(severity: AGGridBackendIntegrationSeverity | 'none') {
  if (severity === 'error') return 3;
  if (severity === 'warning') return 2;
  if (severity === 'info') return 1;
  return 0;
}

function getHighest(issues: AGGridBackendIntegrationIssue[]): AGGridBackendIntegrationSeverity | 'none' {
  return issues.reduce<AGGridBackendIntegrationSeverity | 'none'>((highest, issue) => (
    severityRank(issue.severity) > severityRank(highest) ? issue.severity : highest
  ), 'none');
}

export function evaluateAGGridBackendIntegrationReadiness(
  input: AGGridBackendIntegrationReadinessInput,
): AGGridBackendIntegrationReadinessResult {
  const issues: AGGridBackendIntegrationIssue[] = [];
  const enabled = input.enabled ?? Boolean(input.hasHttpClient);
  if (!enabled) return { issues, highestSeverity: 'none' };

  if (!input.hasHttpClient) {
    issues.push({
      code: 'BACKEND_ENABLED_WITHOUT_HTTP_CLIENT',
      severity: 'error',
      message: 'Backend integration is enabled but no HTTP client is configured.',
      suggestion: 'Pass backendIntegration.httpClient or create one with createFetchAGGridBackendHttpClient.',
    });
  }

  if (!input.tableId) {
    issues.push({
      code: 'TABLE_ID_MISSING_FOR_BACKEND',
      severity: 'warning',
      message: 'Backend integration works best with a stable tableId.',
      suggestion: 'Set tableId to a stable product/module identifier, not a translated title.',
    });
  }

  if ((input.withSavedViews || input.syncSavedViewsOnMount) && !input.endpoints?.savedViews) {
    issues.push({
      code: 'SAVED_VIEWS_ENDPOINT_MISSING',
      severity: 'warning',
      message: 'Saved Views backend sync is requested but no savedViews endpoint is configured.',
      suggestion: 'Set backendIntegration.endpoints.savedViews or continue using the explicit savedViewsSyncAdapter prop.',
    });
  }

  if ((input.syncPreferencesOnMount || input.autoSavePreferences) && !input.endpoints?.preferences) {
    issues.push({
      code: 'PREFERENCES_ENDPOINT_MISSING',
      severity: 'warning',
      message: 'Grid preference sync is requested but no preferences endpoint is configured.',
      suggestion: 'Set backendIntegration.endpoints.preferences to persist layout snapshots per user/table.',
    });
  }

  if (input.telemetryEnabled && !input.endpoints?.telemetry) {
    issues.push({
      code: 'TELEMETRY_ENDPOINT_MISSING',
      severity: 'info',
      message: 'Telemetry is enabled without a backend telemetry endpoint.',
      suggestion: 'Provide telemetryAdapter directly or set backendIntegration.endpoints.telemetry.',
    });
  }

  if (input.telemetryBatchSize && input.telemetryBatchSize > 100) {
    issues.push({
      code: 'TELEMETRY_BATCH_TOO_LARGE',
      severity: 'warning',
      message: `Telemetry batch size ${input.telemetryBatchSize} may delay operational feedback.`,
      suggestion: 'Use a batch size between 10 and 50 for UI telemetry.',
    });
  }

  if (input.telemetryFlushIntervalMs && input.telemetryFlushIntervalMs < 1000) {
    issues.push({
      code: 'TELEMETRY_FLUSH_TOO_FAST',
      severity: 'warning',
      message: 'Telemetry flush interval is very low and may create unnecessary backend load.',
      suggestion: 'Use 5000ms or higher unless debugging locally.',
    });
  }

  return { issues, highestSeverity: getHighest(issues) };
}

export function formatBackendIntegrationIssues(issues: AGGridBackendIntegrationIssue[]): string[] {
  return issues.map((issue) => {
    const suggestion = issue.suggestion ? ` Suggestion: ${issue.suggestion}` : '';
    return `[${issue.severity.toUpperCase()}] ${issue.code}: ${issue.message}${suggestion}`;
  });
}

export function getHighestBackendIntegrationSeverity(
  issues: AGGridBackendIntegrationIssue[],
): AGGridBackendIntegrationSeverity | 'none' {
  return getHighest(issues);
}
