# Public API Surface

Consumers should import from the package root or from `./public-api`.

```ts
import AGGridTable, {
  useAGGridData,
  validateAGGridConfig,
  createAGGridTelemetryEmitter,
  createAGGridTableActionBus,
} from '@nikan/ag-grid-table';
```

## Stable exports

The public API verification script checks for these stable tokens:

- `default` / `AGGridTable`
- `useAGGridData`
- `AGGridColumn`
- `AGGridTableProps`
- `AGGridTableController`
- `StoredGridView`
- `validateAGGridConfig`
- `createAGGridTelemetryEmitter`
- `createAGGridTableActionBus`
- `validateAGGridTablePackageQuality`
- `AG_GRID_TABLE_VERSION`
- `getAGGridTablePackageInfo`

## Internal files

Avoid importing from internal files such as:

- `components.tsx`
- `styles.ts`
- `hooks.ts`
- `utils.ts`

These files can change between minor releases. Use the package root or `public-api.ts` only.
