# Release notes — 1.0.0-rc.5

`1.0.0-rc.5` is a runtime fix and smart sizing release for `@nikan/ag-grid-table`.

## Release notes

- Fixed custom Pivot opening crash caused by reading `heatmapBounds` before initialization.
- Added smart auto-fit behavior that measures headers/content first and then stretches columns only when the grid would leave empty horizontal space.
- Re-applies column fitting after first render, data updates, grid resize, column visibility changes, pivot/group/value changes, filters, sorting, refresh, saved-view/snapshot actions and external table actions.
- Applied the same smart fitting to the custom Pivot result grid and Pivot drill-down detail grid.
- Kept Persian native side-bar labels: `ستون‌ها`، `فیلترها`، `پیوت`.

## Known limitations

AG Grid Enterprise Pivot, range selection, status bar and Excel export remain Enterprise features. If no license key is configured, AG Grid will print its standard Enterprise trial/license warning in the browser console. Configure `NEXT_PUBLIC_AG_GRID_LICENSE_KEY` in licensed environments.

## Promotion criteria

- Run `npm install` in the consuming project.
- Run `npm run typecheck`.
- Run `npm run build`.
- Open normal grid pages and verify columns fill the available width after refresh/filter/action flows.
- Open custom Pivot and verify the heatmap, result grid and drill-down detail grid render correctly.
