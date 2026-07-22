# Release notes — 1.0.0-rc.8

`1.0.0-rc.8` is a responsive stability and custom Pivot UX release for `@nikan/ag-grid-table`.

## Release notes

- Responsive scaling keeps the table dominant on smaller monitors and avoids oversized toolbar chrome.
- Header-aware column fitting now refreshes header and cells after sizing to reduce header/body misalignment.
- Columns without explicit width receive flexible sizing so the grid fills available width.
- Built-in and manual auto-size actions trigger the project fit pass to prevent empty table space.
- Custom Pivot actions use theme-aware, higher-contrast colors.
- `Choose Columns` is localized as `انتخاب ستون‌ها`.

## Known limitations

- AG Grid Enterprise license warnings remain until a valid `NEXT_PUBLIC_AG_GRID_LICENSE_KEY` is configured by the host application.
- Full `npm run build` still requires installing peer dependencies in the consuming project.

## Promotion criteria

- Verify responsive behavior on small, medium and high-resolution monitors.
- Verify header/body alignment after first load, refresh, column visibility changes and manual auto-size.
- Verify custom Pivot fullscreen, exports and detail grid.
