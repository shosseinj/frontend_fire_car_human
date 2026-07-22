# Migration — 1.0.0-rc.4

## Breaking changes

No public AGGridTable prop was intentionally removed. Existing table options, saved views, export controls, pagination, grouping, selection, filters, context menus and custom Pivot props remain available.

## Upgrade checklist

1. Replace the previous AG Grid table package/folder with this version.
2. Make sure the host app exposes the theme variables used by the table: `--accent`, `--accent-rgb`, `--accent-soft`, `--accent-glow`, `--accent-gradient`, `--card-bg`, `--card-border`, `--foreground`, `--text-secondary`, `--hover-bg`, `--success`, `--warning`, `--danger`, and `--info`.
3. Install/update dependencies so the existing custom Pivot UI imports resolve: `framer-motion`, `@dnd-kit/core`, `@dnd-kit/sortable`, and `@dnd-kit/utilities`.
4. Run `npm run typecheck`, `npm test`, and `npm run build`.
5. Verify built-in Pivot mode, Row Groups, Values, Pivots, column moving/resizing, saved views and exports on real data.

## Notes

The built-in Pivot panel now uses AG Grid's `agColumnsToolPanel` configured for Pivot sections. This is the supported AG Grid path for Enterprise Pivot UI.
