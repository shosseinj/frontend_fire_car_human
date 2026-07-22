'use client';

import AGGridTable, { type AGGridColumn, type AGGridValidationWarning } from './index';

type RequestRow = {
  requestId: string;
  requesterName: string;
  status: 'open' | 'closed' | 'pending';
  amount: number;
  createdAt: string;
};

const columns: AGGridColumn<RequestRow>[] = [
  { field: 'requestId', headerName: 'شناسه', fieldType: 'text', width: 140 },
  { field: 'requesterName', headerName: 'درخواست‌دهنده', fieldType: 'text', flex: 1 },
  { field: 'status', headerName: 'وضعیت', fieldType: 'enum', filter: 'agSetColumnFilter' },
  { field: 'amount', headerName: 'مبلغ', fieldType: 'number', aggFunc: 'sum' },
  { field: 'createdAt', headerName: 'تاریخ ایجاد', fieldType: 'jalaliDate', filter: 'jalaliDate' },
];

function reportDiagnostics(warnings: AGGridValidationWarning[]) {
  if (warnings.length === 0) return;

  // Replace with your logger/telemetry integration.
  // Example: telemetry.capture('ag_grid_table_diagnostics', { warnings });
  console.warn('AGGridTable diagnostics', warnings);
}

export function RequestsGrid({ rows }: { rows: RequestRow[] }) {
  return (
    <AGGridTable<RequestRow>
      title="گزارش درخواست‌ها"
      description="نمای تحلیلی درخواست‌های ثبت‌شده"
      data={rows}
      columns={columns}
      storageKey="reports.requests.grid"
      exportFileName="requests-report"
      dynamicFilterColumn="status"
      getRowId={(row) => row.requestId}
      pageSize={20}
      pageSizeOptions={[10, 20, 50, 100]}
      persistQuickFilter
      withSavedViews
      allowSavedViewsImportExport
      showDiagnostics={process.env.NODE_ENV !== 'production'}
      strictValidation={process.env.NODE_ENV !== 'production'}
      onValidationWarnings={reportDiagnostics}
    />
  );
}
