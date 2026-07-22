# API Stability Policy

## Stable public API

The stable public API is the default package entrypoint and `./public-api`. Consumers should import from:

```ts
import AGGridTable, { useAGGridData } from '@nikan/ag-grid-table';
```

Exports documented in `public-api.ts` are considered stable for the `1.0.0-rc.8` validation cycle. Additive exports may be introduced in later minor versions.

## Deprecated

No public API is deprecated in `1.0.0-rc.8`. If an API becomes deprecated later, it should remain available for at least one minor release and be listed in the changelog.

## Internal

Files such as `components.tsx`, `styles.ts`, internal Storybook files, test helpers and implementation utilities are not a guaranteed import surface unless exported by `public-api.ts`. Consumers should not deep-import internal files.

## Compatibility promise

- Patch releases should not break public props or exported helper signatures.
- Minor releases may add props and helpers.
- Major releases may change behavior after a migration guide is published.
