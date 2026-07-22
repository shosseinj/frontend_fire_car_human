import AGGridTable, { type AGGridColumn } from './index';

type Row = {
  id: string;
  customer: string;
  status: 'open' | 'paid' | 'failed';
  amount: number;
};

const columns: AGGridColumn<Row>[] = [
  { field: 'customer', headerName: 'Customer', fieldType: 'text' },
  { field: 'status', headerName: 'Status', fieldType: 'enum', filter: 'agSetColumnFilter' },
  { field: 'amount', headerName: 'Amount', fieldType: 'number', aggFunc: 'sum' },
];

const rows: Row[] = [
  { id: '1', customer: 'Nikan Retail', status: 'paid', amount: 12400000 },
  { id: '2', customer: 'Omidi Group', status: 'open', amount: 8200000 },
];

export function AGGridTableDesignSystemExample() {
  return (
    <AGGridTable<Row>
      data={rows}
      columns={columns}
      title="Design-system table"
      description="Theme tokens, density and enterprise visual variants are controlled by props."
      lang="en"
      themeMode="system"
      visualDensity="comfortable"
      designVariant="bordered"
      highContrast={false}
      showDesignWarnings
      designTokens={{
        accentColor: '#0f766e',
        focusRingColor: 'rgba(15,118,110,0.35)',
        fontFamily: 'Inter, system-ui, sans-serif',
        borderRadiusPx: 16,
      }}
      getRowId={(row) => row.id}
      storageKey="design-system-example-grid"
      savedViewsStorageKey="design-system-example-views"
    />
  );
}
