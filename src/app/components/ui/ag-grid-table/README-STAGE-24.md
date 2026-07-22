# Stage 24 — Pivot Server-Side Ready

Stage 24 completes the heavy-data Pivot path by adding a backend query contract, a fetch adapter and quality checks.

## What changed

- Added `pivotServerSide.ts`.
- Added `PivotServerSideQuery`, `PivotServerSideResponse` and `PivotServerSideAdapter`.
- Added `createFetchPivotServerSideAdapter` for REST APIs.
- Added readiness warnings for missing adapters, too-large client-side Pivot workloads and invalid backend responses.
- Wired `pivotServerSideMode` and `pivotServerSideAdapter` into the Pivot modal.
- Added `quality:pivot-server` and `test:pivot-server` scripts.

## Recommended rollout

1. Keep `pivotServerSideMode="off"` for normal dashboards.
2. Use `auto` for large analytics tables.
3. Use `required` only when the frontend must not receive raw rows.
4. Add a backend drill-down endpoint when server-side Pivot results should open source rows.

See `PIVOT-SERVER-SIDE.md` and `AGGridTable.pivot-server-side.example.tsx`.
