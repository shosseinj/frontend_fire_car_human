#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();
const readText = (relativePath) => fs.readFileSync(path.join(root, relativePath), 'utf8');
const readTextIfExists = (relativePath) => fs.existsSync(path.join(root, relativePath)) ? readText(relativePath) : '';
const readJson = (relativePath) => JSON.parse(readText(relativePath));
const fail = (message) => {
  console.error(`✖ ${message}`);
  process.exitCode = 1;
};
const pass = (message) => console.log(`✓ ${message}`);
const warn = (message) => console.warn(`⚠ ${message}`);

const packageJson = readJson('package.json');
const requiredFiles = [
  'SECURITY.md',
  'DEPENDENCY-POLICY.md',
  'LICENSE-COMPLIANCE.md',
  'SUPPLY-CHAIN-SECURITY.md',
  'SECURITY-AUDIT-CHECKLIST.md',
  'README-STAGE-14.md',
  'scripts/check-security.mjs',
  'scripts/generate-sbom.mjs',
  '.github/workflows/ag-grid-table-ci.yml',
  '.github/workflows/ag-grid-table-publish.yml',
  '.npmrc.example',
  '.github/dependabot.yml',
];

for (const file of requiredFiles) {
  if (!fs.existsSync(path.join(root, file))) fail(`Required security file is missing: ${file}`);
}
if (!process.exitCode) pass('Required security and supply-chain files exist.');

for (const scriptName of ['quality:security', 'security:sbom', 'security:audit', 'audit:prod']) {
  if (!packageJson.scripts?.[scriptName]) fail(`Missing package security script: ${scriptName}`);
}
if (!process.exitCode) pass('Required security package scripts are present.');

if (packageJson.publishConfig?.access !== 'restricted') fail('publishConfig.access must be restricted for internal distribution.');
else pass('publishConfig.access is restricted.');

if (packageJson.publishConfig?.provenance !== true) fail('publishConfig.provenance must be true.');
else pass('npm provenance is enabled in publishConfig.');

if (packageJson.private === true) fail('package.json private=true blocks controlled internal publishing.');
else pass('Package is publishable through restricted registry configuration.');

if (packageJson.license !== 'UNLICENSED') warn(`Package license is ${packageJson.license}; verify redistribution policy.`);
else pass('Package license is marked UNLICENSED for internal use.');

const dependencyBuckets = ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies'];
for (const bucket of dependencyBuckets) {
  for (const [name, range] of Object.entries(packageJson[bucket] ?? {})) {
    const normalized = String(range).trim().toLowerCase();
    if (['*', 'latest', 'next'].includes(normalized) || normalized.includes('file:') || normalized.includes('git+') || normalized.includes('github:')) {
      fail(`${bucket}.${name} uses risky dependency range: ${range}`);
    }
  }
}
if (!process.exitCode) pass('Dependency ranges avoid latest, wildcard, file and git references.');

const ci = readText('.github/workflows/ag-grid-table-ci.yml');
if (!ci.includes('quality:security')) fail('CI workflow does not run quality:security.');
else pass('CI workflow runs security quality gate.');
if (!ci.includes('npm audit')) warn('CI workflow does not run npm audit directly; npm audit remains available as security:audit.');

const publish = readText('.github/workflows/ag-grid-table-publish.yml');
if (!publish.includes('id-token: write')) fail('Publish workflow does not request id-token: write for provenance.');
if (!publish.includes('--provenance')) fail('Publish workflow does not publish with --provenance.');
if (!publish.includes('NPM_TOKEN')) fail('Publish workflow does not use NODE_AUTH_TOKEN from NPM_TOKEN.');
if (!process.exitCode) pass('Publish workflow is provenance-aware.');

const npmrc = readText('.npmrc.example');
if (!npmrc.includes('@nikan:registry=')) fail('.npmrc.example does not configure @nikan registry scope.');
else pass('.npmrc.example documents @nikan registry scope.');

const sourceFiles = fs.readdirSync(root).filter((file) => /\.(ts|tsx)$/.test(file) && !['securityQuality.ts', 'securityQuality.test.ts'].includes(file));
for (const file of sourceFiles) {
  const text = readText(file);
  if (/LicenseManager\.setLicenseKey\([`'"][^)]{20,}/.test(text) && file !== 'agGridLicense.ts') {
    fail(`Potential hardcoded AG Grid license found in ${file}.`);
  }
  if (/dangerouslySetInnerHTML\s*=/.test(text)) {
    fail(`Unsafe dangerouslySetInnerHTML usage found in ${file}.`);
  }
  if (/\beval\s*\(/.test(text) || /new\s+Function\s*\(/.test(text)) {
    fail(`Dynamic code execution pattern found in ${file}.`);
  }
}
if (!process.exitCode) pass('Source scan did not find forbidden high-risk UI patterns.');

for (const [file, tokens] of Object.entries({
  'SECURITY.md': ['Supported versions', 'Reporting', 'AG Grid Enterprise license'],
  'DEPENDENCY-POLICY.md': ['No latest', 'peerDependencies', 'npm audit', 'Dependabot'],
  'LICENSE-COMPLIANCE.md': ['UNLICENSED', 'AG Grid Enterprise', 'third-party'],
  'SUPPLY-CHAIN-SECURITY.md': ['provenance', 'npm pack --dry-run', 'SBOM', 'rollback'],
})) {
  const text = readTextIfExists(file);
  for (const token of tokens) {
    if (!text.includes(token)) fail(`${file} is missing required topic: ${token}`);
  }
}
if (!process.exitCode) pass('Security documentation includes required review topics.');

if (!process.exitCode) {
  console.log('\nAGGridTable security quality verification completed successfully.');
} else {
  console.error('\nAGGridTable security quality verification failed.');
}
