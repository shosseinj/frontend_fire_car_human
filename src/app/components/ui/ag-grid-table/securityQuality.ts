// src/components/ui/ag-grid-table/securityQuality.ts

export type AGGridTableSecurityQualitySeverity = 'info' | 'warning' | 'error';

export interface AGGridTableSecurityQualityIssue {
  code: string;
  severity: AGGridTableSecurityQualitySeverity;
  message: string;
  suggestion?: string;
}

export interface AGGridTableSecuritySourceFile {
  path: string;
  source: string;
}

export interface AGGridTableSecurityQualityInput {
  files: string[];
  packageJson: {
    name?: string;
    version?: string;
    private?: boolean;
    license?: string;
    scripts?: Record<string, string>;
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
    peerDependencies?: Record<string, string>;
    optionalDependencies?: Record<string, string>;
    publishConfig?: {
      access?: string;
      provenance?: boolean;
      registry?: string;
      [key: string]: unknown;
    };
    engines?: Record<string, string>;
  };
  sourceFiles?: AGGridTableSecuritySourceFile[];
  ciWorkflowSource?: string;
  publishWorkflowSource?: string;
  npmrcExampleSource?: string;
  securitySource?: string;
  dependencyPolicySource?: string;
  licenseComplianceSource?: string;
  supplyChainSecuritySource?: string;
  requiredFiles?: string[];
  requiredScripts?: string[];
}

export interface AGGridTableSecurityQualityResult {
  ok: boolean;
  highestSeverity: AGGridTableSecurityQualitySeverity | null;
  issues: AGGridTableSecurityQualityIssue[];
}

const DEFAULT_REQUIRED_FILES = [
  'SECURITY.md',
  'DEPENDENCY-POLICY.md',
  'LICENSE-COMPLIANCE.md',
  'SUPPLY-CHAIN-SECURITY.md',
  'SECURITY-AUDIT-CHECKLIST.md',
  'README-STAGE-14.md',
  'scripts/check-security.mjs',
  'scripts/generate-sbom.mjs',
  '.github/workflows/ag-grid-table-ci.yml',
  '.github/workflows/ag-grid-table-publish.yml',
  '.npmrc.example',
  '.github/dependabot.yml',
];

const DEFAULT_REQUIRED_SCRIPTS = [
  'quality:security',
  'security:sbom',
  'security:audit',
  'audit:prod',
];

const FORBIDDEN_DEPENDENCY_RANGES = ['*', 'latest', 'next'];

function pushIssue(
  issues: AGGridTableSecurityQualityIssue[],
  issue: AGGridTableSecurityQualityIssue,
) {
  const key = `${issue.code}:${issue.message}`;
  if (!issues.some((item) => `${item.code}:${item.message}` === key)) issues.push(issue);
}

function isRiskyDependencyRange(range: string | undefined): boolean {
  if (!range) return true;
  const normalized = range.trim().toLowerCase();
  if (FORBIDDEN_DEPENDENCY_RANGES.includes(normalized)) return true;
  if (normalized.includes('file:') || normalized.includes('git+') || normalized.includes('github:')) return true;
  return false;
}

function checkDependencyMap(
  issues: AGGridTableSecurityQualityIssue[],
  dependencies: Record<string, string> | undefined,
  dependencyKind: string,
) {
  for (const [name, range] of Object.entries(dependencies ?? {})) {
    if (isRiskyDependencyRange(range)) {
      pushIssue(issues, {
        code: 'RISKY_DEPENDENCY_RANGE',
        severity: 'error',
        message: `${dependencyKind} "${name}" uses risky range "${range}".`,
        suggestion: 'Use explicit semver ranges and avoid latest, wildcard, file and git dependencies in publishable packages.',
      });
    }
  }
}

export function getHighestSecurityQualitySeverity(
  issues: AGGridTableSecurityQualityIssue[],
): AGGridTableSecurityQualitySeverity | null {
  if (issues.some((issue) => issue.severity === 'error')) return 'error';
  if (issues.some((issue) => issue.severity === 'warning')) return 'warning';
  if (issues.some((issue) => issue.severity === 'info')) return 'info';
  return null;
}

export function validateAGGridTableSecurityQuality(
  input: AGGridTableSecurityQualityInput,
): AGGridTableSecurityQualityResult {
  const issues: AGGridTableSecurityQualityIssue[] = [];
  const fileSet = new Set(input.files);
  const packageJson = input.packageJson ?? {};
  const scripts = packageJson.scripts ?? {};

  for (const file of input.requiredFiles ?? DEFAULT_REQUIRED_FILES) {
    if (!fileSet.has(file)) {
      pushIssue(issues, {
        code: 'SECURITY_FILE_MISSING',
        severity: 'error',
        message: `Required security/supply-chain file is missing: ${file}.`,
        suggestion: 'Keep security policy, dependency policy, license compliance and audit checklist versioned with the package.',
      });
    }
  }

  for (const script of input.requiredScripts ?? DEFAULT_REQUIRED_SCRIPTS) {
    if (!scripts[script]) {
      pushIssue(issues, {
        code: 'SECURITY_SCRIPT_MISSING',
        severity: 'error',
        message: `package.json is missing security script "${script}".`,
        suggestion: 'Expose repeatable security checks for local development and CI.',
      });
    }
  }

  if (packageJson.private === true) {
    pushIssue(issues, {
      code: 'PRIVATE_PACKAGE_NOT_PUBLISHABLE',
      severity: 'error',
      message: 'package.json private=true blocks controlled internal publishing.',
      suggestion: 'Use private=false with publishConfig.access="restricted" for private registry packages.',
    });
  }

  if (packageJson.publishConfig?.access !== 'restricted') {
    pushIssue(issues, {
      code: 'RESTRICTED_PUBLISHING_NOT_CONFIGURED',
      severity: 'error',
      message: 'publishConfig.access is not set to restricted.',
      suggestion: 'Keep internal packages restricted unless the security review explicitly approves public distribution.',
    });
  }

  if (packageJson.publishConfig?.provenance !== true) {
    pushIssue(issues, {
      code: 'NPM_PROVENANCE_DISABLED',
      severity: 'error',
      message: 'publishConfig.provenance is not enabled.',
      suggestion: 'Enable npm provenance and publish through an OIDC-capable CI workflow.',
    });
  }

  if (packageJson.license !== 'UNLICENSED') {
    pushIssue(issues, {
      code: 'LICENSE_NOT_INTERNAL_ONLY',
      severity: 'warning',
      message: `package.json license is "${packageJson.license ?? 'missing'}" instead of UNLICENSED.`,
      suggestion: 'Use UNLICENSED for closed internal packages or attach a reviewed redistributable license.',
    });
  }

  if (!packageJson.engines?.node?.includes('20')) {
    pushIssue(issues, {
      code: 'NODE_ENGINE_POLICY_GAP',
      severity: 'warning',
      message: 'package.json engines.node does not clearly require Node.js 20 or newer.',
      suggestion: 'Keep Node.js 20+ as the minimum supported runtime for CI and release tooling.',
    });
  }

  if (!packageJson.engines?.npm?.includes('10')) {
    pushIssue(issues, {
      code: 'NPM_ENGINE_POLICY_GAP',
      severity: 'warning',
      message: 'package.json engines.npm does not clearly require npm 10 or newer.',
      suggestion: 'Keep npm 10+ as the minimum supported release client for provenance-aware publishing.',
    });
  }

  checkDependencyMap(issues, packageJson.dependencies, 'dependency');
  checkDependencyMap(issues, packageJson.devDependencies, 'devDependency');
  checkDependencyMap(issues, packageJson.peerDependencies, 'peerDependency');
  checkDependencyMap(issues, packageJson.optionalDependencies, 'optionalDependency');

  for (const sourceFile of input.sourceFiles ?? []) {
    const source = sourceFile.source;
    if (/LicenseManager\.setLicenseKey\([`'"][^)]{20,}/.test(source) && !sourceFile.path.endsWith('agGridLicense.ts')) {
      pushIssue(issues, {
        code: 'HARDCODED_AG_GRID_LICENSE',
        severity: 'error',
        message: `Potential hardcoded AG Grid Enterprise license key found in ${sourceFile.path}.`,
        suggestion: 'Read the license key from NEXT_PUBLIC_AG_GRID_LICENSE_KEY through agGridLicense.ts only.',
      });
    }

    if (/dangerouslySetInnerHTML\s*=/.test(source)) {
      pushIssue(issues, {
        code: 'UNSAFE_HTML_RENDERING',
        severity: 'error',
        message: `dangerouslySetInnerHTML is used in ${sourceFile.path}.`,
        suggestion: 'Prefer ReactNode renderers; sanitize trusted HTML with a dedicated reviewed helper only when unavoidable.',
      });
    }

    if (/\beval\s*\(/.test(source) || /new\s+Function\s*\(/.test(source)) {
      pushIssue(issues, {
        code: 'DYNAMIC_CODE_EXECUTION',
        severity: 'error',
        message: `Dynamic code execution pattern found in ${sourceFile.path}.`,
        suggestion: 'Avoid eval and Function constructors in UI packages.',
      });
    }
  }

  if (input.ciWorkflowSource && !input.ciWorkflowSource.includes('quality:security')) {
    pushIssue(issues, {
      code: 'CI_SECURITY_GATE_MISSING',
      severity: 'error',
      message: 'CI workflow does not run quality:security.',
      suggestion: 'Run the security quality gate on pull requests and release branches.',
    });
  }

  if (input.publishWorkflowSource) {
    for (const token of ['id-token: write', '--provenance', 'NPM_TOKEN']) {
      if (!input.publishWorkflowSource.includes(token)) {
        pushIssue(issues, {
          code: 'PUBLISH_WORKFLOW_HARDENING_GAP',
          severity: token === '--provenance' ? 'error' : 'warning',
          message: `Publish workflow is missing hardening token: ${token}.`,
          suggestion: 'Keep OIDC/provenance and scoped npm token configuration explicit in the release workflow.',
        });
      }
    }
  }

  if (input.npmrcExampleSource && !input.npmrcExampleSource.includes('@nikan:registry=')) {
    pushIssue(issues, {
      code: 'NPMRC_SCOPE_MISSING',
      severity: 'error',
      message: '.npmrc.example does not document the @nikan registry scope.',
      suggestion: 'Document registry scope setup for consumers and publishers.',
    });
  }

  if (input.securitySource) {
    for (const token of ['Supported versions', 'Reporting', 'AG Grid Enterprise license']) {
      if (!input.securitySource.includes(token)) {
        pushIssue(issues, {
          code: 'SECURITY_POLICY_TOPIC_MISSING',
          severity: 'warning',
          message: `SECURITY.md is missing topic: ${token}.`,
          suggestion: 'Keep vulnerability reporting, support window and license handling documented.',
        });
      }
    }
  }

  if (input.dependencyPolicySource) {
    for (const token of ['No latest', 'peerDependencies', 'npm audit', 'Dependabot']) {
      if (!input.dependencyPolicySource.includes(token)) {
        pushIssue(issues, {
          code: 'DEPENDENCY_POLICY_TOPIC_MISSING',
          severity: 'warning',
          message: `DEPENDENCY-POLICY.md is missing topic: ${token}.`,
          suggestion: 'Document version range rules, audit cadence and dependency ownership.',
        });
      }
    }
  }

  if (input.licenseComplianceSource) {
    for (const token of ['UNLICENSED', 'AG Grid Enterprise', 'third-party']) {
      if (!input.licenseComplianceSource.includes(token)) {
        pushIssue(issues, {
          code: 'LICENSE_COMPLIANCE_TOPIC_MISSING',
          severity: 'warning',
          message: `LICENSE-COMPLIANCE.md is missing topic: ${token}.`,
          suggestion: 'Document package license, commercial AG Grid requirements and third-party license review.',
        });
      }
    }
  }

  if (input.supplyChainSecuritySource) {
    for (const token of ['provenance', 'npm pack --dry-run', 'SBOM', 'rollback']) {
      if (!input.supplyChainSecuritySource.includes(token)) {
        pushIssue(issues, {
          code: 'SUPPLY_CHAIN_TOPIC_MISSING',
          severity: 'warning',
          message: `SUPPLY-CHAIN-SECURITY.md is missing topic: ${token}.`,
          suggestion: 'Document artifact verification, SBOM generation, provenance and rollback guidance.',
        });
      }
    }
  }

  const highestSeverity = getHighestSecurityQualitySeverity(issues);
  return {
    ok: highestSeverity !== 'error',
    highestSeverity,
    issues,
  };
}

export function formatSecurityQualityIssues(
  issues: AGGridTableSecurityQualityIssue[],
): string[] {
  return issues.map((issue) => {
    const suffix = issue.suggestion ? ` Suggestion: ${issue.suggestion}` : '';
    return `${issue.severity.toUpperCase()} ${issue.code}: ${issue.message}${suffix}`;
  });
}
