# Security Audit Checklist

Use this checklist before promoting a release candidate.

- [ ] `npm run quality:security` passes.
- [ ] `npm run security:audit` has no unapproved moderate/high/critical vulnerabilities.
- [ ] `npm run audit:prod` has no unapproved production vulnerabilities.
- [ ] `npm run security:sbom` output is attached to the release record.
- [ ] `npm pack --dry-run` includes only approved package files.
- [ ] No AG Grid Enterprise license key is committed in source.
- [ ] No `dangerouslySetInnerHTML`, `eval` or `new Function` pattern is present in source.
- [ ] The host app owns AG Grid and React versions through peer dependencies.
- [ ] The release workflow uses provenance and restricted access.
- [ ] The consuming app has completed a smoke test with real AG Grid dependencies.
