# Migration — 1.0.0

## Migration

This guide promotes consumers from the RC package to the first stable internal package.

## Breaking changes

No additional breaking changes are introduced after `1.0.0-rc.8`. If any code changes are required during final validation, cut a new RC instead of publishing directly as `1.0.0`.

## Upgrade checklist

1. Replace local component copies with the package import.
2. Configure `NEXT_PUBLIC_AG_GRID_LICENSE_KEY` or equivalent environment handling.
3. Provide stable `tableId`, `storageKey` and `getRowId` for production tables.
4. Decide whether saved views are local-only or backend-synced.
5. Configure telemetry sampling and backend batching.
6. Run all release quality scripts inside the consuming project.

## Rollback

Rollback by pinning the previous package version, reverting lockfile changes and restoring the previous table integration. If backend saved-view schema changes were deployed, keep backward compatibility until all clients are stable.
