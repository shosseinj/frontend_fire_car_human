# Migration — 1.0.0-rc.8

Replace the existing `src/app/components/ui/ag-grid-table` folder with this package folder.

## Breaking changes

No public API breaking changes.

## Behavior changes

- Automatic column fitting is now intentionally conservative to avoid re-render/refresh loops.
- Manual column fit still performs content/header-aware measurement.
- Responsive scaling is tighter on smaller monitors to keep the table area usable.

## Upgrade checklist

1. Replace the `ag-grid-table` folder.
2. Run `npm install` if package dependencies changed in your host project.
3. Run `npm run typecheck`.
4. Run `npm run build`.
5. Test normal grid load, refresh, manual auto-size, hide/show columns, custom Pivot, and drill-down detail grid.
