#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();
const read = (relativePath) => fs.readFileSync(path.join(root, relativePath), 'utf8');
const readJson = (relativePath) => JSON.parse(read(relativePath));
const exists = (relativePath) => fs.existsSync(path.join(root, relativePath));
const fail = (message) => { console.error(`✖ ${message}`); process.exitCode = 1; };
const pass = (message) => console.log(`✓ ${message}`);

const requiredFiles = [
  'pivotAsync.ts',
  'pivotAsync.test.ts',
  'scripts/check-pivot-async.mjs',
  'README-STAGE-23.md',
  'PIVOT-ASYNC-WORKER.md',
  'AGGridTable.pivot-async.example.tsx',
];
for (const file of requiredFiles) if (!exists(file)) fail(`Required pivot async file is missing: ${file}`);
if (!process.exitCode) pass('Pivot async/worker files exist.');

const pivotAsyncSource = read('pivotAsync.ts');
for (const token of [
  'computePivotResultAsync',
  'createInlinePivotWorkerFactory',
  'resolvePivotComputeStrategy',
  'validatePivotAsyncReadiness',
  'PivotComputeMode',
  'PIVOT_ASYNC_VERSION',
]) {
  if (!pivotAsyncSource.includes(token)) fail(`pivotAsync.ts is missing required token: ${token}`);
}
if (!process.exitCode) pass('Pivot async helpers are implemented.');

const componentSource = read('components.tsx');
for (const token of ['computePivotResultAsync', 'pivotComputeStatus', 'pivotAsyncWarnings', 'validatePivotAsyncReadiness']) {
  if (!componentSource.includes(token)) fail(`PivotView is not wired to async compute: ${token}`);
}
if (!process.exitCode) pass('PivotView is wired to async compute.');

const indexSource = read('index.tsx');
const publicApiSource = read('public-api.ts');
for (const token of ['computePivotResultAsync', 'PIVOT_ASYNC_VERSION', 'validatePivotAsyncReadiness', 'PivotComputeMode']) {
  if (!indexSource.includes(token)) fail(`index.tsx is missing async pivot public token: ${token}`);
  if (!publicApiSource.includes(token)) fail(`public-api.ts is missing async pivot public token: ${token}`);
}
if (!process.exitCode) pass('Public API exports async Pivot helpers.');

const typesSource = read('types.ts');
for (const token of ['pivotComputeMode', 'pivotAsyncThresholdRows', 'pivotWorkerFactory', 'onPivotComputeStatusChange']) {
  if (!typesSource.includes(token)) fail(`types.ts is missing async pivot prop: ${token}`);
}
if (!process.exitCode) pass('AGGridTableProps exposes async Pivot options.');

const packageJson = readJson('package.json');
if (!packageJson.scripts?.['quality:pivot-async']) fail('package.json is missing quality:pivot-async script.');
if (!packageJson.scripts?.['test:pivot-async']) fail('package.json is missing test:pivot-async script.');
if (!packageJson.scripts?.['quality:release']?.includes('quality:pivot-async')) fail('quality:release does not include quality:pivot-async.');
if (!process.exitCode) pass('Pivot async scripts are wired into release quality.');

const versionSource = read('version.ts');
for (const token of ['pivotAsyncWorkerReady: true', 'pivotWorkerFallback: true', 'pivotCancellableCompute: true']) {
  if (!versionSource.includes(token)) fail(`version.ts compatibility metadata is missing ${token}`);
}
if (!process.exitCode) pass('Version metadata advertises async Pivot readiness.');

if (!process.exitCode) console.log('\nAGGridTable pivot async verification completed successfully.');
else console.error('\nAGGridTable pivot async verification failed.');
