// src/components/ui/ag-grid-table/serverSideData.ts
import type {
  IServerSideDatasource,
  IServerSideGetRowsParams,
  SortModelItem,
} from 'ag-grid-community';

export type AGGridServerSideRowModelType = 'clientSide' | 'serverSide';
export type AGGridLargeDataSeverity = 'info' | 'warning' | 'error';

export interface AGGridServerSideSortModelItem {
  colId: string;
  sort: 'asc' | 'desc';
}

export interface AGGridServerSideRequest {
  /** First requested row index, inclusive. */
  startRow: number;
  /** Last requested row index, exclusive. */
  endRow: number;
  /** Requested page number, 1-based. */
  page: number;
  /** Requested page size/block size. */
  pageSize: number;
  /** Offset used by typical SQL/Prisma/REST APIs. */
  offset: number;
  /** Sort model normalized from AG Grid. */
  sortModel: AGGridServerSideSortModelItem[];
  /** Filter model as emitted by AG Grid. Host apps can translate this to backend DTOs. */
  filterModel: Record<string, unknown>;
  /** Optional quick search text controlled by AGGridTable. */
  quickFilter?: string;
  /** Abort signal for the current backend request. */
  signal?: AbortSignal;
  /** Optional group keys emitted by AG Grid server-side row model. */
  groupKeys?: string[];
  /** Optional row group columns emitted by AG Grid server-side row model. */
  rowGroupCols?: unknown[];
  /** Optional value columns emitted by AG Grid server-side row model. */
  valueCols?: unknown[];
  /** Optional pivot columns emitted by AG Grid server-side row model. */
  pivotCols?: unknown[];
  /** True when pivot mode is requested by AG Grid. */
  pivotMode?: boolean;
}

export interface AGGridServerSideResponse<T = unknown> {
  rows: T[];
  /** Total row count after filters. Use undefined while unknown. */
  totalRows?: number;
  /** Optional metadata returned by backend for telemetry/debugging. */
  meta?: Record<string, unknown>;
}

export interface AGGridServerSideOptions {
  /** Default block size/page size when AG Grid does not provide a range. */
  pageSize?: number;
  /** Minimum block size accepted by the adapter. */
  minPageSize?: number;
  /** Maximum block size accepted by the adapter. */
  maxPageSize?: number;
  /** Keep current quick-filter value in backend requests. */
  quickFilter?: string;
  /** Called before every request; useful for auth/session metadata. */
  getExtraRequestContext?: () => Record<string, unknown>;
  /** Called after every request for observability. */
  onRequest?: (request: AGGridServerSideRequest) => void;
  /** Called after successful responses for observability. */
  onResponse?: (request: AGGridServerSideRequest, response: AGGridServerSideResponse) => void;
  /** Called when a request fails. */
  onError?: (error: Error, request: AGGridServerSideRequest) => void;
  /** Abort the previous block request when a newer pagination request starts. */
  abortPreviousRequests?: boolean;
}

export type AGGridServerSideFetch<T = unknown> = (
  request: AGGridServerSideRequest,
) => Promise<AGGridServerSideResponse<T>>;

export interface AGGridLargeDataReadinessIssue {
  code: string;
  severity: AGGridLargeDataSeverity;
  message: string;
  suggestion?: string;
}

export interface AGGridLargeDataReadinessInput {
  rowModelType?: AGGridServerSideRowModelType;
  dataLength?: number;
  estimatedRowCount?: number;
  columnCount?: number;
  hasServerSideDatasource?: boolean;
  hasServerSideFetch?: boolean;
  hasStableRowId?: boolean;
  withPagination?: boolean;
  pageSize?: number;
  cacheBlockSize?: number;
  maxBlocksInCache?: number;
  largeDatasetThreshold?: number;
  veryLargeDatasetThreshold?: number;
}

export interface AGGridLargeDataReadinessResult {
  ok: boolean;
  highestSeverity: AGGridLargeDataSeverity | null;
  issues: AGGridLargeDataReadinessIssue[];
}

const DEFAULT_PAGE_SIZE = 100;
const DEFAULT_MIN_PAGE_SIZE = 1;
const DEFAULT_MAX_PAGE_SIZE = 1000;
const DEFAULT_LARGE_DATASET_THRESHOLD = 5000;
const DEFAULT_VERY_LARGE_DATASET_THRESHOLD = 50000;

function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.floor(value)));
}

function normalizeSortModel(sortModel: unknown): AGGridServerSideSortModelItem[] {
  if (!Array.isArray(sortModel)) return [];
  return sortModel
    .map((item: SortModelItem | Record<string, unknown>) => {
      const colId = String((item as Record<string, unknown>).colId ?? '');
      const sort = (item as Record<string, unknown>).sort;
      if (!colId || (sort !== 'asc' && sort !== 'desc')) return null;
      return { colId, sort };
    })
    .filter((item): item is AGGridServerSideSortModelItem => Boolean(item));
}

function normalizeFilterModel(filterModel: unknown): Record<string, unknown> {
  if (!filterModel || typeof filterModel !== 'object' || Array.isArray(filterModel)) return {};
  return filterModel as Record<string, unknown>;
}

export function normalizeAGGridServerSideRequest(
  params: Pick<IServerSideGetRowsParams, 'request'> | { request?: Record<string, unknown> },
  options: AGGridServerSideOptions = {},
): AGGridServerSideRequest {
  const request = (params.request ?? {}) as Record<string, unknown>;
  const startRow = clampNumber(Number(request.startRow ?? 0), 0, Number.MAX_SAFE_INTEGER);
  const fallbackEndRow = startRow + (options.pageSize ?? DEFAULT_PAGE_SIZE);
  const endRow = clampNumber(Number(request.endRow ?? fallbackEndRow), startRow + 1, Number.MAX_SAFE_INTEGER);
  const pageSize = clampNumber(
    endRow - startRow,
    options.minPageSize ?? DEFAULT_MIN_PAGE_SIZE,
    options.maxPageSize ?? DEFAULT_MAX_PAGE_SIZE,
  );
  const offset = startRow;
  const page = Math.floor(offset / pageSize) + 1;

  return {
    startRow,
    endRow: startRow + pageSize,
    page,
    pageSize,
    offset,
    sortModel: normalizeSortModel(request.sortModel),
    filterModel: normalizeFilterModel(request.filterModel),
    quickFilter: options.quickFilter,
    groupKeys: Array.isArray(request.groupKeys) ? request.groupKeys.map(String) : [],
    rowGroupCols: Array.isArray(request.rowGroupCols) ? request.rowGroupCols : [],
    valueCols: Array.isArray(request.valueCols) ? request.valueCols : [],
    pivotCols: Array.isArray(request.pivotCols) ? request.pivotCols : [],
    pivotMode: Boolean(request.pivotMode),
    ...options.getExtraRequestContext?.(),
  };
}

export function createOffsetPaginationQuery(request: AGGridServerSideRequest) {
  return {
    limit: request.pageSize,
    offset: request.offset,
    page: request.page,
    pageSize: request.pageSize,
    sort: request.sortModel,
    filters: request.filterModel,
    q: request.quickFilter,
  };
}

export function createAGGridServerSideDatasource<T = unknown>(
  fetchRows: AGGridServerSideFetch<T>,
  options: AGGridServerSideOptions = {},
): IServerSideDatasource {
  let activeController: AbortController | null = null;
  return {
    async getRows(params: IServerSideGetRowsParams) {
      if (options.abortPreviousRequests !== false) activeController?.abort();
      const controller = new AbortController();
      activeController = controller;
      const request = {
        ...normalizeAGGridServerSideRequest(params, options),
        signal: controller.signal,
      };
      options.onRequest?.(request);
      try {
        const response = await fetchRows(request);
        if (controller.signal.aborted) return;
        options.onResponse?.(request, response);
        params.success({
          rowData: response.rows,
          rowCount: response.totalRows,
        });
      } catch (error) {
        if (controller.signal.aborted) return;
        const normalizedError = error instanceof Error ? error : new Error('Server-side row request failed');
        options.onError?.(normalizedError, request);
        params.fail();
      } finally {
        if (activeController === controller) activeController = null;
      }
    },
    destroy() {
      activeController?.abort();
      activeController = null;
    },
  };
}

export function getHighestLargeDataReadinessSeverity(
  issues: AGGridLargeDataReadinessIssue[],
): AGGridLargeDataSeverity | null {
  if (issues.some((issue) => issue.severity === 'error')) return 'error';
  if (issues.some((issue) => issue.severity === 'warning')) return 'warning';
  if (issues.some((issue) => issue.severity === 'info')) return 'info';
  return null;
}

export function evaluateAGGridLargeDataReadiness(
  input: AGGridLargeDataReadinessInput,
): AGGridLargeDataReadinessResult {
  const issues: AGGridLargeDataReadinessIssue[] = [];
  const rowModelType = input.rowModelType ?? 'clientSide';
  const effectiveRowCount = input.estimatedRowCount ?? input.dataLength ?? 0;
  const largeThreshold = input.largeDatasetThreshold ?? DEFAULT_LARGE_DATASET_THRESHOLD;
  const veryLargeThreshold = input.veryLargeDatasetThreshold ?? DEFAULT_VERY_LARGE_DATASET_THRESHOLD;
  const hasServerSideContract = Boolean(input.hasServerSideDatasource || input.hasServerSideFetch);

  if (rowModelType === 'serverSide' && !hasServerSideContract) {
    issues.push({
      code: 'SERVER_SIDE_CONTRACT_MISSING',
      severity: 'error',
      message: 'rowModelType is serverSide but no server-side datasource or fetch adapter was provided.',
      suggestion: 'Provide serverSideDatasource or serverSideFetch so AG Grid can request blocks from the backend.',
    });
  }

  if (rowModelType === 'clientSide' && effectiveRowCount >= veryLargeThreshold) {
    issues.push({
      code: 'VERY_LARGE_CLIENT_SIDE_DATASET',
      severity: 'error',
      message: `The table is expected to render about ${effectiveRowCount.toLocaleString('en-US')} rows in client-side mode.`,
      suggestion: 'Move this dataset to serverSide row model, backend pagination, or virtualized block loading.',
    });
  } else if (rowModelType === 'clientSide' && effectiveRowCount >= largeThreshold) {
    issues.push({
      code: 'LARGE_CLIENT_SIDE_DATASET',
      severity: 'warning',
      message: `The table is expected to render about ${effectiveRowCount.toLocaleString('en-US')} rows in client-side mode.`,
      suggestion: 'Consider serverSide row model before adding more rows, columns, grouping, pivoting or charts.',
    });
  }

  if (effectiveRowCount >= largeThreshold && !input.hasStableRowId) {
    issues.push({
      code: 'LARGE_DATASET_WITHOUT_STABLE_ROW_ID',
      severity: rowModelType === 'serverSide' ? 'error' : 'warning',
      message: 'Large datasets need stable row ids for selection, refresh, cache and update consistency.',
      suggestion: 'Provide getRowId or include a stable id field on every row.',
    });
  }

  if (rowModelType === 'serverSide' && input.pageSize && input.cacheBlockSize && input.pageSize !== input.cacheBlockSize) {
    issues.push({
      code: 'PAGE_SIZE_CACHE_BLOCK_MISMATCH',
      severity: 'info',
      message: `pageSize (${input.pageSize}) and cacheBlockSize (${input.cacheBlockSize}) are different.`,
      suggestion: 'Keep them aligned unless the backend intentionally serves blocks that differ from visible pages.',
    });
  }

  if (rowModelType === 'serverSide' && input.maxBlocksInCache !== undefined && input.maxBlocksInCache < 2) {
    issues.push({
      code: 'SERVER_SIDE_CACHE_TOO_SMALL',
      severity: 'warning',
      message: 'maxBlocksInCache is lower than 2, which can cause repeated backend requests while scrolling.',
      suggestion: 'Use at least 2-5 blocks for balanced memory and scrolling performance.',
    });
  }

  if (rowModelType === 'serverSide' && input.withPagination === false) {
    issues.push({
      code: 'SERVER_SIDE_WITHOUT_PAGINATION',
      severity: 'info',
      message: 'Server-side mode is enabled without pagination.',
      suggestion: 'This is valid for infinite scrolling, but confirm this UX with product/design before release.',
    });
  }

  const highestSeverity = getHighestLargeDataReadinessSeverity(issues);
  return { ok: highestSeverity !== 'error', highestSeverity, issues };
}

export function formatLargeDataReadinessIssues(issues: AGGridLargeDataReadinessIssue[]): string[] {
  return issues.map((issue) => {
    const suffix = issue.suggestion ? ` Suggestion: ${issue.suggestion}` : '';
    return `[${issue.severity.toUpperCase()}] ${issue.code}: ${issue.message}${suffix}`;
  });
}
