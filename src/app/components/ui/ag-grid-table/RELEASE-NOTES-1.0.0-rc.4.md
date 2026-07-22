# Release notes — 1.0.0-rc.4

`1.0.0-rc.4` is an enterprise custom Pivot UX and Persian side-bar label release for `@nikan/ag-grid-table`.

## Release notes

- Persian RTL side-bar labels were added for the native AG Grid right-edge tabs: `ستون‌ها`, `فیلترها`, and `پیوت`.
- The custom Pivot view now opens as a fixed fullscreen workspace by default.
- Windowed/drag/minimize behavior was removed from the custom Pivot workspace so it no longer feels like a shortcut/demo overlay.
- The custom Pivot result matrix was upgraded from a plain HTML table into an AG Grid-powered enterprise grid.
- Custom Pivot now inherits AG Grid capabilities such as sorting, filtering, floating filters, column resizing, column moving, side-bar columns/filters panels, range selection, selected row count and aggregation status.
- Pivot drill-down details now open in a more professional fullscreen detail grid with theme-aware header, quick search, CSV export, AG Grid columns/filters panels, pagination and range selection.
- The custom Pivot layout was stretched to use more screen space, with stronger fullscreen header, cleaner toolbar, better spacing and theme-aware enterprise styling.
- Theme tokens remain the source of truth for backgrounds, borders, hover states, selected cells, grid panels and action buttons.

## Known limitations

- Full runtime verification still requires installing peer dependencies and running the consuming frontend with AG Grid Enterprise packages and license configuration.
- The custom Pivot keeps its own Pivot configuration controls and analytics engine; it does not replace the native AG Grid Pivot panel.
- Some host applications may need to ensure the global design tokens such as `--accent`, `--card-bg`, `--card-border`, `--foreground`, `--text-secondary` and `--hover-bg` are present.

## Promotion criteria

- Verify the native side-bar labels show as `ستون‌ها`, `فیلترها`, and `پیوت` in Persian/RTL mode.
- Verify the built-in native Pivot panel still opens from the right-edge `پیوت` label.
- Open custom Pivot and confirm it appears fullscreen with no shortcut/help UI and no draggable small-window behavior.
- Verify custom Pivot sorting, filtering, floating filters, resizing, column movement, side-bar columns/filters, export actions and drill-down still work.
- Click a custom Pivot value cell and confirm the detail grid opens with professional fullscreen UI, search, export, pagination and AG Grid side panels.
