# Stage 16 — Server-Side & Large Data Ready

This stage prepares `@nikan/ag-grid-table` for large operational datasets and backend-driven grids.

## Added

- Server-side row model wiring through `rowModelType="serverSide"`.
- `serverSideFetch` adapter for REST/NestJS/Prisma style backends.
- Optional direct `serverSideDatasource` support for advanced AG Grid users.
- Backend-friendly request normalization with offset/page/pageSize/sort/filter metadata.
- Large-data readiness diagnostics and telemetry.
- Cache controls: `cacheBlockSize`, `maxBlocksInCache`, `blockLoadDebounceMs`.
- Example and quality gate for large datasets.

## Recommended backend contract

The table sends a normalized request with `offset`, `page`, `pageSize`, `sortModel`, `filterModel` and optional `quickFilter`. The backend should return:

```ts
{
  rows: T[];
  totalRows: number;
}
```

## Release gate

Run:

```bash
npm run quality:large-data
npm run test:large-data
```

Full runtime validation still requires the host application with real AG Grid dependencies.
