# Stage 23 — Pivot Async & Worker Ready

This stage extends the Stage 22 Pivot analytics engine with an async compute layer so large Pivot changes do not block the React UI.

## What changed

- Added `pivotAsync.ts` with:
  - `computePivotResultAsync`
  - `resolvePivotComputeStrategy`
  - `shouldUseAsyncPivot`
  - `createInlinePivotWorkerFactory`
  - `validatePivotAsyncReadiness`
- Added cancellable Pivot compute through `AbortController`.
- Added optional Web Worker execution with safe cooperative fallback.
- Added Pivot compute status reporting for host applications.
- Added Pivot async warnings for large matrices and server-side recommendations.
- Wired PivotView to async compute instead of blocking inside render-time `useMemo`.

## New props

```tsx
<AGGridTable
  pivotComputeMode="auto"
  pivotAsyncThresholdRows={5000}
  pivotAsyncThresholdCells={25000}
  showPivotAsyncWarnings
  onPivotAsyncWarnings={(warnings) => console.warn(warnings)}
  onPivotComputeStatusChange={(status, meta) => console.log(status, meta)}
/>
```

## Recommended modes

- `sync`: deterministic, best for small local tables.
- `cooperative`: yields to the browser before computing; good fallback for medium tables.
- `worker`: prefers Web Worker; best for heavy client-side Pivot workloads.
- `auto`: default. Uses sync for small data, cooperative/worker for larger data.

## Release note

The package remains on `1.0.0-rc.1`. Stage 23 does not publish stable `1.0.0`; it strengthens the RC with async Pivot runtime behavior.
