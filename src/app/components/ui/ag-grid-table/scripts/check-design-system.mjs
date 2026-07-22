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
const stylesSource = readText('styles.ts');

const requiredFiles = [
  'designSystem.ts',
  'designSystem.test.ts',
  'scripts/check-design-system.mjs',
  'README-STAGE-17.md',
  'DESIGN-SYSTEM-THEMING.md',
  'AGGridTable.design-system.example.tsx',
];
for (const file of requiredFiles) {
  if (!exists(file)) fail(`Required design-system file is missing: ${file}`);
}
if (!process.exitCode) pass('Design-system files exist.');

for (const scriptName of ['quality:design', 'test:design']) {
  if (!packageJson.scripts?.[scriptName]) fail(`Missing package design-system script: ${scriptName}`);
}
if (!packageJson.scripts?.['quality:release']?.includes('quality:design')) {
  fail('quality:release does not include quality:design.');
}
if (!process.exitCode) pass('Design-system scripts are wired into release quality.');

const packageFiles = new Set(packageJson.files ?? []);
for (const file of ['README-STAGE-17.md', 'DESIGN-SYSTEM-THEMING.md']) {
  if (!packageFiles.has(file)) fail(`package.json files allow-list is missing design-system doc: ${file}`);
}
if (!process.exitCode) pass('Design-system docs are included in the package files allow-list.');

if (!versionSource.includes('designSystemQualityGate: true')) {
  fail('version.ts compatibility does not advertise designSystemQualityGate.');
}
if (!/^1\.0\.0-(stage\.[0-9]+|rc\.[0-9]+)$/.test(packageJson.version ?? '')) {
  fail(`package.json version must be a 1.0.0-stage or 1.0.0-rc prerelease; got ${packageJson.version}.`);
}
if (!process.exitCode) pass('Design-system compatibility metadata is aligned.');

const requiredIndexTokens = [
  'resolveAGGridTableDesignOptions',
  'createAGGridTableCSSVariables',
  'getAGGridTableThemeClassName',
  'evaluateAGGridTableDesignReadiness',
  'themeMode',
  'visualDensity',
  'designVariant',
  'designTokens',
  'grid.design.warning',
];
for (const token of requiredIndexTokens) {
  if (!indexSource.includes(token)) fail(`index.tsx is missing design-system token: ${token}`);
}
if (!process.exitCode) pass('AGGridTable component includes design-system wiring.');

for (const token of [
  'AGGridTableThemeMode',
  'AGGridTableVisualDensity',
  'AGGridTableDesignVariant',
  'AGGridTableDesignTokens',
  'themeMode',
  'visualDensity',
  'designTokens',
  'showDesignWarnings',
  'onDesignWarnings',
]) {
  if (!typesSource.includes(token)) fail(`types.ts is missing design-system type/prop token: ${token}`);
}
if (!process.exitCode) pass('Design-system props are part of the typed API.');

for (const token of [
  'resolveAGGridTableDesignOptions',
  'createAGGridTableCSSVariables',
  'evaluateAGGridTableDesignReadiness',
  'AGGridTableDesignTokens',
  'AGGridTableVisualDensity',
]) {
  if (!publicApiSource.includes(token)) fail(`public-api.ts is missing design-system export: ${token}`);
}
if (!process.exitCode) pass('Public API exposes design-system helpers.');

for (const token of [
  '--ag-grid-table-accent',
  'ag-grid-table-density-compact',
  'ag-grid-table-variant-bordered',
  'ag-grid-table-high-contrast',
  'ag-grid-table-rtl',
]) {
  if (!stylesSource.includes(token)) fail(`styles.ts is missing design-system CSS token/class: ${token}`);
}
if (!process.exitCode) pass('Grid CSS supports tokens, variants, density and direction classes.');

if (!process.exitCode) {
  console.log('\nAGGridTable design-system verification completed successfully.');
} else {
  console.error('\nAGGridTable design-system verification failed.');
}
