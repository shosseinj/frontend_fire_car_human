// src/components/ui/ag-grid-table/pivotServerSide.ts
import type { PivotConfig, PivotResult } from './types';

export const PIVOT_SERVER_SIDE_VERSION = '24.0.0';

export type PivotServerSideMode = 'off' | 'auto' | 'prefer' | 'required';
export type PivotServerSideSeverity = 'info' | 'warning' | 'error';

export interface PivotServerSideQuery {
  config: PivotConfig;
  showRowTotals: boolean;
  showColTotals: boolean;
  rowSearch?: string;
  colSearch?: string;
  page?: number;
  pageSize?: number;
  rowCountHint?: number;
  estimatedCellCount?: number;
  dataVersion?: string | number;
  locale?: 'fa' | 'en';
  meta?: Record<string, unknown>;
}

export interface PivotServerSideResponse {
  result: PivotResult;
  durationMs?: number;
  source?: 'cache' | 'database' | 'warehouse' | 'api';
  warnings?: PivotServerSideWarning[];
  meta?: Record<string, unknown>;
}

export type PivotServerSideAdapter = (query: PivotServerSideQuery, signal?: AbortSignal) => Promise<PivotServerSideResponse | PivotResult>;

export interface PivotServerSideReadinessInput {
  mode?: PivotServerSideMode;
  hasAdapter?: boolean;
  sourceRows?: number;
  estimatedCells?: number;
  rowFields?: string[];
  colFields?: string[];
  valueField?: string;
  aggregation?: PivotConfig['aggFn'];
  thresholdRows?: number;
  thresholdCells?: number;
}

export interface PivotServerSideWarning {
  code:
    | 'pivot-server-side-disabled'
    | 'pivot-server-side-adapter-missing'
    | 'pivot-server-side-recommended'
    | 'pivot-server-side-required'
    | 'pivot-server-side-result-invalid'
    | 'pivot-server-side-failed'
    | 'pivot-server-side-fallback';
  severity: PivotServerSideSeverity;
  message: string;
  meta?: Record<string, unknown>;
}

export interface PivotServerSideDecisionInput extends PivotServerSideReadinessInput {
  mode?: PivotServerSideMode;
}

const DEFAULT_SERVER_SIDE_THRESHOLD_ROWS = 100_000;
const DEFAULT_SERVER_SIDE_THRESHOLD_CELLS = 250_000;
const KEY_SEPARATOR = '\u001f';

export function estimatePivotServerSideCells<T>(data: T[], config: PivotConfig, sampleSize = 2500): number {
  if (!config.rowFields.length || !config.colFields.length) return 0;
  const rowKeys = new Set<string>();
  const colKeys = new Set<string>();
  const limit = Math.min(data.length, sampleSize);
  for (let index = 0; index < limit; index += 1) {
    const item = data[index] as Record<string, unknown>;
    rowKeys.add(config.rowFields.map((field) => String(item?.[field] ?? '')).join(KEY_SEPARATOR));
    colKeys.add(config.colFields.map((field) => String(item?.[field] ?? '')).join(KEY_SEPARATOR));
  }
  if (limit === 0) return 0;
  const scale = data.length / limit;
  const projectedRows = Math.max(rowKeys.size, Math.round(rowKeys.size * Math.min(scale, 4)));
  const projectedCols = Math.max(colKeys.size, Math.round(colKeys.size * Math.min(scale, 4)));
  return projectedRows * projectedCols;
}

export function createPivotServerSideQuery(config: PivotConfig, options: Omit<PivotServerSideQuery, 'config'>): PivotServerSideQuery {
  return {
    config: {
      rowFields: [...config.rowFields],
      colFields: [...config.colFields],
      valueField: config.valueField,
      aggFn: config.aggFn,
    },
    showRowTotals: options.showRowTotals,
    showColTotals: options.showColTotals,
    rowSearch: options.rowSearch,
    colSearch: options.colSearch,
    page: options.page,
    pageSize: options.pageSize,
    rowCountHint: options.rowCountHint,
    estimatedCellCount: options.estimatedCellCount,
    dataVersion: options.dataVersion,
    locale: options.locale,
    meta: options.meta,
  };
}

export function shouldUseServerSidePivot(input: PivotServerSideDecisionInput): boolean {
  const mode = input.mode ?? 'off';
  if (mode === 'off') return false;
  if (!input.hasAdapter) return false;
  if (mode === 'required' || mode === 'prefer') return true;
  const thresholdRows = input.thresholdRows ?? DEFAULT_SERVER_SIDE_THRESHOLD_ROWS;
  const thresholdCells = input.thresholdCells ?? DEFAULT_SERVER_SIDE_THRESHOLD_CELLS;
  return (input.sourceRows ?? 0) >= thresholdRows || (input.estimatedCells ?? 0) >= thresholdCells;
}

export function normalizePivotServerSideResponse(response: PivotServerSideResponse | PivotResult): PivotServerSideResponse {
  const maybeResponse = response as PivotServerSideResponse;
  if (maybeResponse.result) {
    return {
      ...maybeResponse,
      result: normalizePivotResult(maybeResponse.result),
      warnings: maybeResponse.warnings ?? [],
    };
  }
  return { result: normalizePivotResult(response as PivotResult), source: 'api', warnings: [] };
}

function normalizePivotResult(result: PivotResult): PivotResult {
  return {
    ...result,
    colValues: result.colValues ?? [],
    rawColValues: result.rawColValues ?? result.colValues ?? [],
    rows: (result.rows ?? []).map((row) => ({
      ...row,
      cells: row.cells ?? [],
      total: row.total ?? 0,
      rawKey: row.rawKey ?? row.row,
    })),
    colTotals: result.colTotals ?? [],
    grandTotal: result.grandTotal ?? 0,
  };
}

export function validatePivotServerSideResult(result: PivotResult | null | undefined): PivotServerSideWarning[] {
  const warnings: PivotServerSideWarning[] = [];
  if (!result) {
    warnings.push({ code: 'pivot-server-side-result-invalid', severity: 'error', message: 'Server-side Pivot did not return a result.' });
    return warnings;
  }
  if (!Array.isArray(result.rows) || !Array.isArray(result.colValues)) {
    warnings.push({ code: 'pivot-server-side-result-invalid', severity: 'error', message: 'Server-side Pivot response must include rows and colValues arrays.' });
  }
  if (Array.isArray(result.rows) && Array.isArray(result.colValues)) {
    const invalidRow = result.rows.find((row) => !Array.isArray(row.cells) || row.cells.length !== result.colValues.length);
    if (invalidRow) {
      warnings.push({ code: 'pivot-server-side-result-invalid', severity: 'error', message: 'At least one server-side Pivot row has a cell count that does not match colValues.', meta: { row: invalidRow.row } });
    }
  }
  return warnings;
}

export function validatePivotServerSideReadiness(input: PivotServerSideReadinessInput): PivotServerSideWarning[] {
  const warnings: PivotServerSideWarning[] = [];
  const mode = input.mode ?? 'off';
  const estimatedCells = input.estimatedCells ?? 0;
  const sourceRows = input.sourceRows ?? 0;
  const thresholdRows = input.thresholdRows ?? DEFAULT_SERVER_SIDE_THRESHOLD_ROWS;
  const thresholdCells = input.thresholdCells ?? DEFAULT_SERVER_SIDE_THRESHOLD_CELLS;

  if (mode === 'off') {
    if (sourceRows >= thresholdRows || estimatedCells >= thresholdCells) {
      warnings.push({ code: 'pivot-server-side-recommended', severity: 'warning', message: 'Server-side Pivot is recommended for this workload to avoid high browser CPU/memory usage.', meta: { sourceRows, estimatedCells } });
    }
    return warnings;
  }

  if (!input.hasAdapter) {
    warnings.push({ code: 'pivot-server-side-adapter-missing', severity: mode === 'required' ? 'error' : 'warning', message: 'Pivot server-side mode is enabled but no pivotServerSideAdapter was provided.' });
  }

  if (mode === 'required') {
    warnings.push({ code: 'pivot-server-side-required', severity: 'info', message: 'Pivot will be calculated by the backend only; client fallback is disabled.' });
  }

  if (!input.rowFields?.length || !input.colFields?.length || !input.valueField) {
    warnings.push({ code: 'pivot-server-side-disabled', severity: 'info', message: 'Server-side Pivot is waiting for row, column and value fields.' });
  }

  return warnings;
}

export interface FetchPivotAdapterOptions {
  endpoint: string;
  headers?: Record<string, string> | (() => Record<string, string> | Promise<Record<string, string>>);
  credentials?: RequestCredentials;
  mapQuery?: (query: PivotServerSideQuery) => unknown;
  mapResponse?: (response: unknown) => PivotServerSideResponse | PivotResult;
}

export function createFetchPivotServerSideAdapter(options: FetchPivotAdapterOptions): PivotServerSideAdapter {
  return async (query, signal) => {
    const headers = typeof options.headers === 'function' ? await options.headers() : options.headers ?? {};
    const response = await fetch(options.endpoint, {
      method: 'POST',
      credentials: options.credentials,
      signal,
      headers: {
        'content-type': 'application/json',
        ...headers,
      },
      body: JSON.stringify(options.mapQuery ? options.mapQuery(query) : query),
    });
    if (!response.ok) {
      throw new Error(`Server-side Pivot request failed with HTTP ${response.status}`);
    }
    const json = await response.json();
    return normalizePivotServerSideResponse(options.mapResponse ? options.mapResponse(json) : json);
  };
}

export function formatPivotServerSideWarnings(warnings: PivotServerSideWarning[], isFa = false): string[] {
  return warnings.map((warning) => {
    if (!isFa) return `${warning.severity.toUpperCase()}: ${warning.message}`;
    const severity = warning.severity === 'error' ? 'خطا' : warning.severity === 'warning' ? 'هشدار' : 'اطلاع';
    return `${severity}: ${warning.message}`;
  });
}
