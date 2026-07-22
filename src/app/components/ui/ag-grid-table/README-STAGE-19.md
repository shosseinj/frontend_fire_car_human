# Stage 19 — Benchmark & Performance Ready

This stage adds a reusable benchmark/readiness layer around AGGridTable so teams can evaluate table scenarios before releasing them into large operational dashboards.

## What changed

- Added `performanceBenchmark.ts`.
- Added `performanceBenchmark.test.ts`.
- Added `scripts/check-performance-benchmark.mjs`.
- Added `quality:performance` and `test:performance` scripts.
- Added standard benchmark scenarios for small, medium, large client-side and very large server-side grids.
- Added estimated initial readiness, client memory and renderer-cost scoring.
- Added public API exports for benchmark helpers.

## Recommended workflow

1. Define expected row/column counts for each table.
2. Run the benchmark suite in CI or during review.
3. Treat very-large client-side scenarios as release blockers.
4. Move large datasets to `rowModelType="serverSide"` before production release.
5. Keep the benchmark report with the dashboard feature review.

## Useful scripts

```bash
npm run quality:performance
npm run test:performance
npm run quality:release
```
