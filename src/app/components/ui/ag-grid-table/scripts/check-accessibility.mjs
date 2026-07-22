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

const requiredFiles = [
  'accessibilityQuality.ts',
  'accessibilityQuality.test.ts',
  'scripts/check-accessibility.mjs',
  'playwright.config.ts',
  'tests/e2e/ag-grid-table.a11y.spec.ts',
  'ACCESSIBILITY-CHECKLIST.md',
  'TEST-AUTOMATION.md',
  'README-STAGE-13.md',
];

for (const file of requiredFiles) {
  if (!exists(file)) fail(`Required accessibility file is missing: ${file}`);
}
if (!process.exitCode) pass('Accessibility quality files exist.');

const packageJson = readJson('package.json');
for (const script of ['test:e2e', 'test:a11y', 'quality:a11y']) {
  if (!packageJson.scripts?.[script]) fail(`package.json is missing script: ${script}`);
}
if (!process.exitCode) pass('Accessibility and E2E scripts are declared.');

for (const dependency of ['@playwright/test', '@axe-core/playwright', '@storybook/addon-a11y']) {
  if (!packageJson.devDependencies?.[dependency]) fail(`package.json is missing devDependency: ${dependency}`);
}
if (!process.exitCode) pass('Accessibility automation devDependencies are declared.');

const qualityRelease = packageJson.scripts?.['quality:release'] ?? '';
if (!qualityRelease.includes('quality:a11y')) fail('quality:release must include quality:a11y.');
else pass('quality:a11y is wired into quality:release.');

const playwrightConfig = readText('playwright.config.ts');
for (const token of ['webServer', 'storybook dev', 'chromium']) {
  if (!playwrightConfig.includes(token)) fail(`playwright.config.ts is missing token: ${token}`);
}
if (!process.exitCode) pass('Playwright config starts Storybook and targets Chromium.');

const axeSpec = readText('tests/e2e/ag-grid-table.a11y.spec.ts');
for (const token of ['AxeBuilder', 'toHaveNoViolations', 'Enterprise/AGGridTable', 'KeyboardAndA11yReview']) {
  if (!axeSpec.includes(token)) fail(`AGGridTable a11y spec is missing token: ${token}`);
}
if (!process.exitCode) pass('Axe/Playwright smoke spec covers the AGGridTable review story.');

const storySource = readText('stories/AGGridTable.stories.tsx');
if (!storySource.includes('KeyboardAndA11yReview')) fail('Storybook stories are missing KeyboardAndA11yReview.');
if (!storySource.includes('aria-label')) fail('KeyboardAndA11yReview must include an aria-label example.');
if (!process.exitCode) pass('Storybook includes a keyboard/a11y review story.');

const checklist = readText('ACCESSIBILITY-CHECKLIST.md');
for (const topic of ['Keyboard', 'Screen reader', 'RTL', 'Focus', 'axe']) {
  if (!checklist.includes(topic)) fail(`ACCESSIBILITY-CHECKLIST.md is missing topic: ${topic}`);
}
if (!process.exitCode) pass('Accessibility checklist covers manual review topics.');

const publicApi = readText('public-api.ts');
for (const token of ['validateAGGridTableAccessibilityQuality', 'formatAccessibilityQualityIssues', 'getHighestAccessibilityQualitySeverity']) {
  if (!publicApi.includes(token)) fail(`public-api.ts does not export ${token}.`);
}
if (!process.exitCode) pass('Public API exposes accessibility quality helpers.');

if (!process.exitCode) {
  console.log('\nAGGridTable accessibility verification completed successfully.');
} else {
  console.error('\nAGGridTable accessibility verification failed.');
}
