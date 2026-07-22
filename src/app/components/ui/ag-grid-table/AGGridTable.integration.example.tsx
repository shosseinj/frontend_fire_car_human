'use client';

import React, { useMemo, useRef, useState } from 'react';
import AGGridTable, {
  createAGGridTableActionBus,
  type AGGridColumn,
  type AGGridTableController,
} from './index';

type OrderRow = {
  id: number;
  customer: string;
  status: 'paid' | 'pending' | 'failed';
  total: number;
};

const columns: AGGridColumn<OrderRow>[] = [
  { field: 'id', headerName: 'ID', fieldType: 'number', width: 90 },
  { field: 'customer', headerName: 'Customer', fieldType: 'text' },
  { field: 'status', headerName: 'Status', fieldType: 'enum' },
  { field: 'total', headerName: 'Total', fieldType: 'number' },
];

export function AGGridTableIntegrationExample({ rows }: { rows: OrderRow[] }) {
  const controllerRef = useRef<AGGridTableController<OrderRow> | null>(null);
  const actionBus = useMemo(() => createAGGridTableActionBus<OrderRow>(), []);
  const [lastAction, setLastAction] = useState<string>('—');

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2 rounded-xl border border-slate-200 p-3">
        <button onClick={() => controllerRef.current?.fitColumns()}>Fit columns</button>
        <button onClick={() => controllerRef.current?.exportCsv()}>Export CSV</button>
        <button onClick={() => controllerRef.current?.setQuickFilter('paid')}>Search paid</button>
        <button onClick={() => void actionBus.dispatch({ type: 'resetLayout' })}>Reset by bus</button>
        <button onClick={() => void actionBus.dispatch({ type: 'saveView', name: 'Paid review' })}>Save view by bus</button>
        <span className="text-xs text-slate-500">Last action: {lastAction}</span>
      </div>

      <AGGridTable<OrderRow>
        tableId="orders-table"
        storageKey="orders-table"
        controllerRef={controllerRef}
        actionBus={actionBus}
        onActionResult={(result) => setLastAction(`${result.action.type}: ${result.ok ? 'ok' : 'failed'}`)}
        telemetryEnabled
        telemetryContext={{ module: 'orders', surface: 'dashboard' }}
        data={rows}
        columns={columns}
        title="Orders"
        getRowId={(row) => row.id}
        withSavedViews
        persistQuickFilter
        showDiagnostics
        showPerformanceWarnings
      />
    </div>
  );
}
