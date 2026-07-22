#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();
const readText = (relativePath) => fs.readFileSync(path.join(root, relativePath), 'utf8');
const readJson = (relativePath) => JSON.parse(readText(relativePath));
const exists = (relativePath) => fs.existsSync(path.join(root, relativePath));
const fail = (message) => {
  console.error(`✖ ${message}`);
  process.exitCode = 1;
};
const pass = (message) => console.log(`✓ ${message}`);

const packageJson = readJson('package.json');
const versionSource = readText('version.ts');
const indexSource = readText('index.tsx');
const typesSource = readText('types.ts');
const publicApiSource = readText('public-api.ts');

const requiredFiles = [
  'agGridRuntime.ts',
  'agGridRuntime.test.ts',
  'scripts/check-runtime-integration.mjs',
  'README-STAGE-15.md',
  'RUNTIME-INTEGRATION.md',
];

for (const file of requiredFiles) {
  if (!exists(file)) fail(`Required runtime integration file is missing: ${file}`);
}
if (!process.exitCode) pass('Runtime integration files exist.');

for (const scriptName of ['quality:runtime', 'test:runtime']) {
  if (!packageJson.scripts?.[scriptName]) fail(`Missing package runtime script: ${scriptName}`);
}
if (!packageJson.scripts?.['quality:release']?.includes('quality:runtime')) {
  fail('quality:release does not include quality:runtime.');
}
if (!process.exitCode) pass('Runtime integration package scripts are wired into release quality.');

const packageFiles = new Set(packageJson.files ?? []);
for (const file of ['README-STAGE-15.md', 'RUNTIME-INTEGRATION.md']) {
  if (!packageFiles.has(file)) fail(`package.json files allow-list is missing runtime doc: ${file}`);
}
if (!process.exitCode) pass('Runtime docs are included in the package files allow-list.');

if (!versionSource.includes("runtimeQualityGate: true")) {
  fail('version.ts no longer advertises runtimeQualityGate compatibility.');
}
if (!/^1\.0\.0-(stage\.[0-9]+|rc\.[0-9]+)$/.test(packageJson.version ?? '')) {
  fail(`package.json version must be a 1.0.0-stage or 1.0.0-rc prerelease; got ${packageJson.version}.`);
}
if (!process.exitCode) pass('Runtime integration compatibility metadata is still present.');

const requiredIndexTokens = [
  'registerAGGridTableModules',
  'scheduleAGGridAnimationFrame',
  'validateAGGridRuntimeIntegration',
  'formatRuntimeIntegrationIssues',
  'ResizeObserver',
  'runtimeCompatibilityMode',
  'showRuntimeWarnings',
  'autoResizeOnContainer',
  'grid.runtime.warning',
  'grid.runtime.container_resized',
];
for (const token of requiredIndexTokens) {
  if (!indexSource.includes(token)) fail(`index.tsx is missing runtime integration token: ${token}`);
}
if (!process.exitCode) pass('AGGridTable component includes runtime integration guards and resize handling.');

const requiredTypeTokens = [
  'runtimeCompatibilityMode',
  'onRuntimeWarnings',
  'showRuntimeWarnings',
  'autoResizeOnContainer',
  'resizeDebounceMs',
  'AGGridRuntimeIntegrationIssue',
];
for (const token of requiredTypeTokens) {
  if (!typesSource.includes(token)) fail(`types.ts is missing runtime prop/type token: ${token}`);
}
if (!process.exitCode) pass('Runtime integration props are part of the typed API.');

for (const token of ['validateAGGridRuntimeIntegration', 'AGGridRuntimeIntegrationIssue', 'getRuntimeNow']) {
  if (!publicApiSource.includes(token)) fail(`public-api.ts is missing runtime export: ${token}`);
}
if (!process.exitCode) pass('Public API exposes runtime integration helpers.');

const runtimeSource = readText('agGridRuntime.ts');
for (const token of ['BROWSER_RUNTIME_REQUIRED', 'RESIZE_OBSERVER_UNAVAILABLE', 'ENTERPRISE_LICENSE_NOT_CONFIGURED_AT_RUNTIME', 'LARGE_GRID_WITHOUT_STABLE_ROW_ID']) {
  if (!runtimeSource.includes(token)) fail(`agGridRuntime.ts is missing runtime check code: ${token}`);
}
if (!process.exitCode) pass('Runtime quality checks cover DOM, ResizeObserver, license and large-grid identity risks.');

if (!process.exitCode) {
  console.log('\nAGGridTable runtime integration verification completed successfully.');
} else {
  console.error('\nAGGridTable runtime integration verification failed.');
}
