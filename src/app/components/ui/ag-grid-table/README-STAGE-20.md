# Stage 20 — Stable Release Candidate

Version: `1.0.0-rc.1`
Stage: `stable-release-candidate`

This stage freezes the package as the first release candidate for internal adoption. It does not add a new grid feature; it locks the public API, release documentation and quality gates so the package can be promoted to `1.0.0` after real-project validation.

## What changed

- Package version moved from staged prerelease to `1.0.0-rc.1`.
- Added release-candidate quality gate: `npm run quality:rc`.
- Added final RC documentation: release notes, migration guide, API stability policy and acceptance checklist.
- Added `releaseCandidateQuality.ts` for programmatic RC validation.
- Added `release:rc-dry-run` for package dry-run verification.

## Required validation before stable

Run these inside the real project with dependencies installed:

```bash
npm install
npm run quality
npm run build
npm run build:storybook
npm run test:e2e
npm run release:rc-dry-run
```

If all checks pass and no runtime blockers are found, the next promotion can be `1.0.0`.
