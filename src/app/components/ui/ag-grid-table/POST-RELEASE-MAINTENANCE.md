# Post-release Maintenance

## Patch policy

Patch releases should be limited to bug fixes, documentation corrections, dependency compatibility fixes and non-breaking quality improvements. Risky behavior changes should be released behind an opt-in prop first.

## Deprecation policy

Deprecated public APIs should remain available for at least one minor release. Each deprecation must be documented in `CHANGELOG.md`, migration notes and TypeScript comments when practical.

## Incident response

If a production incident is traced to the table package:

1. Stop further rollout.
2. Rollback consuming projects to the last known-good package version.
3. Create a patch branch from the affected tag.
4. Add a regression test or quality gate.
5. Publish a patch with release notes and impact summary.

## Ownership

The package should have named owners for frontend architecture, QA automation, security review and release management.
