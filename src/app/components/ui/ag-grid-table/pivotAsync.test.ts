import { describe, expect, it } from 'vitest';
import {
  computePivotResultAsync,
  resolvePivotComputeStrategy,
  shouldUseAsyncPivot,
  validatePivotAsyncReadiness,
} from './pivotAsync';
import type { PivotConfig } from './types';

const data = [
  { region: 'North', status: 'Open', amount: 10 },
  { region: 'North', status: 'Open', amount: 20 },
  { region: 'South', status: 'Closed', amount: 30 },
];
const config: PivotConfig = { rowFields: ['region'], colFields: ['status'], valueField: 'amount', aggFn: 'sum' };

describe('pivot async helpers', () => {
  it('keeps small pivot workloads synchronous in auto mode', () => {
    expect(resolvePivotComputeStrategy(data, config, { mode: 'auto', asyncThresholdRows: 100 })).toBe('sync');
  });

  it('detects async need for large row counts', () => {
    expect(shouldUseAsyncPivot(Array.from({ length: 25 }, (_, index) => ({ region: `R${index}`, status: 'Open', amount: index })), config, { asyncThresholdRows: 10 })).toBe(true);
  });

  it('computes pivot result through the async facade', async () => {
    const result = await computePivotResultAsync(data, config, true, true, { mode: 'sync' });
    expect(result.result?.metrics?.sourceRows).toBe(3);
    expect(result.result?.grandTotal).toBe(60);
    expect(result.cancelled).toBe(false);
  });

  it('returns worker recommendations for large matrices', () => {
    const warnings = validatePivotAsyncReadiness({ rows: 20000, estimatedCells: 100000, mode: 'cooperative', workerSupported: true });
    expect(warnings.some((warning) => warning.code === 'pivot-worker-recommended')).toBe(true);
  });
});
