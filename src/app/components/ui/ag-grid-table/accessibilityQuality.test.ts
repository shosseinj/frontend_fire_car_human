import { describe, expect, it } from 'vitest';
import { validateAGGridTableAccessibilityQuality } from './accessibilityQuality';

const files = [
  '.storybook/preview.ts',
  'stories/AGGridTable.stories.tsx',
  'ACCESSIBILITY-CHECKLIST.md',
  'TEST-AUTOMATION.md',
  'README-STAGE-13.md',
  'playwright.config.ts',
  'tests/e2e/ag-grid-table.a11y.spec.ts',
];

const packageScripts = {
  'test:e2e': 'playwright test',
  'test:a11y': 'playwright test tests/e2e/ag-grid-table.a11y.spec.ts',
  'quality:a11y': 'node scripts/check-accessibility.mjs',
};

const devDependencies = {
  '@playwright/test': '>=1.45',
  '@axe-core/playwright': '>=4.10',
  '@storybook/addon-a11y': '>=8',
};

const storySource = `
export const Default = {};
export const EnglishRuntimeQuality = {};
export const KeyboardAndA11yReview = { args: { 'aria-label': 'Orders grid', showLayoutControls: true, withSavedViews: true, getRowId: row => row.id } };
`;

const checklistSource = 'Keyboard, Screen reader, RTL, Focus, axe';

describe('validateAGGridTableAccessibilityQuality', () => {
  it('accepts the stage 13 accessibility/test automation contract', () => {
    const result = validateAGGridTableAccessibilityQuality({
      files,
      packageScripts,
      devDependencies,
      storybookPreviewSource: 'a11y: { element: "#storybook-root" }',
      storySource,
      checklistSource,
    });

    expect(result.ok).toBe(true);
    expect(result.issues).toHaveLength(0);
  });

  it('rejects setups without axe/playwright coverage', () => {
    const result = validateAGGridTableAccessibilityQuality({
      files: files.filter((file) => file !== 'tests/e2e/ag-grid-table.a11y.spec.ts'),
      packageScripts: {},
      devDependencies: {},
      storySource: 'export const Default = {};',
      checklistSource: 'Keyboard',
    });

    expect(result.ok).toBe(false);
    expect(result.issues.map((issue) => issue.code)).toContain('A11Y_FILE_MISSING');
    expect(result.issues.map((issue) => issue.code)).toContain('A11Y_SCRIPT_MISSING');
    expect(result.issues.map((issue) => issue.code)).toContain('A11Y_DEV_DEPENDENCY_MISSING');
  });
});
