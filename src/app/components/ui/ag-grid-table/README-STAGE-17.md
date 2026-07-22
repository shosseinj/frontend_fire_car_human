# Stage 17 — Design System & Theme Ready

This stage turns `AGGridTable` from a feature-rich grid into a design-system-friendly enterprise component.

## Added

- `designSystem.ts` with typed design tokens, density presets and readiness diagnostics.
- `themeMode`: `system`, `light`, `dark`.
- `visualDensity`: `compact`, `comfortable`, `spacious`.
- `designVariant`: `default`, `minimal`, `bordered`, `elevated`.
- `designTokens` for brand colors, focus rings, typography, surfaces, borders, selected rows and shadow.
- `highContrast` mode for stronger focus/selection review.
- `showDesignWarnings` and `onDesignWarnings` for design-system readiness checks.
- RTL/LTR-specific AG Grid theme classes.
- `quality:design` quality gate and `designSystem.test.ts`.
- Storybook scenario: `DesignSystemTheming`.

## Why it matters

Before this stage, the table had strong features but still carried many hardcoded visual choices. Stage 17 makes those choices explicit, typed, documented and testable.

## Example

```tsx
<AGGridTable
  data={rows}
  columns={columns}
  themeMode="system"
  visualDensity="comfortable"
  designVariant="bordered"
  designTokens={{
    accentColor: '#0f766e',
    focusRingColor: 'rgba(15,118,110,0.35)',
    borderRadiusPx: 16,
  }}
  showDesignWarnings
/>
```

## Quality gate

```bash
npm run quality:design
npm run test:design
```

`quality:release` now includes `quality:design`.
