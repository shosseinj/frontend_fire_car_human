// src/components/ui/ag-grid-table/gridTelemetry.ts

export type AGGridTelemetrySeverity = 'debug' | 'info' | 'warning' | 'error';

export type AGGridTelemetryEventName =
  | 'grid.ready'
  | 'grid.render.performance_warning'
  | 'grid.validation.warning'
  | 'grid.selection.changed'
  | 'grid.row.clicked'
  | 'grid.refresh.started'
  | 'grid.refresh.succeeded'
  | 'grid.refresh.failed'
  | 'grid.export.csv'
  | 'grid.export.excel'
  | 'grid.layout.saved'
  | 'grid.layout.restored'
  | 'grid.layout.reset'
  | 'grid.saved_view.saved'
  | 'grid.saved_view.applied'
  | 'grid.saved_view.deleted'
  | 'grid.saved_view.imported'
  | 'grid.saved_view.exported'
  | 'grid.saved_view.sync_succeeded'
  | 'grid.saved_view.sync_failed'
  | 'grid.dynamic_filter.changed'
  | 'grid.quick_filter.changed'
  | 'grid.action.dispatched'
  | 'grid.action.succeeded'
  | 'grid.action.failed'
  | 'grid.error'
  | 'grid.backend.warning'
  | 'grid.backend.preferences_loaded'
  | 'grid.backend.preferences_saved'
  | 'grid.backend.preferences_failed'
  | 'grid.backend.telemetry_flush_failed';

export interface AGGridTelemetryEvent {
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

export interface AGGridTelemetryAdapter {
  emit: (event: AGGridTelemetryEvent) => void | Promise<void>;
  flush?: () => void | Promise<void>;
}

export interface AGGridTelemetryOptions {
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

export interface AGGridPerformanceBudget {
  /** Warn if row count is higher than this value. */
  maxRows?: number;
  /** Warn if visible/configured column count is higher than this value. */
  maxColumns?: number;
  /** Warn if rows × columns is higher than this value. */
  maxCells?: number;
  /** Warn if measured initial grid readiness takes longer than this value. */
  maxInitialRenderMs?: number;
}

export interface AGGridPerformanceWarning {
  code:
    | 'ROW_BUDGET_EXCEEDED'
    | 'COLUMN_BUDGET_EXCEEDED'
    | 'CELL_BUDGET_EXCEEDED'
    | 'INITIAL_RENDER_BUDGET_EXCEEDED';
  severity: 'warning';
  message: string;
  actual: number;
  budget: number;
  suggestion: string;
}

export interface AGGridPerformanceSnapshot {
  rowCount: number;
  columnCount: number;
  cellCount: number;
  initialRenderMs?: number;
}

export const DEFAULT_AG_GRID_PERFORMANCE_BUDGET: Required<AGGridPerformanceBudget> = {
  maxRows: 5000,
  maxColumns: 40,
  maxCells: 200000,
  maxInitialRenderMs: 1500,
};

function clampSampleRate(value: number | undefined): number {
  if (value === undefined || Number.isNaN(value)) return 1;
  return Math.min(1, Math.max(0, value));
}

function shouldEmit(sampleRate: number): boolean {
  if (sampleRate >= 1) return true;
  if (sampleRate <= 0) return false;
  return Math.random() <= sampleRate;
}

export function createAGGridTelemetryEmitter(options: AGGridTelemetryOptions) {
  const sampleRate = clampSampleRate(options.sampleRate);

  return (
    name: AGGridTelemetryEventName,
    payload: Record<string, unknown> = {},
    meta: { severity?: AGGridTelemetrySeverity; durationMs?: number } = {},
  ): AGGridTelemetryEvent | null => {
    if (options.enabled === false || !shouldEmit(sampleRate)) return null;

    const event: AGGridTelemetryEvent = {
      name,
      timestamp: new Date().toISOString(),
      source: 'AGGridTable',
      tableId: options.tableId,
      rowCount: options.rowCount,
      columnCount: options.columnCount,
      cellCount: options.rowCount * options.columnCount,
      dataVersion: options.dataVersion,
      severity: meta.severity ?? (name.endsWith('.failed') || name === 'grid.error' ? 'error' : 'info'),
      durationMs: meta.durationMs,
      payload,
      context: options.context,
    };

    try {
      options.onEvent?.(event);
      const result = options.adapter?.emit(event);
      if (result && typeof (result as Promise<void>).catch === 'function') {
        void (result as Promise<void>).catch((error) => {
          if (!options.silentErrors) {
            // eslint-disable-next-line no-console
            console.warn('[AGGridTable telemetry] adapter emit failed', error);
          }
        });
      }
    } catch (error) {
      if (!options.silentErrors) {
        // eslint-disable-next-line no-console
        console.warn('[AGGridTable telemetry] emit failed', error);
      }
    }

    return event;
  };
}

export function evaluateAGGridPerformanceBudget(
  snapshot: AGGridPerformanceSnapshot,
  budget: AGGridPerformanceBudget = {},
): AGGridPerformanceWarning[] {
  const effectiveBudget = { ...DEFAULT_AG_GRID_PERFORMANCE_BUDGET, ...budget };
  const warnings: AGGridPerformanceWarning[] = [];

  if (snapshot.rowCount > effectiveBudget.maxRows) {
    warnings.push({
      code: 'ROW_BUDGET_EXCEEDED',
      severity: 'warning',
      message: `Row count ${snapshot.rowCount.toLocaleString('en-US')} exceeds budget ${effectiveBudget.maxRows.toLocaleString('en-US')}.`,
      actual: snapshot.rowCount,
      budget: effectiveBudget.maxRows,
      suggestion: 'Use server-side row model, pagination from backend, virtualization-friendly renderers, or a stricter default filter.',
    });
  }

  if (snapshot.columnCount > effectiveBudget.maxColumns) {
    warnings.push({
      code: 'COLUMN_BUDGET_EXCEEDED',
      severity: 'warning',
      message: `Column count ${snapshot.columnCount.toLocaleString('en-US')} exceeds budget ${effectiveBudget.maxColumns.toLocaleString('en-US')}.`,
      actual: snapshot.columnCount,
      budget: effectiveBudget.maxColumns,
      suggestion: 'Hide low-value columns by default, use saved views, or split the table into focused tabs.',
    });
  }

  if (snapshot.cellCount > effectiveBudget.maxCells) {
    warnings.push({
      code: 'CELL_BUDGET_EXCEEDED',
      severity: 'warning',
      message: `Rendered cell budget ${snapshot.cellCount.toLocaleString('en-US')} exceeds ${effectiveBudget.maxCells.toLocaleString('en-US')}.`,
      actual: snapshot.cellCount,
      budget: effectiveBudget.maxCells,
      suggestion: 'Avoid heavy cell renderers and prefer backend filtering/sorting for large datasets.',
    });
  }

  if (
    typeof snapshot.initialRenderMs === 'number'
    && snapshot.initialRenderMs > effectiveBudget.maxInitialRenderMs
  ) {
    warnings.push({
      code: 'INITIAL_RENDER_BUDGET_EXCEEDED',
      severity: 'warning',
      message: `Initial grid readiness ${Math.round(snapshot.initialRenderMs).toLocaleString('en-US')}ms exceeds ${effectiveBudget.maxInitialRenderMs.toLocaleString('en-US')}ms.`,
      actual: Math.round(snapshot.initialRenderMs),
      budget: effectiveBudget.maxInitialRenderMs,
      suggestion: 'Profile custom renderers, reduce default visible columns, and lazy-load enterprise features where possible.',
    });
  }

  return warnings;
}

export function createTelemetryTableId(storageKey?: string, title?: string): string {
  const value = storageKey || title || 'ag-grid-table';
  return String(value)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_\-:.]+/gi, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-|-$/g, '') || 'ag-grid-table';
}
