import AGGridTable from './index';
import { demoColumns, demoRows } from './stories/storyData';

export function AGGridTableDocsExample() {
  return (
    <AGGridTable
      data={demoRows}
      columns={demoColumns}
      title="Orders"
      description="Package documentation demo"
      lang="fa"
      withSearch
      withStats
      withSavedViews
      withCsvExport
      showDiagnostics
      tableId="docs-orders"
      storageKey="docs-orders-state"
      savedViewsStorageKey="docs-orders-views"
      dynamicFilterColumn="status"
      getRowId={(row) => row.id}
    />
  );
}
