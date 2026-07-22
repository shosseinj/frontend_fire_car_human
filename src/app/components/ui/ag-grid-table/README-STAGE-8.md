# Stage 8 — Enterprise Integration & External Control

This stage adds an integration layer so `AGGridTable` can be controlled safely from a parent component, dashboard shell, command palette, or layout builder without directly mutating internal React state.

## New files

- `gridActions.ts`
- `AGGridTable.integration.example.tsx`

## New public APIs

### `controllerRef`

Pass a React ref to receive an imperative controller:

```tsx
const controllerRef = useRef<AGGridTableController<OrderRow> | null>(null);

<AGGridTable
  tableId="orders"
  controllerRef={controllerRef}
  data={rows}
  columns={columns}
/>

controllerRef.current?.setQuickFilter('paid');
controllerRef.current?.exportCsv();
```

### `onControllerReady`

Use this when a parent shell wants to register the table instance in a central registry:

```tsx
<AGGridTable
  tableId="orders"
  onControllerReady={(controller) => dashboardRegistry.register(controller.tableId, controller)}
  data={rows}
  columns={columns}
/>
```

### `actionBus`

The action bus is useful when the command source lives outside the table tree: keyboard shortcuts, dashboard toolbar, command palette, widgets, URL actions, or server-driven UI.

```tsx
const actionBus = useMemo(() => createAGGridTableActionBus<OrderRow>(), []);

<AGGridTable actionBus={actionBus} data={rows} columns={columns} />

await actionBus.dispatch({ type: 'fitColumns' });
await actionBus.dispatch({ type: 'saveView', name: 'Finance review' });
await actionBus.dispatch({ type: 'setFilterModel', model: { status: { type: 'equals', filter: 'paid' } } });
```

## Supported actions

- `refresh`
- `fitColumns`
- `refreshCells`
- `deselectAll`
- `exportCsv`
- `exportExcel`
- `saveLayout`
- `restoreLayout`
- `resetLayout`
- `setQuickFilter`
- `clearQuickFilter`
- `setFilterModel`
- `clearFilters`
- `saveView`
- `applyView`
- `deleteView`
- `syncSavedViews`
- `applySnapshot`

## Telemetry integration

External commands now emit telemetry events:

- `grid.action.dispatched`
- `grid.action.succeeded`
- `grid.action.failed`

This makes it possible to audit dashboard-level interactions and debug failed commands in production.

## Recommended enterprise pattern

For large dashboards, use a table registry:

1. Each table receives a stable `tableId`.
2. The shell stores `AGGridTableController` objects by `tableId`.
3. Global toolbar buttons call controller methods or dispatch action-bus commands.
4. Saved views remain scoped by `storageKey`/`savedViewsStorageKey`.
5. Telemetry events include `tableId`, row/column count, `dataVersion`, and custom context.

## Migration impact

This stage is backward-compatible. Existing usages do not need to change. The new integration props are optional.
