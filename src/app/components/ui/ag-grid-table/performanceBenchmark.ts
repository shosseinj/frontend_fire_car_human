// src/components/ui/ag-grid-table/performanceBenchmark.ts

import type { AGGridPerformanceBudget } from './gridTelemetry';
import { evaluateAGGridPerformanceBudget } from './gridTelemetry';
import type { AGGridServerSideRowModelType } from './serverSideData';

export type AGGridBenchmarkSeverity = 'info' | 'warning' | 'error';
export type AGGridBenchmarkProfile = 'small' | 'medium' | 'large' | 'very-large' | 'server-side';

export interface AGGridBenchmarkScenario {
  name: string;
  rowCount: number;
  columnCount: number;
  rowModelType?: AGGridServerSideRowModelType;
  visibleColumnCount?: number;
  customRendererColumnCount?: number;
  averageCellRendererCostMs?: number;
  estimatedInitialRenderMs?: number;
  deviceMemoryGb?: number;
  performanceBudget?: AGGridPerformanceBudget;
}

export interface AGGridBenchmarkIssue {
  code: string;
  severity: AGGridBenchmarkSeverity;
  message: string;
  suggestion?: string;
  actual?: number;
  budget?: number;
}

export interface AGGridBenchmarkResult {
  name: string;
  profile: AGGridBenchmarkProfile;
  rowModelType: AGGridServerSideRowModelType;
  rowCount: number;
  columnCount: number;
  visibleColumnCount: number;
  cellCount: number;
  visibleCellCount: number;
  estimatedInitialRenderMs: number;
  estimatedClientMemoryMb: number;
  rendererCostScore: number;
  recommendedRowModelType: AGGridServerSideRowModelType;
  highestSeverity: AGGridBenchmarkSeverity | null;
  ok: boolean;
  issues: AGGridBenchmarkIssue[];
}

export interface AGGridBenchmarkSuiteResult {
  ok: boolean;
  highestSeverity: AGGridBenchmarkSeverity | null;
  results: AGGridBenchmarkResult[];
  summary: {
    totalScenarios: number;
    errorCount: number;
    warningCount: number;
    maxEstimatedInitialRenderMs: number;
    maxEstimatedClientMemoryMb: number;
    heaviestScenarioName?: string;
  };
}

const DEFAULT_VISIBLE_COLUMNS = 24;
const BYTES_PER_CELL_ESTIMATE = 72;
const BASE_RENDER_MS = 180;
const ROW_RENDER_FACTOR_MS = 0.018;
const CELL_RENDER_FACTOR_MS = 0.0035;
const CUSTOM_RENDERER_FACTOR_MS = 0.09;
const LARGE_CLIENT_ROW_THRESHOLD = 5000;
const VERY_LARGE_CLIENT_ROW_THRESHOLD = 50000;
const MEMORY_WARNING_MB = 128;
const MEMORY_ERROR_MB = 512;

function finiteNumber(value: unknown, fallback: number): number {
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : fallback;
}

function clampPositiveInteger(value: unknown, fallback: number): number {
  return Math.max(0, Math.floor(finiteNumber(value, fallback)));
}

function getProfile(rowCount: number, rowModelType: AGGridServerSideRowModelType): AGGridBenchmarkProfile {
  if (rowModelType === 'serverSide') return 'server-side';
  if (rowCount >= VERY_LARGE_CLIENT_ROW_THRESHOLD) return 'very-large';
  if (rowCount >= LARGE_CLIENT_ROW_THRESHOLD) return 'large';
  if (rowCount >= 1000) return 'medium';
  return 'small';
}

function getHighestBenchmarkSeverity(issues: AGGridBenchmarkIssue[]): AGGridBenchmarkSeverity | null {
  if (issues.some((issue) => issue.severity === 'error')) return 'error';
  if (issues.some((issue) => issue.severity === 'warning')) return 'warning';
  if (issues.some((issue) => issue.severity === 'info')) return 'info';
  return null;
}

export function estimateAGGridInitialRenderMs(scenario: AGGridBenchmarkScenario): number {
  if (typeof scenario.estimatedInitialRenderMs === 'number') return Math.max(0, Math.round(scenario.estimatedInitialRenderMs));

  const rowCount = clampPositiveInteger(scenario.rowCount, 0);
  const columnCount = clampPositiveInteger(scenario.visibleColumnCount ?? scenario.columnCount, DEFAULT_VISIBLE_COLUMNS);
  const rendererColumnCount = clampPositiveInteger(scenario.customRendererColumnCount, 0);
  const rendererCost = Math.max(0, finiteNumber(scenario.averageCellRendererCostMs, 0));
  const visibleCellCount = rowCount * Math.max(1, Math.min(columnCount, scenario.columnCount || columnCount));

  return Math.round(
    BASE_RENDER_MS
    + rowCount * ROW_RENDER_FACTOR_MS
    + visibleCellCount * CELL_RENDER_FACTOR_MS
    + rowCount * rendererColumnCount * (CUSTOM_RENDERER_FACTOR_MS + rendererCost),
  );
}

export function estimateAGGridClientMemoryMb(rowCount: number, columnCount: number): number {
  const cellCount = clampPositiveInteger(rowCount, 0) * clampPositiveInteger(columnCount, 0);
  return Math.round((cellCount * BYTES_PER_CELL_ESTIMATE) / (1024 * 1024));
}

export function evaluateAGGridBenchmarkScenario(
  scenario: AGGridBenchmarkScenario,
): AGGridBenchmarkResult {
  const rowCount = clampPositiveInteger(scenario.rowCount, 0);
  const columnCount = clampPositiveInteger(scenario.columnCount, 0);
  const rowModelType = scenario.rowModelType ?? 'clientSide';
  const visibleColumnCount = Math.max(1, Math.min(
    columnCount || DEFAULT_VISIBLE_COLUMNS,
    clampPositiveInteger(scenario.visibleColumnCount, Math.min(columnCount || DEFAULT_VISIBLE_COLUMNS, DEFAULT_VISIBLE_COLUMNS)),
  ));
  const cellCount = rowCount * columnCount;
  const visibleCellCount = rowCount * visibleColumnCount;
  const estimatedInitialRenderMs = estimateAGGridInitialRenderMs({ ...scenario, visibleColumnCount });
  const estimatedClientMemoryMb = estimateAGGridClientMemoryMb(rowCount, columnCount);
  const customRendererColumnCount = clampPositiveInteger(scenario.customRendererColumnCount, 0);
  const rendererCostScore = Math.round(rowCount * customRendererColumnCount * Math.max(0.001, finiteNumber(scenario.averageCellRendererCostMs, 0.02)));
  const recommendedRowModelType: AGGridServerSideRowModelType = rowCount >= LARGE_CLIENT_ROW_THRESHOLD ? 'serverSide' : 'clientSide';
  const issues: AGGridBenchmarkIssue[] = [];

  for (const budgetWarning of evaluateAGGridPerformanceBudget({
    rowCount,
    columnCount,
    cellCount,
    initialRenderMs: estimatedInitialRenderMs,
  }, scenario.performanceBudget)) {
    issues.push({
      code: budgetWarning.code,
      severity: 'warning',
      message: budgetWarning.message,
      suggestion: budgetWarning.suggestion,
      actual: budgetWarning.actual,
      budget: budgetWarning.budget,
    });
  }

  if (rowModelType === 'clientSide' && rowCount >= VERY_LARGE_CLIENT_ROW_THRESHOLD) {
    issues.push({
      code: 'CLIENT_SIDE_VERY_LARGE_DATASET',
      severity: 'error',
      message: `Client-side mode is not recommended for ${rowCount.toLocaleString('en-US')} rows.`,
      suggestion: 'Use server-side row model with backend pagination/block loading before release.',
      actual: rowCount,
      budget: VERY_LARGE_CLIENT_ROW_THRESHOLD,
    });
  } else if (rowModelType === 'clientSide' && rowCount >= LARGE_CLIENT_ROW_THRESHOLD) {
    issues.push({
      code: 'CLIENT_SIDE_LARGE_DATASET',
      severity: 'warning',
      message: `Client-side mode may become expensive for ${rowCount.toLocaleString('en-US')} rows.`,
      suggestion: 'Benchmark real renderers and consider server-side row model for this scenario.',
      actual: rowCount,
      budget: LARGE_CLIENT_ROW_THRESHOLD,
    });
  }

  if (estimatedClientMemoryMb >= MEMORY_ERROR_MB) {
    issues.push({
      code: 'CLIENT_MEMORY_ERROR_BUDGET_EXCEEDED',
      severity: rowModelType === 'clientSide' ? 'error' : 'warning',
      message: `Estimated client memory footprint is about ${estimatedClientMemoryMb}MB.`,
      suggestion: 'Reduce default visible columns, avoid keeping full datasets in React state, and use server-side blocks.',
      actual: estimatedClientMemoryMb,
      budget: MEMORY_ERROR_MB,
    });
  } else if (estimatedClientMemoryMb >= MEMORY_WARNING_MB) {
    issues.push({
      code: 'CLIENT_MEMORY_WARNING_BUDGET_EXCEEDED',
      severity: 'warning',
      message: `Estimated client memory footprint is about ${estimatedClientMemoryMb}MB.`,
      suggestion: 'Validate this scenario on low-memory devices and consider server-side mode.',
      actual: estimatedClientMemoryMb,
      budget: MEMORY_WARNING_MB,
    });
  }

  if ((scenario.deviceMemoryGb ?? 8) <= 4 && estimatedClientMemoryMb >= 96) {
    issues.push({
      code: 'LOW_MEMORY_DEVICE_RISK',
      severity: 'warning',
      message: 'This benchmark scenario may be risky on devices with 4GB RAM or less.',
      suggestion: 'Use a smaller default page/block size and avoid heavy cell renderers on low-memory devices.',
      actual: scenario.deviceMemoryGb,
      budget: 4,
    });
  }

  if (customRendererColumnCount >= 6 && rowModelType === 'clientSide') {
    issues.push({
      code: 'HEAVY_RENDERER_SURFACE',
      severity: 'warning',
      message: `${customRendererColumnCount} custom-renderer columns are enabled in a client-side scenario.`,
      suggestion: 'Memoize renderers, avoid inline functions, and keep renderer output lightweight.',
      actual: customRendererColumnCount,
      budget: 5,
    });
  }

  const highestSeverity = getHighestBenchmarkSeverity(issues);

  return {
    name: scenario.name,
    profile: getProfile(rowCount, rowModelType),
    rowModelType,
    rowCount,
    columnCount,
    visibleColumnCount,
    cellCount,
    visibleCellCount,
    estimatedInitialRenderMs,
    estimatedClientMemoryMb,
    rendererCostScore,
    recommendedRowModelType,
    highestSeverity,
    ok: highestSeverity !== 'error',
    issues,
  };
}

export function runAGGridBenchmarkSuite(
  scenarios: AGGridBenchmarkScenario[],
): AGGridBenchmarkSuiteResult {
  const results = scenarios.map(evaluateAGGridBenchmarkScenario);
  const highestSeverity = getHighestBenchmarkSeverity(results.flatMap((result) => result.issues));
  const heaviest = [...results].sort((a, b) => b.estimatedInitialRenderMs - a.estimatedInitialRenderMs)[0];

  return {
    ok: highestSeverity !== 'error',
    highestSeverity,
    results,
    summary: {
      totalScenarios: results.length,
      errorCount: results.reduce((count, result) => count + result.issues.filter((issue) => issue.severity === 'error').length, 0),
      warningCount: results.reduce((count, result) => count + result.issues.filter((issue) => issue.severity === 'warning').length, 0),
      maxEstimatedInitialRenderMs: Math.max(0, ...results.map((result) => result.estimatedInitialRenderMs)),
      maxEstimatedClientMemoryMb: Math.max(0, ...results.map((result) => result.estimatedClientMemoryMb)),
      heaviestScenarioName: heaviest?.name,
    },
  };
}

export function formatAGGridBenchmarkResult(result: AGGridBenchmarkResult): string[] {
  const header = `${result.name}: ${result.rowCount.toLocaleString('en-US')} rows × ${result.columnCount.toLocaleString('en-US')} columns, estimated ${result.estimatedInitialRenderMs}ms initial readiness, ~${result.estimatedClientMemoryMb}MB client memory.`;
  const issueLines = result.issues.map((issue) => {
    const suggestion = issue.suggestion ? ` Suggestion: ${issue.suggestion}` : '';
    return `${issue.severity.toUpperCase()} ${issue.code}: ${issue.message}${suggestion}`;
  });
  return [header, ...issueLines];
}

export function formatAGGridBenchmarkSuite(result: AGGridBenchmarkSuiteResult): string[] {
  return [
    `Benchmark suite: ${result.summary.totalScenarios} scenarios, ${result.summary.errorCount} errors, ${result.summary.warningCount} warnings.`,
    `Heaviest scenario: ${result.summary.heaviestScenarioName ?? 'n/a'} (${result.summary.maxEstimatedInitialRenderMs}ms, ~${result.summary.maxEstimatedClientMemoryMb}MB).`,
    ...result.results.flatMap((scenario) => formatAGGridBenchmarkResult(scenario)),
  ];
}

export function createStandardAGGridBenchmarkScenarios(
  overrides: Partial<AGGridBenchmarkScenario> = {},
): AGGridBenchmarkScenario[] {
  return [
    { name: 'Small interactive table', rowCount: 250, columnCount: 12, visibleColumnCount: 12, ...overrides },
    { name: 'Medium operational dashboard', rowCount: 2500, columnCount: 24, visibleColumnCount: 18, ...overrides },
    { name: 'Large client-side stress scenario', rowCount: 10000, columnCount: 36, visibleColumnCount: 24, customRendererColumnCount: 4, ...overrides },
    { name: 'Very large server-side scenario', rowCount: 100000, columnCount: 48, visibleColumnCount: 24, rowModelType: 'serverSide', ...overrides },
  ];
}
