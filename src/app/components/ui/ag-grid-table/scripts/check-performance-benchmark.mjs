#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();
const readText = (relativePath) => fs.readFileSync(path.join(root, relativePath), 'utf8');
const readJson = (relativePath) => JSON.parse(readText(relativePath));
const exists = (relativePath) => fs.existsSync(path.join(root, relativePath));
const fail = (message) => { console.error(`✖ ${message}`); process.exitCode = 1; };
const pass = (message) => console.log(`✓ ${message}`);

const packageJson = readJson('package.json');
const versionSource = readText('version.ts');
const indexSource = readText('index.tsx');
const publicApiSource = readText('public-api.ts');
const qualityGatesSource = readText('qualityGates.ts');

for (const file of [
  'performanceBenchmark.ts',
  'performanceBenchmark.test.ts',
  'scripts/check-performance-benchmark.mjs',
  'README-STAGE-19.md',
  'PERFORMANCE-BENCHMARKS.md',
  'AGGridTable.performance.example.tsx',
]) {
  if (!exists(file)) fail(`Required performance benchmark file is missing: ${file}`);
}
if (!process.exitCode) pass('Performance benchmark files exist.');

if (!/^1\.0\.0-(stage\.(19|[2-9][0-9])|rc\.[0-9]+)$/.test(packageJson.version)) fail(`package.json version must be stage.19+ or rc; got ${packageJson.version}.`);
if (!versionSource.includes('performanceBenchmarking: true')) fail('version.ts compatibility does not advertise performanceBenchmarking.');
if (!versionSource.includes('performanceBenchmarking: true')) fail('version.ts compatibility does not advertise performanceBenchmarking.');
if (!process.exitCode) pass('Performance benchmark version metadata is aligned.');

for (const scriptName of ['quality:performance', 'test:performance']) {
  if (!packageJson.scripts?.[scriptName]) fail(`Missing performance script: ${scriptName}`);
}
if (!packageJson.scripts?.['quality:release']?.includes('quality:performance')) fail('quality:release does not include quality:performance.');
if (!process.exitCode) pass('Performance benchmark scripts are wired into release quality.');

const packageFiles = new Set(packageJson.files ?? []);
for (const file of ['README-STAGE-19.md', 'PERFORMANCE-BENCHMARKS.md']) {
  if (!packageFiles.has(file)) fail(`package.json files allow-list is missing performance doc: ${file}`);
}
if (!process.exitCode) pass('Performance benchmark docs are included in package files.');

for (const token of [
  'evaluateAGGridBenchmarkScenario',
  'runAGGridBenchmarkSuite',
  'createStandardAGGridBenchmarkScenarios',
  'formatAGGridBenchmarkSuite',
]) {
  if (!indexSource.includes(token)) fail(`index.tsx is missing performance benchmark export: ${token}`);
  if (!publicApiSource.includes(token)) fail(`public-api.ts is missing performance benchmark export: ${token}`);
}
if (!process.exitCode) pass('Public API exposes performance benchmark helpers.');

for (const token of ['quality:performance', 'README-STAGE-19.md', 'PERFORMANCE-BENCHMARKS.md']) {
  if (!qualityGatesSource.includes(token)) fail(`qualityGates.ts is missing performance quality token: ${token}`);
}
if (!process.exitCode) pass('Package quality gate knows about performance benchmarking.');

if (!process.exitCode) {
  console.log('\nAGGridTable performance benchmark verification completed successfully.');
} else {
  console.error('\nAGGridTable performance benchmark verification failed.');
}
