import type { AGGridColumn } from '../types';

export interface DemoOrderRow {
  id: string;
  customer: string;
  status: 'paid' | 'pending' | 'failed' | 'refunded';
  city: string;
  amount: number;
  createdAt: string;
  module: string;
}

export const demoRows: DemoOrderRow[] = [
  { id: 'ord-1001', customer: 'علی رضایی', status: 'paid', city: 'تهران', amount: 2450000, createdAt: '2026-06-01', module: 'orders' },
  { id: 'ord-1002', customer: 'Sara Ahmadi', status: 'pending', city: 'Baku', amount: 1190000, createdAt: '2026-06-02', module: 'checkout' },
  { id: 'ord-1003', customer: 'Nikan Demo', status: 'failed', city: 'Tabriz', amount: 860000, createdAt: '2026-06-03', module: 'payments' },
  { id: 'ord-1004', customer: 'مریم کریمی', status: 'refunded', city: 'Shiraz', amount: 3200000, createdAt: '2026-06-04', module: 'orders' },
  { id: 'ord-1005', customer: 'Omid Test', status: 'paid', city: 'Isfahan', amount: 1750000, createdAt: '2026-06-05', module: 'reports' },
];

export const demoColumns: AGGridColumn<DemoOrderRow>[] = [
  { field: 'id', headerName: 'Order ID', fieldType: 'text', width: 130, checkboxSelection: true, headerCheckboxSelection: true },
  { field: 'customer', headerName: 'Customer', fieldType: 'text', minWidth: 180 },
  { field: 'status', headerName: 'Status', fieldType: 'enum', filter: 'agSetColumnFilter', enableRowGroup: true },
  { field: 'city', headerName: 'City', fieldType: 'text', enableRowGroup: true },
  {
    field: 'amount',
    headerName: 'Amount',
    fieldType: 'number',
    aggFunc: 'sum',
    valueFormatter: ({ value }) => (typeof value === 'number' ? value.toLocaleString() : ''),
  },
  { field: 'createdAt', headerName: 'Created At', fieldType: 'date', isDateField: true },
  { field: 'module', headerName: 'Module', fieldType: 'enum', filter: 'agSetColumnFilter', enableRowGroup: true },
];
