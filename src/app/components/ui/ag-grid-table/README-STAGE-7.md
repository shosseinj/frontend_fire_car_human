# Stage 7 — Observability & Runtime Quality

This stage turns `AGGridTable` into an observable enterprise component. The table can now report runtime events, performance-budget warnings, render failures, saved-view actions, exports, refreshes, and validation warnings to the host app or a backend telemetry endpoint.

## New files

- `gridTelemetry.ts`
  - Defines telemetry event contracts.
  - Provides `createAGGridTelemetryEmitter`.
  - Provides `evaluateAGGridPerformanceBudget`.
  - Provides `createTelemetryTableId`.
- `telemetryAdapter.example.ts`
  - Example batched HTTP telemetry adapter.
- `AGGridTable.observability.example.tsx`
  - Example production usage with telemetry and performance budgets.

## New props

```ts
telemetryEnabled?: boolean;
telemetryAdapter?: AGGridTelemetryAdapter;
onTelemetryEvent?: (event: AGGridTelemetryEvent) => void;
telemetryContext?: Record<string, unknown>;
telemetrySampleRate?: number;
tableId?: string;
performanceBudget?: AGGridPerformanceBudget;
onPerformanceWarnings?: (warnings: AGGridPerformanceWarning[]) => void;
showPerformanceWarnings?: boolean;
```

## Telemetry events

The component can emit events such as:

- `grid.ready`
- `grid.render.performance_warning`
- `grid.validation.warning`
- `grid.selection.changed`
- `grid.row.clicked`
- `grid.refresh.started`
- `grid.refresh.succeeded`
- `grid.refresh.failed`
- `grid.export.csv`
- `grid.export.excel`
- `grid.layout.saved`
- `grid.layout.restored`
- `grid.layout.reset`
- `grid.saved_view.saved`
- `grid.saved_view.applied`
- `grid.saved_view.deleted`
- `grid.saved_view.imported`
- `grid.saved_view.exported`
- `grid.saved_view.sync_succeeded`
- `grid.saved_view.sync_failed`
- `grid.dynamic_filter.changed`
- `grid.quick_filter.changed`
- `grid.error`

## Performance budget

Default budget:

```ts
{
  maxRows: 5000,
  maxColumns: 40,
  maxCells: 200000,
  maxInitialRenderMs: 1500,
}
```

A warning is generated when the grid exceeds a budget. Warnings are available through:

- `onPerformanceWarnings`
- `showPerformanceWarnings`
- telemetry event `grid.render.performance_warning`

## Example

```tsx
<AGGridTable
  tableId="orders-grid"
  storageKey="orders-grid-v1"
  data={rows}
  columns={columns}
  getRowId={(row) => row.id}
  telemetryEnabled
  telemetryAdapter={telemetryAdapter}
  telemetryContext={{ module: 'sales', environment: process.env.NODE_ENV }}
  performanceBudget={{ maxRows: 10000, maxCells: 300000 }}
  showPerformanceWarnings
/>
```

## Backend shape suggestion

The example HTTP adapter sends this payload:

```json
{
  "events": [
    {
      "name": "grid.ready",
      "timestamp": "2026-06-16T00:00:00.000Z",
      "source": "AGGridTable",
      "tableId": "orders-grid",
      "rowCount": 1200,
      "columnCount": 12,
      "cellCount": 14400,
      "severity": "info",
      "durationMs": 420,
      "payload": {},
      "context": { "module": "sales" }
    }
  ]
}
```

## Production guidance

- Use a stable `tableId` and `storageKey` for every important grid.
- Attach `module`, `route`, `environment`, and `userRole` in `telemetryContext` when useful.
- Keep `telemetrySampleRate` below `1` for very high-traffic grids.
- Treat repeated `CELL_BUDGET_EXCEEDED` warnings as a signal to move filtering/sorting/pagination to the backend.
