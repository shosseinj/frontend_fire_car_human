# Migration — 1.0.0-rc.1

## Migration

Move consuming projects from copied component files to the package import surface when possible:

```tsx
import AGGridTable, { type AGGridColumn } from '@nikan/ag-grid-table';
```

## Breaking changes

No intentional breaking change was added in Stage 20. The RC locks the API introduced through the previous stages. Teams upgrading from early copied versions should still review these areas:

- `cellRenderer` no longer renders unsafe raw HTML.
- AG Grid Enterprise license must be configured outside the source bundle.
- Large datasets should use `getRowId` and, where appropriate, `rowModelType="serverSide"`.
- Saved Views and backend preferences should use stable `tableId` and `storageKey` values.

## Upgrade checklist

- Replace local imports with `@nikan/ag-grid-table`.
- Configure peer dependencies in the host application.
- Provide `getRowId` for mutable or large datasets.
- Configure `tableId`, `storageKey` and backend adapters where persistence is required.
- Run `npm run quality` and smoke-test the target dashboard page.
