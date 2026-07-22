# Migration — 1.0.0-rc.6

## Migration

Replace the package files with `1.0.0-rc.6`.

## Breaking changes

No public API breaking changes were introduced.

## Upgrade checklist

1. Replace the AG Grid table package files.
2. Run `npm install` if your lockfile changed.
3. Run `npm run typecheck` and `npm run build` in the host project.
4. Test the main table after refresh, filter, sort, saved view restore, column hide/show and column fit.
5. Test custom Pivot fullscreen, detail drill-down and Persian context menu labels.

## Rollback

Rollback to `1.0.0-rc.5` or your last approved AG Grid table package if host validation finds a regression.
