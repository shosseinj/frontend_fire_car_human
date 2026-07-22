// src/components/ui/ag-grid-table/designSystem.ts
import type { CSSProperties } from 'react';

export type AGGridTableThemeMode = 'system' | 'light' | 'dark';
export type AGGridTableVisualDensity = 'compact' | 'comfortable' | 'spacious';
export type AGGridTableDesignVariant = 'default' | 'minimal' | 'bordered' | 'elevated';
export type AGGridTableDesignSeverity = 'info' | 'warning' | 'error';

export interface AGGridTableDesignTokens {
  accentColor: string;
  accentForegroundColor: string;
  successColor: string;
  warningColor: string;
  dangerColor: string;
  infoColor: string;
  fontFamily: string;
  fontSizePx: number;
  borderRadiusPx: number;
  cellHorizontalPaddingPx: number;
  gridSizePx: number;
  lightSurfaceColor: string;
  lightMutedSurfaceColor: string;
  lightTextColor: string;
  lightMutedTextColor: string;
  lightBorderColor: string;
  lightRowHoverColor: string;
  lightSelectedRowColor: string;
  darkSurfaceColor: string;
  darkMutedSurfaceColor: string;
  darkTextColor: string;
  darkMutedTextColor: string;
  darkBorderColor: string;
  darkRowHoverColor: string;
  darkSelectedRowColor: string;
  focusRingColor: string;
  shadow: string;
}

export interface AGGridTableDensityPreset {
  rowHeight: number;
  headerHeight: number;
  fontSizePx: number;
  cellHorizontalPaddingPx: number;
  gridSizePx: number;
}

export interface AGGridTableDesignOptionsInput {
  themeMode?: AGGridTableThemeMode;
  visualDensity?: AGGridTableVisualDensity;
  designVariant?: AGGridTableDesignVariant;
  designTokens?: Partial<AGGridTableDesignTokens>;
  highContrast?: boolean;
}

export interface AGGridTableResolvedDesignOptions {
  themeMode: AGGridTableThemeMode;
  visualDensity: AGGridTableVisualDensity;
  designVariant: AGGridTableDesignVariant;
  highContrast: boolean;
  tokens: AGGridTableDesignTokens;
  density: AGGridTableDensityPreset;
}

export interface AGGridTableDesignIssue {
  code: string;
  severity: AGGridTableDesignSeverity;
  message: string;
  suggestion?: string;
}

export interface AGGridTableDesignQualityInput extends AGGridTableDesignOptionsInput {
  rowHeight?: number;
  headerHeight?: number;
  isRtl?: boolean;
  customThemeClassName?: string;
}

export interface AGGridTableDesignQualityResult {
  ok: boolean;
  highestSeverity: AGGridTableDesignSeverity | null;
  issues: AGGridTableDesignIssue[];
}

export const AG_GRID_TABLE_DEFAULT_DESIGN_TOKENS: AGGridTableDesignTokens = {
  // Host-theme first. These fallbacks keep the package usable outside the Nikan app.
  accentColor: '#6366f1',
  accentForegroundColor: 'var(--accent-foreground, #ffffff)',
  successColor: 'var(--success, #10b981)',
  warningColor: 'var(--warning, #f59e0b)',
  dangerColor: 'var(--danger, #ef4444)',
  infoColor: 'var(--info, #0ea5e9)',
  fontFamily: '"Vazir Light UI", "Vazir", "Vazirmatn", Tahoma, Arial, system-ui, sans-serif',
  fontSizePx: 16,
  borderRadiusPx: 14,
  cellHorizontalPaddingPx: 16,
  gridSizePx: 6,
  lightSurfaceColor: 'var(--card-bg, #ffffff)',
  lightMutedSurfaceColor: 'var(--hover-bg, #f8fafc)',
  lightTextColor: 'var(--foreground, #334155)',
  lightMutedTextColor: 'var(--text-secondary, #64748b)',
  lightBorderColor: 'var(--card-border, #e2e8f0)',
  lightRowHoverColor: 'var(--hover-bg, #f1f5f9)',
  lightSelectedRowColor: 'var(--accent-soft, rgba(99, 102, 241, 0.12))',
  darkSurfaceColor: 'var(--card-bg, #0f172a)',
  darkMutedSurfaceColor: 'var(--hover-bg, #1e293b)',
  darkTextColor: 'var(--foreground, #e2e8f0)',
  darkMutedTextColor: 'var(--text-secondary, #94a3b8)',
  darkBorderColor: 'var(--card-border, #334155)',
  darkRowHoverColor: 'var(--hover-bg, #1e293b)',
  darkSelectedRowColor: 'var(--accent-soft, rgba(99, 102, 241, 0.2))',
  focusRingColor: 'var(--accent-glow, rgba(99, 102, 241, 0.35))',
  shadow: 'var(--shadow-lg, 0 18px 45px -24px rgba(15, 23, 42, 0.55))',
};

export const AG_GRID_TABLE_DENSITY_PRESETS: Record<AGGridTableVisualDensity, AGGridTableDensityPreset> = {
  compact: {
    rowHeight: 46,
    headerHeight: 46,
    fontSizePx: 15.5,
    cellHorizontalPaddingPx: 10,
    gridSizePx: 4,
  },
  comfortable: {
    rowHeight: 58,
    headerHeight: 50,
    fontSizePx: 16,
    cellHorizontalPaddingPx: 14,
    gridSizePx: 5,
  },
  spacious: {
    rowHeight: 72,
    headerHeight: 54,
    fontSizePx: 16,
    cellHorizontalPaddingPx: 16,
    gridSizePx: 6,
  },
};

const SAFE_CSS_COLOR_RE = /^(#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})|rgba?\([^)]+\)|hsla?\([^)]+\)|var\(--[a-z0-9-_]+(?:,[^)]+)?\)|[a-z]+)$/i;
const SAFE_FONT_RE = /^[\w\s,.'"()\-:]+$/;

function sanitizeCssColor(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 120) return fallback;
  return SAFE_CSS_COLOR_RE.test(trimmed) ? trimmed : fallback;
}

function sanitizeCssFont(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 180) return fallback;
  return SAFE_FONT_RE.test(trimmed) ? trimmed : fallback;
}

function sanitizePositiveNumber(value: unknown, fallback: number, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

export function resolveAGGridTableDesignOptions(
  input: AGGridTableDesignOptionsInput = {},
): AGGridTableResolvedDesignOptions {
  const visualDensity = input.visualDensity && input.visualDensity in AG_GRID_TABLE_DENSITY_PRESETS
    ? input.visualDensity
    : 'spacious';
  const baseDensity = AG_GRID_TABLE_DENSITY_PRESETS[visualDensity];
  const rawTokens = input.designTokens ?? {};
  const defaults = AG_GRID_TABLE_DEFAULT_DESIGN_TOKENS;

  const tokens: AGGridTableDesignTokens = {
    ...defaults,
    accentColor: sanitizeCssColor(rawTokens.accentColor, defaults.accentColor),
    accentForegroundColor: sanitizeCssColor(rawTokens.accentForegroundColor, defaults.accentForegroundColor),
    successColor: sanitizeCssColor(rawTokens.successColor, defaults.successColor),
    warningColor: sanitizeCssColor(rawTokens.warningColor, defaults.warningColor),
    dangerColor: sanitizeCssColor(rawTokens.dangerColor, defaults.dangerColor),
    infoColor: sanitizeCssColor(rawTokens.infoColor, defaults.infoColor),
    fontFamily: sanitizeCssFont(rawTokens.fontFamily, defaults.fontFamily),
    fontSizePx: sanitizePositiveNumber(rawTokens.fontSizePx, baseDensity.fontSizePx, 11, 20),
    borderRadiusPx: sanitizePositiveNumber(rawTokens.borderRadiusPx, defaults.borderRadiusPx, 0, 28),
    cellHorizontalPaddingPx: sanitizePositiveNumber(rawTokens.cellHorizontalPaddingPx, baseDensity.cellHorizontalPaddingPx, 6, 28),
    gridSizePx: sanitizePositiveNumber(rawTokens.gridSizePx, baseDensity.gridSizePx, 3, 12),
    lightSurfaceColor: sanitizeCssColor(rawTokens.lightSurfaceColor, defaults.lightSurfaceColor),
    lightMutedSurfaceColor: sanitizeCssColor(rawTokens.lightMutedSurfaceColor, defaults.lightMutedSurfaceColor),
    lightTextColor: sanitizeCssColor(rawTokens.lightTextColor, defaults.lightTextColor),
    lightMutedTextColor: sanitizeCssColor(rawTokens.lightMutedTextColor, defaults.lightMutedTextColor),
    lightBorderColor: sanitizeCssColor(rawTokens.lightBorderColor, defaults.lightBorderColor),
    lightRowHoverColor: sanitizeCssColor(rawTokens.lightRowHoverColor, defaults.lightRowHoverColor),
    lightSelectedRowColor: sanitizeCssColor(rawTokens.lightSelectedRowColor, defaults.lightSelectedRowColor),
    darkSurfaceColor: sanitizeCssColor(rawTokens.darkSurfaceColor, defaults.darkSurfaceColor),
    darkMutedSurfaceColor: sanitizeCssColor(rawTokens.darkMutedSurfaceColor, defaults.darkMutedSurfaceColor),
    darkTextColor: sanitizeCssColor(rawTokens.darkTextColor, defaults.darkTextColor),
    darkMutedTextColor: sanitizeCssColor(rawTokens.darkMutedTextColor, defaults.darkMutedTextColor),
    darkBorderColor: sanitizeCssColor(rawTokens.darkBorderColor, defaults.darkBorderColor),
    darkRowHoverColor: sanitizeCssColor(rawTokens.darkRowHoverColor, defaults.darkRowHoverColor),
    darkSelectedRowColor: sanitizeCssColor(rawTokens.darkSelectedRowColor, defaults.darkSelectedRowColor),
    focusRingColor: sanitizeCssColor(rawTokens.focusRingColor, defaults.focusRingColor),
    shadow: typeof rawTokens.shadow === 'string' && rawTokens.shadow.trim().length <= 160
      ? rawTokens.shadow.trim()
      : defaults.shadow,
  };

  return {
    themeMode: input.themeMode === 'light' || input.themeMode === 'dark' ? input.themeMode : 'system',
    visualDensity,
    designVariant: input.designVariant === 'minimal' || input.designVariant === 'bordered' || input.designVariant === 'elevated'
      ? input.designVariant
      : 'default',
    highContrast: Boolean(input.highContrast),
    tokens,
    density: {
      ...baseDensity,
      fontSizePx: tokens.fontSizePx,
      cellHorizontalPaddingPx: tokens.cellHorizontalPaddingPx,
      gridSizePx: tokens.gridSizePx,
    },
  };
}

export function createAGGridTableCSSVariables(
  options: AGGridTableResolvedDesignOptions,
): CSSProperties {
  const tokens = options.tokens;
  return {
    '--ag-grid-table-accent': tokens.accentColor,
    '--ag-grid-table-accent-foreground': tokens.accentForegroundColor,
    '--ag-grid-table-success': tokens.successColor,
    '--ag-grid-table-warning': tokens.warningColor,
    '--ag-grid-table-danger': tokens.dangerColor,
    '--ag-grid-table-info': tokens.infoColor,
    '--ag-grid-table-font-family': tokens.fontFamily,
    '--ag-grid-table-font-size': `${tokens.fontSizePx}px`,
    '--ag-grid-table-radius': `${tokens.borderRadiusPx}px`,
    '--ag-grid-table-cell-horizontal-padding': `${tokens.cellHorizontalPaddingPx}px`,
    '--ag-grid-table-grid-size': `${tokens.gridSizePx}px`,
    '--ag-grid-table-light-surface': tokens.lightSurfaceColor,
    '--ag-grid-table-light-muted-surface': tokens.lightMutedSurfaceColor,
    '--ag-grid-table-light-text': tokens.lightTextColor,
    '--ag-grid-table-light-muted-text': tokens.lightMutedTextColor,
    '--ag-grid-table-light-border': tokens.lightBorderColor,
    '--ag-grid-table-light-row-hover': tokens.lightRowHoverColor,
    '--ag-grid-table-light-selected-row': tokens.lightSelectedRowColor,
    '--ag-grid-table-dark-surface': tokens.darkSurfaceColor,
    '--ag-grid-table-dark-muted-surface': tokens.darkMutedSurfaceColor,
    '--ag-grid-table-dark-text': tokens.darkTextColor,
    '--ag-grid-table-dark-muted-text': tokens.darkMutedTextColor,
    '--ag-grid-table-dark-border': tokens.darkBorderColor,
    '--ag-grid-table-dark-row-hover': tokens.darkRowHoverColor,
    '--ag-grid-table-dark-selected-row': tokens.darkSelectedRowColor,
    '--ag-grid-table-focus-ring': tokens.focusRingColor,
    '--ag-grid-table-shadow': tokens.shadow,
  } as CSSProperties;
}

export function getAGGridTableThemeClassName(
  options: AGGridTableResolvedDesignOptions,
  systemIsDark: boolean,
  isRtl: boolean,
): string {
  const dark = options.themeMode === 'dark' || (options.themeMode === 'system' && systemIsDark);
  return [
    dark ? 'dark-grid' : 'light-grid',
    `ag-grid-table-density-${options.visualDensity}`,
    `ag-grid-table-variant-${options.designVariant}`,
    options.highContrast ? 'ag-grid-table-high-contrast' : '',
    isRtl ? 'ag-grid-table-rtl' : 'ag-grid-table-ltr',
  ].filter(Boolean).join(' ');
}

export function getHighestDesignSeverity(issues: AGGridTableDesignIssue[]): AGGridTableDesignSeverity | null {
  if (issues.some((issue) => issue.severity === 'error')) return 'error';
  if (issues.some((issue) => issue.severity === 'warning')) return 'warning';
  if (issues.some((issue) => issue.severity === 'info')) return 'info';
  return null;
}

export function evaluateAGGridTableDesignReadiness(
  input: AGGridTableDesignQualityInput = {},
): AGGridTableDesignQualityResult {
  const issues: AGGridTableDesignIssue[] = [];
  const resolved = resolveAGGridTableDesignOptions(input);
  const rowHeight = input.rowHeight ?? resolved.density.rowHeight;
  const headerHeight = input.headerHeight ?? resolved.density.headerHeight;

  if (rowHeight < 36) {
    issues.push({
      code: 'ROW_HEIGHT_TOO_SMALL',
      severity: 'warning',
      message: 'Row height is small and can hurt readability and touch interaction.',
      suggestion: 'Use compact density only for dense admin screens and keep rowHeight >= 40px when possible.',
    });
  }

  if (headerHeight < 36) {
    issues.push({
      code: 'HEADER_HEIGHT_TOO_SMALL',
      severity: 'warning',
      message: 'Header height is small for sortable/filterable columns.',
      suggestion: 'Use headerHeight >= 40px for tables with floating filters or column menus.',
    });
  }

  if (resolved.highContrast && resolved.designVariant === 'minimal') {
    issues.push({
      code: 'HIGH_CONTRAST_MINIMAL_VARIANT',
      severity: 'info',
      message: 'High contrast mode is more effective with bordered or default variants.',
      suggestion: 'Prefer designVariant="bordered" when highContrast is enabled.',
    });
  }

  const accent = resolved.tokens.accentColor.toLowerCase();
  if (accent === '#ffffff' || accent === 'white' || accent === '#fff') {
    issues.push({
      code: 'LOW_VISIBILITY_ACCENT',
      severity: 'warning',
      message: 'Accent color is too close to a white surface.',
      suggestion: 'Use a visible brand color for focus rings, selected rows and action states.',
    });
  }

  if (input.isRtl && input.customThemeClassName?.includes('ltr')) {
    issues.push({
      code: 'RTL_THEME_CLASS_MISMATCH',
      severity: 'warning',
      message: 'RTL table appears to be combined with an LTR-specific custom class.',
      suggestion: 'Keep direction-specific styling behind AGGridTable direction classes.',
    });
  }

  const highestSeverity = getHighestDesignSeverity(issues);
  return {
    ok: !issues.some((issue) => issue.severity === 'error'),
    highestSeverity,
    issues,
  };
}

export function formatDesignReadinessIssues(issues: AGGridTableDesignIssue[]): string[] {
  return issues.map((issue) => {
    const suffix = issue.suggestion ? ` Suggestion: ${issue.suggestion}` : '';
    return `[${issue.severity.toUpperCase()}] ${issue.code}: ${issue.message}${suffix}`;
  });
}
