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

const requiredFiles = [
  '.storybook/main.ts',
  '.storybook/preview.ts',
  '.storybook/preview-head.html',
  'stories/AGGridTable.stories.tsx',
  'stories/storyData.ts',
  'stories/README.md',
  'docsQuality.ts',
  'docsQuality.test.ts',
  'AGGridTable.docs.example.tsx',
  'README-STAGE-12.md',
  'DOCS-PREVIEW-CHECKLIST.md',
];

for (const file of requiredFiles) {
  if (!fs.existsSync(path.join(root, file))) fail(`Required docs/demo file is missing: ${file}`);
}
if (!process.exitCode) pass('Required Storybook and docs files exist.');

const packageJson = readJson('package.json');
const requiredScripts = ['storybook', 'build:storybook', 'quality:docs'];
for (const script of requiredScripts) {
  if (!packageJson.scripts?.[script]) fail(`package.json is missing script: ${script}`);
}
if (!process.exitCode) pass('Storybook documentation scripts are declared.');

const requiredDevDependencies = [
  'storybook',
  '@storybook/react-vite',
  '@storybook/addon-essentials',
  '@storybook/addon-a11y',
  '@storybook/addon-interactions',
  '@vitejs/plugin-react',
  'vite',
];
for (const dependency of requiredDevDependencies) {
  if (!packageJson.devDependencies?.[dependency]) fail(`package.json is missing docs devDependency: ${dependency}`);
}
if (!process.exitCode) pass('Storybook/Vite devDependencies are declared.');

const storybookMain = readText('.storybook/main.ts');
if (!storybookMain.includes('@storybook/react-vite')) fail('Storybook framework must use @storybook/react-vite.');
if (!storybookMain.includes('@storybook/addon-a11y')) fail('Storybook a11y addon is not configured.');
else pass('Storybook uses the React Vite framework and a11y addon.');

const storySource = readText('stories/AGGridTable.stories.tsx');
for (const exportName of ['Default', 'EnglishRuntimeQuality', 'EmptyState', 'ErrorState', 'KeyboardAndA11yReview', 'DesignSystemTheming']) {
  if (!storySource.includes(`export const ${exportName}`)) fail(`AGGridTable.stories.tsx is missing story: ${exportName}`);
}
if (!storySource.includes('getRowId')) fail('Default story must demonstrate stable getRowId usage.');
if (!storySource.includes('showDiagnostics')) fail('Stories must demonstrate diagnostics usage.');
if (!process.exitCode) pass('Primary AGGridTable stories cover default, runtime quality, empty, error, accessibility review and design-system states.');

const checklist = readText('DOCS-PREVIEW-CHECKLIST.md');
for (const token of ['RTL', 'a11y', 'Saved Views', 'Telemetry', 'Performance']) {
  if (!checklist.includes(token)) fail(`DOCS-PREVIEW-CHECKLIST.md is missing review topic: ${token}`);
}
if (!process.exitCode) pass('Docs preview checklist covers key review areas.');

if (!process.exitCode) {
  console.log('\nAGGridTable documentation verification completed successfully.');
} else {
  console.error('\nAGGridTable documentation verification failed.');
}
