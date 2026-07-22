# Release notes — 1.0.0-rc.4

`1.0.0-rc.4` is a theme-aware Pivot optimization release candidate for `@nikan/ag-grid-table`.

## Highlights

- Restored AG Grid/table colors to the host light/dark + color-theme CSS variable system.
- Fixed built-in Pivot side-panel wiring through AG Grid Columns Tool Panel sections for Row Groups, Values, Pivots and Pivot Mode.
- Added a compact left-side Pivot action group for built-in Pivot, Pivot panel and fullscreen custom Pivot.
- Custom Pivot opens fullscreen by default while preserving close, minimize, reading mode, presets, undo/redo, exports, search, heatmap and drill-down.
- Aligned package dependencies for the existing custom Pivot interaction stack.

## Known limitations

- This uploaded ZIP contains the standalone AG Grid package only; host-app backend, branding, database seed and مدیریت نسخه و تغییرات files were not present to update directly.
- Full runtime verification still requires installing dependencies in the consuming project and opening real pages that use the table.

## Promotion criteria

- `npm install`
- `npm run typecheck`
- `npm test`
- `npm run build`
- Manual RTL review of tables, side panels, filters, context menus, pagination and custom Pivot fullscreen mode.
