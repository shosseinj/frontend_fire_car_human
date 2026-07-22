import { describe, expect, it } from 'vitest';
import { createPivotServerSideQuery, normalizePivotServerSideResponse, shouldUseServerSidePivot, validatePivotServerSideResult } from './pivotServerSide';

const config = { rowFields: ['region'], colFields: ['month'], valueField: 'amount', aggFn: 'sum' as const };

describe('pivotServerSide', () => {
  it('creates a stable backend query from pivot config', () => {
    const query = createPivotServerSideQuery(config, { showRowTotals: true, showColTotals: true, rowCountHint: 1000, estimatedCellCount: 20, locale: 'en' });
    expect(query.config.rowFields).toEqual(['region']);
    expect(query.showRowTotals).toBe(true);
    expect(query.estimatedCellCount).toBe(20);
  });

  it('uses server-side pivot automatically above thresholds', () => {
    expect(shouldUseServerSidePivot({ mode: 'auto', hasAdapter: true, sourceRows: 150000, estimatedCells: 1000 })).toBe(true);
    expect(shouldUseServerSidePivot({ mode: 'auto', hasAdapter: true, sourceRows: 100, estimatedCells: 100 })).toBe(false);
  });

  it('normalizes bare PivotResult responses', () => {
    const response = normalizePivotServerSideResponse({ colValues: ['Jan'], rawColValues: ['Jan'], rows: [{ row: 'North', cells: [10], total: 10, rawKey: 'North' }], colTotals: [10], grandTotal: 10 });
    expect(response.result.rows[0].cells).toEqual([10]);
    expect(response.warnings).toEqual([]);
  });

  it('validates row/cell shape', () => {
    const warnings = validatePivotServerSideResult({ colValues: ['Jan', 'Feb'], rawColValues: ['Jan', 'Feb'], rows: [{ row: 'North', cells: [10], total: 10, rawKey: 'North' }], colTotals: [10, 0], grandTotal: 10 });
    expect(warnings.some((warning) => warning.code === 'pivot-server-side-result-invalid')).toBe(true);
  });
});
