import { describe, expect, it } from 'vitest';
import {
  formatFinalReleaseIssues,
  getFinalReleaseDecision,
  getHighestFinalReleaseSeverity,
  validateAGGridTableFinalReleaseReadiness,
} from './finalReleaseQuality';

const packageJson = {
  name: '@nikan/ag-grid-table',
  version: '1.0.0-rc.4',
  files: [
    'README-STAGE-21.md',
    'RELEASE-MANIFEST-1.0.0.json',
    'RELEASE-NOTES-1.0.0.md',
    'MIGRATION-1.0.0.md',
    'FINAL-RELEASE-CHECKLIST.md',
    'POST-RELEASE-MAINTENANCE.md',
  ],
  scripts: {
    'quality:release': 'npm run quality:final-release',
    'quality:final-release': 'node scripts/check-final-release.mjs',
    'release:final-dry-run': 'npm run quality && npm run build && npm pack --dry-run',
    'release:promotion-plan': 'node scripts/check-final-release.mjs --plan',
  },
  publishConfig: { access: 'restricted', provenance: true },
};

const manifest = {
  packageName: '@nikan/ag-grid-table',
  rcVersion: '1.0.0-rc.4',
  targetVersion: '1.0.0',
  releaseChannel: 'stable',
  requiredQualityGates: [
    'quality:package',
    'quality:api',
    'quality:docs',
    'quality:a11y',
    'quality:security',
    'quality:runtime',
    'quality:large-data',
    'quality:design',
    'quality:backend',
    'quality:performance',
    'quality:rc',
    'quality:final-release',
  ],
  requiredManualSignoffs: ['frontend-owner', 'qa-owner', 'security-owner', 'release-manager'],
  requiredArtifacts: ['npm pack artifact', 'storybook static build', 'sbom'],
  rollbackPlan: 'rollback to 1.0.0-rc.4 or previous stable package version',
};

const baseInput = {
  packageJson,
  sourceVersion: '1.0.0-rc.4',
  sourceStage: 'stable-release-candidate',
  manifest,
  releaseNotes: `Release notes
Promotion policy
Manual validation
Rollback plan`,
  migrationGuide: `Migration
Breaking changes
Upgrade checklist
Rollback`,
  finalChecklist: `Build
Runtime
Accessibility
Security
Performance
Sign-off`,
  maintenanceGuide: `Patch policy
Deprecation policy
Incident response`,
  changelog: '1.0.0 final release readiness',
  ciWorkflow: 'npm run quality:release',
  publicApiSource: 'validateAGGridTableFinalReleaseReadiness formatFinalReleaseIssues',
};

describe('final release readiness quality', () => {
  it('passes a complete final readiness package', () => {
    const result = validateAGGridTableFinalReleaseReadiness(baseInput);
    expect(result.ok).toBe(true);
    expect(result.decision).toBe('promote');
    expect(result.issues).toHaveLength(0);
  });

  it('holds when required public API is missing', () => {
    const result = validateAGGridTableFinalReleaseReadiness({ ...baseInput, publicApiSource: '' });
    expect(result.ok).toBe(false);
    expect(result.decision).toBe('hold');
    expect(result.issues.some((issue) => issue.code === 'FINAL_PUBLIC_API_MISSING')).toBe(true);
  });

  it('formats final release issues', () => {
    const lines = formatFinalReleaseIssues([{ code: 'X', severity: 'warning', message: 'Needs review.' }]);
    expect(lines[0]).toContain('WARNING X');
  });

  it('returns the highest severity and decision', () => {
    expect(getHighestFinalReleaseSeverity([{ code: 'X', severity: 'error', message: 'x' }])).toBe('error');
    expect(getFinalReleaseDecision([{ code: 'X', severity: 'warning', message: 'x' }])).toBe('needs-manual-validation');
  });
});
