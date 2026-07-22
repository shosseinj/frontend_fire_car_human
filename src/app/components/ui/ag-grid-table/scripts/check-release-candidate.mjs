#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();
const readText = (relativePath) => fs.readFileSync(path.join(root, relativePath), 'utf8');
const readTextIfExists = (relativePath) => fs.existsSync(path.join(root, relativePath)) ? readText(relativePath) : '';
const readJson = (relativePath) => JSON.parse(readText(relativePath));
const exists = (relativePath) => fs.existsSync(path.join(root, relativePath));
const fail = (message) => { console.error(`✖ ${message}`); process.exitCode = 1; };
const pass = (message) => console.log(`✓ ${message}`);

const packageJson = readJson('package.json');
const versionSource = readText('version.ts');
const publicApiSource = readText('public-api.ts');
const indexSource = readText('index.tsx');
const ciWorkflow = readTextIfExists('.github/workflows/ag-grid-table-ci.yml');
const versionMatch = versionSource.match(/AG_GRID_TABLE_VERSION\s*=\s*['"]([^'"]+)['"]/);
const stageMatch = versionSource.match(/AG_GRID_TABLE_STAGE\s*=\s*['"]([^'"]+)['"]/);
const sourceVersion = versionMatch?.[1];
const sourceStage = stageMatch?.[1];

for (const file of [
  'releaseCandidateQuality.ts',
  'releaseCandidateQuality.test.ts',
  'scripts/check-release-candidate.mjs',
  'README-STAGE-20.md',
  'RELEASE-NOTES-1.0.0-rc.9.md',
  'MIGRATION-1.0.0-rc.9.md',
  'RC-ACCEPTANCE-CHECKLIST.md',
  'API-STABILITY.md',
]) {
  if (!exists(file)) fail(`Required release-candidate file is missing: ${file}`);
}
if (!process.exitCode) pass('Release candidate files exist.');

if (packageJson.version !== '1.0.0-rc.9') fail(`package.json version must be 1.0.0-rc.9; got ${packageJson.version}.`);
if (sourceVersion !== '1.0.0-rc.9') fail(`version.ts AG_GRID_TABLE_VERSION must be 1.0.0-rc.9; got ${sourceVersion}.`);
if (sourceStage !== 'stable-release-candidate') fail(`version.ts AG_GRID_TABLE_STAGE must be stable-release-candidate; got ${sourceStage}.`);
if (!versionSource.includes('stableReleaseCandidate: true')) fail('version.ts compatibility does not advertise stableReleaseCandidate.');
if (!process.exitCode) pass('Release candidate version metadata is locked.');

for (const scriptName of ['quality:rc', 'test:rc', 'release:rc-dry-run']) {
  if (!packageJson.scripts?.[scriptName]) fail(`Missing release candidate package script: ${scriptName}`);
}
if (!packageJson.scripts?.['quality:release']?.includes('quality:rc')) fail('quality:release does not include quality:rc.');
if (!process.exitCode) pass('Release candidate scripts are wired into release quality.');

const packageFiles = new Set(packageJson.files ?? []);
for (const file of ['README-STAGE-20.md', 'RELEASE-NOTES-1.0.0-rc.9.md', 'MIGRATION-1.0.0-rc.9.md', 'RC-ACCEPTANCE-CHECKLIST.md', 'API-STABILITY.md']) {
  if (!packageFiles.has(file)) fail(`package.json files allow-list is missing RC doc: ${file}`);
}
if (!process.exitCode) pass('Release candidate docs are included in package files.');

for (const token of ['validateAGGridTableReleaseCandidate', 'formatReleaseCandidateIssues', 'getHighestReleaseCandidateSeverity', 'getReleaseCandidateVersionChannel']) {
  if (!indexSource.includes(token)) fail(`index.tsx is missing release candidate export: ${token}`);
  if (!publicApiSource.includes(token)) fail(`public-api.ts is missing release candidate export: ${token}`);
}
if (!process.exitCode) pass('Public API exposes release candidate helpers.');

const docs = {
  'CHANGELOG.md': ['1.0.0-rc.9', 'Stable Release Candidate'],
  'RELEASE-NOTES-1.0.0-rc.9.md': ['Release notes', 'Known limitations', 'Promotion criteria'],
  'MIGRATION-1.0.0-rc.9.md': ['Migration', 'Breaking changes', 'Upgrade checklist'],
  'RC-ACCEPTANCE-CHECKLIST.md': ['Build', 'Runtime', 'Accessibility', 'Security', 'Performance'],
  'API-STABILITY.md': ['Stable public API', 'Deprecated', 'Internal'],
};
for (const [file, tokens] of Object.entries(docs)) {
  const text = readText(file);
  for (const token of tokens) {
    if (!text.includes(token)) fail(`${file} is missing required RC topic: ${token}`);
  }
}
if (!process.exitCode) pass('Release candidate documentation contains required topics.');

if (!ciWorkflow.includes('quality:release')) fail('CI workflow does not run quality:release.');
else pass('CI workflow runs aggregate release quality.');

if (!process.exitCode) {
  console.log('\nAGGridTable release candidate verification completed successfully.');
} else {
  console.error('\nAGGridTable release candidate verification failed.');
}
