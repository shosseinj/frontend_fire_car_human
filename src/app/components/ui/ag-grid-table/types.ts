// src/components/ui/ag-grid-table/types.ts
import type { ReactNode, CSSProperties, MutableRefObject } from 'react';
import type { ColDef, GridOptions, GridReadyEvent, ICellRendererParams, ValueFormatterParams } from 'ag-grid-community';
import type { StoredGridView } from './gridViews';
import type { AGGridValidationWarning } from './gridValidation';
import type { AGGridPerformanceBudget, AGGridPerformanceWarning, AGGridTelemetryAdapter, AGGridTelemetryEvent } from './gridTelemetry';
import type { AGGridTableActionBus, AGGridTableActionResult, AGGridTableController } from './gridActions';
import type { AGGridRuntimeIntegrationIssue } from './agGridRuntime';
import type { AGGridLargeDataReadinessIssue, AGGridServerSideFetch, AGGridServerSideOptions, AGGridServerSideRowModelType } from './serverSideData';
import type { IServerSideDatasource } from 'ag-grid-community';
import type { AGGridTableDesignIssue, AGGridTableDesignTokens, AGGridTableDesignVariant, AGGridTableThemeMode, AGGridTableVisualDensity } from './designSystem';
import type { AGGridBackendIntegrationIssue, AGGridBackendIntegrationOptions, AGGridPreferencesAdapter } from './backendIntegration';
import type { PivotCellAccumulator, PivotResultMetrics } from './pivotAnalytics';
import type { PivotAsyncOptions, PivotAsyncWarning, PivotComputeMode, PivotComputeStatus } from './pivotAsync';
import type { PivotServerSideAdapter, PivotServerSideMode, PivotServerSideWarning } from './pivotServerSide';


export type AGGridTableFontFamily =
  | 'vazirLightUi'
  | 'vazir'
  | 'vazirmatn'
  | 'tahoma'
  | 'system'
  | 'iransans'
  | 'estedad'
  | 'shabnam'
  | 'samim';

export type AGGridTableFontSizePreset = 'small' | 'standard' | 'large' | 'extraLarge';

export interface AGGridTableFontSettings {
  /** Selected font family preset. Defaults to vazirLightUi for Persian-first UI. */
  fontFamily: AGGridTableFontFamily | string;
  /** Selected font size preset or explicit pixel size. Defaults to standard. */
  fontSize: AGGridTableFontSizePreset | number | string;
}

export interface AGGridColumn<T = any> {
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
  fieldType?: 'text' | 'number' | 'boolean' | 'date' | 'jalaliDate' | 'enum' | 'identifier';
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
  defaultAggFunc?: string;
  allowedAggFuncs?: string[];
  checkboxSelection?: boolean;
  headerCheckboxSelection?: boolean;
  filterParams?: any;
  isDateField?: boolean;
}

export interface AGGridSavedViewsSyncAdapter {
  /** Fetch saved views from a backend/user-preference service. */
  list: () => Promise<StoredGridView[]>;
  /** Persist a saved view to a backend/user-preference service. */
  upsert?: (view: StoredGridView) => Promise<StoredGridView | void>;
  /** Delete a saved view from a backend/user-preference service. */
  delete?: (viewId: string, view?: StoredGridView) => Promise<void>;
}


export interface AGGridMasterDetailConfig<TMaster = any, TDetail = any> {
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

export interface AGGridTableProps<T = any, TDetail = any> {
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
  /** Preserve the page position while a column filter popup opens. */
  preventFilterOpenScrollJump?: boolean;
  /** Optional DOM container used by AG Grid for menus and filter popups. */
  popupParent?: HTMLElement | null;
  /** Optional class applied to AG Grid popup roots after they are attached. */
  popupClassName?: string;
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
  /** Changing this key purges the server-side cache without remounting or changing the table design. */
  serverSideRefreshKey?: string | number;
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


export interface PivotConfig {
  rowFields: string[];
  colFields: string[];
  valueField: string;
  aggFn: 'sum' | 'count' | 'avg' | 'min' | 'max' | 'variance' | 'stdDev' | 'median' | 'distinct';
}

export interface PivotResult {
  colValues: string[];
  rawColValues: string[];
  rows: Array<{ row: string; cells: number[]; total: number; rawKey: string; rawParts?: string[] }>;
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

export interface SelectionAggregationMetrics {
  totalCells: number;
  numericCount: number;
  sum: number | null;
  avg: number | null;
  min: number | null;
  max: number | null;
}

export interface UseAGGridDataOptions<T = unknown> {
  /** Start fetching immediately. Set false for manual/refetch-only mode. */
  enabled?: boolean;
  /** Initial rows before the first request resolves. */
  initialData?: T[];
  /** Keep old rows visible while a refresh is running. */
  keepPreviousData?: boolean;
  /** Optional side-effect callback for reporting fetch failures. */
  onError?: (error: Error) => void;
}

export interface JalaliFilterState {
  type: 'equals' | 'before' | 'after' | 'inRange';
  dateFrom: string;
  dateTo: string;
}