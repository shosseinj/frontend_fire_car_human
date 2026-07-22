// src/components/ui/ag-grid-table/accessibilityQuality.ts

export type AGGridTableAccessibilityQualitySeverity = 'info' | 'warning' | 'error';

export interface AGGridTableAccessibilityQualityIssue {
  code: string;
  severity: AGGridTableAccessibilityQualitySeverity;
  message: string;
  suggestion?: string;
}

export interface AGGridTableAccessibilityQualityInput {
  files: string[];
  packageScripts?: Record<string, string>;
  devDependencies?: Record<string, string>;
  storybookPreviewSource?: string;
  storySource?: string;
  checklistSource?: string;
  requiredFiles?: string[];
  requiredScripts?: string[];
  requiredDevDependencies?: string[];
}

export interface AGGridTableAccessibilityQualityResult {
  ok: boolean;
  highestSeverity: AGGridTableAccessibilityQualitySeverity | null;
  issues: AGGridTableAccessibilityQualityIssue[];
}

const DEFAULT_REQUIRED_FILES = [
  '.storybook/preview.ts',
  'stories/AGGridTable.stories.tsx',
  'ACCESSIBILITY-CHECKLIST.md',
  'TEST-AUTOMATION.md',
  'README-STAGE-13.md',
  'playwright.config.ts',
  'tests/e2e/ag-grid-table.a11y.spec.ts',
];

const DEFAULT_REQUIRED_SCRIPTS = ['test:e2e', 'test:a11y', 'quality:a11y'];

const DEFAULT_REQUIRED_DEV_DEPENDENCIES = ['@playwright/test', '@axe-core/playwright', '@storybook/addon-a11y'];

function pushIssue(
  issues: AGGridTableAccessibilityQualityIssue[],
  issue: AGGridTableAccessibilityQualityIssue,
) {
  const key = `${issue.code}:${issue.message}`;
  if (!issues.some((item) => `${item.code}:${item.message}` === key)) issues.push(issue);
}

export function getHighestAccessibilityQualitySeverity(
  issues: AGGridTableAccessibilityQualityIssue[],
): AGGridTableAccessibilityQualitySeverity | null {
  if (issues.some((issue) => issue.severity === 'error')) return 'error';
  if (issues.some((issue) => issue.severity === 'warning')) return 'warning';
  if (issues.some((issue) => issue.severity === 'info')) return 'info';
  return null;
}

export function validateAGGridTableAccessibilityQuality(
  input: AGGridTableAccessibilityQualityInput,
): AGGridTableAccessibilityQualityResult {
  const issues: AGGridTableAccessibilityQualityIssue[] = [];
  const fileSet = new Set(input.files);
  const scripts = input.packageScripts ?? {};
  const devDependencies = input.devDependencies ?? {};

  for (const file of input.requiredFiles ?? DEFAULT_REQUIRED_FILES) {
    if (!fileSet.has(file)) {
      pushIssue(issues, {
        code: 'A11Y_FILE_MISSING',
        severity: 'error',
        message: `Required accessibility/test automation file is missing: ${file}.`,
        suggestion: 'Keep the accessibility checklist, Playwright config and axe smoke spec versioned with the package.',
      });
    }
  }

  for (const script of input.requiredScripts ?? DEFAULT_REQUIRED_SCRIPTS) {
    if (!scripts[script]) {
      pushIssue(issues, {
        code: 'A11Y_SCRIPT_MISSING',
        severity: 'error',
        message: `package.json is missing accessibility script "${script}".`,
        suggestion: 'Expose repeatable scripts for local QA and CI, such as quality:a11y and test:a11y.',
      });
    }
  }

  for (const dependency of input.requiredDevDependencies ?? DEFAULT_REQUIRED_DEV_DEPENDENCIES) {
    if (!devDependencies[dependency]) {
      pushIssue(issues, {
        code: 'A11Y_DEV_DEPENDENCY_MISSING',
        severity: 'error',
        message: `package.json is missing accessibility dev dependency "${dependency}".`,
        suggestion: 'Declare Playwright, axe and Storybook a11y dependencies explicitly for reproducible test runs.',
      });
    }
  }

  if (input.storybookPreviewSource && !input.storybookPreviewSource.includes('@storybook/addon-a11y') && !input.storybookPreviewSource.includes('a11y')) {
    pushIssue(issues, {
      code: 'STORYBOOK_A11Y_NOT_CONFIGURED',
      severity: 'error',
      message: 'Storybook preview does not appear to configure accessibility checks.',
      suggestion: 'Keep the Storybook a11y addon enabled and configure axe rules at the preview level.',
    });
  }

  if (input.storySource) {
    for (const storyName of ['Default', 'EnglishRuntimeQuality', 'KeyboardAndA11yReview']) {
      if (!input.storySource.includes(`export const ${storyName}`)) {
        pushIssue(issues, {
          code: 'A11Y_STORY_MISSING',
          severity: storyName === 'KeyboardAndA11yReview' ? 'error' : 'warning',
          message: `Storybook is missing the ${storyName} story required for accessibility review.`,
          suggestion: 'Add a dedicated KeyboardAndA11yReview story with controls, selection and layout actions enabled.',
        });
      }
    }

    for (const token of ['aria-label', 'showLayoutControls', 'withSavedViews', 'getRowId']) {
      if (!input.storySource.includes(token)) {
        pushIssue(issues, {
          code: 'A11Y_STORY_COVERAGE_GAP',
          severity: 'warning',
          message: `Storybook accessibility coverage does not demonstrate "${token}".`,
          suggestion: 'Make the review story exercise keyboard-visible controls, stable row ids, saved views and layout actions.',
        });
      }
    }
  }

  if (input.checklistSource) {
    for (const token of ['Keyboard', 'Screen reader', 'RTL', 'Focus', 'axe']) {
      if (!input.checklistSource.includes(token)) {
        pushIssue(issues, {
          code: 'A11Y_CHECKLIST_TOPIC_MISSING',
          severity: 'warning',
          message: `Accessibility checklist is missing review topic: ${token}.`,
          suggestion: 'Keep manual QA topics explicit so product teams do not rely only on automated axe checks.',
        });
      }
    }
  }

  const highestSeverity = getHighestAccessibilityQualitySeverity(issues);
  return {
    ok: highestSeverity !== 'error',
    highestSeverity,
    issues,
  };
}

export function formatAccessibilityQualityIssues(
  issues: AGGridTableAccessibilityQualityIssue[],
): string[] {
  return issues.map((issue) => {
    const suffix = issue.suggestion ? ` Suggestion: ${issue.suggestion}` : '';
    return `${issue.severity.toUpperCase()} ${issue.code}: ${issue.message}${suffix}`;
  });
}
