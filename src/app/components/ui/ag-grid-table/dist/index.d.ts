import React, { CSSProperties, ReactNode, MutableRefObject } from 'react';
import { GridApi, IServerSideDatasource, IServerSideGetRowsParams, ICellRendererParams, ColDef, ValueFormatterParams, GridOptions, GridReadyEvent } from 'ag-grid-community';

interface StoredGridState {
    version: 4;
    savedAt: string;
    columnState: unknown[];
    filterModel: Record<string, unknown>;
    quickFilter?: string;
}
interface GridStateRestoreResult {
    restored: boolean;
    clearedCorruptState: boolean;
    message?: string;
}
declare const createGridStateStorageKey: (storageKey?: string, title?: string) => string;
declare function saveGridState(api: GridApi | null | undefined, storage: Storage | null | undefined, key: string, quickFilter?: string): boolean;
declare function restoreGridState(api: GridApi | null | undefined, storage: Storage | null | undefined, key: string, options?: {
    restoreQuickFilter?: (value: string) => void;
}): GridStateRestoreResult;
declare function clearGridState(storage: Storage | null | undefined, key: string): boolean;

interface StoredGridView {
    id: string;
    name: string;
    createdAt: string;
    updatedAt: string;
    state: StoredGridState;
}
declare const createGridViewsStorageKey: (baseKey: string) => string;
declare function listGridViews(storage: Storage | null | undefined, key: string): StoredGridView[];
declare function renameGridView(storage: Storage | null | undefined, key: string, id: string, name: string): StoredGridView | null;
declare function exportGridViews(storage: Storage | null | undefined, key: string): string | null;
declare function replaceGridViews(storage: Storage | null | undefined, key: string, views: StoredGridView[], maxViews?: number): StoredGridView[];
declare function mergeGridViews(storage: Storage | null | undefined, key: string, incomingViews: StoredGridView[], maxViews?: number): StoredGridView[];
declare function importGridViews(storage: Storage | null | undefined, key: string, json: string, mode?: 'replace' | 'merge', maxViews?: number): StoredGridView[];

type AGGridValidationSeverity = 'info' | 'warning' | 'error';
interface AGGridValidationWarning {
    code: string;
    severity: AGGridValidationSeverity;
    message: string;
    suggestion?: string;
    field?: string;
}
interface AGGridValidationInput<T = unknown> {
    columns: AGGridColumn<T>[];
    data: T[];
    dynamicFilterColumn?: string;
    getRowIdProvided?: boolean;
    maxDynamicFilterOptions?: number;
    maxRenderedRowsWarningThreshold?: number;
    pageSize?: number;
    pageSizeOptions?: number[];
    storageKey?: string;
    title?: string;
    withExcelExport?: boolean;
    withGrouping?: boolean;
    withPivot?: boolean;
    withSavedViews?: boolean;
    withSelection?: boolean;
}
declare function validateAGGridConfig<T = unknown>(input: AGGridValidationInput<T>): AGGridValidationWarning[];
declare function getHighestValidationSeverity(warnings: AGGridValidationWarning[]): AGGridValidationSeverity | null;
declare function formatValidationWarnings(warnings: AGGridValidationWarning[]): string[];

type AGGridTelemetrySeverity = 'debug' | 'info' | 'warning' | 'error';
type AGGridTelemetryEventName = 'grid.ready' | 'grid.render.performance_warning' | 'grid.validation.warning' | 'grid.selection.changed' | 'grid.row.clicked' | 'grid.refresh.started' | 'grid.refresh.succeeded' | 'grid.refresh.failed' | 'grid.export.csv' | 'grid.export.excel' | 'grid.layout.saved' | 'grid.layout.restored' | 'grid.layout.reset' | 'grid.saved_view.saved' | 'grid.saved_view.applied' | 'grid.saved_view.deleted' | 'grid.saved_view.imported' | 'grid.saved_view.exported' | 'grid.saved_view.sync_succeeded' | 'grid.saved_view.sync_failed' | 'grid.dynamic_filter.changed' | 'grid.quick_filter.changed' | 'grid.action.dispatched' | 'grid.action.succeeded' | 'grid.action.failed' | 'grid.error' | 'grid.backend.warning' | 'grid.backend.preferences_loaded' | 'grid.backend.preferences_saved' | 'grid.backend.preferences_failed' | 'grid.backend.telemetry_flush_failed';
interface AGGridTelemetryEvent {
    name: AGGridTelemetryEventName;
    timestamp: string;
    source: 'AGGridTable';
    tableId: string;
    rowCount: number;
    columnCount: number;
    cellCount: number;
    dataVersion?: string | number;
    severity: AGGridTelemetrySeverity;
    durationMs?: number;
    payload?: Record<string, unknown>;
    context?: Record<string, unknown>;
}
interface AGGridTelemetryAdapter {
    emit: (event: AGGridTelemetryEvent) => void | Promise<void>;
    flush?: () => void | Promise<void>;
}
interface AGGridTelemetryOptions {
    enabled?: boolean;
    adapter?: AGGridTelemetryAdapter;
    onEvent?: (event: AGGridTelemetryEvent) => void;
    tableId: string;
    rowCount: number;
    columnCount: number;
    dataVersion?: string | number;
    context?: Record<string, unknown>;
    sampleRate?: number;
    silentErrors?: boolean;
}
interface AGGridPerformanceBudget {
    /** Warn if row count is higher than this value. */
    maxRows?: number;
    /** Warn if visible/configured column count is higher than this value. */
    maxColumns?: number;
    /** Warn if rows × columns is higher than this value. */
    maxCells?: number;
    /** Warn if measured initial grid readiness takes longer than this value. */
    maxInitialRenderMs?: number;
}
interface AGGridPerformanceWarning {
    code: 'ROW_BUDGET_EXCEEDED' | 'COLUMN_BUDGET_EXCEEDED' | 'CELL_BUDGET_EXCEEDED' | 'INITIAL_RENDER_BUDGET_EXCEEDED';
    severity: 'warning';
    message: string;
    actual: number;
    budget: number;
    suggestion: string;
}
interface AGGridPerformanceSnapshot {
    rowCount: number;
    columnCount: number;
    cellCount: number;
    initialRenderMs?: number;
}
declare function createAGGridTelemetryEmitter(options: AGGridTelemetryOptions): (name: AGGridTelemetryEventName, payload?: Record<string, unknown>, meta?: {
    severity?: AGGridTelemetrySeverity;
    durationMs?: number;
}) => AGGridTelemetryEvent | null;
declare function evaluateAGGridPerformanceBudget(snapshot: AGGridPerformanceSnapshot, budget?: AGGridPerformanceBudget): AGGridPerformanceWarning[];
declare function createTelemetryTableId(storageKey?: string, title?: string): string;

type AGGridTableAction = {
    type: 'refresh';
} | {
    type: 'fitColumns';
} | {
    type: 'refreshCells';
    force?: boolean;
} | {
    type: 'deselectAll';
} | {
    type: 'exportCsv';
} | {
    type: 'exportExcel';
} | {
    type: 'saveLayout';
    silent?: boolean;
} | {
    type: 'restoreLayout';
} | {
    type: 'resetLayout';
} | {
    type: 'setQuickFilter';
    value: string;
} | {
    type: 'clearQuickFilter';
} | {
    type: 'setFilterModel';
    model: Record<string, unknown>;
} | {
    type: 'clearFilters';
} | {
    type: 'saveView';
    name?: string;
} | {
    type: 'applyView';
    viewId?: string;
} | {
    type: 'deleteView';
    viewId?: string;
} | {
    type: 'syncSavedViews';
} | {
    type: 'applySnapshot';
    state: StoredGridState | unknown;
};
interface AGGridTableActionResult {
    action: AGGridTableAction;
    ok: boolean;
    message?: string;
    timestamp: string;
}
interface AGGridTableController<T = unknown> {
    tableId: string;
    isReady: () => boolean;
    getGridApi: () => GridApi | null;
    getSelectedRows: () => T[];
    getSnapshot: () => StoredGridState | null;
    applySnapshot: (state: StoredGridState | unknown) => boolean;
    setQuickFilter: (value: string) => void;
    clearQuickFilter: () => void;
    setFilterModel: (model: Record<string, unknown>) => void;
    clearFilters: () => void;
    fitColumns: () => void;
    refreshCells: (force?: boolean) => void;
    deselectAll: () => void;
    refresh: () => Promise<void>;
    exportCsv: () => void;
    exportExcel: () => void;
    saveLayout: (silent?: boolean) => void;
    restoreLayout: () => void;
    resetLayout: () => void;
    saveView: (name?: string) => Promise<void>;
    applyView: (viewId?: string) => boolean;
    deleteView: (viewId?: string) => Promise<boolean>;
    syncSavedViews: () => Promise<void>;
    dispatch: (action: AGGridTableAction) => Promise<AGGridTableActionResult>;
}
type AGGridTableActionHandler<T> = (action: AGGridTableAction) => void | Promise<void | AGGridTableActionResult>;
type AGGridTableActionListener = (result: AGGridTableActionResult) => void;
interface AGGridTableActionBus<T = unknown> {
    dispatch: (action: AGGridTableAction) => Promise<AGGridTableActionResult>;
    subscribe: (handler: AGGridTableActionHandler<T>) => () => void;
    onResult: (listener: AGGridTableActionListener) => () => void;
    getHistory: () => AGGridTableActionResult[];
    clearHistory: () => void;
}
declare function createActionResult(action: AGGridTableAction, ok: boolean, message?: string): AGGridTableActionResult;
declare function createAGGridTableActionBus<T = unknown>(options?: {
    maxHistory?: number;
}): AGGridTableActionBus<T>;

type AGGridRuntimeIntegrationSeverity = 'info' | 'warning' | 'error';
interface AGGridRuntimeIntegrationIssue {
    code: string;
    severity: AGGridRuntimeIntegrationSeverity;
    message: string;
    suggestion?: string;
}
interface AGGridRuntimeIntegrationInput {
    isBrowser?: boolean;
    hasWindow?: boolean;
    hasDocument?: boolean;
    hasResizeObserver?: boolean;
    enterpriseLicenseConfigured?: boolean;
    enterpriseFeaturesEnabled?: boolean;
    withExcelExport?: boolean;
    withPivot?: boolean;
    withGrouping?: boolean;
    withSidebar?: boolean;
    withSavedViews?: boolean;
    withSelection?: boolean;
    autoResizeOnContainer?: boolean;
    dataLength?: number;
    columnCount?: number;
    hasStableRowId?: boolean;
}
interface AGGridRuntimeIntegrationResult {
    ok: boolean;
    highestSeverity: AGGridRuntimeIntegrationSeverity | null;
    issues: AGGridRuntimeIntegrationIssue[];
}
declare function getRuntimeNow(): number;
declare function isBrowserRuntime(): boolean;
declare function hasResizeObserverSupport(): boolean;
declare function getHighestRuntimeIntegrationSeverity(issues: AGGridRuntimeIntegrationIssue[]): AGGridRuntimeIntegrationSeverity | null;
declare function validateAGGridRuntimeIntegration(input?: AGGridRuntimeIntegrationInput): AGGridRuntimeIntegrationResult;
declare function formatRuntimeIntegrationIssues(issues: AGGridRuntimeIntegrationIssue[]): string[];

type AGGridServerSideRowModelType = 'clientSide' | 'serverSide';
type AGGridLargeDataSeverity = 'info' | 'warning' | 'error';
interface AGGridServerSideSortModelItem {
    colId: string;
    sort: 'asc' | 'desc';
}
interface AGGridServerSideRequest {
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
interface AGGridServerSideResponse<T = unknown> {
    rows: T[];
    /** Total row count after filters. Use undefined while unknown. */
    totalRows?: number;
    /** Optional metadata returned by backend for telemetry/debugging. */
    meta?: Record<string, unknown>;
}
interface AGGridServerSideOptions {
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
}
type AGGridServerSideFetch<T = unknown> = (request: AGGridServerSideRequest) => Promise<AGGridServerSideResponse<T>>;
interface AGGridLargeDataReadinessIssue {
    code: string;
    severity: AGGridLargeDataSeverity;
    message: string;
    suggestion?: string;
}
interface AGGridLargeDataReadinessInput {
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
interface AGGridLargeDataReadinessResult {
    ok: boolean;
    highestSeverity: AGGridLargeDataSeverity | null;
    issues: AGGridLargeDataReadinessIssue[];
}
declare function normalizeAGGridServerSideRequest(params: Pick<IServerSideGetRowsParams, 'request'> | {
    request?: Record<string, unknown>;
}, options?: AGGridServerSideOptions): AGGridServerSideRequest;
declare function createOffsetPaginationQuery(request: AGGridServerSideRequest): {
    limit: number;
    offset: number;
    page: number;
    pageSize: number;
    sort: AGGridServerSideSortModelItem[];
    filters: Record<string, unknown>;
    q: string | undefined;
};
declare function createAGGridServerSideDatasource<T = unknown>(fetchRows: AGGridServerSideFetch<T>, options?: AGGridServerSideOptions): IServerSideDatasource;
declare function getHighestLargeDataReadinessSeverity(issues: AGGridLargeDataReadinessIssue[]): AGGridLargeDataSeverity | null;
declare function evaluateAGGridLargeDataReadiness(input: AGGridLargeDataReadinessInput): AGGridLargeDataReadinessResult;
declare function formatLargeDataReadinessIssues(issues: AGGridLargeDataReadinessIssue[]): string[];

type AGGridTableThemeMode = 'system' | 'light' | 'dark';
type AGGridTableVisualDensity = 'compact' | 'comfortable' | 'spacious';
type AGGridTableDesignVariant = 'default' | 'minimal' | 'bordered' | 'elevated';
type AGGridTableDesignSeverity = 'info' | 'warning' | 'error';
interface AGGridTableDesignTokens {
    accentColor: string;
    accentForegroundColor: string;
    successColor: string;
    warningColor: string;
    dangerColor: string;
    infoColor: string;
    fontFamily: string;
    fontSizePx: number;
    borderRadiusPx: number;
    cellHorizontalPaddingPx: number;
    gridSizePx: number;
    lightSurfaceColor: string;
    lightMutedSurfaceColor: string;
    lightTextColor: string;
    lightMutedTextColor: string;
    lightBorderColor: string;
    lightRowHoverColor: string;
    lightSelectedRowColor: string;
    darkSurfaceColor: string;
    darkMutedSurfaceColor: string;
    darkTextColor: string;
    darkMutedTextColor: string;
    darkBorderColor: string;
    darkRowHoverColor: string;
    darkSelectedRowColor: string;
    focusRingColor: string;
    shadow: string;
}
interface AGGridTableDensityPreset {
    rowHeight: number;
    headerHeight: number;
    fontSizePx: number;
    cellHorizontalPaddingPx: number;
    gridSizePx: number;
}
interface AGGridTableDesignOptionsInput {
    themeMode?: AGGridTableThemeMode;
    visualDensity?: AGGridTableVisualDensity;
    designVariant?: AGGridTableDesignVariant;
    designTokens?: Partial<AGGridTableDesignTokens>;
    highContrast?: boolean;
}
interface AGGridTableResolvedDesignOptions {
    themeMode: AGGridTableThemeMode;
    visualDensity: AGGridTableVisualDensity;
    designVariant: AGGridTableDesignVariant;
    highContrast: boolean;
    tokens: AGGridTableDesignTokens;
    density: AGGridTableDensityPreset;
}
interface AGGridTableDesignIssue {
    code: string;
    severity: AGGridTableDesignSeverity;
    message: string;
    suggestion?: string;
}
interface AGGridTableDesignQualityInput extends AGGridTableDesignOptionsInput {
    rowHeight?: number;
    headerHeight?: number;
    isRtl?: boolean;
    customThemeClassName?: string;
}
interface AGGridTableDesignQualityResult {
    ok: boolean;
    highestSeverity: AGGridTableDesignSeverity | null;
    issues: AGGridTableDesignIssue[];
}
declare const AG_GRID_TABLE_DEFAULT_DESIGN_TOKENS: AGGridTableDesignTokens;
declare const AG_GRID_TABLE_DENSITY_PRESETS: Record<AGGridTableVisualDensity, AGGridTableDensityPreset>;
declare function resolveAGGridTableDesignOptions(input?: AGGridTableDesignOptionsInput): AGGridTableResolvedDesignOptions;
declare function createAGGridTableCSSVariables(options: AGGridTableResolvedDesignOptions): CSSProperties;
declare function getAGGridTableThemeClassName(options: AGGridTableResolvedDesignOptions, systemIsDark: boolean, isRtl: boolean): string;
declare function getHighestDesignSeverity(issues: AGGridTableDesignIssue[]): AGGridTableDesignSeverity | null;
declare function evaluateAGGridTableDesignReadiness(input?: AGGridTableDesignQualityInput): AGGridTableDesignQualityResult;
declare function formatDesignReadinessIssues(issues: AGGridTableDesignIssue[]): string[];

type AGGridBackendIntegrationSeverity = 'info' | 'warning' | 'error';
interface AGGridBackendIntegrationContext {
    tableId: string;
    userId?: string;
    tenantId?: string;
    environment?: string;
    module?: string;
    route?: string;
    tags?: string[];
}
interface AGGridBackendRequestConfig {
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    path: string;
    body?: unknown;
    headers?: Record<string, string>;
    signal?: AbortSignal;
}
interface AGGridBackendHttpClient {
    request: <T = unknown>(config: AGGridBackendRequestConfig) => Promise<T>;
}
interface AGGridFetchBackendClientOptions {
    baseUrl: string;
    headers?: Record<string, string> | (() => Record<string, string> | Promise<Record<string, string>>);
    getAuthToken?: () => string | undefined | Promise<string | undefined>;
    credentials?: RequestCredentials;
}
interface AGGridBackendEndpoints {
    savedViews?: string;
    preferences?: string;
    telemetry?: string;
}
interface AGGridBackendIntegrationOptions {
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
interface AGGridPreferencePayload {
    version: 1;
    tableId: string;
    savedAt: string;
    state: StoredGridState;
    context?: Partial<AGGridBackendIntegrationContext>;
}
interface AGGridPreferencesAdapter {
    load: (context: AGGridBackendIntegrationContext) => Promise<StoredGridState | null>;
    save: (state: StoredGridState, context: AGGridBackendIntegrationContext) => Promise<void>;
    delete?: (context: AGGridBackendIntegrationContext) => Promise<void>;
}
interface AGGridBackendIntegrationIssue {
    code: 'BACKEND_ENABLED_WITHOUT_HTTP_CLIENT' | 'SAVED_VIEWS_ENDPOINT_MISSING' | 'PREFERENCES_ENDPOINT_MISSING' | 'TELEMETRY_ENDPOINT_MISSING' | 'TABLE_ID_MISSING_FOR_BACKEND' | 'TELEMETRY_BATCH_TOO_LARGE' | 'TELEMETRY_FLUSH_TOO_FAST';
    severity: AGGridBackendIntegrationSeverity;
    message: string;
    suggestion?: string;
}
interface AGGridBackendIntegrationReadinessInput {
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
interface AGGridBackendIntegrationReadinessResult {
    issues: AGGridBackendIntegrationIssue[];
    highestSeverity: AGGridBackendIntegrationSeverity | 'none';
}
declare function createFetchAGGridBackendHttpClient(options: AGGridFetchBackendClientOptions): AGGridBackendHttpClient;
declare function createBackendSavedViewsSyncAdapter(options: {
    httpClient: AGGridBackendHttpClient;
    endpoint: string;
    context: AGGridBackendIntegrationContext;
}): {
    list: () => Promise<StoredGridView[]>;
    upsert: (view: StoredGridView) => Promise<StoredGridView | undefined>;
    delete: (viewId: string) => Promise<void>;
};
declare function createBackendPreferencesAdapter(options: {
    httpClient: AGGridBackendHttpClient;
    endpoint: string;
}): AGGridPreferencesAdapter;
declare function createBackendTelemetryAdapter(options: {
    httpClient: AGGridBackendHttpClient;
    endpoint: string;
    context?: Partial<AGGridBackendIntegrationContext>;
    batchSize?: number;
    flushIntervalMs?: number;
    onError?: (error: Error) => void;
}): AGGridTelemetryAdapter;
declare function createBackendIntegrationContext(tableId: string, context?: Partial<AGGridBackendIntegrationContext>): AGGridBackendIntegrationContext;
declare function evaluateAGGridBackendIntegrationReadiness(input: AGGridBackendIntegrationReadinessInput): AGGridBackendIntegrationReadinessResult;
declare function formatBackendIntegrationIssues(issues: AGGridBackendIntegrationIssue[]): string[];
declare function getHighestBackendIntegrationSeverity(issues: AGGridBackendIntegrationIssue[]): AGGridBackendIntegrationSeverity | 'none';

declare const PIVOT_ANALYTICS_VERSION = "22.0.0";
type PivotAggregationFn = PivotConfig['aggFn'];
interface PivotCellAccumulator {
    count: number;
    numericCount: number;
    sum: number;
    min: number | null;
    max: number | null;
    sumSquares: number;
    values?: number[];
    distinctValues?: Set<string>;
}
interface PivotAnalyticsOptions {
    keepDrillDownIndex?: boolean;
    maxClientSideCells?: number;
    decimalPlaces?: number;
}
interface PivotAnalyticsWarning {
    code: 'pivot-large-cell-matrix' | 'pivot-large-row-count' | 'pivot-median-memory' | 'pivot-distinct-memory' | 'pivot-empty-value-field';
    severity: 'info' | 'warning' | 'error';
    message: string;
    meta?: Record<string, unknown>;
}
interface PivotResultMetrics {
    sourceRows: number;
    rowGroups: number;
    columnGroups: number;
    cells: number;
    nonEmptyCells: number;
    numericValues: number;
    estimatedMemoryMb: number;
    aggregation: PivotAggregationFn;
}
declare function getPivotCompositeKey<T>(row: T, fields: string[]): string;
declare function finalizePivotAccumulator(acc: PivotCellAccumulator, aggFn: PivotAggregationFn, decimalPlaces?: number): number;
declare function computeOptimizedPivotResult<T>(data: T[], config: PivotConfig, showRowTotals: boolean, showColTotals: boolean, options?: PivotAnalyticsOptions): PivotResult | null;
declare function applyOptimizedPivotSearch(result: PivotResult, rowSearch: string, colSearch: string, showRowTotals: boolean, showColTotals: boolean, decimalPlaces?: number): PivotResult;
declare function findPivotDrillDownRows<T>(data: T[], result: PivotResult | null, rowKey: string, colKey: string): T[];
declare function createPivotMatrixRows(result: PivotResult, rowHeader: string, showRowTotals: boolean, showColTotals: boolean, rowTotalLabel: string, colTotalLabel: string): {
    headers: string[];
    rows: (string | number)[][];
};
declare function formatPivotCellValue(value: number, isFa: boolean): string;
declare function exportPivotResultAsCsv(result: PivotResult, rowHeader: string, showRowTotals: boolean, showColTotals: boolean, isFa: boolean, title?: string): void;
declare function exportPivotResultAsJson(result: PivotResult, rowHeader: string, showRowTotals: boolean, showColTotals: boolean, isFa: boolean, title?: string): void;
declare function exportPivotResultAsExcelXml(result: PivotResult, rowHeader: string, showRowTotals: boolean, showColTotals: boolean, isFa: boolean, title?: string): void;
declare function validatePivotAnalyticsReadiness(metrics: PivotResultMetrics | undefined, aggFn: PivotAggregationFn, sourceRowCount: number): PivotAnalyticsWarning[];

declare const PIVOT_ASYNC_VERSION = "23.0.0";
type PivotComputeMode = 'auto' | 'sync' | 'cooperative' | 'worker';
type PivotComputeStrategy = 'sync' | 'cooperative' | 'worker' | 'worker-unavailable-fallback';
type PivotComputeStatus = 'idle' | 'queued' | 'running' | 'completed' | 'cancelled' | 'failed';
interface PivotAsyncOptions extends PivotAnalyticsOptions {
    /** Compute synchronously, yield to the browser first, or prefer Web Worker execution. */
    mode?: PivotComputeMode;
    /** Row-count threshold where auto mode leaves synchronous rendering. */
    asyncThresholdRows?: number;
    /** Pivot-cell threshold where auto mode leaves synchronous rendering. */
    asyncThresholdCells?: number;
    /** Max time to wait for a worker response before falling back to cooperative compute. */
    workerTimeoutMs?: number;
    /** Optional app-supplied worker factory. If omitted, an inline worker is attempted when possible. */
    workerFactory?: () => Worker | null | undefined;
    /** Delay used by cooperative mode before heavy compute begins, letting React paint a loading state. */
    yieldMs?: number;
    /** Cancel signal from the host component. */
    signal?: AbortSignal;
    /** Compute status callback for observability/UX. */
    onStatusChange?: (status: PivotComputeStatus, meta?: PivotAsyncStatusMeta) => void;
}
interface PivotAsyncStatusMeta {
    strategy?: PivotComputeStrategy;
    rows?: number;
    estimatedCells?: number;
    durationMs?: number;
    usedWorker?: boolean;
    cancelled?: boolean;
    warning?: string;
}
interface PivotAsyncResult {
    result: PivotResult | null;
    strategy: PivotComputeStrategy;
    durationMs: number;
    usedWorker: boolean;
    cancelled: boolean;
    warnings: PivotAsyncWarning[];
}
interface PivotAsyncWarning {
    code: 'pivot-worker-unavailable' | 'pivot-worker-failed' | 'pivot-worker-timeout' | 'pivot-compute-cancelled' | 'pivot-async-recommended' | 'pivot-worker-recommended' | 'pivot-server-side-recommended';
    severity: 'info' | 'warning' | 'error';
    message: string;
    meta?: Record<string, unknown>;
}
interface PivotAsyncReadinessInput {
    rows: number;
    rowGroups?: number;
    columnGroups?: number;
    estimatedCells?: number;
    mode?: PivotComputeMode;
    workerSupported?: boolean;
    aggregation?: PivotAggregationFn;
}
declare function isPivotWorkerSupported(): boolean;
declare function createPivotAbortController(): AbortController | null;
declare function shouldUseAsyncPivot<T>(data: T[], config: PivotConfig, options?: PivotAsyncOptions): boolean;
declare function resolvePivotComputeStrategy<T>(data: T[], config: PivotConfig, options?: PivotAsyncOptions): PivotComputeStrategy;
declare function createInlinePivotWorkerFactory(): (() => Worker | null) | null;
declare function computePivotResultAsync<T>(data: T[], config: PivotConfig, showRowTotals: boolean, showColTotals: boolean, options?: PivotAsyncOptions): Promise<PivotAsyncResult>;
declare function validatePivotAsyncReadiness(input: PivotAsyncReadinessInput): PivotAsyncWarning[];
declare function summarizePivotMetrics(metrics?: PivotResultMetrics | null): string;

declare const PIVOT_SERVER_SIDE_VERSION = "24.0.0";
type PivotServerSideMode = 'off' | 'auto' | 'prefer' | 'required';
type PivotServerSideSeverity = 'info' | 'warning' | 'error';
interface PivotServerSideQuery {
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
interface PivotServerSideResponse {
    result: PivotResult;
    durationMs?: number;
    source?: 'cache' | 'database' | 'warehouse' | 'api';
    warnings?: PivotServerSideWarning[];
    meta?: Record<string, unknown>;
}
type PivotServerSideAdapter = (query: PivotServerSideQuery, signal?: AbortSignal) => Promise<PivotServerSideResponse | PivotResult>;
interface PivotServerSideReadinessInput {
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
interface PivotServerSideWarning {
    code: 'pivot-server-side-disabled' | 'pivot-server-side-adapter-missing' | 'pivot-server-side-recommended' | 'pivot-server-side-required' | 'pivot-server-side-result-invalid' | 'pivot-server-side-failed' | 'pivot-server-side-fallback';
    severity: PivotServerSideSeverity;
    message: string;
    meta?: Record<string, unknown>;
}
interface PivotServerSideDecisionInput extends PivotServerSideReadinessInput {
    mode?: PivotServerSideMode;
}
declare function estimatePivotServerSideCells<T>(data: T[], config: PivotConfig, sampleSize?: number): number;
declare function createPivotServerSideQuery(config: PivotConfig, options: Omit<PivotServerSideQuery, 'config'>): PivotServerSideQuery;
declare function shouldUseServerSidePivot(input: PivotServerSideDecisionInput): boolean;
declare function normalizePivotServerSideResponse(response: PivotServerSideResponse | PivotResult): PivotServerSideResponse;
declare function validatePivotServerSideResult(result: PivotResult | null | undefined): PivotServerSideWarning[];
declare function validatePivotServerSideReadiness(input: PivotServerSideReadinessInput): PivotServerSideWarning[];
interface FetchPivotAdapterOptions {
    endpoint: string;
    headers?: Record<string, string> | (() => Record<string, string> | Promise<Record<string, string>>);
    credentials?: RequestCredentials;
    mapQuery?: (query: PivotServerSideQuery) => unknown;
    mapResponse?: (response: unknown) => PivotServerSideResponse | PivotResult;
}
declare function createFetchPivotServerSideAdapter(options: FetchPivotAdapterOptions): PivotServerSideAdapter;
declare function formatPivotServerSideWarnings(warnings: PivotServerSideWarning[], isFa?: boolean): string[];

type AGGridTableFontFamily = 'vazirLightUi' | 'vazir' | 'vazirmatn' | 'tahoma' | 'system' | 'iransans' | 'estedad' | 'shabnam' | 'samim';
type AGGridTableFontSizePreset = 'small' | 'standard' | 'large' | 'extraLarge';
interface AGGridTableFontSettings {
    /** Selected font family preset. Defaults to vazirLightUi for Persian-first UI. */
    fontFamily: AGGridTableFontFamily | string;
    /** Selected font size preset or explicit pixel size. Defaults to standard. */
    fontSize: AGGridTableFontSizePreset | number | string;
}
interface AGGridColumn<T = any> {
    field: keyof T | string;
    headerName: string;
    width?: number;
    minWidth?: number;
    maxWidth?: number;
    flex?: number;
    sortable?: boolean;
    resizable?: boolean;
    filter?: boolean | string | 'jalaliDate' | 'agSetColumnFilter';
    /**
     * Optional explicit semantic type. Use this when first rows may contain null values
     * or when server data is loaded asynchronously.
     */
    fieldType?: 'text' | 'number' | 'boolean' | 'date' | 'jalaliDate' | 'enum';
    floatingFilter?: boolean;
    enableRowGroup?: boolean;
    enablePivot?: boolean;
    enableValue?: boolean;
    editable?: boolean;
    pinned?: 'left' | 'right';
    hide?: boolean;
    /**
     * Renderer can return a ReactNode or a plain string. String results are rendered as text,
     * not HTML, to prevent XSS. Use an AG Grid registered renderer name for string renderers.
     */
    cellRenderer?: ((params: ICellRendererParams<T>) => ReactNode | string | number | boolean | null | undefined) | string;
    cellStyle?: CSSProperties | ((params: any) => CSSProperties);
    cellClass?: ColDef<T>["cellClass"];
    cellRendererParams?: ColDef<T>["cellRendererParams"];
    tooltipField?: keyof T | string;
    tooltipValueGetter?: ColDef<T>["tooltipValueGetter"];
    wrapText?: boolean;
    autoHeight?: boolean;
    valueFormatter?: (params: ValueFormatterParams) => string;
    valueGetter?: (params: any) => any;
    aggFunc?: string;
    checkboxSelection?: boolean;
    headerCheckboxSelection?: boolean;
    filterParams?: any;
    isDateField?: boolean;
}
interface AGGridSavedViewsSyncAdapter {
    /** Fetch saved views from a backend/user-preference service. */
    list: () => Promise<StoredGridView[]>;
    /** Persist a saved view to a backend/user-preference service. */
    upsert?: (view: StoredGridView) => Promise<StoredGridView | void>;
    /** Delete a saved view from a backend/user-preference service. */
    delete?: (viewId: string, view?: StoredGridView) => Promise<void>;
}
interface AGGridMasterDetailConfig<TMaster = any, TDetail = any> {
    /** Enables AG Grid Enterprise master-detail rows. */
    enabled?: boolean;
    /** Detail-grid columns, mapped through the shared table conventions. */
    detailColumns: AGGridColumn<TDetail>[];
    /** Returns detail rows for one master row. Async loaders are supported. */
    getDetailRows: (masterRow: TMaster) => TDetail[] | Promise<TDetail[]>;
    /** Optional row-level master predicate. Defaults to true for every data row. */
    isRowMaster?: (masterRow: TMaster) => boolean;
    /** Stable detail-row id selector. */
    getDetailRowId?: (detailRow: TDetail, index?: number) => string | number;
    /** Keeps collapsed detail grids cached. Defaults to false for predictable renderer lifecycle. */
    keepDetailRows?: boolean;
    keepDetailRowsCount?: number;
    /** Automatically size each detail row to its detail grid content. */
    detailRowAutoHeight?: boolean;
    /** Fixed detail row height when auto-height is disabled. */
    detailRowHeight?: number;
    /** Persian/English message rendered by the detail grid when no rows exist. */
    emptyMessage?: string;
    /** Polished detail-panel title. A callback can include the master row identity. */
    detailTitle?: string | ((masterRow: TMaster) => string);
    /** Optional supporting text shown below the detail-panel title. */
    detailDescription?: string | ((masterRow: TMaster) => string);
    /** Entity label used by the related-record count badge (for example: بخش). */
    detailEntityLabel?: string;
    /** Optional count selector used by the detail header badge. */
    getDetailCount?: (masterRow: TMaster) => number;
    /** Visual identity for the detail panel. */
    detailIcon?: "details" | "layers" | "camera" | "room";
    /** Additional native detail-grid options. Shared defaults remain applied. */
    detailGridOptions?: Partial<GridOptions<TDetail>>;
    /** Host callback for detail loading failures. */
    onDetailError?: (error: unknown, masterRow: TMaster) => void;
}
interface AGGridTableProps<T = any, TDetail = any> {
    data: T[];
    columns: AGGridColumn<T>[];
    title?: string;
    description?: string;
    withStats?: boolean;
    withSearch?: boolean;
    withPivot?: boolean;
    withExcelExport?: boolean;
    withCsvExport?: boolean;
    withRefresh?: boolean;
    withColumnFit?: boolean;
    withSidebar?: boolean;
    withSelection?: boolean;
    /** Backward-compatible explicit row selection toggle. Defaults to withSelection. */
    enableRowSelection?: boolean;
    /** Row selection mode. Defaults to multiple when selection is enabled. */
    rowSelectionMode?: 'single' | 'multiple' | 'none';
    withGrouping?: boolean;
    withPagination?: boolean;
    pageSize?: number;
    pageSizeOptions?: number[];
    rowHeight?: number;
    headerHeight?: number;
    className?: string;
    lang?: 'fa' | 'en';
    onSelectionChange?: (selected: T[]) => void;
    /** Alias for AG Grid-style selection change callback. Called with selected row data. */
    onSelectionChanged?: (selected: T[]) => void;
    onRowClick?: (row: T) => void;
    onRefresh?: () => Promise<void>;
    customActions?: ReactNode;
    customStats?: ReactNode;
    loading?: boolean;
    dynamicFilterColumn?: string;
    showFilterCounts?: boolean;
    /** Error state rendered instead of the grid when set. */
    error?: Error | string | null;
    /** Custom empty state rendered when data is empty and not loading. */
    emptyState?: ReactNode;
    /** Keep AG Grid mounted for an empty dataset so column headers and the native no-rows overlay remain visible. */
    showGridWhenEmpty?: boolean;
    /** Custom loading state rendered when loading is true. */
    loadingState?: ReactNode;
    /** Debounce delay for quick search to avoid re-filtering on every keystroke. */
    quickFilterDebounceMs?: number;
    /** Maximum number of dynamic filter chips before the list is collapsed to the most frequent values. */
    maxDynamicFilterOptions?: number;
    /** Stable version/key used by pivot cache and row model refreshes. */
    dataVersion?: string | number;
    /** Explicit localStorage key for column state. Defaults to the table title. */
    storageKey?: string;
    /** Persist column state automatically after column/sort/filter changes. */
    autoPersistColumnState?: boolean;
    /** Restore persisted column state automatically on grid ready. */
    autoRestoreColumnState?: boolean;
    /** Notify parent after AG Grid is ready without overriding internal setup. */
    onGridReady?: (event: GridReadyEvent) => void;
    /** Override the exported file base name. Defaults to title/export. */
    exportFileName?: string;
    /** Custom stable row id selector. Use this for rows without an `id` field. */
    getRowId?: (row: T, index?: number) => string | number;
    /** Minimum grid body height. */
    minGridHeight?: number | string;
    /** Persist quick filter text along with column/filter state. */
    persistQuickFilter?: boolean;
    /** Show manual save/restore/reset layout controls in the toolbar. */
    showLayoutControls?: boolean;
    /** Optional typed master-detail configuration shared by location tables. */
    masterDetail?: AGGridMasterDetailConfig<T, TDetail>;
    /** Enable named views so users can save/apply/delete multiple grid layouts. */
    withSavedViews?: boolean;
    /** Maximum number of named views stored in browser storage. */
    maxSavedViews?: number;
    /** Optional explicit storage key for named views. Defaults to the grid state key. */
    savedViewsStorageKey?: string;
    /** Notifies parent whenever local named views change. Useful for syncing with a backend preference API. */
    onSavedViewsChange?: (views: StoredGridView[]) => void;
    /** Notifies parent after a named view is applied. */
    onSavedViewApplied?: (view: StoredGridView) => void;
    /** Enables JSON import/export controls for saved views. */
    allowSavedViewsImportExport?: boolean;
    /** Import mode used when importing saved views JSON. */
    savedViewsImportMode?: 'merge' | 'replace';
    /** Optional adapter for syncing saved views with a backend preference API. */
    savedViewsSyncAdapter?: AGGridSavedViewsSyncAdapter;
    /** Load and merge backend views when the grid mounts. */
    syncSavedViewsOnMount?: boolean;
    /** Report saved-view sync/import/export failures to parent code. */
    onSavedViewsSyncError?: (error: Error) => void;
    /** Show a compact diagnostics panel for configuration and production-readiness warnings. */
    showDiagnostics?: boolean;
    /** Treat validation errors as fatal and render an error panel instead of the grid. */
    strictValidation?: boolean;
    /** Receive validation warnings so host apps can log them or surface them in their own UI. */
    onValidationWarnings?: (warnings: AGGridValidationWarning[]) => void;
    /** Row count threshold for client-side-mode performance warnings. */
    maxRenderedRowsWarningThreshold?: number;
    /** Enable/disable AGGridTable telemetry events. Defaults to false unless adapter/onTelemetryEvent is provided. */
    telemetryEnabled?: boolean;
    /** Optional adapter for shipping telemetry to backend observability/logging services. */
    telemetryAdapter?: AGGridTelemetryAdapter;
    /** Local callback fired for every telemetry/audit event. */
    onTelemetryEvent?: (event: AGGridTelemetryEvent) => void;
    /** Extra stable metadata attached to all telemetry events, e.g. module, route, environment. */
    telemetryContext?: Record<string, unknown>;
    /** Sampling ratio from 0 to 1. Defaults to 1 when telemetry is enabled. */
    telemetrySampleRate?: number;
    /** Stable logical table id used in telemetry and diagnostics. Defaults to storageKey/title. */
    tableId?: string;
    /** Performance budget used to warn about large client-side tables and slow initial readiness. */
    performanceBudget?: AGGridPerformanceBudget;
    /** Receive performance warnings for logging or custom UI. */
    onPerformanceWarnings?: (warnings: AGGridPerformanceWarning[]) => void;
    /** Show a compact performance budget panel inside the table UI. */
    showPerformanceWarnings?: boolean;
    /** Optional imperative controller ref for dashboard shells and parent components. */
    controllerRef?: MutableRefObject<AGGridTableController<T> | null>;
    /** Fired when the imperative controller is mounted or refreshed. */
    onControllerReady?: (controller: AGGridTableController<T>) => void;
    /** External action bus for dispatching table commands without prop drilling. */
    actionBus?: AGGridTableActionBus<T>;
    /** Fired after an external action is handled by the table controller. */
    onActionResult?: (result: AGGridTableActionResult) => void;
    /** Runtime compatibility behavior. Use strict to block rendering when browser/runtime requirements fail. */
    runtimeCompatibilityMode?: 'off' | 'warn' | 'strict';
    /** Receive runtime integration warnings such as missing ResizeObserver or missing Enterprise license key. */
    onRuntimeWarnings?: (warnings: AGGridRuntimeIntegrationIssue[]) => void;
    /** Show runtime integration warnings inside the table UI. */
    showRuntimeWarnings?: boolean;
    /** Automatically fit columns when the grid container is resized. */
    autoResizeOnContainer?: boolean;
    /** Debounce delay for ResizeObserver-driven column fitting. */
    resizeDebounceMs?: number;
    /** Row model strategy. Use serverSide for large datasets backed by API pagination/block loading. */
    rowModelType?: AGGridServerSideRowModelType;
    /** Direct AG Grid server-side datasource for advanced consumers. */
    serverSideDatasource?: IServerSideDatasource;
    /** Simpler backend fetch adapter used to create an AG Grid server-side datasource internally. */
    serverSideFetch?: AGGridServerSideFetch<T>;
    /** Adapter options for serverSideFetch, including request hooks and page-size caps. */
    serverSideOptions?: AGGridServerSideOptions;
    /** Estimated total rows, used for diagnostics/telemetry before backend data is loaded. */
    estimatedRowCount?: number;
    /** AG Grid server-side cache block size. Keep aligned with pageSize for most APIs. */
    cacheBlockSize?: number;
    /** Maximum server-side blocks to keep in browser memory. */
    maxBlocksInCache?: number;
    /** Debounce delay before AG Grid loads server-side blocks while scrolling/filtering. */
    blockLoadDebounceMs?: number;
    /** Show large-data readiness warnings inside the table UI. */
    showLargeDataWarnings?: boolean;
    /** Receive large-data readiness warnings for logging or custom UI. */
    onLargeDataWarnings?: (warnings: AGGridLargeDataReadinessIssue[]) => void;
    /** Font family preset or custom CSS font-family string. Defaults to vazirLightUi. */
    fontFamily?: AGGridTableFontFamily | string;
    /** Font size preset or explicit pixel value for the grid UI. Defaults to standard. */
    fontSize?: AGGridTableFontSizePreset | number | string;
    /** Show built-in font family and font size controls in the toolbar. */
    showFontControls?: boolean;
    /** Receive changes when users switch font family or size from the toolbar. */
    onFontSettingsChange?: (settings: AGGridTableFontSettings) => void;
    /** Theme mode for the table design system. Use system to follow the host app dark class. */
    themeMode?: AGGridTableThemeMode;
    /** Density preset controlling default row/header height and spacing when explicit heights are not passed. */
    visualDensity?: AGGridTableVisualDensity;
    /** Visual chrome variant for the table shell and AG Grid theme. */
    designVariant?: AGGridTableDesignVariant;
    /** Optional design tokens to align the table with the host product design system. */
    designTokens?: Partial<AGGridTableDesignTokens>;
    /** Strengthen borders, selected rows and focus rings for high-contrast review. */
    highContrast?: boolean;
    /** Show design-system readiness warnings inside the table UI. */
    showDesignWarnings?: boolean;
    /** Receive design-system readiness warnings for logging or custom UI. */
    onDesignWarnings?: (warnings: AGGridTableDesignIssue[]) => void;
    /** Backend integration bundle for preferences, saved views and telemetry endpoints. */
    backendIntegration?: AGGridBackendIntegrationOptions;
    /** Explicit preference adapter for loading/saving layout snapshots from a backend. */
    preferencesAdapter?: AGGridPreferencesAdapter;
    /** Load backend preference snapshot when the grid is ready. */
    syncPreferencesOnMount?: boolean;
    /** Save layout snapshots to backend when manual/automatic layout persistence runs. */
    autoSavePreferences?: boolean;
    /** Show backend integration readiness warnings inside the table UI. */
    showBackendIntegrationWarnings?: boolean;
    /** Receive backend integration warnings for host-app logging or dashboards. */
    onBackendIntegrationWarnings?: (warnings: AGGridBackendIntegrationIssue[]) => void;
    /** Report preference sync failures to the host app. */
    onPreferencesSyncError?: (error: Error) => void;
    /** Pivot compute mode. Use `auto` for sync on small data and async/worker on larger data. */
    pivotComputeMode?: PivotComputeMode;
    /** Row-count threshold where Pivot auto mode switches away from synchronous compute. */
    pivotAsyncThresholdRows?: number;
    /** Estimated Pivot-cell threshold where auto mode switches away from synchronous compute. */
    pivotAsyncThresholdCells?: number;
    /** Optional Web Worker factory for Pivot compute. If omitted, an inline worker is attempted when safe. */
    pivotWorkerFactory?: PivotAsyncOptions['workerFactory'];
    /** Show Pivot async/worker warnings inside the Pivot modal. */
    showPivotAsyncWarnings?: boolean;
    /** Receive Pivot async/worker warnings for host logging or telemetry. */
    onPivotAsyncWarnings?: (warnings: PivotAsyncWarning[]) => void;
    /** Receive Pivot compute status changes for custom loading UI or telemetry. */
    onPivotComputeStatusChange?: (status: PivotComputeStatus, meta?: Record<string, unknown>) => void;
    /** Server-side Pivot mode for analytics workloads too large for browser-side aggregation. */
    pivotServerSideMode?: PivotServerSideMode;
    /** Backend adapter that returns a normalized PivotResult for server-side Pivot calculations. */
    pivotServerSideAdapter?: PivotServerSideAdapter;
    /** Row-count threshold where auto mode prefers backend Pivot. */
    pivotServerSideThresholdRows?: number;
    /** Estimated cell-count threshold where auto mode prefers backend Pivot. */
    pivotServerSideThresholdCells?: number;
    /** Show server-side Pivot readiness/runtime warnings in the Pivot modal. */
    showPivotServerSideWarnings?: boolean;
    /** Receive server-side Pivot warnings for host logging or dashboard telemetry. */
    onPivotServerSideWarnings?: (warnings: PivotServerSideWarning[]) => void;
}
interface PivotConfig {
    rowFields: string[];
    colFields: string[];
    valueField: string;
    aggFn: 'sum' | 'count' | 'avg' | 'min' | 'max' | 'variance' | 'stdDev' | 'median' | 'distinct';
}
interface PivotResult {
    colValues: string[];
    rawColValues: string[];
    rows: Array<{
        row: string;
        cells: number[];
        total: number;
        rawKey: string;
        rawParts?: string[];
    }>;
    colTotals: number[];
    grandTotal: number;
    /** Legacy raw values used to recompute statistically correct totals after pivot filtering. */
    valueBuckets?: number[][][];
    /** Optimized per-cell accumulators used by Stage 22 pivot analytics. */
    cellAccumulators?: PivotCellAccumulator[][];
    /** Runtime drill-down index keyed by row/column raw keys. */
    drillDownIndex?: Record<string, number[]>;
    /** Raw row key parts, useful for exact drill-down and diagnostics. */
    rowKeyParts?: Record<string, string[]>;
    /** Raw column key parts, useful for exact drill-down and diagnostics. */
    colKeyParts?: Record<string, string[]>;
    /** Source row fields used to build this pivot result. */
    rowFields?: string[];
    /** Source column fields used to build this pivot result. */
    colFields?: string[];
    /** Runtime metrics for performance warnings and telemetry. */
    metrics?: PivotResultMetrics;
    aggFn?: PivotConfig['aggFn'];
}
interface SelectionAggregationMetrics {
    totalCells: number;
    numericCount: number;
    sum: number | null;
    avg: number | null;
    min: number | null;
    max: number | null;
}
interface UseAGGridDataOptions<T = unknown> {
    /** Start fetching immediately. Set false for manual/refetch-only mode. */
    enabled?: boolean;
    /** Initial rows before the first request resolves. */
    initialData?: T[];
    /** Keep old rows visible while a refresh is running. */
    keepPreviousData?: boolean;
    /** Optional side-effect callback for reporting fetch failures. */
    onError?: (error: Error) => void;
}

interface AGGridErrorBoundaryProps {
    children: React.ReactNode;
    fallbackTitle?: string;
    fallbackDescription?: string;
    resetKey?: string | number;
    onError?: (error: Error, errorInfo: React.ErrorInfo) => void;
}
interface AGGridErrorBoundaryState {
    hasError: boolean;
    error?: Error;
}
declare class AGGridErrorBoundary extends React.Component<AGGridErrorBoundaryProps, AGGridErrorBoundaryState> {
    state: AGGridErrorBoundaryState;
    static getDerivedStateFromError(error: Error): AGGridErrorBoundaryState;
    componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void;
    componentDidUpdate(prevProps: AGGridErrorBoundaryProps): void;
    render(): string | number | bigint | boolean | React.JSX.Element | Iterable<React.ReactNode> | Promise<string | number | bigint | boolean | React.ReactPortal | React.ReactElement<unknown, string | React.JSXElementConstructor<any>> | Iterable<React.ReactNode> | null | undefined> | null | undefined;
}

declare function sanitizeExportFileName(value: string | undefined, fallback?: string): string;
declare function createDatedExportFileName(value: string | undefined, extension: 'csv' | 'xlsx' | 'json'): string;

type AGGridTableQualitySeverity = 'info' | 'warning' | 'error';
interface AGGridTablePackageQualityIssue {
    code: string;
    severity: AGGridTableQualitySeverity;
    message: string;
    suggestion?: string;
}
interface AGGridTablePackageQualityInput {
    packageJson: {
        name?: string;
        version?: string;
        private?: boolean;
        type?: string;
        license?: string;
        main?: string;
        module?: string;
        types?: string;
        exports?: Record<string, unknown>;
        files?: string[];
        sideEffects?: boolean | string[];
        scripts?: Record<string, string>;
        peerDependencies?: Record<string, string>;
        dependencies?: Record<string, string>;
        devDependencies?: Record<string, string>;
        publishConfig?: {
            access?: string;
            registry?: string;
            provenance?: boolean;
            [key: string]: unknown;
        };
        engines?: Record<string, string>;
        keywords?: string[];
    };
    sourceVersion?: string;
    requiredPeerDependencies?: string[];
    requiredScripts?: string[];
    requiredFiles?: string[];
    requiredPublicExports?: string[];
    allowPlaceholderPackageName?: boolean;
    allowPrivatePackage?: boolean;
    expectedPackageScope?: string;
}
interface AGGridTablePackageQualityResult {
    ok: boolean;
    highestSeverity: AGGridTableQualitySeverity | null;
    issues: AGGridTablePackageQualityIssue[];
}
declare function getHighestPackageQualitySeverity(issues: AGGridTablePackageQualityIssue[]): AGGridTableQualitySeverity | null;
declare function validateAGGridTablePackageQuality(input: AGGridTablePackageQualityInput): AGGridTablePackageQualityResult;
declare function formatPackageQualityIssues(issues: AGGridTablePackageQualityIssue[]): string[];

type AGGridTableDocsQualitySeverity = 'info' | 'warning' | 'error';
interface AGGridTableDocsQualityIssue {
    code: string;
    severity: AGGridTableDocsQualitySeverity;
    message: string;
    suggestion?: string;
}
interface AGGridTableDocsQualityInput {
    files: string[];
    packageScripts?: Record<string, string>;
    devDependencies?: Record<string, string>;
    requiredFiles?: string[];
    requiredScripts?: string[];
    requiredDevDependencies?: string[];
}
interface AGGridTableDocsQualityResult {
    ok: boolean;
    highestSeverity: AGGridTableDocsQualitySeverity | null;
    issues: AGGridTableDocsQualityIssue[];
}
declare function getHighestDocsQualitySeverity(issues: AGGridTableDocsQualityIssue[]): AGGridTableDocsQualitySeverity | null;
declare function validateAGGridTableDocsQuality(input: AGGridTableDocsQualityInput): AGGridTableDocsQualityResult;
declare function formatDocsQualityIssues(issues: AGGridTableDocsQualityIssue[]): string[];

type AGGridTableAccessibilityQualitySeverity = 'info' | 'warning' | 'error';
interface AGGridTableAccessibilityQualityIssue {
    code: string;
    severity: AGGridTableAccessibilityQualitySeverity;
    message: string;
    suggestion?: string;
}
interface AGGridTableAccessibilityQualityInput {
    files: string[];
    packageScripts?: Record<string, string>;
    devDependencies?: Record<string, string>;
    storybookPreviewSource?: string;
    storySource?: string;
    checklistSource?: string;
    requiredFiles?: string[];
    requiredScripts?: string[];
    requiredDevDependencies?: string[];
}
interface AGGridTableAccessibilityQualityResult {
    ok: boolean;
    highestSeverity: AGGridTableAccessibilityQualitySeverity | null;
    issues: AGGridTableAccessibilityQualityIssue[];
}
declare function getHighestAccessibilityQualitySeverity(issues: AGGridTableAccessibilityQualityIssue[]): AGGridTableAccessibilityQualitySeverity | null;
declare function validateAGGridTableAccessibilityQuality(input: AGGridTableAccessibilityQualityInput): AGGridTableAccessibilityQualityResult;
declare function formatAccessibilityQualityIssues(issues: AGGridTableAccessibilityQualityIssue[]): string[];

declare const AG_GRID_TABLE_VERSION = "1.0.0-rc.9";
declare const AG_GRID_TABLE_STAGE: "stable-release-candidate";
declare const AG_GRID_TABLE_COMPATIBILITY: {
    readonly react: ">=18";
    readonly agGridCommunity: ">=32";
    readonly agGridReact: ">=32";
    readonly agGridEnterprise: ">=32";
    readonly agChartsEnterprise: ">=10";
    readonly typescript: ">=5.2";
    readonly playwright: ">=1.45";
    readonly axeCorePlaywright: ">=4.10";
    readonly node: ">=20";
    readonly npm: ">=10";
    readonly npmProvenance: true;
    readonly resizeObserver: "recommended";
    readonly runtimeQualityGate: true;
    readonly serverSideRowModel: true;
    readonly largeDataQualityGate: true;
    readonly designSystemQualityGate: true;
    readonly themingTokens: true;
    readonly rtlThemeHardening: true;
    readonly backendIntegrationQualityGate: true;
    readonly savedViewsBackendSync: true;
    readonly preferencesBackendSync: true;
    readonly telemetryBackendBatching: true;
    readonly performanceBenchmarking: true;
    readonly benchmarkQualityGate: true;
    readonly benchmarkReportFormatting: true;
    readonly stableReleaseCandidate: true;
    readonly apiStabilityPolicy: true;
    readonly migrationGuideFinalized: true;
    readonly releaseCandidateQualityGate: true;
    readonly finalReleaseReadiness: true;
    readonly finalReleasePromotionManifest: true;
    readonly pivotAnalyticsReady: true;
    readonly pivotAccumulatorEngine: true;
    readonly pivotDrillDownIndex: true;
    readonly pivotJsonExport: true;
    readonly pivotAsyncWorkerReady: true;
    readonly pivotWorkerFallback: true;
    readonly pivotCancellableCompute: true;
    readonly pivotComputeStatus: true;
    readonly pivotServerSideReady: true;
    readonly pivotBackendQueryContract: true;
    readonly pivotServerSideFetchAdapter: true;
    readonly pivotServerSideResultValidation: true;
    readonly themeAwareGridChrome: true;
    readonly themeAwarePivotToolPanel: true;
    readonly fullscreenCustomPivotByDefault: true;
    readonly rtlLeftSidePivotActions: true;
    readonly persianNativeSideBarLabels: true;
    readonly customPivotEnterpriseFullscreen: true;
    readonly customPivotAgGridMatrix: true;
    readonly professionalPivotDrillDownGrid: true;
    readonly customPivotShortcutUiRemoved: true;
    readonly pivotHeatmapInitializationFixed: true;
    readonly smartAutoFitColumnsAfterActions: true;
    readonly autoSizeHeadersOnLoad: true;
    readonly stableNonJumpyAutoFit: true;
    readonly persianAutoSizeMenuLabels: true;
    readonly customPivotStableEnterpriseUx: true;
    readonly stableResponsiveNonJumpyLayout: true;
    readonly conservativeAutoFitByDefault: true;
    readonly persianColumnChooserMenuLabel: true;
    readonly containerAwareResponsiveScale: true;
    readonly responsiveExplicitHeights: true;
    readonly responsiveColumnWidthScaling: true;
};
interface AGGridTablePackageInfo {
    name: string;
    version: string;
    stage: typeof AG_GRID_TABLE_STAGE;
    compatibility: typeof AG_GRID_TABLE_COMPATIBILITY;
    build: {
        format: Array<'esm' | 'cjs'>;
        declarations: boolean;
        sideEffects: string[];
    };
}
declare function getAGGridTablePackageInfo(): AGGridTablePackageInfo;

type AGGridTableSecurityQualitySeverity = 'info' | 'warning' | 'error';
interface AGGridTableSecurityQualityIssue {
    code: string;
    severity: AGGridTableSecurityQualitySeverity;
    message: string;
    suggestion?: string;
}
interface AGGridTableSecuritySourceFile {
    path: string;
    source: string;
}
interface AGGridTableSecurityQualityInput {
    files: string[];
    packageJson: {
        name?: string;
        version?: string;
        private?: boolean;
        license?: string;
        scripts?: Record<string, string>;
        dependencies?: Record<string, string>;
        devDependencies?: Record<string, string>;
        peerDependencies?: Record<string, string>;
        optionalDependencies?: Record<string, string>;
        publishConfig?: {
            access?: string;
            provenance?: boolean;
            registry?: string;
            [key: string]: unknown;
        };
        engines?: Record<string, string>;
    };
    sourceFiles?: AGGridTableSecuritySourceFile[];
    ciWorkflowSource?: string;
    publishWorkflowSource?: string;
    npmrcExampleSource?: string;
    securitySource?: string;
    dependencyPolicySource?: string;
    licenseComplianceSource?: string;
    supplyChainSecuritySource?: string;
    requiredFiles?: string[];
    requiredScripts?: string[];
}
interface AGGridTableSecurityQualityResult {
    ok: boolean;
    highestSeverity: AGGridTableSecurityQualitySeverity | null;
    issues: AGGridTableSecurityQualityIssue[];
}
declare function getHighestSecurityQualitySeverity(issues: AGGridTableSecurityQualityIssue[]): AGGridTableSecurityQualitySeverity | null;
declare function validateAGGridTableSecurityQuality(input: AGGridTableSecurityQualityInput): AGGridTableSecurityQualityResult;
declare function formatSecurityQualityIssues(issues: AGGridTableSecurityQualityIssue[]): string[];

type AGGridBenchmarkSeverity = 'info' | 'warning' | 'error';
type AGGridBenchmarkProfile = 'small' | 'medium' | 'large' | 'very-large' | 'server-side';
interface AGGridBenchmarkScenario {
    name: string;
    rowCount: number;
    columnCount: number;
    rowModelType?: AGGridServerSideRowModelType;
    visibleColumnCount?: number;
    customRendererColumnCount?: number;
    averageCellRendererCostMs?: number;
    estimatedInitialRenderMs?: number;
    deviceMemoryGb?: number;
    performanceBudget?: AGGridPerformanceBudget;
}
interface AGGridBenchmarkIssue {
    code: string;
    severity: AGGridBenchmarkSeverity;
    message: string;
    suggestion?: string;
    actual?: number;
    budget?: number;
}
interface AGGridBenchmarkResult {
    name: string;
    profile: AGGridBenchmarkProfile;
    rowModelType: AGGridServerSideRowModelType;
    rowCount: number;
    columnCount: number;
    visibleColumnCount: number;
    cellCount: number;
    visibleCellCount: number;
    estimatedInitialRenderMs: number;
    estimatedClientMemoryMb: number;
    rendererCostScore: number;
    recommendedRowModelType: AGGridServerSideRowModelType;
    highestSeverity: AGGridBenchmarkSeverity | null;
    ok: boolean;
    issues: AGGridBenchmarkIssue[];
}
interface AGGridBenchmarkSuiteResult {
    ok: boolean;
    highestSeverity: AGGridBenchmarkSeverity | null;
    results: AGGridBenchmarkResult[];
    summary: {
        totalScenarios: number;
        errorCount: number;
        warningCount: number;
        maxEstimatedInitialRenderMs: number;
        maxEstimatedClientMemoryMb: number;
        heaviestScenarioName?: string;
    };
}
declare function estimateAGGridInitialRenderMs(scenario: AGGridBenchmarkScenario): number;
declare function estimateAGGridClientMemoryMb(rowCount: number, columnCount: number): number;
declare function evaluateAGGridBenchmarkScenario(scenario: AGGridBenchmarkScenario): AGGridBenchmarkResult;
declare function runAGGridBenchmarkSuite(scenarios: AGGridBenchmarkScenario[]): AGGridBenchmarkSuiteResult;
declare function formatAGGridBenchmarkResult(result: AGGridBenchmarkResult): string[];
declare function formatAGGridBenchmarkSuite(result: AGGridBenchmarkSuiteResult): string[];
declare function createStandardAGGridBenchmarkScenarios(overrides?: Partial<AGGridBenchmarkScenario>): AGGridBenchmarkScenario[];

type AGGridReleaseCandidateSeverity = 'info' | 'warning' | 'error';
type AGGridReleaseChannel = 'stage' | 'rc' | 'stable' | 'unknown';
interface AGGridReleaseCandidateIssue {
    code: string;
    severity: AGGridReleaseCandidateSeverity;
    message: string;
    suggestion?: string;
}
interface AGGridReleaseCandidateInput {
    packageJson: {
        name?: string;
        version?: string;
        files?: string[];
        scripts?: Record<string, string>;
        publishConfig?: {
            access?: string;
            provenance?: boolean;
            [key: string]: unknown;
        };
        peerDependencies?: Record<string, string>;
    };
    sourceVersion?: string;
    sourceStage?: string;
    changelog?: string;
    releaseNotes?: string;
    migrationGuide?: string;
    acceptanceChecklist?: string;
    apiStabilityGuide?: string;
    publicApiSource?: string;
    ciWorkflow?: string;
    requiredDocs?: string[];
    requiredQualityScripts?: string[];
    expectedVersion?: string;
    expectedStage?: string;
}
interface AGGridReleaseCandidateResult {
    ok: boolean;
    channel: AGGridReleaseChannel;
    highestSeverity: AGGridReleaseCandidateSeverity | null;
    issues: AGGridReleaseCandidateIssue[];
}
declare function getReleaseCandidateVersionChannel(version: string | undefined): AGGridReleaseChannel;
declare function getHighestReleaseCandidateSeverity(issues: AGGridReleaseCandidateIssue[]): AGGridReleaseCandidateSeverity | null;
declare function validateAGGridTableReleaseCandidate(input: AGGridReleaseCandidateInput): AGGridReleaseCandidateResult;
declare function formatReleaseCandidateIssues(issues: AGGridReleaseCandidateIssue[]): string[];

type AGGridFinalReleaseSeverity = 'info' | 'warning' | 'error';
type AGGridFinalReleaseDecision = 'hold' | 'promote' | 'needs-manual-validation';
interface AGGridFinalReleaseIssue {
    code: string;
    severity: AGGridFinalReleaseSeverity;
    message: string;
    suggestion?: string;
}
interface AGGridFinalReleaseManifest {
    packageName?: string;
    rcVersion?: string;
    targetVersion?: string;
    releaseChannel?: string;
    generatedAt?: string;
    requiredQualityGates?: string[];
    requiredManualSignoffs?: string[];
    requiredArtifacts?: string[];
    rollbackPlan?: string;
}
interface AGGridFinalReleaseReadinessInput {
    packageJson: {
        name?: string;
        version?: string;
        files?: string[];
        scripts?: Record<string, string>;
        publishConfig?: {
            access?: string;
            provenance?: boolean;
            [key: string]: unknown;
        };
    };
    sourceVersion?: string;
    sourceStage?: string;
    manifest?: AGGridFinalReleaseManifest;
    releaseNotes?: string;
    migrationGuide?: string;
    finalChecklist?: string;
    maintenanceGuide?: string;
    changelog?: string;
    ciWorkflow?: string;
    publicApiSource?: string;
    requiredDocs?: string[];
    requiredScripts?: string[];
    expectedRcVersion?: string;
    targetVersion?: string;
}
interface AGGridFinalReleaseReadinessResult {
    ok: boolean;
    decision: AGGridFinalReleaseDecision;
    highestSeverity: AGGridFinalReleaseSeverity | null;
    issues: AGGridFinalReleaseIssue[];
}
declare function getHighestFinalReleaseSeverity(issues: AGGridFinalReleaseIssue[]): AGGridFinalReleaseSeverity | null;
declare function getFinalReleaseDecision(issues: AGGridFinalReleaseIssue[]): AGGridFinalReleaseDecision;
declare function validateAGGridTableFinalReleaseReadiness(input: AGGridFinalReleaseReadinessInput): AGGridFinalReleaseReadinessResult;
declare function formatFinalReleaseIssues(issues: AGGridFinalReleaseIssue[]): string[];

declare function AGGridTable<T extends Record<string, any> = Record<string, any>, TDetail extends Record<string, any> = any>({ data, columns, title, description, withStats, withSearch, withPivot, withExcelExport, withCsvExport, withRefresh, withColumnFit, withSidebar, withSelection, enableRowSelection, rowSelectionMode, withGrouping, withPagination, pageSize, pageSizeOptions, rowHeight, headerHeight, className, lang, onSelectionChange, onSelectionChanged: onSelectionChangedProp, onRowClick, onRefresh, customActions, customStats, loading, dynamicFilterColumn, showFilterCounts, error, emptyState, showGridWhenEmpty, loadingState, quickFilterDebounceMs, maxDynamicFilterOptions, dataVersion, storageKey, autoPersistColumnState, autoRestoreColumnState, onGridReady: onExternalGridReady, exportFileName, getRowId: getRowIdProp, minGridHeight, persistQuickFilter, showLayoutControls, masterDetail, withSavedViews, maxSavedViews, savedViewsStorageKey, onSavedViewsChange, onSavedViewApplied, allowSavedViewsImportExport, savedViewsImportMode, savedViewsSyncAdapter, syncSavedViewsOnMount, onSavedViewsSyncError, showDiagnostics, strictValidation, onValidationWarnings, maxRenderedRowsWarningThreshold, telemetryEnabled, telemetryAdapter, onTelemetryEvent, telemetryContext, telemetrySampleRate, tableId, performanceBudget, onPerformanceWarnings, showPerformanceWarnings, controllerRef, onControllerReady, actionBus, onActionResult, runtimeCompatibilityMode, onRuntimeWarnings, showRuntimeWarnings, autoResizeOnContainer, resizeDebounceMs, rowModelType, serverSideDatasource, serverSideFetch, serverSideOptions, estimatedRowCount, cacheBlockSize, maxBlocksInCache, blockLoadDebounceMs, showLargeDataWarnings, onLargeDataWarnings, fontFamily, fontSize, showFontControls, onFontSettingsChange, themeMode, visualDensity, designVariant, designTokens, highContrast, showDesignWarnings, onDesignWarnings, backendIntegration, preferencesAdapter, syncPreferencesOnMount, autoSavePreferences, showBackendIntegrationWarnings, onBackendIntegrationWarnings, onPreferencesSyncError, pivotComputeMode, pivotAsyncThresholdRows, pivotAsyncThresholdCells, pivotWorkerFactory, showPivotAsyncWarnings, onPivotAsyncWarnings, onPivotComputeStatusChange, pivotServerSideMode, pivotServerSideAdapter, pivotServerSideThresholdRows, pivotServerSideThresholdCells, showPivotServerSideWarnings, onPivotServerSideWarnings, }: AGGridTableProps<T, TDetail>): React.JSX.Element;
declare function useAGGridData<T>(fetchFn: () => Promise<T[]>, options?: UseAGGridDataOptions<T>): {
    data: T[];
    loading: boolean;
    error: Error | null;
    refetch: () => Promise<T[]>;
    setData: React.Dispatch<React.SetStateAction<T[]>>;
};

export { type AGGridBackendHttpClient, type AGGridBackendIntegrationContext, type AGGridBackendIntegrationIssue, type AGGridBackendIntegrationOptions, type AGGridBackendIntegrationReadinessInput, type AGGridBackendIntegrationReadinessResult, type AGGridBenchmarkIssue, type AGGridBenchmarkProfile, type AGGridBenchmarkResult, type AGGridBenchmarkScenario, type AGGridBenchmarkSeverity, type AGGridBenchmarkSuiteResult, type AGGridColumn, AGGridErrorBoundary, type AGGridFinalReleaseDecision, type AGGridFinalReleaseIssue, type AGGridFinalReleaseManifest, type AGGridFinalReleaseReadinessInput, type AGGridFinalReleaseReadinessResult, type AGGridFinalReleaseSeverity, type AGGridLargeDataReadinessInput, type AGGridLargeDataReadinessIssue, type AGGridLargeDataReadinessResult, type AGGridLargeDataSeverity, type AGGridMasterDetailConfig, type AGGridPerformanceBudget, type AGGridPerformanceWarning, type AGGridPreferencePayload, type AGGridPreferencesAdapter, type AGGridReleaseCandidateInput, type AGGridReleaseCandidateIssue, type AGGridReleaseCandidateResult, type AGGridReleaseCandidateSeverity, type AGGridReleaseChannel, type AGGridRuntimeIntegrationInput, type AGGridRuntimeIntegrationIssue, type AGGridRuntimeIntegrationResult, type AGGridRuntimeIntegrationSeverity, type AGGridSavedViewsSyncAdapter, type AGGridServerSideFetch, type AGGridServerSideOptions, type AGGridServerSideRequest, type AGGridServerSideResponse, type AGGridServerSideRowModelType, type AGGridServerSideSortModelItem, type AGGridTableAccessibilityQualityInput, type AGGridTableAccessibilityQualityIssue, type AGGridTableAccessibilityQualityResult, type AGGridTableAccessibilityQualitySeverity, type AGGridTableAction, type AGGridTableActionBus, type AGGridTableActionResult, type AGGridTableController, type AGGridTableDesignIssue, type AGGridTableDesignQualityInput, type AGGridTableDesignQualityResult, type AGGridTableDesignSeverity, type AGGridTableDesignTokens, type AGGridTableDesignVariant, type AGGridTableDocsQualityInput, type AGGridTableDocsQualityIssue, type AGGridTableDocsQualityResult, type AGGridTableDocsQualitySeverity, type AGGridTableFontFamily, type AGGridTableFontSettings, type AGGridTableFontSizePreset, type AGGridTablePackageInfo, type AGGridTablePackageQualityInput, type AGGridTablePackageQualityIssue, type AGGridTablePackageQualityResult, type AGGridTableProps, type AGGridTableQualitySeverity, type AGGridTableResolvedDesignOptions, type AGGridTableSecurityQualityInput, type AGGridTableSecurityQualityIssue, type AGGridTableSecurityQualityResult, type AGGridTableSecurityQualitySeverity, type AGGridTableSecuritySourceFile, type AGGridTableThemeMode, type AGGridTableVisualDensity, type AGGridTelemetryAdapter, type AGGridTelemetryEvent, type AGGridTelemetryEventName, type AGGridTelemetrySeverity, type AGGridValidationInput, type AGGridValidationSeverity, type AGGridValidationWarning, AG_GRID_TABLE_COMPATIBILITY, AG_GRID_TABLE_DEFAULT_DESIGN_TOKENS, AG_GRID_TABLE_DENSITY_PRESETS, AG_GRID_TABLE_STAGE, AG_GRID_TABLE_VERSION, type FetchPivotAdapterOptions, type GridStateRestoreResult, PIVOT_ANALYTICS_VERSION, PIVOT_ASYNC_VERSION, PIVOT_SERVER_SIDE_VERSION, type PivotAnalyticsOptions, type PivotAnalyticsWarning, type PivotAsyncOptions, type PivotAsyncReadinessInput, type PivotAsyncResult, type PivotAsyncStatusMeta, type PivotAsyncWarning, type PivotCellAccumulator, type PivotComputeMode, type PivotComputeStatus, type PivotComputeStrategy, type PivotResultMetrics, type PivotServerSideAdapter, type PivotServerSideMode, type PivotServerSideQuery, type PivotServerSideReadinessInput, type PivotServerSideResponse, type PivotServerSideSeverity, type PivotServerSideWarning, type SelectionAggregationMetrics, type StoredGridState, type StoredGridView, type UseAGGridDataOptions, applyOptimizedPivotSearch, clearGridState, computeOptimizedPivotResult, computePivotResultAsync, createAGGridServerSideDatasource, createAGGridTableActionBus, createAGGridTableCSSVariables, createAGGridTelemetryEmitter, createActionResult, createBackendIntegrationContext, createBackendPreferencesAdapter, createBackendSavedViewsSyncAdapter, createBackendTelemetryAdapter, createDatedExportFileName, createFetchAGGridBackendHttpClient, createFetchPivotServerSideAdapter, createGridStateStorageKey, createGridViewsStorageKey, createInlinePivotWorkerFactory, createOffsetPaginationQuery, createPivotAbortController, createPivotMatrixRows, createPivotServerSideQuery, createStandardAGGridBenchmarkScenarios, createTelemetryTableId, AGGridTable as default, estimateAGGridClientMemoryMb, estimateAGGridInitialRenderMs, estimatePivotServerSideCells, evaluateAGGridBackendIntegrationReadiness, evaluateAGGridBenchmarkScenario, evaluateAGGridLargeDataReadiness, evaluateAGGridPerformanceBudget, evaluateAGGridTableDesignReadiness, exportGridViews, exportPivotResultAsCsv, exportPivotResultAsExcelXml, exportPivotResultAsJson, finalizePivotAccumulator, findPivotDrillDownRows, formatAGGridBenchmarkResult, formatAGGridBenchmarkSuite, formatAccessibilityQualityIssues, formatBackendIntegrationIssues, formatDesignReadinessIssues, formatDocsQualityIssues, formatFinalReleaseIssues, formatLargeDataReadinessIssues, formatPackageQualityIssues, formatPivotCellValue, formatPivotServerSideWarnings, formatReleaseCandidateIssues, formatRuntimeIntegrationIssues, formatSecurityQualityIssues, formatValidationWarnings, getAGGridTablePackageInfo, getAGGridTableThemeClassName, getFinalReleaseDecision, getHighestAccessibilityQualitySeverity, getHighestBackendIntegrationSeverity, getHighestDesignSeverity, getHighestDocsQualitySeverity, getHighestFinalReleaseSeverity, getHighestLargeDataReadinessSeverity, getHighestPackageQualitySeverity, getHighestReleaseCandidateSeverity, getHighestRuntimeIntegrationSeverity, getHighestSecurityQualitySeverity, getHighestValidationSeverity, getPivotCompositeKey, getReleaseCandidateVersionChannel, getRuntimeNow, hasResizeObserverSupport, importGridViews, isBrowserRuntime, isPivotWorkerSupported, listGridViews, mergeGridViews, normalizeAGGridServerSideRequest, normalizePivotServerSideResponse, renameGridView, replaceGridViews, resolveAGGridTableDesignOptions, resolvePivotComputeStrategy, restoreGridState, runAGGridBenchmarkSuite, sanitizeExportFileName, saveGridState, shouldUseAsyncPivot, shouldUseServerSidePivot, summarizePivotMetrics, useAGGridData, validateAGGridConfig, validateAGGridRuntimeIntegration, validateAGGridTableAccessibilityQuality, validateAGGridTableDocsQuality, validateAGGridTableFinalReleaseReadiness, validateAGGridTablePackageQuality, validateAGGridTableReleaseCandidate, validateAGGridTableSecurityQuality, validatePivotAnalyticsReadiness, validatePivotAsyncReadiness, validatePivotServerSideReadiness, validatePivotServerSideResult };
