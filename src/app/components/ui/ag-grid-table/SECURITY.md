# Security Policy

## Supported versions

The latest internal package version is the supported version.

## Reporting a vulnerability

Report suspected issues to the owning frontend/platform team before sharing details outside the organization.

Include:

- package version
- affected screen or module
- reproduction steps
- browser/runtime information
- whether AG Grid Enterprise features were enabled

## Security-sensitive areas

- custom cell renderers
- exported CSV/Excel content
- saved views imported from JSON
- backend synchronization adapters
- AG Grid Enterprise license handling
- telemetry payloads

## Current safeguards

- no hardcoded AG Grid license key in source files
- safer string rendering instead of raw HTML injection
- validation warnings for unsafe/incorrect configuration
- JSON import validation for saved views
- telemetry adapter opt-in and sample rate control
