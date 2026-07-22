# Stage 21 — Final Release Readiness

Version base: `1.0.0-rc.1`  
Target stable version: `1.0.0`  
Stage: Final Release Readiness

This stage prepares the package for a controlled stable promotion. The package version intentionally remains `1.0.0-rc.1` until the consuming project runs real dependency, runtime, build, Storybook, E2E and accessibility checks.

## What changed

- Added final release readiness quality helpers.
- Added a release manifest for promoting `1.0.0-rc.1` to `1.0.0`.
- Added final release notes, migration guide, checklist and post-release maintenance guide.
- Added `quality:final-release` and connected it to `quality:release`.
- Added `release:promotion-plan` and `release:final-dry-run` scripts.

## Required manual validation

Before publishing `1.0.0`, run the complete quality suite inside the real host project with installed dependencies:

```bash
npm install
npm run quality
npm run build
npm test
npm run build:storybook
npm run test:e2e
npm run test:a11y
npm run release:final-dry-run
```

Only after manual validation and sign-off should `package.json` and `version.ts` be promoted from `1.0.0-rc.1` to `1.0.0`.
