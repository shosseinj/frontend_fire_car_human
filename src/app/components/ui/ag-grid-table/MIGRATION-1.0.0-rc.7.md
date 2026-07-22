# Migration — 1.0.0-rc.8

Replace the package files with `1.0.0-rc.8`.

## Breaking changes

No public API breaking changes. Existing table props and Pivot features remain available.

## Upgrade checklist

1. Replace the package/source files.
2. Run `npm install` if package metadata changed in your consuming app.
3. Run `npm run typecheck` and `npm run build`.
4. Test table load, refresh, hide/show columns, header right-click auto-size, and custom Pivot fullscreen.
5. Confirm the header menu shows `انتخاب ستون‌ها` in Persian.

## Rollback

Rollback to `1.0.0-rc.6` if the host application finds a layout regression that cannot be resolved by page-level container sizing.
