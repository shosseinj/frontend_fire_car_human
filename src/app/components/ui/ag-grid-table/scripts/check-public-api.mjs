#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();
const publicApiPath = path.join(root, 'public-api.ts');
const indexPath = path.join(root, 'index.tsx');
const versionPath = path.join(root, 'version.ts');
const fail = (message) => {
  console.error(`✖ ${message}`);
  process.exitCode = 1;
};
const pass = (message) => console.log(`✓ ${message}`);
const read = (filePath) => fs.readFileSync(filePath, 'utf8');

if (!fs.existsSync(publicApiPath)) fail('public-api.ts is missing.');
if (!fs.existsSync(indexPath)) fail('index.tsx is missing.');
if (!fs.existsSync(versionPath)) fail('version.ts is missing.');

if (process.exitCode) process.exit(process.exitCode);

const publicApi = read(publicApiPath);
const indexSource = read(indexPath);
const versionSource = read(versionPath);

const requiredPublicTokens = [
  'default',
  'useAGGridData',
  'AGGridColumn',
  'AGGridTableProps',
  'AGGridTableController',
  'StoredGridView',
  'validateAGGridConfig',
  'createAGGridTelemetryEmitter',
  'createAGGridTableActionBus',
  'validateAGGridTablePackageQuality',
  'validateAGGridTableDocsQuality',
  'validateAGGridTableAccessibilityQuality',
  'validateAGGridTableSecurityQuality',
  'validateAGGridRuntimeIntegration',
  'AGGridRuntimeIntegrationIssue',
  'evaluateAGGridLargeDataReadiness',
  'createAGGridServerSideDatasource',
  'AGGridServerSideRequest',
  'AGGridLargeDataReadinessIssue',
  'AGGridTableVisualDensity',
  'AGGridTableDesignTokens',
  'evaluateAGGridTableDesignReadiness',
  'resolveAGGridTableDesignOptions',
  'AG_GRID_TABLE_VERSION',
  'getAGGridTablePackageInfo',
  'createFetchAGGridBackendHttpClient',
  'evaluateAGGridBenchmarkScenario',
  'runAGGridBenchmarkSuite',
  'AGGridBackendIntegrationOptions',
  'AGGridPreferencesAdapter',
  'validateAGGridTableReleaseCandidate',
  'formatFinalReleaseIssues',
  'validateAGGridTableFinalReleaseReadiness',
  'AGGridReleaseCandidateIssue',
  'computeOptimizedPivotResult',
  'validatePivotAnalyticsReadiness',
  'PivotAnalyticsWarning',
];

for (const token of requiredPublicTokens) {
  if (!publicApi.includes(token)) {
    fail(`public-api.ts is missing required public token: ${token}`);
  }
}

const forbiddenPatterns = [
  { pattern: /from ['"]\.\/components['"]/, label: 'components.tsx internal component re-export' },
  { pattern: /from ['"]\.\/styles['"]/, label: 'styles.ts internal style re-export' },
  { pattern: /from ['"]\.\/hooks['"]/, label: 'hooks.ts internal hook wildcard re-export' },
];
for (const item of forbiddenPatterns) {
  if (item.pattern.test(publicApi)) fail(`public-api.ts exposes internal surface: ${item.label}`);
}

if (!indexSource.includes('export { validateAGGridTablePackageQuality')) {
  fail('index.tsx does not re-export package quality helpers.');
}

if (!indexSource.includes('export { validateAGGridTableDocsQuality')) {
  fail('index.tsx does not re-export documentation quality helpers.');
}

if (!indexSource.includes('export { validateAGGridTableAccessibilityQuality')) {
  fail('index.tsx does not re-export accessibility quality helpers.');
}

if (!indexSource.includes('export { validateAGGridTableSecurityQuality')) {
  fail('index.tsx does not re-export security quality helpers.');
}

if (!indexSource.includes('export { validateAGGridRuntimeIntegration')) {
  fail('index.tsx does not re-export runtime integration helpers.');
}

if (!indexSource.includes('export { createAGGridServerSideDatasource')) {
  fail('index.tsx does not re-export server-side/large-data helpers.');
}

if (!indexSource.includes('evaluateAGGridBackendIntegrationReadiness')) {
  fail('index.tsx does not re-export backend integration helpers.');
}

if (!indexSource.includes('resolveAGGridTableDesignOptions')) {
  fail('index.tsx does not re-export design-system helpers.');
}

if (!indexSource.includes('validateAGGridTableReleaseCandidate')) {
  fail('index.tsx does not re-export release-candidate quality helpers.');
}

if (!indexSource.includes('computeOptimizedPivotResult')) {
  fail('index.tsx does not re-export pivot analytics helpers.');
}

if (!versionSource.includes("@nikan/ag-grid-table")) {
  fail('version.ts package info is not aligned with @nikan/ag-grid-table.');
}

if (!process.exitCode) {
  pass('Public API surface contains the required stable exports.');
  console.log('\nAGGridTable public API verification completed successfully.');
} else {
  console.error('\nAGGridTable public API verification failed.');
}
