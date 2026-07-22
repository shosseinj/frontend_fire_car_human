# Dependency Policy

This package is designed for controlled internal use in Nikan applications.

## No latest

Do not use `latest`, `next`, `*`, `file:`, `git+` or `github:` dependency ranges in `dependencies`, `devDependencies`, `peerDependencies` or `optionalDependencies`.

Use explicit semver ranges and review dependency upgrades through pull requests.

## Runtime dependencies

Keep runtime `dependencies` small. UI frameworks, React, AG Grid and AG Charts must stay in `peerDependencies` so host applications own the actual runtime versions.

## peerDependencies

The package expects the host application to provide:

- `react`
- `react-dom`
- `ag-grid-react`
- `ag-grid-community`
- `ag-grid-enterprise`
- `ag-charts-enterprise`

## Audit cadence

Run these commands before release:

```bash
npm run quality:security
npm run security:audit
npm run audit:prod
```

## Dependabot

Dependabot or an equivalent internal dependency bot should open grouped pull requests for development tooling, Storybook, Playwright and AG Grid upgrades.

AG Grid major upgrades require manual runtime testing in at least one real application shell.


The `security:audit` script wraps `npm audit` for the standard release review.


The repository includes `.github/dependabot.yml` as a starting point for grouped dependency updates.
