# Release Profile

## Package identity

- Package name: `@nikan/ag-grid-table`
- Release channel: internal restricted package
- Current stage: `developer-experience-ready`
- Package access: `restricted`
- Provenance: enabled when published from supported CI

## Required release checks

Before every release:

```bash
npm ci
npm run quality
npm run build
npm pack --dry-run
npm publish --dry-run --access restricted
```

## Manual publishing

Preferred path:

1. Open GitHub Actions.
2. Run `Publish AGGridTable` manually.
3. Keep `dry_run=true` for validation.
4. Re-run with `dry_run=false` only after review.

## Required secrets

- `NPM_TOKEN`: token with permission to publish `@nikan/*` packages.

## Versioning rule

Use this pattern while the component is still being staged:

```txt
1.0.0-stage.N
```

After production adoption, switch to semantic versioning:

```txt
MAJOR.MINOR.PATCH
```

Recommended mapping:

- Patch: bug fixes, accessibility fixes, documentation updates
- Minor: new optional props, new callbacks, additive helper exports
- Major: prop removal, type contract breaking changes, runtime behavior changes requiring migration


## Stage 13 profile

- Stage: `security-supply-chain-ready`
- Version: `1.0.0-stage.14`
- Adds Playwright + axe smoke coverage and manual accessibility sign-off expectations.

## Security profile

- Distribution remains restricted under `@nikan`.
- npm provenance is required for release workflow publishing.
- AG Grid Enterprise license keys must be provided by the host application environment.
- Dependency policy rejects `latest`, wildcard, `file:` and git-based dependency ranges.

## Runtime profile

Stage 15 introduces a runtime quality gate. Release candidates should be smoke-tested inside the actual consuming dashboard shell, including tabs, modals, layout resize, saved views, quick filter and export actions.

## Stage 18 profile

Distribution profile now includes backend integration gates and REST adapter documentation for internal platform teams.

## Current release profile

Current channel: Release Candidate. Version: `1.0.0-rc.8`. Stable promotion requires acceptance checklist sign-off.


## Final release readiness

Current channel: Release Candidate. Target stable version: `1.0.0`. Promotion requires the final release manifest, final checklist sign-off and trusted CI publish with provenance.
