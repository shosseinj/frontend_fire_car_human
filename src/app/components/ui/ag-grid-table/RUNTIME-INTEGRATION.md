# Runtime Integration Guide

## Goals

AGGridTable should be safe to consume inside dashboards, modals, tabs, RTL layouts, Storybook and app shells where the grid container can mount, resize, unmount and re-mount repeatedly.

## Runtime checks

The runtime integration layer reports these conditions:

- Browser DOM is unavailable.
- `ResizeObserver` is missing while container auto-resize is enabled.
- Enterprise features are enabled but no AG Grid Enterprise license key was detected at runtime.
- Large client-side grids are rendered without a stable `getRowId` callback.
- Saved Views are enabled where browser storage/window is unavailable.

## Strict mode

Use `runtimeCompatibilityMode="strict"` only for guarded environments where the grid should not render when a required runtime capability is missing.

```tsx
<AGGridTable
  data={rows}
  columns={columns}
  runtimeCompatibilityMode="strict"
  showRuntimeWarnings
/>
```

## Container resizing

`autoResizeOnContainer` uses `ResizeObserver` to call `sizeColumnsToFit()` after layout changes. This is useful for:

- dashboard panels
- collapsible sidebars
- tabs
- modals
- split panes

Disable it when the host application has its own sizing strategy:

```tsx
<AGGridTable autoResizeOnContainer={false} />
```

## Enterprise license

Set the runtime environment variable in licensed builds:

```bash
NEXT_PUBLIC_AG_GRID_LICENSE_KEY="..."
```

The key is not hardcoded in source. The runtime layer only reports whether a key was detected.

## Host application checklist

- Provide `getRowId` for large or frequently refreshed data.
- Keep AG Grid, React and TypeScript versions aligned with `COMPATIBILITY.md`.
- Use `showRuntimeWarnings` in development/staging.
- Forward `onRuntimeWarnings` to your telemetry/logger in enterprise dashboards.
- Run `npm run quality:runtime` before publishing.
