import React, { useMemo } from 'react';
import AGGridTable, {
  createStandardAGGridBenchmarkScenarios,
  formatAGGridBenchmarkSuite,
  runAGGridBenchmarkSuite,
} from './index';

interface Row {
  id: number;
  endpoint: string;
  status: number;
  durationMs: number;
}

const rows: Row[] = Array.from({ length: 2500 }, (_, index) => ({
  id: index + 1,
  endpoint: `/api/orders/${index + 1}`,
  status: index % 9 === 0 ? 500 : 200,
  durationMs: 60 + (index % 400),
}));

export default function AGGridTablePerformanceExample() {
  const benchmark = useMemo(() => runAGGridBenchmarkSuite(createStandardAGGridBenchmarkScenarios({
    performanceBudget: {
      maxRows: 10000,
      maxColumns: 48,
      maxCells: 350000,
      maxInitialRenderMs: 1800,
    },
  })), []);

  return (
    <section style={{ display: 'grid', gap: 16 }}>
      <pre aria-label="AG Grid performance benchmark report">
        {formatAGGridBenchmarkSuite(benchmark).join('\n')}
      </pre>
      <AGGridTable<Row>
        title="Performance benchmark demo"
        lang="en"
        data={rows}
        columns={[
          { field: 'id', headerName: 'ID', fieldType: 'number', width: 100 },
          { field: 'endpoint', headerName: 'Endpoint', fieldType: 'text', flex: 1 },
          { field: 'status', headerName: 'Status', fieldType: 'number', width: 120 },
          { field: 'durationMs', headerName: 'Duration', fieldType: 'number', width: 140 },
        ]}
        getRowId={(row) => row.id}
        performanceBudget={{ maxRows: 5000, maxColumns: 32, maxCells: 120000, maxInitialRenderMs: 1200 }}
        showPerformanceWarnings
        telemetryEnabled
        onTelemetryEvent={(event) => console.info('[AGGridTable]', event.name, event.payload)}
      />
    </section>
  );
}
