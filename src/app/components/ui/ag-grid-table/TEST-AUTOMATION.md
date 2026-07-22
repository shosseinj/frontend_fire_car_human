# AGGridTable Test Automation

## Local setup

```bash
npm ci
npx playwright install --with-deps chromium
```

## Static quality gates

```bash
npm run quality:package
npm run quality:api
npm run quality:docs
npm run quality:a11y
```

## Unit tests

```bash
npm test
```

Current unit coverage focuses on pure helpers such as validation, saved views, documentation quality and accessibility quality contracts.

## Storybook smoke checks

```bash
npm run storybook
```

Then open the `Enterprise/AGGridTable` stories and review `KeyboardAndA11yReview` manually.

## Playwright/axe smoke tests

```bash
npm run test:a11y
```

The Playwright configuration starts Storybook on `127.0.0.1:6006` and runs an axe scan against the isolated Storybook iframe.

## CI recommendation

Run these jobs before packaging:

```bash
npm run quality
npm run build
npm run build:storybook
npm run test:a11y
npm pack --dry-run
```

The automated axe scan is intentionally small. Large-data virtualization, screen reader behavior and keyboard traversal still need manual release review.
