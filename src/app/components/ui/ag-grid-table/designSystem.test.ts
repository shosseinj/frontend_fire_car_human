import { describe, expect, it } from 'vitest';
import {
  createAGGridTableCSSVariables,
  evaluateAGGridTableDesignReadiness,
  getAGGridTableThemeClassName,
  resolveAGGridTableDesignOptions,
} from './designSystem';

describe('design system helpers', () => {
  it('resolves safe defaults and density presets', () => {
    const resolved = resolveAGGridTableDesignOptions({ visualDensity: 'compact' });
    expect(resolved.visualDensity).toBe('compact');
    expect(resolved.density.rowHeight).toBeLessThan(56);
  });

  it('sanitizes unsafe CSS token values', () => {
    const resolved = resolveAGGridTableDesignOptions({
      designTokens: { accentColor: 'url(javascript:alert(1))', fontFamily: 'Inter, system-ui' },
    });
    expect(resolved.tokens.accentColor).toBe('#6366f1');
    expect(resolved.tokens.fontFamily).toBe('Inter, system-ui');
  });

  it('creates CSS variable style objects', () => {
    const style = createAGGridTableCSSVariables(resolveAGGridTableDesignOptions({ highContrast: true }));
    expect(style['--ag-grid-table-accent' as keyof typeof style]).toBe('#6366f1');
  });

  it('adds theme, variant, density and direction classes', () => {
    const resolved = resolveAGGridTableDesignOptions({ themeMode: 'dark', visualDensity: 'comfortable', designVariant: 'bordered' });
    const className = getAGGridTableThemeClassName(resolved, false, true);
    expect(className).toContain('dark-grid');
    expect(className).toContain('ag-grid-table-density-comfortable');
    expect(className).toContain('ag-grid-table-variant-bordered');
    expect(className).toContain('ag-grid-table-rtl');
  });

  it('warns about low readability sizes', () => {
    const result = evaluateAGGridTableDesignReadiness({ rowHeight: 30, headerHeight: 30 });
    expect(result.issues.some((issue) => issue.code === 'ROW_HEIGHT_TOO_SMALL')).toBe(true);
    expect(result.issues.some((issue) => issue.code === 'HEADER_HEIGHT_TOO_SMALL')).toBe(true);
  });
});
