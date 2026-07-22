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
  'pivotAnalytics.ts',
  'pivotAnalytics.test.ts',
  'scripts/check-pivot-analytics.mjs',
  'README-STAGE-22.md',
  'PIVOT-ANALYTICS.md',
  'AGGridTable.pivot-analytics.example.tsx',
];
for (const file of requiredFiles) if (!exists(file)) fail(`Required pivot analytics file is missing: ${file}`);
if (!process.exitCode) pass('Pivot analytics files exist.');

const source = read('pivotAnalytics.ts');
for (const token of [
  'computeOptimizedPivotResult',
  'applyOptimizedPivotSearch',
  'findPivotDrillDownRows',
  'exportPivotResultAsJson',
  'validatePivotAnalyticsReadiness',
  'PivotCellAccumulator',
]) {
  if (!source.includes(token)) fail(`pivotAnalytics.ts is missing required token: ${token}`);
}
if (!process.exitCode) pass('Pivot analytics helpers are implemented.');

const componentSource = read('components.tsx');
for (const token of ['applyOptimizedPivotSearch', 'findPivotDrillDownRows', 'exportPivotResultAsJson', 'median', 'distinct']) {
  if (!componentSource.includes(token)) fail(`PivotView is not wired to Stage 22 helper/option: ${token}`);
}
if (!componentSource.includes('computeOptimizedPivotResult') && !componentSource.includes('computePivotResultAsync')) {
  fail('PivotView is not wired to a Stage 22/23 optimized pivot compute helper.');
}
if (!process.exitCode) pass('PivotView is wired to optimized analytics helpers.');

const typesSource = read('types.ts');
for (const token of ['median', 'distinct', 'cellAccumulators', 'drillDownIndex', 'metrics']) {
  if (!typesSource.includes(token)) fail(`types.ts is missing pivot analytics metadata: ${token}`);
}
if (!process.exitCode) pass('Pivot types expose analytics metadata.');

const indexSource = read('index.tsx');
const publicApiSource = read('public-api.ts');
for (const token of ['computeOptimizedPivotResult', 'validatePivotAnalyticsReadiness', 'PivotAnalyticsWarning']) {
  if (!indexSource.includes(token)) fail(`index.tsx is missing pivot public API token: ${token}`);
  if (!publicApiSource.includes(token)) fail(`public-api.ts is missing pivot public API token: ${token}`);
}
if (!process.exitCode) pass('Public API exports pivot analytics helpers.');

const packageJson = readJson('package.json');
if (!packageJson.scripts?.['quality:pivot']) fail('package.json is missing quality:pivot script.');
if (!packageJson.scripts?.['test:pivot']) fail('package.json is missing test:pivot script.');
if (!packageJson.scripts?.['quality:release']?.includes('quality:pivot')) fail('quality:release does not include quality:pivot.');
if (!process.exitCode) pass('Pivot analytics scripts are wired into release quality.');

if (!read('version.ts').includes('pivotAnalyticsReady: true')) fail('version.ts compatibility metadata is missing pivotAnalyticsReady.');
else pass('Version metadata advertises pivot analytics readiness.');

if (!process.exitCode) console.log('\nAGGridTable pivot analytics verification completed successfully.');
else console.error('\nAGGridTable pivot analytics verification failed.');
