# Final Release Checklist — 1.0.0

## Build

- [ ] `npm run quality` passes in the package workspace.
- [ ] `npm run build` emits ESM, CJS and declaration files.
- [ ] `npm pack --dry-run` contains only expected files.

## Runtime

- [ ] Client-side row model works with small and medium datasets.
- [ ] Server-side row model works with the real backend endpoint.
- [ ] AG Grid Enterprise license is loaded from environment/config and is not hardcoded.
- [ ] Saved views and layout restoration work after page refresh.

## Accessibility

- [ ] Keyboard navigation is reviewed in Storybook.
- [ ] Playwright + axe checks pass.
- [ ] Dialogs, buttons and status messages are screen-reader friendly.

## Security

- [ ] No hardcoded license key or unsafe HTML rendering exists.
- [ ] `npm audit --omit=dev` is reviewed.
- [ ] SBOM is generated and archived.

## Performance

- [ ] Benchmark report is reviewed for target datasets.
- [ ] Large datasets use server-side mode or documented constraints.
- [ ] Telemetry sampling rate is appropriate for production.

## Sign-off

- [ ] Frontend owner approved.
- [ ] QA owner approved.
- [ ] Security owner approved.
- [ ] Release manager approved.
