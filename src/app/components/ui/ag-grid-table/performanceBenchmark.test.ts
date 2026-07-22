import { describe, expect, it } from 'vitest';
import {
  createStandardAGGridBenchmarkScenarios,
  evaluateAGGridBenchmarkScenario,
  formatAGGridBenchmarkSuite,
  runAGGridBenchmarkSuite,
} from './performanceBenchmark';

describe('performanceBenchmark', () => {
  it('marks very large client-side scenarios as not ok', () => {
    const result = evaluateAGGridBenchmarkScenario({
      name: 'huge client table',
      rowCount: 60000,
      columnCount: 50,
      rowModelType: 'clientSide',
    });

    expect(result.ok).toBe(false);
    expect(result.recommendedRowModelType).toBe('serverSide');
    expect(result.issues.some((issue) => issue.code === 'CLIENT_SIDE_VERY_LARGE_DATASET')).toBe(true);
  });

  it('keeps the standard server-side large scenario releasable', () => {
    const suite = runAGGridBenchmarkSuite(createStandardAGGridBenchmarkScenarios());
    const serverSide = suite.results.find((scenario) => scenario.rowModelType === 'serverSide');

    expect(serverSide).toBeTruthy();
    expect(serverSide?.profile).toBe('server-side');
    expect(formatAGGridBenchmarkSuite(suite).join('\n')).toContain('Benchmark suite');
  });
});
