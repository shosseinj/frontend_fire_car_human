# Stage 14 — Security & Supply Chain Ready

This stage hardens `@nikan/ag-grid-table` for controlled internal distribution and audit review.

## Added capabilities

- Security quality gate through `npm run quality:security`.
- Dependency range policy checks for `latest`, wildcard, `file:` and git-based package references.
- Source scan for hardcoded AG Grid Enterprise license keys, unsafe HTML rendering and dynamic code execution.
- Internal SBOM generation through `npm run security:sbom`.
- Documentation for dependency ownership, license compliance and supply-chain release controls.
- CI and publish workflow alignment with npm provenance and restricted publishing.

## New scripts

```bash
npm run quality:security
npm run security:sbom
npm run security:audit
npm run audit:prod
```

## Release rule

A package release is not ready until the full command below passes in the consuming repository or package workspace:

```bash
npm run quality && npm run build && npm pack --dry-run
```

## Security profile

- Package scope: `@nikan`
- Distribution: restricted internal package
- License: `UNLICENSED`
- Provenance: enabled
- Minimum toolchain: Node.js 20 and npm 10
