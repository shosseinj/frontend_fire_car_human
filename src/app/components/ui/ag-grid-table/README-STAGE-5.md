# Stage 5 — Backend-Ready Saved Views + Import/Export

This stage moves the table from browser-only personalization to enterprise-ready personalization.
Saved views can still work fully offline through `localStorage`, but they can now also be imported/exported as JSON and synchronized with a backend preference API.

## Added

### 1. Saved Views JSON Import/Export

When `withSavedViews` is enabled, the toolbar can show JSON controls for:

- Exporting all saved views to a portable `.json` file
- Importing saved views from a `.json` file
- Importing in either `merge` or `replace` mode

New props:

```tsx
<AGGridTable
  withSavedViews
  allowSavedViewsImportExport
  savedViewsImportMode="merge"
/>
```

Use `savedViewsImportMode="replace"` when imported views should overwrite local browser views.

### 2. Backend Sync Adapter

A new optional adapter lets the component synchronize saved views with a server-side preference API.

```tsx
<AGGridTable
  withSavedViews
  syncSavedViewsOnMount
  savedViewsSyncAdapter={{
    list: async () => {
      const res = await fetch('/api/preferences/ag-grid/orders/views');
      return res.json();
    },
    upsert: async (view) => {
      const res = await fetch('/api/preferences/ag-grid/orders/views', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(view),
      });
      return res.json();
    },
    delete: async (viewId) => {
      await fetch(`/api/preferences/ag-grid/orders/views/${viewId}`, {
        method: 'DELETE',
      });
    },
  }}
/>
```

The table remains resilient: if backend sync fails, the view is still saved locally and the user receives a status message.

### 3. Public Helpers

The following helpers are now exported:

```ts
createGridViewsStorageKey
listGridViews
exportGridViews
importGridViews
mergeGridViews
replaceGridViews
```

These helpers make it easier to build admin tools, migration scripts, or backend sync flows around the table.

## Suggested Backend Shape

A simple backend table can store one record per user/grid:

```sql
CREATE TABLE user_grid_preferences (
  id BIGSERIAL PRIMARY KEY,
  user_id VARCHAR(255) NOT NULL,
  grid_key TEXT NOT NULL,
  views JSONB NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, grid_key)
);
```

Recommended indexes:

```sql
CREATE INDEX idx_user_grid_preferences_user_id ON user_grid_preferences(user_id);
CREATE INDEX idx_user_grid_preferences_grid_key ON user_grid_preferences(grid_key);
```

## Reliability Notes

- Local browser views are still the first line of persistence.
- Remote views are merged by view name, preferring the newest `updatedAt` value.
- Corrupted imported JSON is rejected and reported through `onSavedViewsSyncError`.
- `maxSavedViews` is respected for local, imported, and remote-merged views.
