import { describe, expect, it } from 'vitest';
import { validateAGGridTableSecurityQuality } from './securityQuality';

const basePackageJson = {
  name: '@nikan/ag-grid-table',
  version: '1.0.0-stage.14',
  private: false,
  license: 'UNLICENSED',
  scripts: {
    'quality:security': 'node scripts/check-security.mjs',
    'security:sbom': 'node scripts/generate-sbom.mjs --stdout',
    'security:audit': 'npm audit --audit-level=moderate',
    'audit:prod': 'npm audit --omit=dev --audit-level=moderate',
  },
  dependencies: { 'lucide-react': '>=0.400.0' },
  devDependencies: { typescript: '>=5.2' },
  peerDependencies: { react: '>=18', 'ag-grid-react': '>=32' },
  publishConfig: { access: 'restricted', provenance: true },
  engines: { node: '>=20', npm: '>=10' },
};

const files = [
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

describe('validateAGGridTableSecurityQuality', () => {
  it('accepts the hardened internal package profile', () => {
    const result = validateAGGridTableSecurityQuality({
      files,
      packageJson: basePackageJson,
      ciWorkflowSource: 'npm run quality:security',
      publishWorkflowSource: 'permissions:\n  id-token: write\nrun: npm publish --provenance\nenv:\n  NODE_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }}',
      npmrcExampleSource: '@nikan:registry=https://registry.npmjs.org/',
      securitySource: 'Supported versions Reporting AG Grid Enterprise license',
      dependencyPolicySource: 'No latest peerDependencies npm audit Dependabot',
      licenseComplianceSource: 'UNLICENSED AG Grid Enterprise third-party',
      supplyChainSecuritySource: 'provenance npm pack --dry-run SBOM rollback',
      sourceFiles: [{ path: 'index.tsx', source: 'export const ok = true;' }],
    });

    expect(result.ok).toBe(true);
    expect(result.issues).toHaveLength(0);
  });

  it('flags risky dependency ranges and unsafe source patterns', () => {
    const result = validateAGGridTableSecurityQuality({
      files,
      packageJson: {
        ...basePackageJson,
        dependencies: { bad: 'latest' },
      },
      sourceFiles: [{ path: 'index.tsx', source: '<div dangerouslySetInnerHTML={{ __html: html }} />; eval(code);' }],
    });

    expect(result.ok).toBe(false);
    expect(result.issues.some((issue) => issue.code === 'RISKY_DEPENDENCY_RANGE')).toBe(true);
    expect(result.issues.some((issue) => issue.code === 'UNSAFE_HTML_RENDERING')).toBe(true);
    expect(result.issues.some((issue) => issue.code === 'DYNAMIC_CODE_EXECUTION')).toBe(true);
  });
});
