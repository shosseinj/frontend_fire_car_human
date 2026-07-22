import { describe, expect, it } from 'vitest';
import { validateAGGridTableDocsQuality } from './docsQuality';

const files = [
  '.storybook/main.ts',
  '.storybook/preview.ts',
  'stories/AGGridTable.stories.tsx',
  'stories/storyData.ts',
  'stories/README.md',
  'README-STAGE-12.md',
  'DOCS-PREVIEW-CHECKLIST.md',
];

const packageScripts = {
  storybook: 'storybook dev -p 6006',
  'build:storybook': 'storybook build',
  'quality:docs': 'node scripts/check-docs.mjs',
};

const devDependencies = {
  storybook: '>=8',
  '@storybook/react-vite': '>=8',
  '@storybook/addon-essentials': '>=8',
  '@storybook/addon-a11y': '>=8',
  '@storybook/addon-interactions': '>=8',
  '@vitejs/plugin-react': '>=4',
  vite: '>=5',
};

describe('validateAGGridTableDocsQuality', () => {
  it('accepts the stage 12 documentation/demo contract', () => {
    const result = validateAGGridTableDocsQuality({ files, packageScripts, devDependencies });

    expect(result.ok).toBe(true);
    expect(result.issues).toHaveLength(0);
  });

  it('rejects a docs setup without accessibility addon', () => {
    const { '@storybook/addon-a11y': _a11y, ...rest } = devDependencies;
    const result = validateAGGridTableDocsQuality({ files, packageScripts, devDependencies: rest });

    expect(result.ok).toBe(false);
    expect(result.issues.map((issue) => issue.code)).toContain('DOCS_DEV_DEPENDENCY_MISSING');
  });
});
