// src/components/ui/ag-grid-table/qualityGates.ts

export type AGGridTableQualitySeverity = 'info' | 'warning' | 'error';

export interface AGGridTablePackageQualityIssue {
  code: string;
  severity: AGGridTableQualitySeverity;
  message: string;
  suggestion?: string;
}

export interface AGGridTablePackageQualityInput {
  packageJson: {
    name?: string;
    version?: string;
    private?: boolean;
    type?: string;
    license?: string;
    main?: string;
    module?: string;
    types?: string;
    exports?: Record<string, unknown>;
    files?: string[];
    sideEffects?: boolean | string[];
    scripts?: Record<string, string>;
    peerDependencies?: Record<string, string>;
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
    publishConfig?: {
      access?: string;
      registry?: string;
      provenance?: boolean;
      [key: string]: unknown;
    };
    engines?: Record<string, string>;
    keywords?: string[];
  };
  sourceVersion?: string;
  requiredPeerDependencies?: string[];
  requiredScripts?: string[];
  requiredFiles?: string[];
  requiredPublicExports?: string[];
  allowPlaceholderPackageName?: boolean;
  allowPrivatePackage?: boolean;
  expectedPackageScope?: string;
}

export interface AGGridTablePackageQualityResult {
  ok: boolean;
  highestSeverity: AGGridTableQualitySeverity | null;
  issues: AGGridTablePackageQualityIssue[];
}

const DEFAULT_REQUIRED_PEER_DEPENDENCIES = [
  'react',
  'react-dom',
  'ag-grid-react',
  'ag-grid-community',
  'ag-grid-enterprise',
  'ag-charts-enterprise',
];

const DEFAULT_REQUIRED_SCRIPTS = [
  'build',
  'typecheck',
  'test',
  'quality:package',
  'quality:api',
  'quality:release',
  'quality:docs',
  'quality:a11y',
  'quality:security',
  'quality:runtime',
  'test:runtime',
  'quality:large-data',
  'test:large-data',
  'test:design',
  'quality:design',
  'quality:backend',
  'test:backend',
  'quality:performance',
  'test:performance',
  'quality:rc',
  'test:rc',
  'quality:final-release',
  'test:final-release',
  'release:final-dry-run',
  'release:promotion-plan',
  'test:a11y',
  'test:e2e',
  'security:sbom',
  'security:audit',
  'audit:prod',
  'quality',
  'release:dry-run',
  'publish:dry-run',
  'prepack',
  'prepublishOnly',
];

const DEFAULT_REQUIRED_FILES = [
  'dist',
  'README.md',
  'CHANGELOG.md',
  'COMPATIBILITY.md',
  'QUALITY-CHECKLIST.md',
  'RELEASE-CHECKLIST.md',
  'README-STAGE-10.md',
  'README-STAGE-11.md',
  'README-STAGE-12.md',
  'DOCS-PREVIEW-CHECKLIST.md',
  'README-STAGE-13.md',
  'ACCESSIBILITY-CHECKLIST.md',
  'TEST-AUTOMATION.md',
  'README-STAGE-14.md',
  'README-STAGE-15.md',
  'RUNTIME-INTEGRATION.md',
  'README-STAGE-16.md',
  'SERVER-SIDE-LARGE-DATA.md',
  'DESIGN-SYSTEM-THEMING.md',
  'README-STAGE-17.md',
  'README-STAGE-18.md',
  'BACKEND-INTEGRATION.md',
  'README-STAGE-19.md',
  'PERFORMANCE-BENCHMARKS.md',
  'README-STAGE-20.md',
  'RELEASE-NOTES-1.0.0-rc.1.md',
  'MIGRATION-1.0.0-rc.1.md',
  'RC-ACCEPTANCE-CHECKLIST.md',
  'API-STABILITY.md',
  'POST-RELEASE-MAINTENANCE.md',
  'FINAL-RELEASE-CHECKLIST.md',
  'MIGRATION-1.0.0.md',
  'RELEASE-NOTES-1.0.0.md',
  'RELEASE-MANIFEST-1.0.0.json',
  'README-STAGE-21.md',
  'DEPENDENCY-POLICY.md',
  'LICENSE-COMPLIANCE.md',
  'SUPPLY-CHAIN-SECURITY.md',
  'SECURITY-AUDIT-CHECKLIST.md',
  'RELEASE-PROFILE.md',
  'API-SURFACE.md',
  'SECURITY.md',
  'SUPPORT.md',
  'CONTRIBUTING.md',
];

const DEFAULT_REQUIRED_PUBLIC_EXPORTS = [
  'AGGridTable',
  'useAGGridData',
  'validateAGGridConfig',
  'validateAGGridTablePackageQuality',
  'getAGGridTablePackageInfo',
  'validateAGGridTableDocsQuality',
  'validateAGGridTableAccessibilityQuality',
  'validateAGGridTableSecurityQuality',
  'validateAGGridRuntimeIntegration',
  'evaluateAGGridLargeDataReadiness',
  'createAGGridServerSideDatasource',
  'evaluateAGGridTableDesignReadiness',
  'resolveAGGridTableDesignOptions',
  'evaluateAGGridBackendIntegrationReadiness',
  'createFetchAGGridBackendHttpClient',
  'evaluateAGGridBenchmarkScenario',
  'runAGGridBenchmarkSuite',
  'validateAGGridTableReleaseCandidate',
  'formatReleaseCandidateIssues',
  'formatFinalReleaseIssues',
  'validateAGGridTableFinalReleaseReadiness',
];

function pushIssue(issues: AGGridTablePackageQualityIssue[], issue: AGGridTablePackageQualityIssue) {
  const key = `${issue.code}:${issue.message}`;
  if (!issues.some((item) => `${item.code}:${item.message}` === key)) issues.push(issue);
}

function isScopedPackageName(packageName: string): boolean {
  return /^@[a-z0-9][a-z0-9._-]*\/[a-z0-9][a-z0-9._-]*$/i.test(packageName);
}

function getPackageScope(packageName: string): string | null {
  const match = packageName.match(/^(@[^/]+)\//);
  return match?.[1] ?? null;
}

export function getHighestPackageQualitySeverity(
  issues: AGGridTablePackageQualityIssue[],
): AGGridTableQualitySeverity | null {
  if (issues.some((issue) => issue.severity === 'error')) return 'error';
  if (issues.some((issue) => issue.severity === 'warning')) return 'warning';
  if (issues.some((issue) => issue.severity === 'info')) return 'info';
  return null;
}

export function validateAGGridTablePackageQuality(
  input: AGGridTablePackageQualityInput,
): AGGridTablePackageQualityResult {
  const issues: AGGridTablePackageQualityIssue[] = [];
  const packageJson = input.packageJson ?? {};
  const scripts = packageJson.scripts ?? {};
  const peerDependencies = packageJson.peerDependencies ?? {};
  const files = packageJson.files ?? [];
  const exportsMap = packageJson.exports ?? {};
  const publishConfig = packageJson.publishConfig ?? {};
  const engines = packageJson.engines ?? {};

  if (!packageJson.name) {
    pushIssue(issues, {
      code: 'PACKAGE_NAME_MISSING',
      severity: 'error',
      message: 'package.json does not define a package name.',
      suggestion: 'Set a stable internal name such as @nikan/ag-grid-table before publishing.',
    });
  } else {
    if (!isScopedPackageName(packageJson.name)) {
      pushIssue(issues, {
        code: 'PACKAGE_NAME_NOT_SCOPED',
        severity: 'error',
        message: `Package name "${packageJson.name}" is not a scoped package name.`,
        suggestion: 'Use a private registry scope such as @nikan/ag-grid-table.',
      });
    }

    if (!input.allowPlaceholderPackageName && packageJson.name.includes('your-org')) {
      pushIssue(issues, {
        code: 'PLACEHOLDER_PACKAGE_NAME',
        severity: 'error',
        message: `Package name "${packageJson.name}" still contains the placeholder organization name.`,
        suggestion: 'Rename the package to the real private registry scope before release.',
      });
    }

    const expectedScope = input.expectedPackageScope;
    const actualScope = getPackageScope(packageJson.name);
    if (expectedScope && actualScope && actualScope !== expectedScope) {
      pushIssue(issues, {
        code: 'PACKAGE_SCOPE_MISMATCH',
        severity: 'error',
        message: `Package scope "${actualScope}" does not match expected scope "${expectedScope}".`,
        suggestion: 'Keep package.json, .npmrc and release documentation aligned on one registry scope.',
      });
    }
  }

  if (packageJson.private === true && !input.allowPrivatePackage) {
    pushIssue(issues, {
      code: 'PRIVATE_PACKAGE_BLOCKS_PUBLISH',
      severity: 'error',
      message: 'package.json has private=true, which blocks npm publish.',
      suggestion: 'Use publishConfig.access="restricted" for private registry publishing instead of private=true.',
    });
  }

  if (!packageJson.license) {
    pushIssue(issues, {
      code: 'LICENSE_MISSING',
      severity: 'warning',
      message: 'package.json does not define a license.',
      suggestion: 'Use UNLICENSED for closed internal packages or provide a real license file for redistributable packages.',
    });
  }

  if (!packageJson.version) {
    pushIssue(issues, {
      code: 'PACKAGE_VERSION_MISSING',
      severity: 'error',
      message: 'package.json does not define a version.',
      suggestion: 'Keep package.json and version.ts aligned.',
    });
  } else if (input.sourceVersion && packageJson.version !== input.sourceVersion) {
    pushIssue(issues, {
      code: 'VERSION_MISMATCH',
      severity: 'error',
      message: `package.json version "${packageJson.version}" does not match source version "${input.sourceVersion}".`,
      suggestion: 'Update AG_GRID_TABLE_VERSION and package.json together in the same release commit.',
    });
  }

  if (packageJson.type !== 'module') {
    pushIssue(issues, {
      code: 'PACKAGE_TYPE_NOT_MODULE',
      severity: 'warning',
      message: 'package.json type is not set to module.',
      suggestion: 'Keep type="module" for predictable ESM output, while tsup still emits CJS for require consumers.',
    });
  }

  ['main', 'module', 'types'].forEach((field) => {
    if (!(packageJson as Record<string, unknown>)[field]) {
      pushIssue(issues, {
        code: 'ENTRY_FIELD_MISSING',
        severity: 'error',
        message: `package.json is missing the "${field}" entry field.`,
        suggestion: 'Expose dist/index.cjs, dist/index.js and dist/index.d.ts for package consumers.',
      });
    }
  });

  if (!exportsMap['.']) {
    pushIssue(issues, {
      code: 'ROOT_EXPORT_MISSING',
      severity: 'error',
      message: 'package.json exports map does not expose the root entrypoint.',
      suggestion: 'Add exports["."] with types/import/require targets.',
    });
  }

  if (!exportsMap['./public-api']) {
    pushIssue(issues, {
      code: 'PUBLIC_API_EXPORT_MISSING',
      severity: 'warning',
      message: 'package.json exports map does not expose ./public-api.',
      suggestion: 'Expose ./public-api as the stable import surface for host applications.',
    });
  }

  for (const scriptName of input.requiredScripts ?? DEFAULT_REQUIRED_SCRIPTS) {
    if (!scripts[scriptName]) {
      pushIssue(issues, {
        code: 'SCRIPT_MISSING',
        severity: ['prepack', 'prepublishOnly'].includes(scriptName) ? 'error' : 'warning',
        message: `package.json is missing script "${scriptName}".`,
        suggestion: 'Wire typecheck, tests, package quality checks, dry-runs and build into the release workflow.',
      });
    }
  }

  for (const dependencyName of input.requiredPeerDependencies ?? DEFAULT_REQUIRED_PEER_DEPENDENCIES) {
    if (!peerDependencies[dependencyName]) {
      pushIssue(issues, {
        code: 'PEER_DEPENDENCY_MISSING',
        severity: 'error',
        message: `Required peer dependency "${dependencyName}" is missing.`,
        suggestion: 'Declare React and AG Grid packages as peer dependencies to avoid duplicate runtime bundles.',
      });
    }
  }

  for (const fileName of input.requiredFiles ?? DEFAULT_REQUIRED_FILES) {
    if (!files.includes(fileName)) {
      pushIssue(issues, {
        code: 'PACKAGE_FILE_MISSING',
        severity: 'warning',
        message: `package.json files does not include "${fileName}".`,
        suggestion: 'Include essential documentation and dist outputs in the package allow-list.',
      });
    }
  }

  for (const exportName of input.requiredPublicExports ?? DEFAULT_REQUIRED_PUBLIC_EXPORTS) {
    if (!exportName) continue;
  }

  if (!Array.isArray(packageJson.sideEffects) || packageJson.sideEffects.length === 0) {
    pushIssue(issues, {
      code: 'SIDE_EFFECTS_NOT_DECLARED',
      severity: 'warning',
      message: 'package.json sideEffects is not explicitly configured.',
      suggestion: 'Declare CSS imports and AG Grid module/license setup as side effects so bundlers do not tree-shake them away.',
    });
  }

  if (publishConfig.access !== 'restricted') {
    pushIssue(issues, {
      code: 'PUBLISH_ACCESS_NOT_RESTRICTED',
      severity: 'warning',
      message: 'publishConfig.access is not set to restricted.',
      suggestion: 'For internal packages, publish with restricted access unless the package is intentionally public.',
    });
  }

  if (publishConfig.provenance !== true) {
    pushIssue(issues, {
      code: 'PUBLISH_PROVENANCE_DISABLED',
      severity: 'info',
      message: 'publishConfig.provenance is not enabled.',
      suggestion: 'Enable npm provenance when publishing from supported CI environments.',
    });
  }

  if (!engines.node) {
    pushIssue(issues, {
      code: 'NODE_ENGINE_MISSING',
      severity: 'warning',
      message: 'package.json engines.node is not declared.',
      suggestion: 'Declare the Node.js runtime used by CI and release scripts, for example >=20.',
    });
  }

  if (!engines.npm) {
    pushIssue(issues, {
      code: 'NPM_ENGINE_MISSING',
      severity: 'info',
      message: 'package.json engines.npm is not declared.',
      suggestion: 'Declare npm >=10 for reproducible lockfile and publish behavior.',
    });
  }

  const highestSeverity = getHighestPackageQualitySeverity(issues);
  return {
    ok: highestSeverity !== 'error',
    highestSeverity,
    issues,
  };
}

export function formatPackageQualityIssues(issues: AGGridTablePackageQualityIssue[]): string[] {
  return issues.map((issue) => {
    const suffix = issue.suggestion ? ` Suggestion: ${issue.suggestion}` : '';
    return `${issue.severity.toUpperCase()} ${issue.code}: ${issue.message}${suffix}`;
  });
}
