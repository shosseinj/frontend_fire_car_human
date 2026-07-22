import { describe, expect, it } from 'vitest';
import {
  formatRuntimeIntegrationIssues,
  getHighestRuntimeIntegrationSeverity,
  registerAGGridTableModules,
  resetAGGridRuntimeModuleRegistrationForTests,
  validateAGGridRuntimeIntegration,
} from './agGridRuntime';

describe('agGridRuntime', () => {
  it('reports browser runtime errors when DOM APIs are unavailable', () => {
    const result = validateAGGridRuntimeIntegration({ isBrowser: false, hasWindow: false, hasDocument: false });
    expect(result.ok).toBe(false);
    expect(result.highestSeverity).toBe('error');
    expect(result.issues.some((issue) => issue.code === 'BROWSER_RUNTIME_REQUIRED')).toBe(true);
  });

  it('warns when enterprise features are enabled without a runtime license', () => {
    const result = validateAGGridRuntimeIntegration({
      isBrowser: true,
      hasWindow: true,
      hasDocument: true,
      enterpriseLicenseConfigured: false,
      withExcelExport: true,
    });

    expect(result.ok).toBe(true);
    expect(result.issues.some((issue) => issue.code === 'ENTERPRISE_LICENSE_NOT_CONFIGURED_AT_RUNTIME')).toBe(true);
  });

  it('formats runtime issues for CI and host diagnostics', () => {
    const lines = formatRuntimeIntegrationIssues([
      { code: 'TEST', severity: 'warning', message: 'Message', suggestion: 'Fix it.' },
    ]);

    expect(lines[0]).toContain('[WARNING] TEST');
    expect(getHighestRuntimeIntegrationSeverity([{ code: 'A', severity: 'info', message: 'a' }])).toBe('info');
  });

  it('registers AG Grid modules only once', () => {
    resetAGGridRuntimeModuleRegistrationForTests();
    let calls = 0;
    const registry = { registerModules: (_modules: string[]) => { calls += 1; } };

    expect(registerAGGridTableModules(registry, () => ['a'])).toBe(true);
    expect(registerAGGridTableModules(registry, () => ['b'])).toBe(false);
    expect(calls).toBe(1);
  });
});
