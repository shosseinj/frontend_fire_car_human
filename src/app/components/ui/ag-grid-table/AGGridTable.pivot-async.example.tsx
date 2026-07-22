import AGGridTable, { type AGGridColumn } from './index';

type Row = {
  id: number;
  region: string;
  product: string;
  month: string;
  amount: number;
};

const columns: AGGridColumn<Row>[] = [
  { field: 'region', headerName: 'Region', fieldType: 'enum' },
  { field: 'product', headerName: 'Product', fieldType: 'enum' },
  { field: 'month', headerName: 'Month', fieldType: 'enum' },
  { field: 'amount', headerName: 'Amount', fieldType: 'number' },
];

const rows: Row[] = Array.from({ length: 12000 }, (_, index) => ({
  id: index + 1,
  region: ['North', 'South', 'East', 'West'][index % 4],
  product: ['Camera', 'Sensor', 'NVR'][index % 3],
  month: `2026-${String((index % 12) + 1).padStart(2, '0')}`,
  amount: (index % 100) * 10,
}));

export function AGGridTablePivotAsyncExample() {
  return (
    <AGGridTable<Row>
      title="Async Pivot Demo"
      lang="en"
      data={rows}
      columns={columns}
      getRowId={(row) => row.id}
      withPivot
      pivotComputeMode="auto"
      pivotAsyncThresholdRows={3000}
      pivotAsyncThresholdCells={15000}
      showPivotAsyncWarnings
      onPivotComputeStatusChange={(status, meta) => {
        console.info('[pivot]', status, meta);
      }}
    />
  );
}
