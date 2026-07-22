'use client';

import React, { useMemo, useRef } from 'react';
import AGGridTable, {
  createAGGridTableActionBus,
  getAGGridTablePackageInfo,
  type AGGridColumn,
  type AGGridTableController,
} from './index';

type InvoiceRow = {
  id: string;
  customer: string;
  status: 'draft' | 'paid' | 'overdue';
  total: number;
};

const columns: AGGridColumn<InvoiceRow>[] = [
  { field: 'customer', headerName: 'Customer', fieldType: 'text' },
  { field: 'status', headerName: 'Status', fieldType: 'enum' },
  { field: 'total', headerName: 'Total', fieldType: 'number', aggFunc: 'sum' },
];

export default function AGGridTablePackageExample({ rows }: { rows: InvoiceRow[] }) {
  const controllerRef = useRef<AGGridTableController<InvoiceRow> | null>(null);
  const actionBus = useMemo(() => createAGGridTableActionBus<InvoiceRow>(), []);
  const packageInfo = getAGGridTablePackageInfo();

  return (
    <section>
      <header style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 12 }}>
        <strong>Invoices</strong>
        <small>AGGridTable {packageInfo.version}</small>
        <button type="button" onClick={() => controllerRef.current?.exportCsv()}>Export CSV</button>
        <button type="button" onClick={() => actionBus.dispatch({ type: 'fitColumns' })}>Fit columns</button>
      </header>

      <AGGridTable<InvoiceRow>
        tableId="invoices"
        title="Invoices"
        storageKey="finance-invoices-v1"
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        controllerRef={controllerRef}
        actionBus={actionBus}
        withSearch
        withCsvExport
        withExcelExport
        withSavedViews
        allowSavedViewsImportExport
        showDiagnostics
        telemetryEnabled
        telemetryContext={{ module: 'finance', surface: 'invoices' }}
      />
    </section>
  );
}
