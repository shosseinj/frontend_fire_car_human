# Server-Side & Large Data Guide

Use server-side mode when rows are expected to exceed a few thousand records, when filters are expensive, or when data access must stay on the backend.

## Basic usage

```tsx
<AGGridTable
  rowModelType="serverSide"
  estimatedRowCount={250000}
  data={[]}
  columns={columns}
  getRowId={(row) => row.id}
  serverSideFetch={async (request) => {
    const response = await fetch('/api/table/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    });
    if (!response.ok) throw new Error('Failed to load table rows');
    return response.json();
  }}
  cacheBlockSize={100}
  maxBlocksInCache={5}
  showLargeDataWarnings
/>
```

## Backend mapping

`createOffsetPaginationQuery(request)` converts AG Grid blocks into a common backend DTO:

```ts
{
  limit: request.pageSize,
  offset: request.offset,
  sort: request.sortModel,
  filters: request.filterModel,
  q: request.quickFilter
}
```

## Production recommendations

- Always provide `getRowId`.
- Keep `pageSize` and `cacheBlockSize` aligned unless backend blocks differ intentionally.
- Cap `maxPageSize` server-side.
- Log `request.sortModel` and `request.filterModel` for supportability.
- Do not enable heavy Pivot/Charts by default for very large backend datasets unless the backend aggregates.
