// src/components/ui/ag-grid-table/gridActions.ts
import type { GridApi } from 'ag-grid-community';
import type { StoredGridState } from './gridPersistence';

export type AGGridTableAction =
  | { type: 'refresh' }
  | { type: 'fitColumns' }
  | { type: 'refreshCells'; force?: boolean }
  | { type: 'deselectAll' }
  | { type: 'exportCsv' }
  | { type: 'exportExcel' }
  | { type: 'saveLayout'; silent?: boolean }
  | { type: 'restoreLayout' }
  | { type: 'resetLayout' }
  | { type: 'setQuickFilter'; value: string }
  | { type: 'clearQuickFilter' }
  | { type: 'setFilterModel'; model: Record<string, unknown> }
  | { type: 'clearFilters' }
  | { type: 'saveView'; name?: string }
  | { type: 'applyView'; viewId?: string }
  | { type: 'deleteView'; viewId?: string }
  | { type: 'syncSavedViews' }
  | { type: 'applySnapshot'; state: StoredGridState | unknown };

export interface AGGridTableActionResult {
  action: AGGridTableAction;
  ok: boolean;
  message?: string;
  timestamp: string;
}

export interface AGGridTableController<T = unknown> {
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

export interface AGGridTableActionBus<T = unknown> {
  dispatch: (action: AGGridTableAction) => Promise<AGGridTableActionResult>;
  subscribe: (handler: AGGridTableActionHandler<T>) => () => void;
  onResult: (listener: AGGridTableActionListener) => () => void;
  getHistory: () => AGGridTableActionResult[];
  clearHistory: () => void;
}

function nowIso() {
  return new Date().toISOString();
}

export function createActionResult(
  action: AGGridTableAction,
  ok: boolean,
  message?: string,
): AGGridTableActionResult {
  return { action, ok, message, timestamp: nowIso() };
}

export function createAGGridTableActionBus<T = unknown>(options: { maxHistory?: number } = {}): AGGridTableActionBus<T> {
  const maxHistory = Math.max(0, options.maxHistory ?? 50);
  const handlers = new Set<AGGridTableActionHandler<T>>();
  const listeners = new Set<AGGridTableActionListener>();
  const history: AGGridTableActionResult[] = [];

  const publishResult = (result: AGGridTableActionResult) => {
    if (maxHistory > 0) {
      history.unshift(result);
      history.splice(maxHistory);
    }
    listeners.forEach((listener) => listener(result));
    return result;
  };

  return {
    async dispatch(action) {
      if (handlers.size === 0) {
        return publishResult(createActionResult(action, false, 'No AGGridTable instance is subscribed to the action bus.'));
      }

      let finalResult: AGGridTableActionResult | null = null;
      for (const handler of Array.from(handlers)) {
        try {
          const result = await handler(action);
          if (result && typeof result === 'object' && 'ok' in result) {
            finalResult = result as AGGridTableActionResult;
          } else {
            finalResult = createActionResult(action, true);
          }
        } catch (error) {
          finalResult = createActionResult(
            action,
            false,
            error instanceof Error ? error.message : 'Action failed.',
          );
        }
      }

      return publishResult(finalResult ?? createActionResult(action, true));
    },
    subscribe(handler) {
      handlers.add(handler);
      return () => { handlers.delete(handler); };
    },
    onResult(listener) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    getHistory() {
      return [...history];
    },
    clearHistory() {
      history.splice(0);
    },
  };
}
