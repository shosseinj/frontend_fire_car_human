#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();
const readText = (relativePath) => fs.readFileSync(path.join(root, relativePath), 'utf8');
const readJson = (relativePath) => JSON.parse(readText(relativePath));
const fail = (message) => {
  console.error(`✖ ${message}`);
  process.exitCode = 1;
};
const pass = (message) => console.log(`✓ ${message}`);
const warn = (message) => console.warn(`⚠ ${message}`);

const packageJson = readJson('package.json');
const versionSource = readText('version.ts');
const versionMatch = versionSource.match(/AG_GRID_TABLE_VERSION\s*=\s*['"]([^'"]+)['"]/);
const stageMatch = versionSource.match(/AG_GRID_TABLE_STAGE\s*=\s*['"]([^'"]+)['"]/);
const sourceVersion = versionMatch?.[1];
const sourceStage = stageMatch?.[1];

if (!sourceVersion) fail('Could not read AG_GRID_TABLE_VERSION from version.ts.');
else if (packageJson.version !== sourceVersion) fail(`package.json version (${packageJson.version}) does not match version.ts (${sourceVersion}).`);
else pass(`Version is aligned: ${sourceVersion}`);

if (sourceStage !== 'stable-release-candidate') fail(`Unexpected AG_GRID_TABLE_STAGE: ${sourceStage}`);
else pass(`Stage is aligned: ${sourceStage}`);

if (packageJson.name !== '@nikan/ag-grid-table') fail(`Unexpected package name: ${packageJson.name}`);
else pass('Package name is @nikan/ag-grid-table.');

if (packageJson.name?.includes('your-org')) fail('Package name still uses @your-org placeholder.');
if (packageJson.private === true) fail('package.json private=true blocks npm publish.');
else pass('Package is not blocked by private=true.');

if (packageJson.publishConfig?.access !== 'restricted') fail('publishConfig.access must be restricted for the internal package.');
else pass('publishConfig.access is restricted.');

if (packageJson.publishConfig?.provenance !== true) warn('publishConfig.provenance is not enabled.');
else pass('publishConfig.provenance is enabled.');

if (!packageJson.engines?.node) fail('package.json engines.node is missing.');
if (!packageJson.engines?.npm) fail('package.json engines.npm is missing.');
if (!process.exitCode) pass('Runtime engines are declared.');

const requiredFiles = [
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
  'agGridRuntime.ts',
  'agGridRuntime.test.ts',
  'scripts/check-runtime-integration.mjs',
  'serverSideData.ts',
  'serverSideData.test.ts',
  'scripts/check-large-data.mjs',
  'README-STAGE-16.md',
  'SERVER-SIDE-LARGE-DATA.md',
  'AGGridTable.server-side.example.tsx',
  'designSystem.ts',
  'designSystem.test.ts',
  'scripts/check-design-system.mjs',
  'README-STAGE-17.md',
  'DESIGN-SYSTEM-THEMING.md',
  'AGGridTable.design-system.example.tsx',
  'backendIntegration.ts',
  'backendIntegration.test.ts',
  'scripts/check-backend-integration.mjs',
  'README-STAGE-18.md',
  'BACKEND-INTEGRATION.md',
  'README-STAGE-19.md',
  'PERFORMANCE-BENCHMARKS.md',
  'backendIntegration.example.tsx',
  'DEPENDENCY-POLICY.md',
  'LICENSE-COMPLIANCE.md',
  'SUPPLY-CHAIN-SECURITY.md',
  'SECURITY-AUDIT-CHECKLIST.md',
  'accessibilityQuality.ts',
  'accessibilityQuality.test.ts',
  'securityQuality.ts',
  'securityQuality.test.ts',
  'scripts/check-accessibility.mjs',
  'scripts/check-security.mjs',
  'scripts/generate-sbom.mjs',
  'playwright.config.ts',
  'tests/e2e/ag-grid-table.a11y.spec.ts',
  'RELEASE-PROFILE.md',
  'API-SURFACE.md',
  'SECURITY.md',
  'SUPPORT.md',
  'CONTRIBUTING.md',
  'public-api.ts',
  'qualityGates.ts',
  'scripts/verify-package.mjs',
  'scripts/check-public-api.mjs',
  'scripts/check-docs.mjs',
  '.npmrc.example',
  '.github/workflows/ag-grid-table-ci.yml',
  '.github/workflows/ag-grid-table-publish.yml',
  '.github/dependabot.yml',
];
for (const file of requiredFiles) {
  if (!fs.existsSync(path.join(root, file))) fail(`Required file is missing: ${file}`);
}
if (!process.exitCode) pass('Required distribution governance files exist.');

const requiredScripts = [
  'build',
  'typecheck',
  'test',
  'quality:package',
  'quality:api',
  'quality:release',
  'quality',
  'release:dry-run',
  'publish:dry-run',
  'publish:internal',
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
  'quality:performance',
  'test:backend',
  'security:sbom',
  'security:audit',
  'audit:prod',
  'test:a11y',
  'test:e2e',
  'storybook',
  'build:storybook',
  'prepack',
  'prepublishOnly',
  'release:promotion-plan',
  'release:final-dry-run',
  'test:final-release',
  'quality:final-release',
];
for (const scriptName of requiredScripts) {
  if (!packageJson.scripts?.[scriptName]) fail(`Missing package script: ${scriptName}`);
}
if (!process.exitCode) pass('Required package scripts are present.');

const requiredPeers = ['react', 'react-dom', 'ag-grid-react', 'ag-grid-community', 'ag-grid-enterprise', 'ag-charts-enterprise'];
for (const peer of requiredPeers) {
  if (!packageJson.peerDependencies?.[peer]) fail(`Missing peerDependency: ${peer}`);
}
if (!process.exitCode) pass('Required peer dependencies are declared.');

const packageFiles = new Set(packageJson.files ?? []);
for (const file of ['dist', 'README.md', 'CHANGELOG.md', 'COMPATIBILITY.md', 'QUALITY-CHECKLIST.md', 'RELEASE-CHECKLIST.md', 'README-STAGE-11.md', 'README-STAGE-12.md', 'DOCS-PREVIEW-CHECKLIST.md', 'README-STAGE-13.md', 'ACCESSIBILITY-CHECKLIST.md', 'TEST-AUTOMATION.md', 'RELEASE-PROFILE.md', 'API-SURFACE.md', 'SECURITY.md', 'SUPPORT.md', 'CONTRIBUTING.md', 'README-STAGE-14.md', 'README-STAGE-15.md', 'RUNTIME-INTEGRATION.md', 'README-STAGE-16.md', 'SERVER-SIDE-LARGE-DATA.md', 'README-STAGE-17.md', 'DESIGN-SYSTEM-THEMING.md', 'README-STAGE-18.md', 'BACKEND-INTEGRATION.md', 'README-STAGE-19.md', 'PERFORMANCE-BENCHMARKS.md', 'README-STAGE-20.md', 'RELEASE-NOTES-1.0.0-rc.9.md', 'MIGRATION-1.0.0-rc.9.md', 'RC-ACCEPTANCE-CHECKLIST.md', 'API-STABILITY.md']) {
  if (!packageFiles.has(file)) fail(`package.json files allow-list is missing: ${file}`);
}
if (!process.exitCode) pass('Package files allow-list contains the release essentials.');

const publicApi = readText('public-api.ts');
for (const token of ['validateAGGridTablePackageQuality', 'formatPackageQualityIssues', 'getHighestPackageQualitySeverity', 'validateAGGridTableDocsQuality', 'validateAGGridTableAccessibilityQuality', 'validateAGGridTableSecurityQuality', 'validateAGGridRuntimeIntegration', 'evaluateAGGridLargeDataReadiness', 'createAGGridServerSideDatasource', 'resolveAGGridTableDesignOptions', 'createFetchAGGridBackendHttpClient', 'evaluateAGGridBackendIntegrationReadiness', 'AG_GRID_TABLE_VERSION', 'getAGGridTablePackageInfo', 'validateAGGridTableReleaseCandidate', 'formatFinalReleaseIssues', 'validateAGGridTableFinalReleaseReadiness']) {
  if (!publicApi.includes(token)) fail(`public-api.ts does not export ${token}.`);
}
if (!process.exitCode) pass('Public API exposes package governance helpers.');

const sourceFiles = fs.readdirSync(root).filter((file) => /\.(ts|tsx)$/.test(file));
for (const file of sourceFiles) {
  const text = readText(file);
  if (/LicenseManager\.setLicenseKey\([`'"][^)]{20,}/.test(text) && file !== 'agGridLicense.ts') {
    fail(`Potential hardcoded AG Grid license found in ${file}.`);
  }
}
if (!process.exitCode) pass('No hardcoded AG Grid license key detected in source files.');

const requiredDocsDevDependencies = ['storybook', '@storybook/react-vite', '@storybook/addon-essentials', '@storybook/addon-a11y', '@storybook/addon-interactions', '@vitejs/plugin-react', 'vite', '@playwright/test', '@axe-core/playwright'];
for (const dependency of requiredDocsDevDependencies) {
  if (!packageJson.devDependencies?.[dependency]) fail(`Missing docs devDependency: ${dependency}`);
}
if (!process.exitCode) pass('Storybook/accessibility automation devDependencies are declared.');

const npmrcExample = readText('.npmrc.example');
if (!npmrcExample.includes('@nikan:registry=')) fail('.npmrc.example does not configure @nikan registry scope.');
else pass('.npmrc.example documents the @nikan registry scope.');

if (!process.exitCode) {
  console.log('\nAGGridTable package verification completed successfully.');
} else {
  console.error('\nAGGridTable package verification failed.');
}
