# Migration — 1.0.0-rc.4

## Breaking changes

No public prop/API breaking changes were introduced.

## What changed

- Native AG Grid side-bar labels are localized in Persian mode: `ستون‌ها`, `فیلترها`, and `پیوت`.
- Custom Pivot is now a fullscreen-first workspace.
- The custom Pivot shortcut/help overlay and windowed draggable behavior were removed from the custom Pivot UI.
- The custom Pivot result matrix now renders through AG Grid instead of the previous plain table UI.
- Pivot drill-down details now render as a professional AG Grid detail workspace with theme-aware controls and side panels.

## Upgrade checklist

1. Replace the package files with `1.0.0-rc.4`.
2. Run the host frontend.
3. Confirm the right-edge AG Grid labels are Persian in RTL/Persian mode.
4. Open custom Pivot and verify fullscreen layout, configuration controls, exports and search.
5. Test sorting, filtering, resizing, moving columns, side panels and range selection in the custom Pivot result grid.
6. Click a Pivot result cell and verify the detail grid opens correctly and keeps search/export/pagination behavior.
7. Confirm normal table mode and native AG Grid Pivot mode still work.

## Rollback

Rollback consuming projects to `1.0.0-rc.3` or the previously approved package version, revert lockfile updates and redeploy the last known-good frontend bundle.
