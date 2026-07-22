import { describe, expect, it } from 'vitest';
import { validateAGGridTablePackageQuality } from './qualityGates';

const validPackage = {
  name: '@nikan/ag-grid-table',
  version: '1.0.0-stage.17',
  private: false,
  type: 'module',
  license: 'UNLICENSED',
  main: './dist/index.cjs',
  module: './dist/index.js',
  types: './dist/index.d.ts',
  exports: {
    '.': { types: './dist/index.d.ts', import: './dist/index.js', require: './dist/index.cjs' },
    './public-api': { types: './dist/public-api.d.ts', import: './dist/public-api.js', require: './dist/public-api.cjs' },
  },
  files: [
    'dist',
    'README.md',
    'CHANGELOG.md',
    'COMPATIBILITY.md',
    'QUALITY-CHECKLIST.md',
    'RELEASE-CHECKLIST.md',
    'README-STAGE-10.md',
    'README-STAGE-11.md',
    'README-STAGE-12.md',
  'README-STAGE-13.md',
  'ACCESSIBILITY-CHECKLIST.md',
  'TEST-AUTOMATION.md',
    'README-STAGE-14.md',
    'README-STAGE-15.md',
    'RUNTIME-INTEGRATION.md',
    'README-STAGE-16.md',
    'SERVER-SIDE-LARGE-DATA.md',
    'README-STAGE-17.md',
    'DESIGN-SYSTEM-THEMING.md',
    'DEPENDENCY-POLICY.md',
    'LICENSE-COMPLIANCE.md',
    'SUPPLY-CHAIN-SECURITY.md',
    'SECURITY-AUDIT-CHECKLIST.md',
    'DOCS-PREVIEW-CHECKLIST.md',
    'RELEASE-PROFILE.md',
    'API-SURFACE.md',
    'SECURITY.md',
    'SUPPORT.md',
    'CONTRIBUTING.md',
  ],
  sideEffects: ['*.css', './dist/index.js'],
  scripts: {
    build: 'tsup',
    typecheck: 'tsc --noEmit',
    test: 'vitest run',
    'quality:package': 'node scripts/verify-package.mjs',
    'quality:api': 'node scripts/check-public-api.mjs',
    'quality:release': 'npm run quality:package && npm run quality:api && npm run quality:docs && npm run quality:a11y && npm run quality:security && npm run quality:runtime && npm run quality:large-data && npm run quality:design',
    'quality:docs': 'node scripts/check-docs.mjs',
  'quality:a11y': 'node scripts/check-accessibility.mjs',
  'test:a11y': 'playwright test tests/e2e/ag-grid-table.a11y.spec.ts',
  'test:e2e': 'playwright test',
  'quality:security': 'node scripts/check-security.mjs',
  'quality:runtime': 'node scripts/check-runtime-integration.mjs',
  'test:runtime': 'vitest run agGridRuntime.test.ts',
  'quality:large-data': 'node scripts/check-large-data.mjs',
  'test:large-data': 'vitest run serverSideData.test.ts',
  'quality:design': 'node scripts/check-design-system.mjs',
  'test:design': 'vitest run designSystem.test.ts',
  'security:sbom': 'node scripts/generate-sbom.mjs --stdout',
  'security:audit': 'npm audit --audit-level=moderate',
  'audit:prod': 'npm audit --omit=dev --audit-level=moderate',
    quality: 'npm run typecheck && npm test && npm run quality:release',
    'release:dry-run': 'npm run quality && npm run build && npm pack --dry-run',
    'publish:dry-run': 'npm run quality && npm run build && npm publish --dry-run --access restricted',
    prepack: 'npm run quality && npm run build',
    prepublishOnly: 'npm run quality && npm run build',
  },
  publishConfig: { access: 'restricted', provenance: true },
  engines: { node: '>=20', npm: '>=10' },
  peerDependencies: {
    react: '>=18',
    'react-dom': '>=18',
    'ag-grid-react': '>=32',
    'ag-grid-community': '>=32',
    'ag-grid-enterprise': '>=32',
    'ag-charts-enterprise': '>=10',
  },
};

describe('validateAGGridTablePackageQuality', () => {
  it('accepts a design-system-theme-ready package contract', () => {
    const result = validateAGGridTablePackageQuality({
      packageJson: validPackage,
      sourceVersion: '1.0.0-stage.17',
      expectedPackageScope: '@nikan',
    });

    expect(result.ok).toBe(true);
    expect(result.issues.filter((issue) => issue.severity === 'error')).toHaveLength(0);
  });

  it('reports version mismatch and missing peers', () => {
    const result = validateAGGridTablePackageQuality({
      packageJson: {
        ...validPackage,
        version: '1.0.0-stage.10',
        peerDependencies: { react: '>=18' },
      },
      sourceVersion: '1.0.0-stage.17',
    });

    expect(result.ok).toBe(false);
    expect(result.issues.map((issue) => issue.code)).toContain('VERSION_MISMATCH');
    expect(result.issues.map((issue) => issue.code)).toContain('PEER_DEPENDENCY_MISSING');
  });

  it('rejects placeholder package names before publishing', () => {
    const result = validateAGGridTablePackageQuality({
      packageJson: { ...validPackage, name: '@your-org/ag-grid-table' },
      sourceVersion: '1.0.0-stage.17',
    });

    expect(result.ok).toBe(false);
    expect(result.issues.map((issue) => issue.code)).toContain('PLACEHOLDER_PACKAGE_NAME');
  });

  it('rejects private=true for publishable internal packages', () => {
    const result = validateAGGridTablePackageQuality({
      packageJson: { ...validPackage, private: true },
      sourceVersion: '1.0.0-stage.17',
    });

    expect(result.ok).toBe(false);
    expect(result.issues.map((issue) => issue.code)).toContain('PRIVATE_PACKAGE_BLOCKS_PUBLISH');
  });
});
