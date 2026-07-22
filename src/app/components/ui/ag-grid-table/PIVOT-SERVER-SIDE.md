# Pivot Server-Side Contract

Stage 24 adds a backend-ready Pivot contract for workloads that are too large for reliable browser-side aggregation.

Use this layer when one of these is true:

- the source dataset is larger than ~100k rows;
- the estimated Pivot matrix is larger than ~250k cells;
- Pivot must respect backend authorization, row-level security or warehouse-side filters;
- the browser should never receive all raw rows.

## Basic usage

```tsx
import { AGGridTable, createFetchPivotServerSideAdapter } from '@nikan/ag-grid-table';

const pivotServerSideAdapter = createFetchPivotServerSideAdapter({
  endpoint: '/api/analytics/pivot',
  headers: () => ({ authorization: `Bearer ${token}` }),
});

<AGGridTable
  data={rows}
  columns={columns}
  withPivot
  pivotServerSideMode="auto"
  pivotServerSideAdapter={pivotServerSideAdapter}
  showPivotServerSideWarnings
/>
```

## Request shape

The default adapter posts a `PivotServerSideQuery`:

```ts
{
  config: {
    rowFields: ['region'],
    colFields: ['month'],
    valueField: 'amount',
    aggFn: 'sum'
  },
  showRowTotals: true,
  showColTotals: true,
  rowCountHint: 150000,
  estimatedCellCount: 300000,
  dataVersion: 'orders-v3',
  locale: 'fa'
}
```

## Response shape

The backend may return either a bare `PivotResult` or this wrapped response:

```ts
{
  result: {
    colValues: ['Jan', 'Feb'],
    rawColValues: ['Jan', 'Feb'],
    rows: [
      { row: 'North', rawKey: 'North', cells: [120, 80], total: 200 }
    ],
    colTotals: [120, 80],
    grandTotal: 200
  },
  durationMs: 42,
  source: 'warehouse'
}
```

## Modes

- `off`: always use client-side Pivot.
- `auto`: use backend only when thresholds are exceeded.
- `prefer`: use backend whenever an adapter is available.
- `required`: use backend only; do not silently fall back to client-side logic.

## Notes

Server-side results currently power the matrix and exports. Drill-down for server-side results should be implemented by the backend as a follow-up endpoint when raw rows are not loaded in the browser.
