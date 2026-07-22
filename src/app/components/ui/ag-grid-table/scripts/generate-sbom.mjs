#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();
const packageJson = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const versionSource = fs.readFileSync(path.join(root, 'version.ts'), 'utf8');
const stage = versionSource.match(/AG_GRID_TABLE_STAGE\s*=\s*['"]([^'"]+)['"]/)?.[1] ?? 'unknown';
const now = new Date().toISOString();
const dependencyTypes = ['dependencies', 'peerDependencies', 'devDependencies', 'optionalDependencies'];

const components = [];
for (const dependencyType of dependencyTypes) {
  for (const [name, range] of Object.entries(packageJson[dependencyType] ?? {})) {
    components.push({
      type: 'library',
      name,
      versionRange: range,
      scope: dependencyType,
    });
  }
}

const sbom = {
  bomFormat: 'Nikan-Internal-SBOM',
  specVersion: '1.0',
  generatedAt: now,
  metadata: {
    component: {
      type: 'library',
      name: packageJson.name,
      version: packageJson.version,
      stage,
      license: packageJson.license,
      publishAccess: packageJson.publishConfig?.access,
      provenance: packageJson.publishConfig?.provenance === true,
    },
  },
  components,
};

const json = JSON.stringify(sbom, null, 2);
if (process.argv.includes('--stdout')) {
  console.log(json);
} else {
  const outputPath = path.join(root, 'sbom.ag-grid-table.json');
  fs.writeFileSync(outputPath, `${json}\n`);
  console.log(`SBOM written to ${outputPath}`);
}
