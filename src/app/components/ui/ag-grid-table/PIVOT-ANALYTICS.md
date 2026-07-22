# Pivot Analytics

`pivotAnalytics.ts` is the dedicated analytics layer used by the custom Pivot view.

## Supported aggregations

- `sum`
- `count`
- `avg`
- `min`
- `max`
- `variance`
- `stdDev`
- `median`
- `distinct`

## Design

The engine builds a matrix of lightweight accumulators instead of relying on rendered cell values for totals. This keeps row totals, column totals and grand totals statistically correct after filtering.

For drill-down, the engine stores a cell-to-row-index map. Clicking a Pivot cell can now load source rows directly from the index instead of scanning the full dataset every time.

## Performance guidance

Client-side Pivot is suitable for dashboard-sized datasets. For large datasets, use the existing server-side row model and move Pivot aggregation to the backend.

Warnings are raised for:

- very large Pivot matrices;
- high source row counts;
- memory-sensitive `median` aggregation;
- high-cardinality `distinct` aggregation.

## Export

The custom Pivot view supports:

- CSV;
- Excel XML `.xls`;
- JSON with metadata and metrics.
