# Performance Benchmarks

AGGridTable now includes benchmark helpers for release planning. These helpers do not replace browser profiling, but they provide a consistent first-pass quality gate for dashboards with large tables.

## Public helpers

- `evaluateAGGridBenchmarkScenario`
- `runAGGridBenchmarkSuite`
- `createStandardAGGridBenchmarkScenarios`
- `estimateAGGridInitialRenderMs`
- `estimateAGGridClientMemoryMb`
- `formatAGGridBenchmarkResult`
- `formatAGGridBenchmarkSuite`

## Example

```ts
import {
  createStandardAGGridBenchmarkScenarios,
  runAGGridBenchmarkSuite,
  formatAGGridBenchmarkSuite,
} from '@nikan/ag-grid-table';

const report = runAGGridBenchmarkSuite(createStandardAGGridBenchmarkScenarios());
console.log(formatAGGridBenchmarkSuite(report).join('\n'));
```

## Release policy

- Client-side mode is acceptable for small and medium datasets when renderers are lightweight.
- Large client-side scenarios require explicit review.
- Very large client-side scenarios should block release unless there is a documented exception.
- Server-side mode is recommended for operational dashboards that may grow beyond 5,000 rows.

## Metrics

The benchmark estimates:

- row count
- column count
- visible cells
- total cells
- initial render/readiness time
- approximate client memory footprint
- custom renderer cost score
