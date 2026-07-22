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
  'serverSideData.ts',
  'serverSideData.test.ts',
  'scripts/check-large-data.mjs',
  'README-STAGE-16.md',
  'SERVER-SIDE-LARGE-DATA.md',
  'AGGridTable.server-side.example.tsx',
];

for (const file of requiredFiles) {
  if (!exists(file)) fail(`Required large-data file is missing: ${file}`);
}
if (!process.exitCode) pass('Server-side and large-data files exist.');

for (const scriptName of ['quality:large-data', 'test:large-data']) {
  if (!packageJson.scripts?.[scriptName]) fail(`Missing package large-data script: ${scriptName}`);
}
if (!packageJson.scripts?.['quality:release']?.includes('quality:large-data')) {
  fail('quality:release does not include quality:large-data.');
}
if (!process.exitCode) pass('Large-data scripts are wired into release quality.');

const packageFiles = new Set(packageJson.files ?? []);
for (const file of ['README-STAGE-16.md', 'SERVER-SIDE-LARGE-DATA.md']) {
  if (!packageFiles.has(file)) fail(`package.json files allow-list is missing large-data doc: ${file}`);
}
if (!process.exitCode) pass('Large-data docs are included in the package files allow-list.');

if (!versionSource.includes('serverSideRowModel: true') || !versionSource.includes('largeDataQualityGate: true')) {
  fail('version.ts does not declare server-side/large-data compatibility flags.');
}
if (!/^1\.0\.0-(stage\.(1[6-9]|[2-9][0-9])|rc\.[0-9]+)$/.test(packageJson.version)) {
  fail(`package.json version must be stage 16+ or rc for large-data support; got ${packageJson.version}.`);
}
if (!process.exitCode) pass('Large-data version metadata is aligned.');

const requiredIndexTokens = [
  'ServerSideRowModelModule',
  'createAGGridServerSideDatasource',
  'evaluateAGGridLargeDataReadiness',
  'rowModelType',
  'serverSideDatasource',
  'serverSideFetch',
  'grid.large_data.warning',
  'cacheBlockSize',
  'maxBlocksInCache',
];
for (const token of requiredIndexTokens) {
  if (!indexSource.includes(token)) fail(`index.tsx is missing large-data token: ${token}`);
}
if (!process.exitCode) pass('AGGridTable component includes server-side row model wiring.');

const requiredTypeTokens = [
  'AGGridServerSideFetch',
  'AGGridServerSideOptions',
  'AGGridLargeDataReadinessIssue',
  'rowModelType',
  'serverSideFetch',
  'estimatedRowCount',
  'showLargeDataWarnings',
  'onLargeDataWarnings',
];
for (const token of requiredTypeTokens) {
  if (!typesSource.includes(token)) fail(`types.ts is missing large-data prop/type token: ${token}`);
}
if (!process.exitCode) pass('Large-data props are part of the typed API.');

for (const token of [
  'createAGGridServerSideDatasource',
  'normalizeAGGridServerSideRequest',
  'evaluateAGGridLargeDataReadiness',
  'AGGridServerSideRequest',
  'AGGridLargeDataReadinessIssue',
]) {
  if (!publicApiSource.includes(token)) fail(`public-api.ts is missing large-data export: ${token}`);
}
if (!process.exitCode) pass('Public API exposes server-side and large-data helpers.');

const serverSideSource = readText('serverSideData.ts');
for (const token of ['SERVER_SIDE_CONTRACT_MISSING', 'VERY_LARGE_CLIENT_SIDE_DATASET', 'LARGE_DATASET_WITHOUT_STABLE_ROW_ID', 'PAGE_SIZE_CACHE_BLOCK_MISMATCH']) {
  if (!serverSideSource.includes(token)) fail(`serverSideData.ts is missing readiness check code: ${token}`);
}
if (!process.exitCode) pass('Large-data readiness checks cover server contract, scale and identity risks.');

if (!process.exitCode) {
  console.log('\nAGGridTable server-side/large-data verification completed successfully.');
} else {
  console.error('\nAGGridTable server-side/large-data verification failed.');
}
