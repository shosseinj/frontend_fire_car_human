# Release notes — 1.0.0

## Release notes

`@nikan/ag-grid-table` is prepared for its first stable internal release. The stable release consolidates the production hardening work from the RC cycle: saved views, backend sync adapters, telemetry, server-side large-data support, design-system theming, accessibility automation, performance benchmarking, security checks and release governance.

## Promotion policy

The package must not be published as `1.0.0` directly from this ZIP alone. Promote only after the host project validates runtime behavior with real React, AG Grid, Enterprise license configuration, Storybook, Playwright and backend endpoints.

## Manual validation

Required manual checks:

- Install dependencies from the private registry.
- Run build, typecheck and unit tests.
- Run Storybook build and visual review.
- Run E2E and accessibility checks.
- Verify server-side row model against a real backend endpoint.
- Verify saved views, preferences and telemetry adapters against the backend.

## Rollback plan

If stable adoption fails, rollback consuming projects to `1.0.0-rc.8` or the previously approved package version, revert lockfile updates and redeploy the last known-good frontend artifact.

## Known limitations

The package still requires final runtime validation inside the consuming project because this isolated ZIP does not include installed peer dependencies or a real browser/backend runtime.
