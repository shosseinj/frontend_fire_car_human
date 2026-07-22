# Design System & Theming Guide

`AGGridTable` exposes a small design-system API so host applications can keep the grid aligned with product UI without forking CSS.

## Theme mode

```tsx
themeMode="system" // follows the host app `html.dark` class
themeMode="light"
themeMode="dark"
```

## Density

| Density | Best for |
|---|---|
| `compact` | Dense admin screens and audit logs |
| `comfortable` | Most dashboards |
| `spacious` | Persian/RTL business dashboards and readable monitoring screens |

Explicit `rowHeight` and `headerHeight` still override density defaults.

## Variants

| Variant | Behavior |
|---|---|
| `default` | Balanced table chrome |
| `minimal` | Lower visual weight |
| `bordered` | Stronger grid boundaries |
| `elevated` | Card-like enterprise dashboard feel |

## Tokens

```tsx
designTokens={{
  accentColor: '#0f766e',
  accentForegroundColor: '#ffffff',
  focusRingColor: 'rgba(15,118,110,0.35)',
  fontFamily: 'Inter, system-ui, sans-serif',
  borderRadiusPx: 16,
  lightSurfaceColor: '#ffffff',
  darkSurfaceColor: '#0f172a',
}}
```

Token values are sanitized before being applied as CSS variables.

## Diagnostics

Use `showDesignWarnings` during integration and `onDesignWarnings` in production-quality apps:

```tsx
<AGGridTable
  showDesignWarnings
  onDesignWarnings={(warnings) => reportToTelemetry(warnings)}
/>
```

The design readiness layer warns about small row/header heights, low-visibility accent colors and direction/theme mismatches.
