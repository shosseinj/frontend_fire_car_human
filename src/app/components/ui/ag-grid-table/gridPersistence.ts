import type { GridApi } from 'ag-grid-community';

export interface StoredGridState {
  version: 4;
  savedAt: string;
  columnState: unknown[];
  filterModel: Record<string, unknown>;
  /** Pivot mode is separate from Column State and must be restored explicitly. */
  pivotMode?: boolean;
  quickFilter?: string;
}

export interface GridStateRestoreResult {
  restored: boolean;
  clearedCorruptState: boolean;
  message?: string;
}

const hasRequiredShape = (value: unknown): value is StoredGridState => {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<StoredGridState> & { columnState?: unknown };
  return Array.isArray(candidate.columnState);
};

export const createGridStateStorageKey = (storageKey?: string, title?: string) =>
  `ag-grid-state-${storageKey || title || 'default'}`;

export function createGridStateSnapshot(
  api: GridApi | null | undefined,
  quickFilter?: string,
): StoredGridState | null {
  if (!api) return null;

  return {
    version: 4,
    savedAt: new Date().toISOString(),
    columnState: api.getColumnState(),
    filterModel: api.getFilterModel?.() ?? {},
    pivotMode:
      typeof (api as any).isPivotMode === 'function'
        ? Boolean((api as any).isPivotMode())
        : Boolean((api as any).getGridOption?.('pivotMode')),
    quickFilter: quickFilter || undefined,
  };
}

function inferPivotModeFromColumnState(columnState: unknown[]): boolean {
  return columnState.some((entry) => {
    if (!entry || typeof entry !== 'object') return false;
    const state = entry as Record<string, unknown>;
    return state.pivot === true || (typeof state.pivotIndex === 'number' && state.pivotIndex >= 0);
  });
}

export function normalizeStoredGridState(value: unknown): StoredGridState {
  // Backward compatibility with the previous implementation that stored only column state array.
  if (Array.isArray(value)) {
    return {
      version: 4,
      savedAt: new Date().toISOString(),
      columnState: value,
      filterModel: {},
      pivotMode: inferPivotModeFromColumnState(value),
    };
  }

  if (!hasRequiredShape(value)) {
    throw new Error('Invalid grid state shape');
  }

  const parsed = value as Partial<StoredGridState>;
  return {
    version: 4,
    savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : new Date().toISOString(),
    columnState: parsed.columnState ?? [],
    filterModel: parsed.filterModel && typeof parsed.filterModel === 'object' ? parsed.filterModel : {},
    pivotMode:
      typeof parsed.pivotMode === 'boolean'
        ? parsed.pivotMode
        : inferPivotModeFromColumnState(parsed.columnState ?? []),
    quickFilter: typeof parsed.quickFilter === 'string' ? parsed.quickFilter : undefined,
  };
}

export function readStoredGridState(storage: Storage | null | undefined, key: string): StoredGridState | null {
  if (!storage) return null;
  const saved = storage.getItem(key);
  if (!saved) return null;
  return normalizeStoredGridState(JSON.parse(saved) as unknown);
}

export function applyGridStateSnapshot(
  api: GridApi | null | undefined,
  state: StoredGridState | unknown,
  options: {
    restoreQuickFilter?: (value: string) => void;
    restorePivotMode?: (value: boolean) => void;
    /** Prevent persisted/named-view pivot state from enabling pivot on grids where it is disabled. */
    allowPivotMode?: boolean;
  } = {},
): GridStateRestoreResult {
  if (!api) return { restored: false, clearedCorruptState: false, message: 'Grid API is unavailable' };

  try {
    const normalizedState = normalizeStoredGridState(state);
    const pivotAllowed = options.allowPivotMode !== false;
    const effectivePivotMode = pivotAllowed && Boolean(normalizedState.pivotMode);
    (api as any).setGridOption?.('pivotMode', effectivePivotMode);
    options.restorePivotMode?.(effectivePivotMode);

    const columnState = pivotAllowed
      ? normalizedState.columnState
      : normalizedState.columnState.map((entry) => {
          if (!entry || typeof entry !== 'object') return entry;
          return {
            ...(entry as Record<string, unknown>),
            pivot: false,
            pivotIndex: null,
          };
        });

    api.applyColumnState({ state: columnState as any, applyOrder: true });
    if (!pivotAllowed) {
      try { (api as any).setPivotColumns?.([]); } catch {}
      try { (api as any).setGridOption?.('pivotMode', false); } catch {}
    }
    api.setFilterModel(normalizedState.filterModel ?? {});
    if (typeof normalizedState.quickFilter === 'string' && options.restoreQuickFilter) {
      options.restoreQuickFilter(normalizedState.quickFilter);
    }
    return { restored: true, clearedCorruptState: false };
  } catch (error) {
    return {
      restored: false,
      clearedCorruptState: true,
      message: error instanceof Error ? error.message : 'Invalid saved state',
    };
  }
}

export function saveGridState(
  api: GridApi | null | undefined,
  storage: Storage | null | undefined,
  key: string,
  quickFilter?: string,
): boolean {
  if (!storage) return false;
  const state = createGridStateSnapshot(api, quickFilter);
  if (!state) return false;
  storage.setItem(key, JSON.stringify(state));
  return true;
}

export function restoreGridState(
  api: GridApi | null | undefined,
  storage: Storage | null | undefined,
  key: string,
  options: {
    restoreQuickFilter?: (value: string) => void;
    restorePivotMode?: (value: boolean) => void;
    allowPivotMode?: boolean;
  } = {},
): GridStateRestoreResult {
  if (!api || !storage) return { restored: false, clearedCorruptState: false, message: 'Grid API or storage is unavailable' };

  try {
    const state = readStoredGridState(storage, key);
    if (!state) return { restored: false, clearedCorruptState: false, message: 'No saved state' };
    return applyGridStateSnapshot(api, state, options);
  } catch (error) {
    storage.removeItem(key);
    return {
      restored: false,
      clearedCorruptState: true,
      message: error instanceof Error ? error.message : 'Invalid saved state',
    };
  }
}

export function clearGridState(storage: Storage | null | undefined, key: string): boolean {
  if (!storage) return false;
  storage.removeItem(key);
  return true;
}

export function resetGridRuntimeState(api: GridApi | null | undefined): void {
  if (!api) return;
  const gridApi = api as any;

  try { gridApi.setFilterModel?.(null); } catch {}
  try { gridApi.resetColumnState?.(); } catch {}
  try { gridApi.setGridOption?.('quickFilterText', ''); } catch {}
  try { gridApi.deselectAll?.(); } catch {}
  try { gridApi.clearFocusedCell?.(); } catch {}
  try {
    if (typeof gridApi.clearCellSelection === 'function') gridApi.clearCellSelection();
    else gridApi.clearRangeSelection?.();
  } catch {}
  try { gridApi.collapseAll?.(); } catch {}
  try { gridApi.setGridOption?.('pivotMode', false); } catch {}
  try { gridApi.closeToolPanel?.(); } catch {}
}
