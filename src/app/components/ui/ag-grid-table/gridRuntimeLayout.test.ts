import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetGridRuntimeState } from './gridPersistence';
import { scheduleAutoFitGridColumns } from './utils';

type MockColumnOptions = {
  id: string;
  width: number;
  pinned?: 'left' | 'right' | null;
  colDef?: Record<string, unknown>;
};

function createMockColumn(options: MockColumnOptions) {
  let width = options.width;
  return {
    getColId: () => options.id,
    getActualWidth: () => width,
    getPinned: () => options.pinned ?? null,
    getColDef: () => ({ field: options.id, ...options.colDef }),
    setWidth: (nextWidth: number) => {
      width = nextWidth;
    },
  };
}

function createContainer(width: number): HTMLElement {
  return {
    clientWidth: width,
    querySelector: (selector: string) =>
      selector === '.ag-center-cols-viewport' ? { clientWidth: width } : null,
  } as unknown as HTMLElement;
}

describe('fresh grid runtime state', () => {
  it('clears every transient AG Grid UI state on a fresh mount', () => {
    const api = {
      setFilterModel: vi.fn(),
      resetColumnState: vi.fn(),
      setGridOption: vi.fn(),
      deselectAll: vi.fn(),
      clearFocusedCell: vi.fn(),
      clearCellSelection: vi.fn(),
      collapseAll: vi.fn(),
      closeToolPanel: vi.fn(),
    };

    resetGridRuntimeState(api as any);

    expect(api.setFilterModel).toHaveBeenCalledWith(null);
    expect(api.resetColumnState).toHaveBeenCalledOnce();
    expect(api.setGridOption).toHaveBeenCalledWith('quickFilterText', '');
    expect(api.setGridOption).toHaveBeenCalledWith('pivotMode', false);
    expect(api.deselectAll).toHaveBeenCalledOnce();
    expect(api.clearFocusedCell).toHaveBeenCalledOnce();
    expect(api.clearCellSelection).toHaveBeenCalledOnce();
    expect(api.collapseAll).toHaveBeenCalledOnce();
    expect(api.closeToolPanel).toHaveBeenCalledOnce();
  });
});

describe('smart column sizing', () => {
  let frames: FrameRequestCallback[];

  beforeEach(() => {
    frames = [];
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      frames.push(callback);
      return frames.length;
    });
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const flushFrame = () => {
    const callback = frames.shift();
    expect(callback).toBeDefined();
    callback?.(0);
  };

  it('auto-sizes readable columns with headers and leaves fixed utility columns unchanged', () => {
    const selection = createMockColumn({
      id: '__ag_row_selection__',
      width: 48,
      pinned: 'left',
      colDef: { width: 48, resizable: false, suppressSizeToFit: true, checkboxSelection: true },
    });
    const actions = createMockColumn({
      id: 'actions',
      width: 118,
      colDef: { width: 118, suppressSizeToFit: true, headerName: 'Actions' },
    });
    const name = createMockColumn({ id: 'name', width: 120, colDef: { flex: 1 } });
    const description = createMockColumn({ id: 'description', width: 140, colDef: { flex: 1 } });
    const columns = [selection, actions, name, description];

    const api = {
      getAllDisplayedColumns: () => columns,
      getDisplayedCenterColumns: () => [actions, name, description],
      autoSizeColumns: vi.fn((ids: string[], skipHeader: boolean) => {
        expect(skipHeader).toBe(false);
        if (ids.includes('name')) name.setWidth(240);
        if (ids.includes('description')) description.setWidth(300);
      }),
      setColumnWidths: vi.fn(),
    };

    scheduleAutoFitGridColumns(api as any, {
      container: createContainer(620),
      reason: 'initial',
      force: true,
      measureContent: true,
      stretchToFill: true,
    });
    flushFrame();

    expect(api.autoSizeColumns).toHaveBeenCalledWith(['name', 'description'], false);
    expect(selection.getActualWidth()).toBe(48);
    expect(actions.getActualWidth()).toBe(118);
    expect(api.setColumnWidths).not.toHaveBeenCalled();
  });

  it('enforces a readable header width even when AG Grid cannot measure an off-screen header', () => {
    const longHeader = createMockColumn({
      id: 'request_status',
      width: 110,
      colDef: {
        width: 110,
        maxWidth: 420,
        headerName: 'وضعیت درخواست کارکنان',
      },
    });
    const api = {
      getAllDisplayedColumns: () => [longHeader],
      getDisplayedCenterColumns: () => [longHeader],
      autoSizeColumns: vi.fn(),
      setColumnWidths: vi.fn((updates: Array<{ key: string; newWidth: number }>) => {
        updates.forEach((update) => longHeader.setWidth(update.newWidth));
      }),
    };

    scheduleAutoFitGridColumns(api as any, {
      container: createContainer(500),
      reason: 'initial',
      force: true,
      measureContent: true,
      stretchToFill: false,
    });
    flushFrame();

    expect(api.autoSizeColumns).toHaveBeenCalledWith(['request_status'], false);
    expect(longHeader.getActualWidth()).toBeGreaterThan(110);
    expect(longHeader.getActualWidth()).toBeLessThanOrEqual(420);
  });

  it('reports an incomplete initial fit for a hidden container and succeeds when it becomes visible', () => {
    const name = createMockColumn({ id: 'name', width: 120, colDef: { headerName: 'Name' } });
    const api = {
      getAllDisplayedColumns: () => [name],
      getDisplayedCenterColumns: () => [name],
      autoSizeColumns: vi.fn(),
      setColumnWidths: vi.fn(),
    };
    const hiddenComplete = vi.fn();
    const visibleComplete = vi.fn();

    scheduleAutoFitGridColumns(api as any, {
      container: createContainer(0),
      reason: 'initial',
      force: true,
      measureContent: true,
      onComplete: hiddenComplete,
    });
    flushFrame();
    expect(hiddenComplete).toHaveBeenCalledWith(false);

    scheduleAutoFitGridColumns(api as any, {
      container: createContainer(320),
      reason: 'initial',
      force: true,
      measureContent: true,
      onComplete: visibleComplete,
    });
    flushFrame();
    expect(visibleComplete).toHaveBeenCalledWith(true);
  });

  it('fills only remaining empty width and never expands id or utility columns', () => {
    const id = createMockColumn({ id: 'id', width: 90, colDef: { flex: 1 } });
    const name = createMockColumn({ id: 'name', width: 150, colDef: { flex: 1 } });
    const description = createMockColumn({ id: 'description', width: 150, colDef: { flex: 1 } });
    const actions = createMockColumn({
      id: 'actions',
      width: 100,
      colDef: { width: 100, suppressSizeToFit: true, headerName: 'Actions' },
    });
    const columns = [id, name, description, actions];

    const api = {
      getAllDisplayedColumns: () => columns,
      getDisplayedCenterColumns: () => columns,
      setColumnWidths: vi.fn((updates: Array<{ key: string; newWidth: number }>) => {
        for (const update of updates) {
          columns.find((column) => column.getColId() === update.key)?.setWidth(update.newWidth);
        }
      }),
    };

    scheduleAutoFitGridColumns(api as any, {
      container: createContainer(600),
      reason: 'visibility',
      force: true,
      stretchToFill: true,
    });
    flushFrame();

    expect(id.getActualWidth()).toBe(90);
    expect(actions.getActualWidth()).toBe(100);
    expect(name.getActualWidth()).toBe(205);
    expect(description.getActualWidth()).toBe(205);
  });

  it('keeps horizontal scrolling when readable widths exceed the viewport', () => {
    const first = createMockColumn({ id: 'first', width: 420, colDef: { flex: 1 } });
    const second = createMockColumn({ id: 'second', width: 380, colDef: { flex: 1 } });
    const columns = [first, second];
    const api = {
      getAllDisplayedColumns: () => columns,
      getDisplayedCenterColumns: () => columns,
      setColumnWidths: vi.fn(),
    };

    scheduleAutoFitGridColumns(api as any, {
      container: createContainer(600),
      reason: 'visibility',
      force: true,
      stretchToFill: true,
    });
    flushFrame();

    expect(api.setColumnWidths).not.toHaveBeenCalled();
    expect(first.getActualWidth() + second.getActualWidth()).toBe(800);
  });

  it('does not overwrite a manually resized column during later structural reconciliation', () => {
    const manual = createMockColumn({ id: 'manual', width: 180, colDef: { flex: 1 } });
    const normal = createMockColumn({ id: 'normal', width: 180, colDef: { flex: 1 } });
    const columns = [manual, normal];
    const api = {
      getAllDisplayedColumns: () => columns,
      getDisplayedCenterColumns: () => columns,
      setColumnWidths: vi.fn((updates: Array<{ key: string; newWidth: number }>) => {
        for (const update of updates) {
          columns.find((column) => column.getColId() === update.key)?.setWidth(update.newWidth);
        }
      }),
    };

    scheduleAutoFitGridColumns(api as any, {
      container: createContainer(600),
      reason: 'visibility',
      force: true,
      stretchToFill: true,
      protectedColumnIds: new Set(['manual']),
    });
    flushFrame();

    expect(manual.getActualWidth()).toBe(180);
    expect(normal.getActualWidth()).toBe(420);
  });

  it('does not let a normal layout event cancel pending initial content measurement', () => {
    const name = createMockColumn({ id: 'name', width: 120, colDef: { flex: 1 } });
    const api = {
      getAllDisplayedColumns: () => [name],
      getDisplayedCenterColumns: () => [name],
      autoSizeColumns: vi.fn(),
      setColumnWidths: vi.fn(),
    };
    const onComplete = vi.fn();

    scheduleAutoFitGridColumns(api as any, {
      container: createContainer(300),
      reason: 'initial',
      force: true,
      measureContent: true,
      onComplete,
    });
    scheduleAutoFitGridColumns(api as any, {
      container: createContainer(300),
      reason: 'layout',
      stretchToFill: true,
    });

    expect(frames).toHaveLength(1);
    flushFrame();
    expect(api.autoSizeColumns).toHaveBeenCalledWith(['name'], false);
    expect(onComplete).toHaveBeenCalledWith(true);
  });
});
