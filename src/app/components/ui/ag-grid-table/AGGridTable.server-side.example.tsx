import React from 'react';
import AGGridTable, { type AGGridColumn, type AGGridServerSideRequest } from './public-api';

type HttpLogRow = {
  id: string;
  created_at: string;
  duration_ms: number;
  endpoint: string;
  environment: string;
  method: string;
  status_code: number | null;
  user_id?: string;
};

const columns: AGGridColumn<HttpLogRow>[] = [
  { field: 'created_at', headerName: 'Created At', fieldType: 'date' },
  { field: 'duration_ms', headerName: 'Duration', fieldType: 'number' },
  { field: 'endpoint', headerName: 'Endpoint', fieldType: 'text' },
  { field: 'environment', headerName: 'Environment', fieldType: 'enum' },
  { field: 'method', headerName: 'Method', fieldType: 'enum' },
  { field: 'status_code', headerName: 'Status', fieldType: 'number' },
  { field: 'user_id', headerName: 'User', fieldType: 'text' },
];

async function fetchHttpLogs(request: AGGridServerSideRequest) {
  const response = await fetch('/api/logs/client-http-telemetry/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });

  if (!response.ok) throw new Error('Failed to fetch HTTP telemetry rows');
  return response.json() as Promise<{ rows: HttpLogRow[]; totalRows: number }>;
}

export function ServerSideTelemetryGridExample() {
  return (
    <AGGridTable<HttpLogRow>
      title="Client HTTP Telemetry"
      description="Server-side AG Grid table for large telemetry datasets"
      data={[]}
      columns={columns}
      rowModelType="serverSide"
      estimatedRowCount={250_000}
      serverSideFetch={fetchHttpLogs}
      getRowId={(row) => row.id}
      withPagination
      pageSize={100}
      cacheBlockSize={100}
      maxBlocksInCache={5}
      blockLoadDebounceMs={80}
      showLargeDataWarnings
      showPerformanceWarnings
      showRuntimeWarnings
      tableId="client-http-telemetry"
      storageKey="client-http-telemetry-grid"
    />
  );
}
