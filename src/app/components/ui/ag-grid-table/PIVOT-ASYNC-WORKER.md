# Pivot Async & Worker Guide

Stage 23 moves expensive Pivot computation out of render-time `useMemo` and into an async lifecycle.

## Why this matters

Pivot analysis can become expensive when row fields, column fields, and source rows produce a large matrix. Before this stage, the computation was optimized but still synchronous from the UI perspective. Now the Pivot modal can show a compute state, cancel stale work, and optionally run in a Web Worker.

## Default behavior

```tsx
<AGGridTable pivotComputeMode="auto" />
```

`auto` uses these rules:

- small workload: synchronous compute
- medium workload: cooperative compute after yielding to the browser
- large workload: Web Worker when supported, otherwise cooperative fallback

## Custom worker factory

For strict CSP environments or custom bundlers, pass your own factory:

```tsx
<AGGridTable
  pivotComputeMode="worker"
  pivotWorkerFactory={() => new Worker(new URL('./my-pivot.worker.ts', import.meta.url), { type: 'module' })}
/>
```

The worker should follow the same message contract as `computePivotResultAsync` expects: receive `{ id, data, config, showRowTotals, showColTotals, options }` and respond with `{ id, result }` or `{ id, error }`.

## Cancellation

When users change row fields, column fields, value field, aggregation, totals, or source data, the previous compute run is aborted. This avoids stale results and prevents unnecessary CPU work.

## Warnings

`validatePivotAsyncReadiness` reports:

- async compute recommended
- worker compute recommended
- server-side Pivot recommended
- worker unavailable

Use `onPivotAsyncWarnings` to send these to telemetry.
