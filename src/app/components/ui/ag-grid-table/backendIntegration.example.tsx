import AGGridTable, {
  createFetchAGGridBackendHttpClient,
  createBackendSavedViewsSyncAdapter,
  createBackendTelemetryAdapter,
} from './public-api';

const httpClient = createFetchAGGridBackendHttpClient({
  baseUrl: 'https://api.example.com',
  getAuthToken: () => localStorage.getItem('access_token') ?? undefined,
});

const tableId = 'orders.audit-table';
const backendContext = {
  tableId,
  userId: 'current-user-id',
  environment: 'production',
  module: 'orders',
};

const savedViewsSyncAdapter = createBackendSavedViewsSyncAdapter({
  httpClient,
  endpoint: '/api/preferences/ag-grid/saved-views',
  context: backendContext,
});

const telemetryAdapter = createBackendTelemetryAdapter({
  httpClient,
  endpoint: '/api/observability/ag-grid/events/batch',
  context: backendContext,
  batchSize: 20,
  flushIntervalMs: 5000,
});

export function BackendIntegratedTableExample() {
  return (
    <AGGridTable
      tableId={tableId}
      title="Orders"
      data={[]}
      columns={[]}
      savedViewsSyncAdapter={savedViewsSyncAdapter}
      syncSavedViewsOnMount
      telemetryEnabled
      telemetryAdapter={telemetryAdapter}
      backendIntegration={{
        enabled: true,
        httpClient,
        context: backendContext,
        endpoints: {
          savedViews: '/api/preferences/ag-grid/saved-views',
          preferences: '/api/preferences/ag-grid/layouts',
          telemetry: '/api/observability/ag-grid/events/batch',
        },
        syncPreferencesOnMount: true,
        autoSavePreferences: true,
        telemetryBatchSize: 20,
        telemetryFlushIntervalMs: 5000,
      }}
      showBackendIntegrationWarnings
    />
  );
}
