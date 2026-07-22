# Stage 18 — Backend Integration Ready

Version: `1.0.0-stage.18`

This stage adds backend-facing adapters and quality gates for real enterprise integration.

## Added

- `backendIntegration.ts`
- `backendIntegration.test.ts`
- `scripts/check-backend-integration.mjs`
- `backendIntegration.example.ts`
- `BACKEND-INTEGRATION.md`

## Capabilities

- Fetch-based backend HTTP client helper.
- Saved Views REST sync adapter.
- Preferences/Layout REST adapter.
- Batched telemetry adapter.
- Backend integration diagnostics.
- Optional `backendIntegration` prop on the main component.
- Backend warning panel and telemetry events.

## New props

- `backendIntegration`
- `preferencesAdapter`
- `syncPreferencesOnMount`
- `autoSavePreferences`
- `showBackendIntegrationWarnings`
- `onBackendIntegrationWarnings`
- `onPreferencesSyncError`

## Quality gate

Run:

```bash
npm run quality:backend
```

This verifies that source files, docs, public API exports, package metadata and release scripts include the backend integration layer.
