import { describe, expect, it } from 'vitest';
import { applyOptimizedPivotSearch, computeOptimizedPivotResult, findPivotDrillDownRows } from './pivotAnalytics';

const rows = [
  { id: 1, region: 'North', product: 'A', month: 'Jan', amount: 10, customer: 'Ali' },
  { id: 2, region: 'North', product: 'A', month: 'Jan', amount: 20, customer: 'Sara' },
  { id: 3, region: 'North', product: 'B', month: 'Feb', amount: 30, customer: 'Ali' },
  { id: 4, region: 'South', product: 'A', month: 'Jan', amount: 40, customer: 'Reza' },
];

describe('pivotAnalytics', () => {
  it('computes totals from accumulators instead of summing rendered cells', () => {
    const result = computeOptimizedPivotResult(rows, { rowFields: ['region'], colFields: ['month'], valueField: 'amount', aggFn: 'avg' }, true, true)!;
    expect(result.rows.find((row) => row.rawKey.includes('North'))?.total).toBe(20);
    expect(result.colTotals[0]).toBeCloseTo(23.33, 2);
  });

  it('supports median aggregation', () => {
    const result = computeOptimizedPivotResult(rows, { rowFields: ['region'], colFields: ['month'], valueField: 'amount', aggFn: 'median' }, true, true)!;
    expect(result.rows.find((row) => row.rawKey.includes('North'))?.total).toBe(20);
  });

  it('supports exact drill-down through the runtime index', () => {
    const result = computeOptimizedPivotResult(rows, { rowFields: ['region'], colFields: ['month'], valueField: 'amount', aggFn: 'sum' }, true, true)!;
    const north = result.rows.find((row) => row.row === 'North')!;
    const janIndex = result.colValues.indexOf('Jan');
    const detailRows = findPivotDrillDownRows(rows, result, north.rawKey, result.rawColValues[janIndex]);
    expect(detailRows).toHaveLength(2);
  });

  it('keeps filtered totals statistically correct', () => {
    const result = computeOptimizedPivotResult(rows, { rowFields: ['region'], colFields: ['month'], valueField: 'amount', aggFn: 'avg' }, true, true)!;
    const filtered = applyOptimizedPivotSearch(result, 'North', 'Jan', true, true);
    expect(filtered.rows[0].total).toBe(15);
    expect(filtered.grandTotal).toBe(15);
  });
});
