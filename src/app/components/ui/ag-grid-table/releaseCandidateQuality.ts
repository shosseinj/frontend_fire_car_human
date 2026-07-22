// src/components/ui/ag-grid-table/releaseCandidateQuality.ts

export type AGGridReleaseCandidateSeverity = 'info' | 'warning' | 'error';

export type AGGridReleaseChannel = 'stage' | 'rc' | 'stable' | 'unknown';

export interface AGGridReleaseCandidateIssue {
  code: string;
  severity: AGGridReleaseCandidateSeverity;
  message: string;
  suggestion?: string;
}

export interface AGGridReleaseCandidateInput {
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
    peerDependencies?: Record<string, string>;
  };
  sourceVersion?: string;
  sourceStage?: string;
  changelog?: string;
  releaseNotes?: string;
  migrationGuide?: string;
  acceptanceChecklist?: string;
  apiStabilityGuide?: string;
  publicApiSource?: string;
  ciWorkflow?: string;
  requiredDocs?: string[];
  requiredQualityScripts?: string[];
  expectedVersion?: string;
  expectedStage?: string;
}

export interface AGGridReleaseCandidateResult {
  ok: boolean;
  channel: AGGridReleaseChannel;
  highestSeverity: AGGridReleaseCandidateSeverity | null;
  issues: AGGridReleaseCandidateIssue[];
}

const DEFAULT_REQUIRED_DOCS = [
  'README-STAGE-20.md',
  'RELEASE-NOTES-1.0.0-rc.4.md',
  'MIGRATION-1.0.0-rc.4.md',
  'RC-ACCEPTANCE-CHECKLIST.md',
  'API-STABILITY.md',
];

const DEFAULT_REQUIRED_QUALITY_SCRIPTS = [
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
];

const DEFAULT_PUBLIC_API_TOKENS = [
  'AGGridTable',
  'useAGGridData',
  'validateAGGridConfig',
  'validateAGGridRuntimeIntegration',
  'evaluateAGGridLargeDataReadiness',
  'resolveAGGridTableDesignOptions',
  'evaluateAGGridBackendIntegrationReadiness',
  'evaluateAGGridBenchmarkScenario',
  'validateAGGridTableReleaseCandidate',
];

function pushIssue(issues: AGGridReleaseCandidateIssue[], issue: AGGridReleaseCandidateIssue) {
  const key = `${issue.code}:${issue.message}`;
  if (!issues.some((existing) => `${existing.code}:${existing.message}` === key)) issues.push(issue);
}

export function getReleaseCandidateVersionChannel(version: string | undefined): AGGridReleaseChannel {
  if (!version) return 'unknown';
  if (/^\d+\.\d+\.\d+$/.test(version)) return 'stable';
  if (/^\d+\.\d+\.\d+-rc\.\d+$/.test(version)) return 'rc';
  if (/^\d+\.\d+\.\d+-stage\.\d+$/.test(version)) return 'stage';
  return 'unknown';
}

export function getHighestReleaseCandidateSeverity(
  issues: AGGridReleaseCandidateIssue[],
): AGGridReleaseCandidateSeverity | null {
  if (issues.some((issue) => issue.severity === 'error')) return 'error';
  if (issues.some((issue) => issue.severity === 'warning')) return 'warning';
  if (issues.some((issue) => issue.severity === 'info')) return 'info';
  return null;
}

function textIncludesAll(text: string | undefined, tokens: string[]): boolean {
  if (!text) return false;
  return tokens.every((token) => text.includes(token));
}

export function validateAGGridTableReleaseCandidate(
  input: AGGridReleaseCandidateInput,
): AGGridReleaseCandidateResult {
  const issues: AGGridReleaseCandidateIssue[] = [];
  const packageJson = input.packageJson ?? {};
  const version = packageJson.version;
  const channel = getReleaseCandidateVersionChannel(version);
  const expectedVersion = input.expectedVersion ?? '1.0.0-rc.4';
  const expectedStage = input.expectedStage ?? 'stable-release-candidate';
  const files = packageJson.files ?? [];
  const scripts = packageJson.scripts ?? {};

  if (packageJson.name !== '@nikan/ag-grid-table') {
    pushIssue(issues, {
      code: 'RC_PACKAGE_NAME_NOT_LOCKED',
      severity: 'error',
      message: `Release candidate package name must be @nikan/ag-grid-table; got ${packageJson.name ?? 'missing'}.`,
      suggestion: 'Do not rename the package between RC validation and internal publish.',
    });
  }

  if (version !== expectedVersion) {
    pushIssue(issues, {
      code: 'RC_VERSION_NOT_LOCKED',
      severity: 'error',
      message: `Release candidate version must be ${expectedVersion}; got ${version ?? 'missing'}.`,
      suggestion: 'Update package.json and version.ts together before cutting the RC artifact.',
    });
  }

  if (input.sourceVersion && input.sourceVersion !== version) {
    pushIssue(issues, {
      code: 'RC_SOURCE_VERSION_MISMATCH',
      severity: 'error',
      message: `version.ts source version ${input.sourceVersion} does not match package.json ${version ?? 'missing'}.`,
      suggestion: 'Keep AG_GRID_TABLE_VERSION synchronized with package.json.',
    });
  }

  if (input.sourceStage !== expectedStage) {
    pushIssue(issues, {
      code: 'RC_STAGE_NOT_LOCKED',
      severity: 'error',
      message: `Release candidate stage must be ${expectedStage}; got ${input.sourceStage ?? 'missing'}.`,
      suggestion: 'Set AG_GRID_TABLE_STAGE to stable-release-candidate.',
    });
  }

  if (channel !== 'rc') {
    pushIssue(issues, {
      code: 'RC_VERSION_CHANNEL_INVALID',
      severity: 'error',
      message: `Version ${version ?? 'missing'} is not an rc semver channel.`,
      suggestion: 'Use a version such as 1.0.0-rc.4 before the final stable tag.',
    });
  }

  if (packageJson.publishConfig?.access !== 'restricted') {
    pushIssue(issues, {
      code: 'RC_PUBLISH_ACCESS_NOT_RESTRICTED',
      severity: 'error',
      message: 'Release candidate publishConfig.access must be restricted.',
      suggestion: 'Keep internal distribution controlled through the private registry.',
    });
  }

  if (packageJson.publishConfig?.provenance !== true) {
    pushIssue(issues, {
      code: 'RC_PUBLISH_PROVENANCE_DISABLED',
      severity: 'warning',
      message: 'Release candidate publishConfig.provenance is not enabled.',
      suggestion: 'Enable provenance for traceable CI publishing.',
    });
  }

  for (const scriptName of input.requiredQualityScripts ?? DEFAULT_REQUIRED_QUALITY_SCRIPTS) {
    if (!scripts[scriptName]) {
      pushIssue(issues, {
        code: 'RC_QUALITY_SCRIPT_MISSING',
        severity: 'error',
        message: `Release candidate is missing quality script ${scriptName}.`,
        suggestion: 'All quality gates must remain runnable before promotion to stable.',
      });
    }
  }

  if (!scripts['quality:release']?.includes('quality:rc')) {
    pushIssue(issues, {
      code: 'RC_GATE_NOT_WIRED',
      severity: 'error',
      message: 'quality:release does not include quality:rc.',
      suggestion: 'Wire the RC quality gate into the aggregate release script.',
    });
  }

  for (const docName of input.requiredDocs ?? DEFAULT_REQUIRED_DOCS) {
    if (!files.includes(docName)) {
      pushIssue(issues, {
        code: 'RC_DOC_NOT_PACKAGED',
        severity: 'warning',
        message: `Release candidate documentation is not included in package files: ${docName}.`,
        suggestion: 'Include RC release notes, migration and acceptance documentation in package.json files.',
      });
    }
  }

  if (!textIncludesAll(input.changelog, ['1.0.0-rc.4', 'Stable Release Candidate'])) {
    pushIssue(issues, {
      code: 'RC_CHANGELOG_NOT_FINALIZED',
      severity: 'warning',
      message: 'CHANGELOG.md does not include the RC entry with a stable release-candidate heading.',
      suggestion: 'Document final RC scope and validation status at the top of CHANGELOG.md.',
    });
  }

  if (!textIncludesAll(input.releaseNotes, ['Release notes', 'Known limitations', 'Promotion criteria'])) {
    pushIssue(issues, {
      code: 'RC_RELEASE_NOTES_INCOMPLETE',
      severity: 'warning',
      message: 'RC release notes are missing required sections.',
      suggestion: 'Include release notes, known limitations and promotion criteria for release managers.',
    });
  }

  if (!textIncludesAll(input.migrationGuide, ['Migration', 'Breaking changes', 'Upgrade checklist'])) {
    pushIssue(issues, {
      code: 'RC_MIGRATION_GUIDE_INCOMPLETE',
      severity: 'warning',
      message: 'RC migration guide is missing required sections.',
      suggestion: 'Document breaking-change expectations and upgrade checklist before adoption.',
    });
  }

  if (!textIncludesAll(input.acceptanceChecklist, ['Build', 'Runtime', 'Accessibility', 'Security', 'Performance'])) {
    pushIssue(issues, {
      code: 'RC_ACCEPTANCE_CHECKLIST_INCOMPLETE',
      severity: 'warning',
      message: 'RC acceptance checklist does not cover all required validation areas.',
      suggestion: 'Cover build, runtime, accessibility, security and performance acceptance criteria.',
    });
  }

  if (!textIncludesAll(input.apiStabilityGuide, ['Stable public API', 'Deprecated', 'Internal'])) {
    pushIssue(issues, {
      code: 'RC_API_STABILITY_GUIDE_INCOMPLETE',
      severity: 'warning',
      message: 'API stability guide is missing stable/deprecated/internal policy language.',
      suggestion: 'Define which exports are stable and which internals must not be consumed.',
    });
  }

  for (const token of DEFAULT_PUBLIC_API_TOKENS) {
    if (!input.publicApiSource?.includes(token)) {
      pushIssue(issues, {
        code: 'RC_PUBLIC_API_TOKEN_MISSING',
        severity: 'error',
        message: `Public API is missing required stable token ${token}.`,
        suggestion: 'Keep public-api.ts aligned with the RC API surface.',
      });
    }
  }

  if (!input.ciWorkflow?.includes('quality:release')) {
    pushIssue(issues, {
      code: 'RC_CI_RELEASE_GATE_MISSING',
      severity: 'warning',
      message: 'CI workflow does not run quality:release.',
      suggestion: 'Run the aggregate release quality gate in CI before packaging.',
    });
  }

  const highestSeverity = getHighestReleaseCandidateSeverity(issues);
  return {
    ok: highestSeverity !== 'error',
    channel,
    highestSeverity,
    issues,
  };
}

export function formatReleaseCandidateIssues(issues: AGGridReleaseCandidateIssue[]): string[] {
  return issues.map((issue) => {
    const suggestion = issue.suggestion ? ` Suggestion: ${issue.suggestion}` : '';
    return `${issue.severity.toUpperCase()} ${issue.code}: ${issue.message}${suggestion}`;
  });
}
