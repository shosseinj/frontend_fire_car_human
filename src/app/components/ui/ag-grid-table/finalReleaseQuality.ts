// src/components/ui/ag-grid-table/finalReleaseQuality.ts

export type AGGridFinalReleaseSeverity = 'info' | 'warning' | 'error';
export type AGGridFinalReleaseDecision = 'hold' | 'promote' | 'needs-manual-validation';

export interface AGGridFinalReleaseIssue {
  code: string;
  severity: AGGridFinalReleaseSeverity;
  message: string;
  suggestion?: string;
}

export interface AGGridFinalReleaseManifest {
  packageName?: string;
  rcVersion?: string;
  targetVersion?: string;
  releaseChannel?: string;
  generatedAt?: string;
  requiredQualityGates?: string[];
  requiredManualSignoffs?: string[];
  requiredArtifacts?: string[];
  rollbackPlan?: string;
}

export interface AGGridFinalReleaseReadinessInput {
  packageJson: {
    name?: string;
    version?: string;
    files?: string[];
    scripts?: Record<string, string>;
    publishConfig?: {
      access?: string;
      provenance?: boolean;
      [key: string]: unknown;
    };
  };
  sourceVersion?: string;
  sourceStage?: string;
  manifest?: AGGridFinalReleaseManifest;
  releaseNotes?: string;
  migrationGuide?: string;
  finalChecklist?: string;
  maintenanceGuide?: string;
  changelog?: string;
  ciWorkflow?: string;
  publicApiSource?: string;
  requiredDocs?: string[];
  requiredScripts?: string[];
  expectedRcVersion?: string;
  targetVersion?: string;
}

export interface AGGridFinalReleaseReadinessResult {
  ok: boolean;
  decision: AGGridFinalReleaseDecision;
  highestSeverity: AGGridFinalReleaseSeverity | null;
  issues: AGGridFinalReleaseIssue[];
}

const DEFAULT_REQUIRED_DOCS = [
  'README-STAGE-21.md',
  'RELEASE-MANIFEST-1.0.0.json',
  'RELEASE-NOTES-1.0.0.md',
  'MIGRATION-1.0.0.md',
  'FINAL-RELEASE-CHECKLIST.md',
  'POST-RELEASE-MAINTENANCE.md',
];

const DEFAULT_REQUIRED_SCRIPTS = [
  'quality:release',
  'quality:final-release',
  'release:final-dry-run',
  'release:promotion-plan',
];

const DEFAULT_REQUIRED_QUALITY_GATES = [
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
];

const DEFAULT_REQUIRED_SIGNOFFS = [
  'frontend-owner',
  'qa-owner',
  'security-owner',
  'release-manager',
];

function pushIssue(issues: AGGridFinalReleaseIssue[], issue: AGGridFinalReleaseIssue) {
  const key = `${issue.code}:${issue.message}`;
  if (!issues.some((existing) => `${existing.code}:${existing.message}` === key)) issues.push(issue);
}

function includesAll(text: string | undefined, tokens: string[]): boolean {
  if (!text) return false;
  return tokens.every((token) => text.includes(token));
}

function hasAll(actual: string[] | undefined, required: string[]): boolean {
  const set = new Set(actual ?? []);
  return required.every((item) => set.has(item));
}

export function getHighestFinalReleaseSeverity(
  issues: AGGridFinalReleaseIssue[],
): AGGridFinalReleaseSeverity | null {
  if (issues.some((issue) => issue.severity === 'error')) return 'error';
  if (issues.some((issue) => issue.severity === 'warning')) return 'warning';
  if (issues.some((issue) => issue.severity === 'info')) return 'info';
  return null;
}

export function getFinalReleaseDecision(
  issues: AGGridFinalReleaseIssue[],
): AGGridFinalReleaseDecision {
  const highestSeverity = getHighestFinalReleaseSeverity(issues);
  if (highestSeverity === 'error') return 'hold';
  if (highestSeverity === 'warning') return 'needs-manual-validation';
  return 'promote';
}

export function validateAGGridTableFinalReleaseReadiness(
  input: AGGridFinalReleaseReadinessInput,
): AGGridFinalReleaseReadinessResult {
  const issues: AGGridFinalReleaseIssue[] = [];
  const packageJson = input.packageJson ?? {};
  const files = packageJson.files ?? [];
  const scripts = packageJson.scripts ?? {};
  const manifest = input.manifest ?? {};
  const expectedRcVersion = input.expectedRcVersion ?? '1.0.0-rc.4';
  const targetVersion = input.targetVersion ?? '1.0.0';

  if (packageJson.name !== '@nikan/ag-grid-table') {
    pushIssue(issues, {
      code: 'FINAL_PACKAGE_NAME_INVALID',
      severity: 'error',
      message: `Final release package name must be @nikan/ag-grid-table; got ${packageJson.name ?? 'missing'}.`,
      suggestion: 'Keep the internal package name stable during promotion.',
    });
  }

  if (packageJson.version !== expectedRcVersion) {
    pushIssue(issues, {
      code: 'FINAL_RC_VERSION_CHANGED',
      severity: 'warning',
      message: `Final readiness package should be based on ${expectedRcVersion}; got ${packageJson.version ?? 'missing'}.`,
      suggestion: 'Cut a new RC first if code changes after this readiness package.',
    });
  }

  if (input.sourceVersion && input.sourceVersion !== packageJson.version) {
    pushIssue(issues, {
      code: 'FINAL_SOURCE_VERSION_MISMATCH',
      severity: 'error',
      message: `version.ts source version ${input.sourceVersion} does not match package.json ${packageJson.version ?? 'missing'}.`,
      suggestion: 'Synchronize AG_GRID_TABLE_VERSION and package.json before release.',
    });
  }

  if (input.sourceStage !== 'stable-release-candidate') {
    pushIssue(issues, {
      code: 'FINAL_SOURCE_STAGE_UNEXPECTED',
      severity: 'warning',
      message: `Expected source stage stable-release-candidate before final promotion; got ${input.sourceStage ?? 'missing'}.`,
      suggestion: 'Final readiness should promote a stable RC, not a staged development build.',
    });
  }

  if (packageJson.publishConfig?.access !== 'restricted') {
    pushIssue(issues, {
      code: 'FINAL_PUBLISH_ACCESS_INVALID',
      severity: 'error',
      message: 'Final release publishConfig.access must remain restricted.',
      suggestion: 'Use private/internal registry distribution for the first stable release.',
    });
  }

  if (packageJson.publishConfig?.provenance !== true) {
    pushIssue(issues, {
      code: 'FINAL_PROVENANCE_DISABLED',
      severity: 'warning',
      message: 'Final release package provenance is not enabled.',
      suggestion: 'Enable npm provenance for traceable publish events.',
    });
  }

  for (const scriptName of input.requiredScripts ?? DEFAULT_REQUIRED_SCRIPTS) {
    if (!scripts[scriptName]) {
      pushIssue(issues, {
        code: 'FINAL_SCRIPT_MISSING',
        severity: 'error',
        message: `Final release readiness is missing script ${scriptName}.`,
        suggestion: 'Wire final release scripts into package.json before sign-off.',
      });
    }
  }

  if (!scripts['quality:release']?.includes('quality:final-release')) {
    pushIssue(issues, {
      code: 'FINAL_GATE_NOT_WIRED',
      severity: 'error',
      message: 'quality:release does not include quality:final-release.',
      suggestion: 'The final readiness gate must run with the aggregate release quality gate.',
    });
  }

  for (const docName of input.requiredDocs ?? DEFAULT_REQUIRED_DOCS) {
    if (!files.includes(docName)) {
      pushIssue(issues, {
        code: 'FINAL_DOC_NOT_PACKAGED',
        severity: 'warning',
        message: `Final release documentation is not included in package files: ${docName}.`,
        suggestion: 'Include final release docs in the package allow-list so release managers can review them from the artifact.',
      });
    }
  }

  if (manifest.packageName !== '@nikan/ag-grid-table') {
    pushIssue(issues, {
      code: 'FINAL_MANIFEST_PACKAGE_INVALID',
      severity: 'error',
      message: 'Release manifest packageName is missing or invalid.',
      suggestion: 'Set packageName to @nikan/ag-grid-table in RELEASE-MANIFEST-1.0.0.json.',
    });
  }

  if (manifest.rcVersion !== expectedRcVersion || manifest.targetVersion !== targetVersion) {
    pushIssue(issues, {
      code: 'FINAL_MANIFEST_VERSION_INVALID',
      severity: 'error',
      message: `Release manifest must map ${expectedRcVersion} to ${targetVersion}.`,
      suggestion: 'Review rcVersion and targetVersion in the release manifest.',
    });
  }

  if (!hasAll(manifest.requiredQualityGates, DEFAULT_REQUIRED_QUALITY_GATES)) {
    pushIssue(issues, {
      code: 'FINAL_MANIFEST_QUALITY_GATES_INCOMPLETE',
      severity: 'warning',
      message: 'Release manifest does not list all required quality gates.',
      suggestion: 'Record every quality gate that must pass before stable promotion.',
    });
  }

  if (!hasAll(manifest.requiredManualSignoffs, DEFAULT_REQUIRED_SIGNOFFS)) {
    pushIssue(issues, {
      code: 'FINAL_MANIFEST_SIGNOFFS_INCOMPLETE',
      severity: 'warning',
      message: 'Release manifest does not list all required manual sign-offs.',
      suggestion: 'Require frontend, QA, security and release-manager approval before publishing stable.',
    });
  }

  if (!manifest.rollbackPlan?.includes('rollback')) {
    pushIssue(issues, {
      code: 'FINAL_ROLLBACK_PLAN_MISSING',
      severity: 'warning',
      message: 'Release manifest does not include a clear rollback plan.',
      suggestion: 'Document the rollback command and adoption rollback procedure.',
    });
  }

  if (!includesAll(input.releaseNotes, ['Release notes', 'Promotion policy', 'Manual validation', 'Rollback plan'])) {
    pushIssue(issues, {
      code: 'FINAL_RELEASE_NOTES_INCOMPLETE',
      severity: 'warning',
      message: 'Final release notes are missing required release management sections.',
      suggestion: 'Document release notes, promotion policy, manual validation and rollback plan.',
    });
  }

  if (!includesAll(input.migrationGuide, ['Migration', 'Breaking changes', 'Upgrade checklist', 'Rollback'])) {
    pushIssue(issues, {
      code: 'FINAL_MIGRATION_GUIDE_INCOMPLETE',
      severity: 'warning',
      message: 'Final migration guide is missing required upgrade/rollback sections.',
      suggestion: 'Document exact upgrade and rollback steps for consuming projects.',
    });
  }

  if (!includesAll(input.finalChecklist, ['Build', 'Runtime', 'Accessibility', 'Security', 'Performance', 'Sign-off'])) {
    pushIssue(issues, {
      code: 'FINAL_CHECKLIST_INCOMPLETE',
      severity: 'warning',
      message: 'Final release checklist does not cover all required validation areas.',
      suggestion: 'Cover build, runtime, accessibility, security, performance and sign-off criteria.',
    });
  }

  if (!includesAll(input.maintenanceGuide, ['Patch policy', 'Deprecation policy', 'Incident response'])) {
    pushIssue(issues, {
      code: 'FINAL_MAINTENANCE_GUIDE_INCOMPLETE',
      severity: 'warning',
      message: 'Post-release maintenance guide is missing required policy sections.',
      suggestion: 'Define patch, deprecation and incident-response policy before stable adoption.',
    });
  }

  if (!input.ciWorkflow?.includes('quality:release')) {
    pushIssue(issues, {
      code: 'FINAL_CI_GATE_MISSING',
      severity: 'warning',
      message: 'CI workflow does not run quality:release.',
      suggestion: 'CI must execute aggregate quality before packaging or publishing.',
    });
  }

  if (!input.publicApiSource?.includes('validateAGGridTableFinalReleaseReadiness')) {
    pushIssue(issues, {
      code: 'FINAL_PUBLIC_API_MISSING',
      severity: 'error',
      message: 'Public API does not export final release readiness helpers.',
      suggestion: 'Export the final release quality helpers from index.tsx and public-api.ts.',
    });
  }

  const highestSeverity = getHighestFinalReleaseSeverity(issues);
  return {
    ok: highestSeverity !== 'error',
    decision: getFinalReleaseDecision(issues),
    highestSeverity,
    issues,
  };
}

export function formatFinalReleaseIssues(issues: AGGridFinalReleaseIssue[]): string[] {
  return issues.map((issue) => {
    const suggestion = issue.suggestion ? ` Suggestion: ${issue.suggestion}` : '';
    return `${issue.severity.toUpperCase()} ${issue.code}: ${issue.message}${suggestion}`;
  });
}
