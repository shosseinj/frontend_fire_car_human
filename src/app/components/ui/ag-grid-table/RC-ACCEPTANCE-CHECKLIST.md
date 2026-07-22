# RC Acceptance Checklist

Use this checklist before promoting `1.0.0-rc.6` to a stable internal release.

## Build

- [ ] `npm run typecheck` passes.
- [ ] `npm run build` emits ESM, CJS and `.d.ts` outputs.
- [ ] `npm pack --dry-run` contains only expected files.

## Runtime

- [ ] Client-side row model renders in the host app.
- [ ] Server-side row model loads data from a real endpoint.
- [ ] Saved Views can be created, applied, deleted and synced.
- [ ] Preferences restore correctly after page reload.

## Accessibility

- [ ] Keyboard navigation works for toolbar controls.
- [ ] Modal focus behavior is acceptable.
- [ ] Storybook a11y review has no blocking violations.

## Security

- [ ] No hardcoded AG Grid license is present.
- [ ] No unsafe HTML rendering is introduced by consumers.
- [ ] `npm run security:audit` result is reviewed.
- [ ] Publish workflow uses provenance.

## Performance

- [ ] Large client-side datasets show warnings before risky usage.
- [ ] Server-side mode is used for very large datasets.
- [ ] Benchmark estimates are reviewed against real dashboard metrics.

## Release decision

- [ ] Known limitations are accepted.
- [ ] Rollback plan is documented.
- [ ] Release owner approves promotion to `1.0.0`.
