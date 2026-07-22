# Release notes — 1.0.0-rc.1

## Release notes

`1.0.0-rc.1` is the first stable release candidate for `@nikan/ag-grid-table`. It consolidates all previous stages: security hardening, saved views, backend integration, observability, server-side large-data support, design-system theming, Storybook documentation, accessibility automation and benchmark tooling.

## Highlights

- Stable public package name: `@nikan/ag-grid-table`.
- Public API is frozen for RC validation.
- Release quality now includes package, API, docs, accessibility, security, runtime, large-data, design, backend, performance and RC gates.
- RC documentation is included in the package allow-list.

## Known limitations

- Full React/AG Grid runtime validation must be performed inside the host project with real dependencies installed.
- Playwright browser binaries and Storybook build are not included in the ZIP artifact.
- Backend integration examples require real preference/telemetry endpoints before production activation.
- AG Grid Enterprise licensing must be configured through environment/runtime configuration, not source code.

## Promotion criteria

Promote to `1.0.0` only after:

1. `npm run quality` passes inside the consuming repository.
2. `npm run build` emits ESM, CJS and declaration outputs.
3. Storybook builds and at least the primary stories are manually reviewed.
4. A real dashboard page validates client-side and server-side row models.
5. Security/audit checks are accepted by the internal release owner.
