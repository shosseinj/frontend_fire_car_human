import { describe, expect, it } from 'vitest';
import {
  createBackendIntegrationContext,
  evaluateAGGridBackendIntegrationReadiness,
  formatBackendIntegrationIssues,
  normalizeBackendGridViewsResponse,
} from './backendIntegration';

describe('backendIntegration', () => {
  it('warns when backend integration has no http client', () => {
    const result = evaluateAGGridBackendIntegrationReadiness({ enabled: true, hasHttpClient: false });
    expect(result.highestSeverity).toBe('error');
    expect(result.issues.some((issue) => issue.code === 'BACKEND_ENABLED_WITHOUT_HTTP_CLIENT')).toBe(true);
  });

  it('detects missing endpoints for requested sync features', () => {
    const result = evaluateAGGridBackendIntegrationReadiness({
      enabled: true,
      hasHttpClient: true,
      tableId: 'orders',
      withSavedViews: true,
      syncPreferencesOnMount: true,
      telemetryEnabled: true,
      endpoints: {},
    });
    expect(result.issues.map((issue) => issue.code)).toContain('SAVED_VIEWS_ENDPOINT_MISSING');
    expect(result.issues.map((issue) => issue.code)).toContain('PREFERENCES_ENDPOINT_MISSING');
    expect(result.issues.map((issue) => issue.code)).toContain('TELEMETRY_ENDPOINT_MISSING');
  });

  it('normalizes common backend saved-view envelopes', () => {
    expect(normalizeBackendGridViewsResponse({ views: [{ id: '1', name: 'Default' }] })).toHaveLength(1);
    expect(normalizeBackendGridViewsResponse({ items: [{ id: '2', name: 'Compact' }] })[0]?.id).toBe('2');
  });

  it('creates a stable backend context', () => {
    expect(createBackendIntegrationContext('orders', { userId: 'u1' })).toEqual({ tableId: 'orders', userId: 'u1' });
  });

  it('formats backend integration issues', () => {
    const result = evaluateAGGridBackendIntegrationReadiness({ enabled: true, hasHttpClient: false });
    expect(formatBackendIntegrationIssues(result.issues)[0]).toContain('BACKEND_ENABLED_WITHOUT_HTTP_CLIENT');
  });
});
