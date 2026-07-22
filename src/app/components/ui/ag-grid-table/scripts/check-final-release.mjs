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
const warn = (message) => console.warn(`⚠ ${message}`);

const packageJson = readJson('package.json');
const versionSource = readText('version.ts');
const publicApiSource = readText('public-api.ts');
const indexSource = readText('index.tsx');
const ciWorkflow = readTextIfExists('.github/workflows/ag-grid-table-ci.yml');
const manifest = readJson('RELEASE-MANIFEST-1.0.0.json');
const versionMatch = versionSource.match(/AG_GRID_TABLE_VERSION\s*=\s*['"]([^'"]+)['"]/);
const stageMatch = versionSource.match(/AG_GRID_TABLE_STAGE\s*=\s*['"]([^'"]+)['"]/);
const sourceVersion = versionMatch?.[1];
const sourceStage = stageMatch?.[1];

for (const file of [
  'finalReleaseQuality.ts',
  'finalReleaseQuality.test.ts',
  'scripts/check-final-release.mjs',
  'README-STAGE-21.md',
  'RELEASE-MANIFEST-1.0.0.json',
  'RELEASE-NOTES-1.0.0.md',
  'MIGRATION-1.0.0.md',
  'FINAL-RELEASE-CHECKLIST.md',
  'POST-RELEASE-MAINTENANCE.md',
]) {
  if (!exists(file)) fail(`Required final-release readiness file is missing: ${file}`);
}
if (!process.exitCode) pass('Final-release readiness files exist.');

if (packageJson.name !== '@nikan/ag-grid-table') fail(`Unexpected package name: ${packageJson.name}`);
if (packageJson.version !== '1.0.0-rc.9') warn(`Final readiness is expected to be based on 1.0.0-rc.9; got ${packageJson.version}.`);
if (sourceVersion !== packageJson.version) fail(`version.ts AG_GRID_TABLE_VERSION (${sourceVersion}) must match package.json (${packageJson.version}).`);
if (sourceStage !== 'stable-release-candidate') fail(`Final release readiness must promote the stable-release-candidate stage; got ${sourceStage}.`);
if (!versionSource.includes('finalReleaseReadiness: true')) fail('version.ts compatibility does not advertise finalReleaseReadiness.');
if (!process.exitCode) pass('Final release version metadata is consistent.');

if (packageJson.publishConfig?.access !== 'restricted') fail('publishConfig.access must remain restricted.');
if (packageJson.publishConfig?.provenance !== true) fail('publishConfig.provenance must remain enabled.');
if (!process.exitCode) pass('Publish governance remains locked.');

for (const scriptName of ['quality:final-release', 'test:final-release', 'release:final-dry-run', 'release:promotion-plan']) {
  if (!packageJson.scripts?.[scriptName]) fail(`Missing final-release package script: ${scriptName}`);
}
if (!packageJson.scripts?.['quality:release']?.includes('quality:final-release')) fail('quality:release does not include quality:final-release.');
if (!process.exitCode) pass('Final-release scripts are wired into release quality.');

const packageFiles = new Set(packageJson.files ?? []);
for (const file of ['README-STAGE-21.md', 'RELEASE-MANIFEST-1.0.0.json', 'RELEASE-NOTES-1.0.0.md', 'MIGRATION-1.0.0.md', 'FINAL-RELEASE-CHECKLIST.md', 'POST-RELEASE-MAINTENANCE.md']) {
  if (!packageFiles.has(file)) fail(`package.json files allow-list is missing final release doc: ${file}`);
}
if (!process.exitCode) pass('Final-release docs are included in package files.');

if (manifest.packageName !== '@nikan/ag-grid-table') fail('Release manifest packageName is invalid.');
if (manifest.rcVersion !== '1.0.0-rc.9') fail('Release manifest rcVersion must be 1.0.0-rc.9.');
if (manifest.targetVersion !== '1.0.0') fail('Release manifest targetVersion must be 1.0.0.');
if (manifest.releaseChannel !== 'stable') fail('Release manifest releaseChannel must be stable.');
for (const gate of ['quality:package', 'quality:api', 'quality:docs', 'quality:a11y', 'quality:security', 'quality:runtime', 'quality:large-data', 'quality:design', 'quality:backend', 'quality:performance', 'quality:rc', 'quality:final-release']) {
  if (!manifest.requiredQualityGates?.includes(gate)) fail(`Release manifest is missing required quality gate: ${gate}`);
}
for (const signoff of ['frontend-owner', 'qa-owner', 'security-owner', 'release-manager']) {
  if (!manifest.requiredManualSignoffs?.includes(signoff)) fail(`Release manifest is missing required sign-off: ${signoff}`);
}
if (!String(manifest.rollbackPlan ?? '').includes('rollback')) fail('Release manifest must include a rollback plan.');
if (!process.exitCode) pass('Release manifest is complete.');

const docs = {
  'RELEASE-NOTES-1.0.0.md': ['Release notes', 'Promotion policy', 'Manual validation', 'Rollback plan'],
  'MIGRATION-1.0.0.md': ['Migration', 'Breaking changes', 'Upgrade checklist', 'Rollback'],
  'FINAL-RELEASE-CHECKLIST.md': ['Build', 'Runtime', 'Accessibility', 'Security', 'Performance', 'Sign-off'],
  'POST-RELEASE-MAINTENANCE.md': ['Patch policy', 'Deprecation policy', 'Incident response'],
  'README-STAGE-21.md': ['Final Release Readiness', '1.0.0', 'manual validation'],
};
for (const [file, tokens] of Object.entries(docs)) {
  const text = readText(file);
  for (const token of tokens) {
    if (!text.includes(token)) fail(`${file} is missing required final release topic: ${token}`);
  }
}
if (!process.exitCode) pass('Final-release documentation contains required topics.');

for (const token of ['validateAGGridTableFinalReleaseReadiness', 'formatFinalReleaseIssues', 'getHighestFinalReleaseSeverity', 'getFinalReleaseDecision']) {
  if (!indexSource.includes(token)) fail(`index.tsx is missing final release export: ${token}`);
  if (!publicApiSource.includes(token)) fail(`public-api.ts is missing final release export: ${token}`);
}
if (!process.exitCode) pass('Public API exposes final release helpers.');

if (!ciWorkflow.includes('quality:release')) fail('CI workflow does not run quality:release.');
else pass('CI workflow runs aggregate release quality.');

if (process.argv.includes('--plan')) {
  console.log('\nPromotion plan:');
  console.log('1. Install dependencies in the host project.');
  console.log('2. Run npm run quality && npm run build && npm test && npm run build:storybook && npm run test:e2e.');
  console.log('3. Complete FINAL-RELEASE-CHECKLIST.md sign-offs.');
  console.log('4. Bump package.json/version.ts to 1.0.0 only after sign-off.');
  console.log('5. Run npm publish --access restricted from trusted CI with provenance.');
}

if (!process.exitCode) {
  console.log('\nAGGridTable final release readiness verification completed successfully.');
} else {
  console.error('\nAGGridTable final release readiness verification failed.');
}
