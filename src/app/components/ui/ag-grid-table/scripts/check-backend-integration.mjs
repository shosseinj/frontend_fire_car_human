#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();
const readText = (relativePath) => fs.readFileSync(path.join(root, relativePath), 'utf8');
const readJson = (relativePath) => JSON.parse(readText(relativePath));
const exists = (relativePath) => fs.existsSync(path.join(root, relativePath));
const fail = (message) => { console.error(`✖ ${message}`); process.exitCode = 1; };
const pass = (message) => console.log(`✓ ${message}`);

const packageJson = readJson('package.json');
const versionSource = readText('version.ts');
const indexSource = readText('index.tsx');
const typesSource = readText('types.ts');
const publicApiSource = readText('public-api.ts');

for (const file of [
  'backendIntegration.ts',
  'backendIntegration.test.ts',
  'scripts/check-backend-integration.mjs',
  'README-STAGE-18.md',
  'BACKEND-INTEGRATION.md',
  'backendIntegration.example.tsx',
]) {
  if (!exists(file)) fail(`Required backend integration file is missing: ${file}`);
}
if (!process.exitCode) pass('Backend integration files exist.');

if (!/^1\.0\.0-(stage\.(1[8-9]|[2-9][0-9])|rc\.[0-9]+)$/.test(packageJson.version)) fail(`package.json version must be stage.18+ or rc; got ${packageJson.version}.`);
if (!versionSource.includes('backendIntegrationQualityGate: true')) fail('version.ts does not advertise backendIntegrationQualityGate.');
if (!versionSource.includes('backendIntegrationQualityGate: true')) fail('version.ts compatibility does not advertise backendIntegrationQualityGate.');
if (!process.exitCode) pass('Backend integration version metadata is aligned.');

for (const scriptName of ['quality:backend', 'test:backend']) {
  if (!packageJson.scripts?.[scriptName]) fail(`Missing backend integration script: ${scriptName}`);
}
if (!packageJson.scripts?.['quality:release']?.includes('quality:backend')) fail('quality:release does not include quality:backend.');
if (!process.exitCode) pass('Backend integration scripts are wired into release quality.');

const packageFiles = new Set(packageJson.files ?? []);
for (const file of ['README-STAGE-18.md', 'BACKEND-INTEGRATION.md']) {
  if (!packageFiles.has(file)) fail(`package.json files allow-list is missing backend integration doc: ${file}`);
}
if (!process.exitCode) pass('Backend integration docs are included in package files.');

for (const token of [
  'createFetchAGGridBackendHttpClient',
  'createBackendSavedViewsSyncAdapter',
  'createBackendPreferencesAdapter',
  'createBackendTelemetryAdapter',
  'evaluateAGGridBackendIntegrationReadiness',
  'backendIntegration',
  'preferencesAdapter',
  'grid.backend.warning',
]) {
  if (!indexSource.includes(token)) fail(`index.tsx is missing backend integration token: ${token}`);
}
if (!process.exitCode) pass('AGGridTable component includes backend integration wiring.');

for (const token of [
  'AGGridBackendIntegrationOptions',
  'AGGridPreferencesAdapter',
  'backendIntegration',
  'showBackendIntegrationWarnings',
  'onBackendIntegrationWarnings',
]) {
  if (!typesSource.includes(token)) fail(`types.ts is missing backend integration type/prop token: ${token}`);
}
if (!process.exitCode) pass('Backend integration props are part of the typed API.');

for (const token of [
  'createFetchAGGridBackendHttpClient',
  'createBackendTelemetryAdapter',
  'AGGridBackendIntegrationOptions',
  'AGGridPreferencesAdapter',
  'evaluateAGGridBackendIntegrationReadiness',
]) {
  if (!publicApiSource.includes(token)) fail(`public-api.ts is missing backend integration export: ${token}`);
}
if (!process.exitCode) pass('Public API exposes backend integration helpers.');

if (!process.exitCode) {
  console.log('\nAGGridTable backend integration verification completed successfully.');
} else {
  console.error('\nAGGridTable backend integration verification failed.');
}
