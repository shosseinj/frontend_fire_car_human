// src/components/ui/ag-grid-table/docsQuality.ts

export type AGGridTableDocsQualitySeverity = 'info' | 'warning' | 'error';

export interface AGGridTableDocsQualityIssue {
  code: string;
  severity: AGGridTableDocsQualitySeverity;
  message: string;
  suggestion?: string;
}

export interface AGGridTableDocsQualityInput {
  files: string[];
  packageScripts?: Record<string, string>;
  devDependencies?: Record<string, string>;
  requiredFiles?: string[];
  requiredScripts?: string[];
  requiredDevDependencies?: string[];
}

export interface AGGridTableDocsQualityResult {
  ok: boolean;
  highestSeverity: AGGridTableDocsQualitySeverity | null;
  issues: AGGridTableDocsQualityIssue[];
}

const DEFAULT_REQUIRED_FILES = [
  '.storybook/main.ts',
  '.storybook/preview.ts',
  'stories/AGGridTable.stories.tsx',
  'stories/storyData.ts',
  'stories/README.md',
  'README-STAGE-12.md',
  'DOCS-PREVIEW-CHECKLIST.md',
];

const DEFAULT_REQUIRED_SCRIPTS = ['storybook', 'build:storybook', 'quality:docs'];

const DEFAULT_REQUIRED_DEV_DEPENDENCIES = [
  'storybook',
  '@storybook/react-vite',
  '@storybook/addon-essentials',
  '@storybook/addon-a11y',
  '@storybook/addon-interactions',
  '@vitejs/plugin-react',
  'vite',
];

function pushIssue(issues: AGGridTableDocsQualityIssue[], issue: AGGridTableDocsQualityIssue) {
  const key = `${issue.code}:${issue.message}`;
  if (!issues.some((item) => `${item.code}:${item.message}` === key)) issues.push(issue);
}

export function getHighestDocsQualitySeverity(
  issues: AGGridTableDocsQualityIssue[],
): AGGridTableDocsQualitySeverity | null {
  if (issues.some((issue) => issue.severity === 'error')) return 'error';
  if (issues.some((issue) => issue.severity === 'warning')) return 'warning';
  if (issues.some((issue) => issue.severity === 'info')) return 'info';
  return null;
}

export function validateAGGridTableDocsQuality(
  input: AGGridTableDocsQualityInput,
): AGGridTableDocsQualityResult {
  const issues: AGGridTableDocsQualityIssue[] = [];
  const fileSet = new Set(input.files);
  const scripts = input.packageScripts ?? {};
  const devDependencies = input.devDependencies ?? {};

  for (const file of input.requiredFiles ?? DEFAULT_REQUIRED_FILES) {
    if (!fileSet.has(file)) {
      pushIssue(issues, {
        code: 'DOCS_FILE_MISSING',
        severity: 'error',
        message: `Required documentation/demo file is missing: ${file}.`,
        suggestion: 'Keep Storybook configuration, stories and release docs together with the package source.',
      });
    }
  }

  for (const script of input.requiredScripts ?? DEFAULT_REQUIRED_SCRIPTS) {
    if (!scripts[script]) {
      pushIssue(issues, {
        code: 'DOCS_SCRIPT_MISSING',
        severity: 'warning',
        message: `package.json is missing docs script "${script}".`,
        suggestion: 'Expose storybook, build:storybook and quality:docs scripts for developer onboarding and CI checks.',
      });
    }
  }

  for (const dependency of input.requiredDevDependencies ?? DEFAULT_REQUIRED_DEV_DEPENDENCIES) {
    if (!devDependencies[dependency]) {
      pushIssue(issues, {
        code: 'DOCS_DEV_DEPENDENCY_MISSING',
        severity: dependency === '@storybook/addon-a11y' ? 'error' : 'warning',
        message: `package.json is missing documentation dev dependency "${dependency}".`,
        suggestion: 'Declare Storybook/Vite dependencies explicitly so the package docs build is reproducible.',
      });
    }
  }

  const storyFile = Array.from(fileSet).find((file) => file.endsWith('AGGridTable.stories.tsx'));
  if (!storyFile) {
    pushIssue(issues, {
      code: 'PRIMARY_STORY_MISSING',
      severity: 'error',
      message: 'No primary AGGridTable Storybook story was found.',
      suggestion: 'Add stories/AGGridTable.stories.tsx with default, empty, error and observability examples.',
    });
  }

  const highestSeverity = getHighestDocsQualitySeverity(issues);
  return {
    ok: highestSeverity !== 'error',
    highestSeverity,
    issues,
  };
}

export function formatDocsQualityIssues(issues: AGGridTableDocsQualityIssue[]): string[] {
  return issues.map((issue) => {
    const suffix = issue.suggestion ? ` Suggestion: ${issue.suggestion}` : '';
    return `${issue.severity.toUpperCase()} ${issue.code}: ${issue.message}${suffix}`;
  });
}
