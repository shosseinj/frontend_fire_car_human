import AGGridTable, { createFetchPivotServerSideAdapter, type AGGridColumn } from './index';

type OrderRow = {
  id: string;
  region: string;
  product: string;
  month: string;
  amount: number;
};

const columns: AGGridColumn<OrderRow>[] = [
  { field: 'region', headerName: 'Region', fieldType: 'enum' },
  { field: 'product', headerName: 'Product', fieldType: 'enum' },
  { field: 'month', headerName: 'Month', fieldType: 'enum' },
  { field: 'amount', headerName: 'Amount', fieldType: 'number' },
];

const pivotServerSideAdapter = createFetchPivotServerSideAdapter({
  endpoint: '/api/analytics/pivot',
});

export function AGGridTablePivotServerSideExample({ rows }: { rows: OrderRow[] }) {
  return (
    <AGGridTable<OrderRow>
      data={rows}
      columns={columns}
      title="Orders Analytics"
      lang="en"
      withPivot
      dataVersion="orders-live"
      pivotServerSideMode="auto"
      pivotServerSideAdapter={pivotServerSideAdapter}
      showPivotServerSideWarnings
      onPivotServerSideWarnings={(warnings) => {
        if (warnings.some((warning) => warning.severity === 'error')) {
          console.warn('Pivot server-side warning', warnings);
        }
      }}
    />
  );
}
