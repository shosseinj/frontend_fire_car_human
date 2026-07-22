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
  'pivotServerSide.ts',
  'pivotServerSide.test.ts',
  'scripts/check-pivot-server-side.mjs',
  'README-STAGE-24.md',
  'PIVOT-SERVER-SIDE.md',
  'AGGridTable.pivot-server-side.example.tsx',
];
for (const file of requiredFiles) if (!exists(file)) fail(`Required pivot server-side file is missing: ${file}`);
if (!process.exitCode) pass('Pivot server-side files exist.');

const source = read('pivotServerSide.ts');
for (const token of ['createPivotServerSideQuery', 'createFetchPivotServerSideAdapter', 'shouldUseServerSidePivot', 'validatePivotServerSideReadiness', 'PIVOT_SERVER_SIDE_VERSION']) {
  if (!source.includes(token)) fail(`pivotServerSide.ts is missing required token: ${token}`);
}
if (!process.exitCode) pass('Pivot server-side helpers are implemented.');

const componentSource = read('components.tsx');
for (const token of ['pivotServerSideAdapter', 'shouldUseServerSidePivot', 'server-side Pivot']) {
  if (!componentSource.includes(token)) fail(`PivotView is not wired to server-side Pivot: ${token}`);
}
if (!process.exitCode) pass('PivotView is wired to server-side Pivot controls.');

const typesSource = read('types.ts');
for (const token of ['pivotServerSideMode', 'pivotServerSideAdapter', 'onPivotServerSideWarnings']) {
  if (!typesSource.includes(token)) fail(`types.ts is missing server-side pivot prop: ${token}`);
}
if (!process.exitCode) pass('AGGridTableProps exposes server-side Pivot options.');

const indexSource = read('index.tsx');
const publicApiSource = read('public-api.ts');
for (const token of ['createFetchPivotServerSideAdapter', 'validatePivotServerSideReadiness', 'PivotServerSideAdapter']) {
  if (!indexSource.includes(token)) fail(`index.tsx is missing Pivot server-side public token: ${token}`);
  if (!publicApiSource.includes(token)) fail(`public-api.ts is missing Pivot server-side public token: ${token}`);
}
if (!process.exitCode) pass('Public API exports Pivot server-side helpers.');

const packageJson = readJson('package.json');
if (!packageJson.scripts?.['quality:pivot-server']) fail('package.json is missing quality:pivot-server script.');
if (!packageJson.scripts?.['test:pivot-server']) fail('package.json is missing test:pivot-server script.');
if (!packageJson.scripts?.['quality:release']?.includes('quality:pivot-server')) fail('quality:release does not include quality:pivot-server.');
if (!process.exitCode) pass('Pivot server-side scripts are wired into release quality.');

const versionSource = read('version.ts');
for (const token of ['pivotServerSideReady: true', 'pivotBackendQueryContract: true']) {
  if (!versionSource.includes(token)) fail(`version.ts compatibility metadata is missing ${token}`);
}
if (!process.exitCode) pass('Version metadata advertises Pivot server-side readiness.');

if (!process.exitCode) console.log('\nAGGridTable Pivot server-side verification completed successfully.');
else console.error('\nAGGridTable Pivot server-side verification failed.');
