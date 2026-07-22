'use client';

import AGGridTable from './index';
import { createAGGridTelemetryHttpAdapter } from './telemetryAdapter.example';

const telemetryAdapter = createAGGridTelemetryHttpAdapter({
  endpoint: '/api/ui-telemetry/ag-grid/batch',
  getAuthToken: () => localStorage.getItem('access_token') ?? undefined,
});

interface OrderRow {
  id: number;
  customer: string;
  status: string;
  total: number;
}

export function AGGridTableObservabilityExample({ rows }: { rows: OrderRow[] }) {
  return (
    <AGGridTable<OrderRow>
      title="Orders"
      tableId="orders-grid"
      storageKey="orders-grid-v1"
      data={rows}
      columns={[
        { field: 'id', headerName: 'ID', fieldType: 'number' },
        { field: 'customer', headerName: 'Customer', fieldType: 'text' },
        { field: 'status', headerName: 'Status', fieldType: 'enum' },
        { field: 'total', headerName: 'Total', fieldType: 'number' },
      ]}
      getRowId={(row) => row.id}
      telemetryEnabled
      telemetryAdapter={telemetryAdapter}
      telemetryContext={{ module: 'sales', environment: process.env.NODE_ENV }}
      performanceBudget={{ maxRows: 10000, maxColumns: 50, maxCells: 300000, maxInitialRenderMs: 1800 }}
      showPerformanceWarnings
      onPerformanceWarnings={(warnings) => {
        if (warnings.length > 0) console.warn('AGGridTable performance warnings', warnings);
      }}
    />
  );
}
