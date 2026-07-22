# Stage 15 — Runtime Integration Ready

This stage moves AGGridTable from package/security readiness into runtime integration readiness for real host applications.

## Added

- `agGridRuntime.ts` for runtime integration checks and browser-safe utilities.
- `agGridRuntime.test.ts` for runtime helper coverage.
- `scripts/check-runtime-integration.mjs` for CI/static release verification.
- Runtime diagnostics for DOM availability, ResizeObserver support, missing Enterprise license configuration and large grids without stable row ids.
- Runtime telemetry events:
  - `grid.runtime.warning`
  - `grid.runtime.container_resized`
  - `grid.runtime.resize_failed`
- Idempotent AG Grid module registration through `registerAGGridTableModules`.
- Browser-safe timing and animation frame helpers through `getRuntimeNow` and `scheduleAGGridAnimationFrame`.
- Container resize handling using `ResizeObserver` with debounce.

## New props

| Prop | Default | Purpose |
| --- | --- | --- |
| `runtimeCompatibilityMode` | `warn` | `off`, `warn` or `strict` runtime behavior. |
| `onRuntimeWarnings` | — | Receives runtime integration warnings. |
| `showRuntimeWarnings` | `false` | Shows runtime warnings in the table UI. |
| `autoResizeOnContainer` | `true` | Fits columns when the grid container changes size. |
| `resizeDebounceMs` | `120` | Debounce for resize-driven `sizeColumnsToFit`. |

## Recommended host setup

```tsx
<AGGridTable
  tableId="orders-dashboard"
  data={rows}
  columns={columns}
  getRowId={(row) => row.id}
  showRuntimeWarnings={process.env.NODE_ENV !== 'production'}
  runtimeCompatibilityMode="warn"
  autoResizeOnContainer
  onRuntimeWarnings={(warnings) => console.warn(warnings)}
/>
```

## CI

Run:

```bash
npm run quality:runtime
npm run test:runtime
```

`quality:runtime` is now part of `quality:release`.
