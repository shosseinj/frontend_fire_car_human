# Migration — 1.0.0-rc.5

## Migration

Replace the package files with `1.0.0-rc.5`.

## Breaking changes

No public AGGridTable prop or API breaking change was introduced.

## Upgrade checklist

1. Replace the existing AG Grid table package with this version.
2. Run `npm install` if your lockfile changes.
3. Run `npm run typecheck` and `npm run build` in the host frontend.
4. Test a normal table page after refresh, filter, saved-view and column visibility changes.
5. Test custom Pivot fullscreen mode and click a Pivot cell to open the detail grid.
6. If you use Enterprise features in production, configure `NEXT_PUBLIC_AG_GRID_LICENSE_KEY`.

## Rollback

Rollback consuming projects to `1.0.0-rc.4` or the previously approved package version, revert lockfile updates and redeploy the last known-good frontend bundle.
