import AGGridTable from './index';

const rows = [
  { id: 1, region: 'North', month: 'Jan', revenue: 1200, customer: 'A' },
  { id: 2, region: 'North', month: 'Jan', revenue: 950, customer: 'B' },
  { id: 3, region: 'South', month: 'Feb', revenue: 2100, customer: 'A' },
];

const columns = [
  { field: 'region', headerName: 'Region', fieldType: 'enum', enablePivot: true },
  { field: 'month', headerName: 'Month', fieldType: 'enum', enablePivot: true },
  { field: 'customer', headerName: 'Customer', fieldType: 'enum', enablePivot: true },
  { field: 'revenue', headerName: 'Revenue', fieldType: 'number', enableValue: true },
] as const;

export default function PivotAnalyticsExample() {
  return (
    <AGGridTable
      title="Revenue Analytics"
      data={rows}
      columns={columns as any}
      withPivot
      withSearch
      withExcelExport
      withCsvExport
      showPerformanceWarnings
      dataVersion="demo-pivot-v1"
      getRowId={(row) => row.id}
    />
  );
}
