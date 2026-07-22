// src/components/ui/ag-grid-table/pivotAnalytics.ts
import type { PivotConfig, PivotResult } from './types';

export const PIVOT_ANALYTICS_VERSION = '22.0.0';
export const PIVOT_KEY_SEPARATOR = '\u001f';
export const PIVOT_CELL_SEPARATOR = '\u001d';
export const PIVOT_EMPTY_VALUE = '∅';

export type PivotAggregationFn = PivotConfig['aggFn'];

export interface PivotCellAccumulator {
  count: number;
  numericCount: number;
  sum: number;
  min: number | null;
  max: number | null;
  sumSquares: number;
  values?: number[];
  distinctValues?: Set<string>;
}

export interface PivotAnalyticsOptions {
  keepDrillDownIndex?: boolean;
  maxClientSideCells?: number;
  decimalPlaces?: number;
}

export interface PivotAnalyticsWarning {
  code: 'pivot-large-cell-matrix' | 'pivot-large-row-count' | 'pivot-median-memory' | 'pivot-distinct-memory' | 'pivot-empty-value-field';
  severity: 'info' | 'warning' | 'error';
  message: string;
  meta?: Record<string, unknown>;
}

export interface PivotResultMetrics {
  sourceRows: number;
  rowGroups: number;
  columnGroups: number;
  cells: number;
  nonEmptyCells: number;
  numericValues: number;
  estimatedMemoryMb: number;
  aggregation: PivotAggregationFn;
}

function toDisplayToken(value: unknown): string {
  const text = String(value ?? '').trim();
  return text.length ? text : PIVOT_EMPTY_VALUE;
}

export function getPivotCompositeKey<T>(row: T, fields: string[]): string {
  return fields.map((field) => toDisplayToken((row as any)?.[field])).join(PIVOT_KEY_SEPARATOR);
}

export function getPivotDisplayLabel(key: string): string {
  return key.split(PIVOT_KEY_SEPARATOR).join(' → ');
}

export function getPivotCellKey(rowKey: string, colKey: string): string {
  return `${rowKey}${PIVOT_CELL_SEPARATOR}${colKey}`;
}

function createAccumulator(aggFn: PivotAggregationFn): PivotCellAccumulator {
  return {
    count: 0,
    numericCount: 0,
    sum: 0,
    min: null,
    max: null,
    sumSquares: 0,
    values: aggFn === 'median' ? [] : undefined,
    distinctValues: aggFn === 'distinct' ? new Set<string>() : undefined,
  };
}

function addToAccumulator(acc: PivotCellAccumulator, rawValue: unknown, aggFn: PivotAggregationFn) {
  acc.count += 1;
  if (aggFn === 'distinct') acc.distinctValues?.add(toDisplayToken(rawValue));
  const numericValue = typeof rawValue === 'number' ? rawValue : Number(rawValue);
  if (!Number.isFinite(numericValue)) return;
  acc.numericCount += 1;
  acc.sum += numericValue;
  acc.sumSquares += numericValue * numericValue;
  acc.min = acc.min === null ? numericValue : Math.min(acc.min, numericValue);
  acc.max = acc.max === null ? numericValue : Math.max(acc.max, numericValue);
  if (aggFn === 'median') acc.values?.push(numericValue);
}

function mergeAccumulator(target: PivotCellAccumulator, source: PivotCellAccumulator, aggFn: PivotAggregationFn) {
  target.count += source.count;
  target.numericCount += source.numericCount;
  target.sum += source.sum;
  target.sumSquares += source.sumSquares;
  if (source.min !== null) target.min = target.min === null ? source.min : Math.min(target.min, source.min);
  if (source.max !== null) target.max = target.max === null ? source.max : Math.max(target.max, source.max);
  if (aggFn === 'median' && source.values?.length) {
    if (!target.values) target.values = [];
    target.values.push(...source.values);
  }
  if (aggFn === 'distinct' && source.distinctValues?.size) {
    if (!target.distinctValues) target.distinctValues = new Set<string>();
    for (const value of source.distinctValues) target.distinctValues.add(value);
  }
}

function roundMetric(value: number, decimalPlaces = 2): number {
  if (!Number.isFinite(value)) return 0;
  const factor = 10 ** decimalPlaces;
  return Math.round(value * factor) / factor;
}

export function finalizePivotAccumulator(acc: PivotCellAccumulator, aggFn: PivotAggregationFn, decimalPlaces = 2): number {
  switch (aggFn) {
    case 'count':
      return acc.count;
    case 'avg':
      return acc.numericCount === 0 ? 0 : roundMetric(acc.sum / acc.numericCount, decimalPlaces);
    case 'min':
      return acc.min ?? 0;
    case 'max':
      return acc.max ?? 0;
    case 'variance': {
      if (acc.numericCount < 2) return 0;
      const mean = acc.sum / acc.numericCount;
      return roundMetric(acc.sumSquares / acc.numericCount - mean * mean, decimalPlaces);
    }
    case 'stdDev': {
      if (acc.numericCount < 2) return 0;
      const mean = acc.sum / acc.numericCount;
      const variance = acc.sumSquares / acc.numericCount - mean * mean;
      return roundMetric(Math.sqrt(Math.max(0, variance)), decimalPlaces);
    }
    case 'median': {
      const values = [...(acc.values ?? [])].sort((a, b) => a - b);
      if (!values.length) return 0;
      const mid = Math.floor(values.length / 2);
      return values.length % 2 === 0 ? roundMetric((values[mid - 1] + values[mid]) / 2, decimalPlaces) : values[mid];
    }
    case 'distinct':
      return acc.distinctValues?.size ?? 0;
    case 'sum':
    default:
      return roundMetric(acc.sum, decimalPlaces);
  }
}

function estimatePivotMemoryMb(rowGroups: number, columnGroups: number, sourceRows: number, aggFn: PivotAggregationFn, keepDrillDownIndex: boolean): number {
  const cellCount = rowGroups * columnGroups;
  const accumulatorMb = (cellCount * 96) / 1024 / 1024;
  const drilldownMb = keepDrillDownIndex ? (sourceRows * 8) / 1024 / 1024 : 0;
  const medianMb = aggFn === 'median' ? (sourceRows * 8) / 1024 / 1024 : 0;
  const distinctMb = aggFn === 'distinct' ? (sourceRows * 24) / 1024 / 1024 : 0;
  return roundMetric(accumulatorMb + drilldownMb + medianMb + distinctMb, 2);
}

export function computeOptimizedPivotResult<T>(
  data: T[],
  config: PivotConfig,
  showRowTotals: boolean,
  showColTotals: boolean,
  options: PivotAnalyticsOptions = {},
): PivotResult | null {
  if (!config.rowFields.length || !config.colFields.length || !config.valueField) return null;

  const keepDrillDownIndex = options.keepDrillDownIndex !== false;
  const decimalPlaces = options.decimalPlaces ?? 2;
  const rowOrder: string[] = [];
  const colOrder: string[] = [];
  const rowIndexMap = new Map<string, number>();
  const colIndexMap = new Map<string, number>();
  const rowLabels = new Map<string, string>();
  const colLabels = new Map<string, string>();
  const rowKeyParts: Record<string, string[]> = {};
  const colKeyParts: Record<string, string[]> = {};
  const pendingRows: Array<{ rowKey: string; colKey: string; rawValue: unknown; sourceIndex: number }> = [];

  for (let sourceIndex = 0; sourceIndex < data.length; sourceIndex += 1) {
    const item = data[sourceIndex];
    const rowKey = getPivotCompositeKey(item, config.rowFields);
    const colKey = getPivotCompositeKey(item, config.colFields);
    if (!rowIndexMap.has(rowKey)) {
      rowIndexMap.set(rowKey, rowOrder.length);
      rowOrder.push(rowKey);
      const parts = rowKey.split(PIVOT_KEY_SEPARATOR);
      rowKeyParts[rowKey] = parts;
      rowLabels.set(rowKey, parts.join(' → '));
    }
    if (!colIndexMap.has(colKey)) {
      colIndexMap.set(colKey, colOrder.length);
      colOrder.push(colKey);
      const parts = colKey.split(PIVOT_KEY_SEPARATOR);
      colKeyParts[colKey] = parts;
      colLabels.set(colKey, parts.join(' → '));
    }
    pendingRows.push({ rowKey, colKey, rawValue: (item as any)?.[config.valueField], sourceIndex });
  }

  const cellAccumulators = Array.from({ length: rowOrder.length }, () =>
    Array.from({ length: colOrder.length }, () => createAccumulator(config.aggFn)),
  );
  const drillDownIndex: Record<string, number[]> | undefined = keepDrillDownIndex ? {} : undefined;

  for (const item of pendingRows) {
    const ri = rowIndexMap.get(item.rowKey);
    const ci = colIndexMap.get(item.colKey);
    if (ri === undefined || ci === undefined) continue;
    addToAccumulator(cellAccumulators[ri][ci], item.rawValue, config.aggFn);
    if (drillDownIndex) {
      const key = getPivotCellKey(item.rowKey, item.colKey);
      if (!drillDownIndex[key]) drillDownIndex[key] = [];
      drillDownIndex[key].push(item.sourceIndex);
    }
  }

  let nonEmptyCells = 0;
  let numericValues = 0;
  const rows = rowOrder.map((rowKey, ri) => {
    const cells = colOrder.map((_, ci) => {
      const acc = cellAccumulators[ri][ci];
      if (acc.count > 0) nonEmptyCells += 1;
      numericValues += acc.numericCount;
      return finalizePivotAccumulator(acc, config.aggFn, decimalPlaces);
    });
    const totalAccumulator = createAccumulator(config.aggFn);
    for (let ci = 0; ci < colOrder.length; ci += 1) mergeAccumulator(totalAccumulator, cellAccumulators[ri][ci], config.aggFn);
    return {
      row: rowLabels.get(rowKey) || rowKey,
      cells,
      total: showRowTotals ? finalizePivotAccumulator(totalAccumulator, config.aggFn, decimalPlaces) : 0,
      rawKey: rowKey,
      rawParts: rowKeyParts[rowKey],
    };
  });

  const colTotals = showColTotals
    ? colOrder.map((_, ci) => {
      const totalAccumulator = createAccumulator(config.aggFn);
      for (let ri = 0; ri < rowOrder.length; ri += 1) mergeAccumulator(totalAccumulator, cellAccumulators[ri][ci], config.aggFn);
      return finalizePivotAccumulator(totalAccumulator, config.aggFn, decimalPlaces);
    })
    : [];

  const grandAccumulator = createAccumulator(config.aggFn);
  for (let ri = 0; ri < rowOrder.length; ri += 1) {
    for (let ci = 0; ci < colOrder.length; ci += 1) mergeAccumulator(grandAccumulator, cellAccumulators[ri][ci], config.aggFn);
  }

  const metrics: PivotResultMetrics = {
    sourceRows: data.length,
    rowGroups: rowOrder.length,
    columnGroups: colOrder.length,
    cells: rowOrder.length * colOrder.length,
    nonEmptyCells,
    numericValues,
    estimatedMemoryMb: estimatePivotMemoryMb(rowOrder.length, colOrder.length, data.length, config.aggFn, keepDrillDownIndex),
    aggregation: config.aggFn,
  };

  return {
    colValues: colOrder.map((key) => colLabels.get(key) || key),
    rawColValues: colOrder,
    rows,
    colTotals,
    grandTotal: showRowTotals || showColTotals ? finalizePivotAccumulator(grandAccumulator, config.aggFn, decimalPlaces) : 0,
    aggFn: config.aggFn,
    cellAccumulators,
    drillDownIndex,
    rowKeyParts,
    colKeyParts,
    metrics,
  };
}

function searchMatches(label: string, terms: string[]): boolean {
  const normalized = label.toLowerCase();
  return terms.length === 0 || terms.some((term) => normalized.includes(term));
}

export function applyOptimizedPivotSearch(result: PivotResult, rowSearch: string, colSearch: string, showRowTotals: boolean, showColTotals: boolean, decimalPlaces = 2): PivotResult {
  const rowTerms = rowSearch.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const colTerms = colSearch.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const selectedRowIndices = result.rows
    .map((row, index) => ({ row, index }))
    .filter(({ row }) => searchMatches(row.row, rowTerms))
    .map(({ index }) => index);
  const selectedColIndices = result.colValues
    .map((value, index) => ({ value, index }))
    .filter(({ value }) => searchMatches(value, colTerms))
    .map(({ index }) => index);

  const colValues = selectedColIndices.map((index) => result.colValues[index]);
  const rawColValues = selectedColIndices.map((index) => result.rawColValues[index]);

  if (!result.cellAccumulators || !result.aggFn) {
    const rows = selectedRowIndices.map((rowIndex) => {
      const sourceRow = result.rows[rowIndex];
      const cells = selectedColIndices.map((colIndex) => sourceRow.cells[colIndex]);
      const total = showRowTotals ? cells.reduce((acc, value) => acc + value, 0) : 0;
      return { ...sourceRow, cells, total };
    });
    const colTotals = showColTotals ? colValues.map((_, ci) => rows.reduce((acc, row) => acc + row.cells[ci], 0)) : [];
    const grandTotal = showRowTotals || showColTotals ? colTotals.reduce((acc, value) => acc + value, 0) : 0;
    return { ...result, colValues, rawColValues, rows, colTotals, grandTotal };
  }

  const cellAccumulators = selectedRowIndices.map((rowIndex) => selectedColIndices.map((colIndex) => result.cellAccumulators![rowIndex][colIndex]));
  const rows = selectedRowIndices.map((rowIndex, outRowIndex) => {
    const sourceRow = result.rows[rowIndex];
    const totalAccumulator = createAccumulator(result.aggFn!);
    for (const cellAcc of cellAccumulators[outRowIndex]) mergeAccumulator(totalAccumulator, cellAcc, result.aggFn!);
    return {
      ...sourceRow,
      cells: cellAccumulators[outRowIndex].map((acc) => finalizePivotAccumulator(acc, result.aggFn!, decimalPlaces)),
      total: showRowTotals ? finalizePivotAccumulator(totalAccumulator, result.aggFn!, decimalPlaces) : 0,
    };
  });
  const colTotals = showColTotals
    ? selectedColIndices.map((_, outColIndex) => {
      const totalAccumulator = createAccumulator(result.aggFn!);
      for (const row of cellAccumulators) mergeAccumulator(totalAccumulator, row[outColIndex], result.aggFn!);
      return finalizePivotAccumulator(totalAccumulator, result.aggFn!, decimalPlaces);
    })
    : [];
  const grandAccumulator = createAccumulator(result.aggFn!);
  for (const row of cellAccumulators) for (const cellAcc of row) mergeAccumulator(grandAccumulator, cellAcc, result.aggFn!);
  const metrics: PivotResultMetrics = {
    ...(result.metrics ?? {
      sourceRows: 0,
      rowGroups: result.rows.length,
      columnGroups: result.colValues.length,
      cells: result.rows.length * result.colValues.length,
      nonEmptyCells: 0,
      numericValues: 0,
      estimatedMemoryMb: 0,
      aggregation: result.aggFn!,
    }),
    rowGroups: rows.length,
    columnGroups: colValues.length,
    cells: rows.length * colValues.length,
  };
  return {
    ...result,
    colValues,
    rawColValues,
    rows,
    colTotals,
    grandTotal: showRowTotals || showColTotals ? finalizePivotAccumulator(grandAccumulator, result.aggFn!, decimalPlaces) : 0,
    cellAccumulators,
    metrics,
  };
}

export function findPivotDrillDownRows<T>(data: T[], result: PivotResult | null, rowKey: string, colKey: string): T[] {
  if (!result) return [];
  const indexedRows = result.drillDownIndex?.[getPivotCellKey(rowKey, colKey)];
  if (indexedRows) return indexedRows.map((index) => data[index]).filter(Boolean);
  const rowParts = rowKey.split(PIVOT_KEY_SEPARATOR);
  const colParts = colKey.split(PIVOT_KEY_SEPARATOR);
  return data.filter((item) => {
    const sourceRowKey = getPivotCompositeKey(item, result.rowFields ?? []);
    const sourceColKey = getPivotCompositeKey(item, result.colFields ?? []);
    return sourceRowKey.split(PIVOT_KEY_SEPARATOR).every((part, index) => part === rowParts[index])
      && sourceColKey.split(PIVOT_KEY_SEPARATOR).every((part, index) => part === colParts[index]);
  });
}

export function createPivotMatrixRows(result: PivotResult, rowHeader: string, showRowTotals: boolean, showColTotals: boolean, rowTotalLabel: string, colTotalLabel: string) {
  const headers = [rowHeader, ...result.colValues, ...(showRowTotals ? [rowTotalLabel] : [])];
  const rows = result.rows.map((row) => [row.row, ...row.cells.map((cell) => (cell === 0 ? '' : cell)), ...(showRowTotals ? [row.total === 0 ? '' : row.total] : [])]);
  if (showColTotals && result.colTotals.length) {
    rows.push([colTotalLabel, ...result.colTotals.map((cell) => (cell === 0 ? '' : cell)), ...(showRowTotals ? [result.grandTotal === 0 ? '' : result.grandTotal] : [])]);
  }
  return { headers, rows };
}

export function formatPivotCellValue(value: number, isFa: boolean): string {
  if (!value) return '–';
  const formatted = Number.isInteger(value) ? value.toLocaleString() : value.toLocaleString(undefined, { maximumFractionDigits: 2 });
  return isFa ? formatted.replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]) : formatted;
}

function downloadTextFile(filename: string, content: string, mimeType: string) {
  if (typeof document === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
}

function exportFileBase(title?: string): string {
  const safeTitle = String(title || 'pivot').replace(/[^a-zA-Z0-9\u0600-\u06FF_-]+/g, '-').replace(/^-+|-+$/g, '') || 'pivot';
  return `${safeTitle}-${new Date().toISOString().slice(0, 10)}`;
}

export function exportPivotResultAsCsv(result: PivotResult, rowHeader: string, showRowTotals: boolean, showColTotals: boolean, isFa: boolean, title?: string) {
  const { headers, rows } = createPivotMatrixRows(result, rowHeader, showRowTotals, showColTotals, isFa ? 'جمع ردیف' : 'Row Total', isFa ? 'جمع ستون' : 'Col Total');
  const escapeCsv = (value: unknown) => `"${String(value ?? '').replace(/"/g, '""')}"`;
  const csv = [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\n');
  downloadTextFile(`${exportFileBase(title)}.csv`, '\uFEFF' + csv, 'text/csv;charset=utf-8');
}

export function exportPivotResultAsJson(result: PivotResult, rowHeader: string, showRowTotals: boolean, showColTotals: boolean, isFa: boolean, title?: string) {
  const { headers, rows } = createPivotMatrixRows(result, rowHeader, showRowTotals, showColTotals, isFa ? 'جمع ردیف' : 'Row Total', isFa ? 'جمع ستون' : 'Col Total');
  const payload = {
    version: PIVOT_ANALYTICS_VERSION,
    exportedAt: new Date().toISOString(),
    metrics: result.metrics,
    columns: headers,
    rows,
  };
  downloadTextFile(`${exportFileBase(title)}.json`, JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
}

export function exportPivotResultAsExcelXml(result: PivotResult, rowHeader: string, showRowTotals: boolean, showColTotals: boolean, isFa: boolean, title?: string) {
  const { headers, rows } = createPivotMatrixRows(result, rowHeader, showRowTotals, showColTotals, isFa ? 'جمع ردیف' : 'Row Total', isFa ? 'جمع ستون' : 'Col Total');
  const escapeXml = (value: unknown) => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const xmlRows = [headers, ...rows]
    .map((row) => `<Row>${row.map((cell) => `<Cell><Data ss:Type="${typeof cell === 'number' ? 'Number' : 'String'}">${escapeXml(cell)}</Data></Cell>`).join('')}</Row>`)
    .join('\n');
  const worksheetName = escapeXml(title || 'Pivot').slice(0, 31);
  const xml = `<?xml version="1.0"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="${worksheetName}"><Table>${xmlRows}</Table></Worksheet></Workbook>`;
  downloadTextFile(`${exportFileBase(title)}.xls`, xml, 'application/vnd.ms-excel;charset=utf-8');
}

export function validatePivotAnalyticsReadiness(metrics: PivotResultMetrics | undefined, aggFn: PivotAggregationFn, sourceRowCount: number): PivotAnalyticsWarning[] {
  const warnings: PivotAnalyticsWarning[] = [];
  if (!metrics) return warnings;
  if (metrics.cells > 50000) {
    warnings.push({ code: 'pivot-large-cell-matrix', severity: 'warning', message: `Pivot matrix contains ${metrics.cells.toLocaleString()} cells. Reduce row/column fields or move pivoting server-side.`, meta: { cells: metrics.cells } });
  }
  if (sourceRowCount > 50000) {
    warnings.push({ code: 'pivot-large-row-count', severity: 'warning', message: `Pivot is running on ${sourceRowCount.toLocaleString()} client-side rows. Use server-side pivot for production-scale analytics.`, meta: { sourceRowCount } });
  }
  if (aggFn === 'median' && sourceRowCount > 10000) {
    warnings.push({ code: 'pivot-median-memory', severity: 'warning', message: 'Median requires retaining numeric values per cell; prefer server-side median for large datasets.', meta: { sourceRowCount } });
  }
  if (aggFn === 'distinct' && sourceRowCount > 10000) {
    warnings.push({ code: 'pivot-distinct-memory', severity: 'info', message: 'Distinct count keeps a Set per cell; monitor memory for high-cardinality data.', meta: { sourceRowCount } });
  }
  return warnings;
}
