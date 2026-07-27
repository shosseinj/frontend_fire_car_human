// src/components/ui/ag-grid-table/agGridRuntime.ts

import {
  ModuleRegistry,
  AllCommunityModule,
} from 'ag-grid-community';
import {
  RowGroupingModule,
  RowGroupingPanelModule,
  PivotModule,
  ClipboardModule,
  RangeSelectionModule,
  SetFilterModule,
  ColumnsToolPanelModule,
  FiltersToolPanelModule,
  MenuModule,
  ExcelExportModule,
  StatusBarModule,
  ServerSideRowModelModule,
  MasterDetailModule,
  IntegratedChartsModule,
} from 'ag-grid-enterprise';
import { AgChartsEnterpriseModule } from 'ag-charts-enterprise';

export type AGGridRuntimeIntegrationSeverity = 'info' | 'warning' | 'error';

export interface AGGridRuntimeIntegrationIssue {
  code: string;
  severity: AGGridRuntimeIntegrationSeverity;
  message: string;
  suggestion?: string;
}

export interface AGGridRuntimeIntegrationInput {
  isBrowser?: boolean;
  hasWindow?: boolean;
  hasDocument?: boolean;
  hasResizeObserver?: boolean;
  enterpriseLicenseConfigured?: boolean;
  enterpriseFeaturesEnabled?: boolean;
  withExcelExport?: boolean;
  withPivot?: boolean;
  withGrouping?: boolean;
  withSidebar?: boolean;
  withSavedViews?: boolean;
  withSelection?: boolean;
  autoResizeOnContainer?: boolean;
  dataLength?: number;
  columnCount?: number;
  hasStableRowId?: boolean;
}

export interface AGGridRuntimeIntegrationResult {
  ok: boolean;
  highestSeverity: AGGridRuntimeIntegrationSeverity | null;
  issues: AGGridRuntimeIntegrationIssue[];
}

type ModuleFactory<TModule> = () => TModule[];

type ModuleRegistryLike<TModule> = {
  registerModules: (modules: TModule[]) => void;
};

let modulesRegistered = false;

export function getRuntimeNow(): number {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }
  return Date.now();
}

export function isBrowserRuntime(): boolean {
  return typeof window !== 'undefined' && typeof document !== 'undefined';
}

export function hasResizeObserverSupport(): boolean {
  return typeof ResizeObserver !== 'undefined';
}

export function scheduleAGGridAnimationFrame(callback: () => void): () => void {
  if (typeof requestAnimationFrame === 'function' && typeof cancelAnimationFrame === 'function') {
    const frame = requestAnimationFrame(callback);
    return () => cancelAnimationFrame(frame);
  }

  if (typeof window !== 'undefined' && typeof window.setTimeout === 'function') {
    const timeout = window.setTimeout(callback, 0);
    return () => window.clearTimeout(timeout);
  }

  const timeout = setTimeout(callback, 0);
  return () => clearTimeout(timeout);
}

// ============================================================
// ✅ توابع ثبت ماژول‌ها - اصلاح‌شده
// ============================================================

/**
 * ثبت ماژول‌های AG Grid با پشتیبانی کامل از Pivot Enterprise
 * این تابع برای نسخه‌های v33 به بالا بهینه شده
 */
export function registerAGGridTableModules<TModule>(
  registry?: ModuleRegistryLike<TModule>,
  createModules?: ModuleFactory<TModule>,
): boolean {
  if (modulesRegistered) return false;

  if (registry && createModules) {
    registry.registerModules(createModules());
    modulesRegistered = true;
    return true;
  }

  try {
    // ثبت همه ماژول‌های مورد نیاز
    ModuleRegistry.registerModules([
      AllCommunityModule,
      RowGroupingModule,
      RowGroupingPanelModule,
      PivotModule,
      ClipboardModule,
      RangeSelectionModule,
      SetFilterModule,
      ColumnsToolPanelModule,
      FiltersToolPanelModule,
      MenuModule,
      ExcelExportModule,
      StatusBarModule,
      ServerSideRowModelModule,
      MasterDetailModule,
      IntegratedChartsModule.with(AgChartsEnterpriseModule),
    ]);

    modulesRegistered = true;
    return true;
  } catch (error) {
    console.warn('[AGGridTable] Module registration warning:', error);
    // اگر قبلاً ثبت شده باشه، خطا نده
    modulesRegistered = true;
    return true;
  }
}

// برای سازگاری با فراخوانی‌های فعلی؛ ماژول نمودار باید پیش از ساخت Grid ثبت شده باشد.
export async function ensureAGGridChartsModule(): Promise<void> {
  registerAGGridTableModules();
}

export function registerAGGridTableModulesLegacy<TModule>(
  registry: ModuleRegistryLike<TModule>,
  createModules: ModuleFactory<TModule>,
): boolean {
  if (modulesRegistered) return false;
  registry.registerModules(createModules());
  modulesRegistered = true;
  return true;
}

export function resetAGGridRuntimeModuleRegistrationForTests(): void {
  modulesRegistered = false;
}

function pushIssue(issues: AGGridRuntimeIntegrationIssue[], issue: AGGridRuntimeIntegrationIssue) {
  const key = `${issue.code}:${issue.message}`;
  if (!issues.some((item) => `${item.code}:${item.message}` === key)) issues.push(issue);
}

export function getHighestRuntimeIntegrationSeverity(
  issues: AGGridRuntimeIntegrationIssue[],
): AGGridRuntimeIntegrationSeverity | null {
  if (issues.some((issue) => issue.severity === 'error')) return 'error';
  if (issues.some((issue) => issue.severity === 'warning')) return 'warning';
  if (issues.some((issue) => issue.severity === 'info')) return 'info';
  return null;
}

export function validateAGGridRuntimeIntegration(
  input: AGGridRuntimeIntegrationInput = {},
): AGGridRuntimeIntegrationResult {
  const issues: AGGridRuntimeIntegrationIssue[] = [];
  const isBrowser = input.isBrowser ?? isBrowserRuntime();
  const hasWindow = input.hasWindow ?? typeof window !== 'undefined';
  const hasDocument = input.hasDocument ?? typeof document !== 'undefined';
  const hasResizeObserver = input.hasResizeObserver ?? hasResizeObserverSupport();
  const enterpriseFeaturesEnabled = Boolean(
    input.enterpriseFeaturesEnabled
      ?? input.withExcelExport
      ?? input.withPivot
      ?? input.withGrouping
      ?? input.withSidebar,
  );

  if (!isBrowser || !hasWindow || !hasDocument) {
    pushIssue(issues, {
      code: 'BROWSER_RUNTIME_REQUIRED',
      severity: 'error',
      message: 'AGGridTable requires a browser DOM at render time.',
      suggestion: 'Use it in a client component, lazy-load it on the client, or disable SSR for the host wrapper.',
    });
  }

  if (input.autoResizeOnContainer && !hasResizeObserver) {
    pushIssue(issues, {
      code: 'RESIZE_OBSERVER_UNAVAILABLE',
      severity: 'warning',
      message: 'Container auto-resize was requested but ResizeObserver is unavailable.',
      suggestion: 'Provide a ResizeObserver polyfill or disable autoResizeOnContainer in older browsers/test environments.',
    });
  }

  if (enterpriseFeaturesEnabled && input.enterpriseLicenseConfigured === false) {
    pushIssue(issues, {
      code: 'ENTERPRISE_LICENSE_NOT_CONFIGURED_AT_RUNTIME',
      severity: 'warning',
      message: 'Enterprise AG Grid features are enabled, but no runtime license key was detected.',
      suggestion: 'Set NEXT_PUBLIC_AG_GRID_LICENSE_KEY for licensed environments or disable Enterprise-only features in this table.',
    });
  }

  if ((input.dataLength ?? 0) > 2000 && (input.columnCount ?? 0) > 20 && !input.hasStableRowId) {
    pushIssue(issues, {
      code: 'LARGE_GRID_WITHOUT_STABLE_ROW_ID',
      severity: 'warning',
      message: 'A large client-side grid is rendered without an explicit getRowId callback.',
      suggestion: 'Provide getRowId so AG Grid can preserve row identity during refresh, selection and transactions.',
    });
  }

  if (input.withSavedViews && !hasWindow) {
    pushIssue(issues, {
      code: 'SAVED_VIEWS_NEED_BROWSER_STORAGE',
      severity: 'warning',
      message: 'Saved views rely on browser storage or a sync adapter, but window is unavailable.',
      suggestion: 'Mount saved views only in the browser or provide a backend sync adapter from the host app.',
    });
  }

  const highestSeverity = getHighestRuntimeIntegrationSeverity(issues);
  return {
    ok: highestSeverity !== 'error',
    highestSeverity,
    issues,
  };
}

export function formatRuntimeIntegrationIssues(
  issues: AGGridRuntimeIntegrationIssue[],
): string[] {
  return issues.map((issue) => {
    const suggestion = issue.suggestion ? ` Suggestion: ${issue.suggestion}` : '';
    return `[${issue.severity.toUpperCase()}] ${issue.code}: ${issue.message}${suggestion}`;
  });
}