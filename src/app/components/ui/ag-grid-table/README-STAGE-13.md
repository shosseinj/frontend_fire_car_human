# Stage 13 — Accessibility & Test Automation Ready

This stage adds a repeatable accessibility and UI smoke-test layer around the AGGridTable package.

## What changed

- Added `accessibilityQuality.ts` for static package-level accessibility/test automation validation.
- Added `scripts/check-accessibility.mjs` and wired it into `quality:release` through `quality:a11y`.
- Added Playwright configuration for Storybook-backed E2E checks.
- Added an axe smoke test for the dedicated `KeyboardAndA11yReview` Storybook story.
- Added a manual accessibility checklist covering keyboard, screen reader, RTL, focus and axe review.
- Added test automation documentation for local QA and CI usage.

## New scripts

```bash
npm run quality:a11y
npm run test:a11y
npm run test:e2e
```

## Recommended release flow

```bash
npm ci
npm run quality
npm run build:storybook
npm run test:a11y
npm run release:dry-run
```

## Notes

The Playwright tests start Storybook automatically through `webServer`. They are intended as smoke tests, not as a replacement for manual assistive technology review.
