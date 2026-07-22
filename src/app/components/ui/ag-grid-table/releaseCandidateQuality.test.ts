import { describe, expect, it } from 'vitest';
import { getReleaseCandidateVersionChannel, validateAGGridTableReleaseCandidate } from './releaseCandidateQuality';

const basePackageJson = {
  name: '@nikan/ag-grid-table',
  version: '1.0.0-rc.4',
  files: [
    'README-STAGE-20.md',
    'RELEASE-NOTES-1.0.0-rc.4.md',
    'MIGRATION-1.0.0-rc.4.md',
    'RC-ACCEPTANCE-CHECKLIST.md',
    'API-STABILITY.md',
  ],
  scripts: {
    'quality:package': 'node scripts/verify-package.mjs',
    'quality:api': 'node scripts/check-public-api.mjs',
    'quality:docs': 'node scripts/check-docs.mjs',
    'quality:a11y': 'node scripts/check-accessibility.mjs',
    'quality:security': 'node scripts/check-security.mjs',
    'quality:runtime': 'node scripts/check-runtime-integration.mjs',
    'quality:large-data': 'node scripts/check-large-data.mjs',
    'quality:design': 'node scripts/check-design-system.mjs',
    'quality:backend': 'node scripts/check-backend-integration.mjs',
    'quality:performance': 'node scripts/check-performance-benchmark.mjs',
    'quality:rc': 'node scripts/check-release-candidate.mjs',
    'quality:release': 'npm run quality:performance && npm run quality:rc',
  },
  publishConfig: {
    access: 'restricted',
    provenance: true,
  },
};

const validInput = {
  packageJson: basePackageJson,
  sourceVersion: '1.0.0-rc.4',
  sourceStage: 'stable-release-candidate',
  changelog: '## 1.0.0-rc.4 — Native Pivot Side-Bar Tabs / Stable Release Candidate',
  releaseNotes: '# Release notes\n## Known limitations\n## Promotion criteria',
  migrationGuide: '# Migration\n## Breaking changes\n## Upgrade checklist',
  acceptanceChecklist: '# Checklist\nBuild\nRuntime\nAccessibility\nSecurity\nPerformance',
  apiStabilityGuide: '# API\nStable public API\nDeprecated\nInternal',
  publicApiSource: 'AGGridTable useAGGridData validateAGGridConfig validateAGGridRuntimeIntegration evaluateAGGridLargeDataReadiness resolveAGGridTableDesignOptions evaluateAGGridBackendIntegrationReadiness evaluateAGGridBenchmarkScenario validateAGGridTableReleaseCandidate',
  ciWorkflow: 'npm run quality:release',
};

describe('release candidate quality', () => {
  it('classifies release channels', () => {
    expect(getReleaseCandidateVersionChannel('1.0.0-stage.19')).toBe('stage');
    expect(getReleaseCandidateVersionChannel('1.0.0-rc.4')).toBe('rc');
    expect(getReleaseCandidateVersionChannel('1.0.0')).toBe('stable');
  });

  it('accepts the locked rc package contract', () => {
    const result = validateAGGridTableReleaseCandidate(validInput);
    expect(result.ok).toBe(true);
    expect(result.channel).toBe('rc');
    expect(result.issues).toHaveLength(0);
  });

  it('rejects stage versions for the rc gate', () => {
    const result = validateAGGridTableReleaseCandidate({
      ...validInput,
      packageJson: { ...basePackageJson, version: '1.0.0-stage.19' },
      sourceVersion: '1.0.0-stage.19',
    });
    expect(result.ok).toBe(false);
    expect(result.issues.some((issue) => issue.code === 'RC_VERSION_CHANNEL_INVALID')).toBe(true);
  });
});
