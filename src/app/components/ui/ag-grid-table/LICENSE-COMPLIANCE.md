# License Compliance

## Package license

`@nikan/ag-grid-table` is marked as `UNLICENSED` because it is intended for internal distribution only.

## AG Grid Enterprise

This package can register AG Grid Enterprise modules, but it must not ship a hardcoded AG Grid Enterprise license key.

Use:

```ts
NEXT_PUBLIC_AG_GRID_LICENSE_KEY=...
```

The host application is responsible for having a valid AG Grid Enterprise license and passing it through the approved environment configuration.

## third-party licenses

All third-party runtime and development dependencies must be reviewed before public redistribution. For internal usage, keep dependency versions, SBOM output and audit results attached to the release record.

## Redistribution

Do not publish this package publicly without a separate legal and security review.
