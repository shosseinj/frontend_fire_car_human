# Supply Chain Security

## Provenance

The package is configured for npm provenance. Releases should run through GitHub Actions or another OIDC-capable CI system with `id-token: write`.

## Package verification

Before publishing, run:

```bash
npm run quality
npm run build
npm pack --dry-run
```

The `npm pack --dry-run` output must be reviewed to confirm that only approved files are included.

## SBOM

Generate a package-level SBOM snapshot with:

```bash
npm run security:sbom
```

Store the SBOM output with the release ticket or internal package registry metadata.

## Registry policy

The package must remain scoped as `@nikan/ag-grid-table` and published with restricted access unless a governance review approves otherwise.

## rollback

Keep the last known-good package version available in the internal registry. If a release introduces a regression, rollback the consuming app by pinning the previous package version and opening a post-release incident note.


## Dependency automation

A sample `.github/dependabot.yml` is included to group Storybook, Playwright/accessibility and AG Grid dependency updates.
