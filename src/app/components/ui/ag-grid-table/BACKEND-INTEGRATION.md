# Backend Integration

Stage 18 prepares `@nikan/ag-grid-table` for real backend integration. The component can now use explicit adapters or a shared `backendIntegration` config for user preferences, Saved Views and UI telemetry.

## Recommended REST contract

### Saved Views

```http
GET    /api/preferences/ag-grid/saved-views?tableId=orders.audit-table
PUT    /api/preferences/ag-grid/saved-views/:viewId
DELETE /api/preferences/ag-grid/saved-views/:viewId?tableId=orders.audit-table
```

The list response can be any of these shapes:

```json
[{ "id": "...", "name": "Default", "state": {} }]
```

```json
{ "views": [{ "id": "...", "name": "Default", "state": {} }] }
```

```json
{ "items": [{ "id": "...", "name": "Default", "state": {} }] }
```

### Preferences / Layout snapshot

```http
GET    /api/preferences/ag-grid/layouts?tableId=orders.audit-table
PUT    /api/preferences/ag-grid/layouts/orders.audit-table
DELETE /api/preferences/ag-grid/layouts/orders.audit-table
```

The saved payload is:

```ts
interface AGGridPreferencePayload {
  version: 1;
  tableId: string;
  savedAt: string;
  state: StoredGridState;
  context?: AGGridBackendIntegrationContext;
}
```

### Telemetry

```http
POST /api/observability/ag-grid/events/batch
```

```json
{
  "events": [],
  "context": {
    "tableId": "orders.audit-table",
    "module": "orders",
    "environment": "production"
  },
  "sentAt": "2026-06-16T00:00:00.000Z"
}
```

## Usage

```ts
const httpClient = createFetchAGGridBackendHttpClient({
  baseUrl: import.meta.env.VITE_API_BASE_URL,
  getAuthToken: () => localStorage.getItem('access_token') ?? undefined,
});
```

Then either create adapters explicitly:

```ts
const savedViewsSyncAdapter = createBackendSavedViewsSyncAdapter({
  httpClient,
  endpoint: '/api/preferences/ag-grid/saved-views',
  context: { tableId: 'orders.audit-table' },
});
```

or pass `backendIntegration` so the component can run diagnostics and sync layout preferences:

```tsx
<AGGridTable
  tableId="orders.audit-table"
  backendIntegration={{
    enabled: true,
    httpClient,
    endpoints: {
      savedViews: '/api/preferences/ag-grid/saved-views',
      preferences: '/api/preferences/ag-grid/layouts',
      telemetry: '/api/observability/ag-grid/events/batch',
    },
    context: { module: 'orders', environment: 'production' },
    syncPreferencesOnMount: true,
    autoSavePreferences: true,
  }}
/>
```

## NestJS sketch

```ts
@Controller('preferences/ag-grid')
export class AgGridPreferencesController {
  @Get('saved-views')
  listViews(@Query('tableId') tableId: string) {
    return { views: [] };
  }

  @Put('saved-views/:viewId')
  upsertView(@Param('viewId') viewId: string, @Body() body: unknown) {
    return body;
  }

  @Get('layouts')
  getLayout(@Query('tableId') tableId: string) {
    return { state: null };
  }

  @Put('layouts/:tableId')
  saveLayout(@Param('tableId') tableId: string, @Body() body: unknown) {
    return body;
  }
}
```

## Notes

- Prefer stable `tableId` values such as `module.feature.table`, not translated page titles.
- Keep telemetry batches small enough for near-real-time operational dashboards.
- Keep browser storage enabled as a fallback even when backend sync is active.
