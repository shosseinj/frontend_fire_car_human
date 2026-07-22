
## Stage 16 Release Checks

- [ ] Run `npm run quality:large-data`.
- [ ] Run `npm run test:large-data`.
- [ ] Validate server-side example against a real backend endpoint.
# Release Checklist

## قبل از publish داخلی

- [ ] نام package روی scope داخلی تأیید شده است: `@nikan/ag-grid-table`.
- [ ] `private` برابر `false` است و انتشار با `publishConfig.access=restricted` کنترل می‌شود.
- [ ] license policy مشخص شده است.
- [ ] peer dependencies در app میزبان نصب و هم‌نسخه هستند.
- [ ] `NEXT_PUBLIC_AG_GRID_LICENSE_KEY` در محیط build وجود دارد.
- [ ] `npm run typecheck` پاس شده است.
- [ ] `npm test` پاس شده است.
- [ ] `npm run build` پاس شده است.
- [ ] `npm run release:dry-run` خروجی درست نشان می‌دهد.
- [ ] حداقل یک smoke test در app اصلی اجرا شده است.
- [ ] خروجی CSV/Excel تست شده است.
- [ ] Saved Views local و backend sync تست شده‌اند.
- [ ] Telemetry adapter در محیط stage تست شده است.
- [ ] جدول با زبان فارسی/RTL و انگلیسی/LTR بررسی شده است.

## بعد از publish

- [ ] changelog در release notes ثبت شده است.
- [ ] نسخه package در داشبورد admin یا telemetry context قابل مشاهده است.
- [ ] breaking changes احتمالی به تیم‌های مصرف‌کننده اطلاع داده شده است.

## Stage 10 extra gates

- [ ] `npm run quality:package` passes.
- [ ] `npm run quality` passes in CI.
- [ ] `npm pack --dry-run` includes only the expected package files.
- [ ] `AG_GRID_TABLE_VERSION` and `package.json#version` are aligned.

## Stage 11 distribution gates

- [ ] `npm run quality:api` passes.
- [ ] `npm run quality:release` passes.
- [ ] `npm run publish:dry-run` passes with registry credentials configured.
- [ ] `.npmrc` or CI registry config points `@nikan` to the correct private registry.
- [ ] GitHub Actions environment `npm-internal` requires reviewer approval.
- [ ] `NPM_TOKEN` has restricted publish permissions only.
- [ ] `publishConfig.provenance` is enabled where the registry supports it.


## Stage 12 docs preview gate

- [ ] Run `npm run quality:docs`.
- [ ] Run `npm run storybook` and review Default + EnglishRuntimeQuality stories.
- [ ] Run Storybook a11y panel and resolve critical violations.
- [ ] Confirm `DOCS-PREVIEW-CHECKLIST.md` has been completed for the release candidate.


## Stage 13 release checks

```bash
npm run quality:a11y
npm run build:storybook
npm run test:a11y
```

Confirm the accessibility checklist has a named reviewer before publishing the internal package.

## Stage 14 security release checks

- [ ] Run `npm run quality:security`.
- [ ] Run `npm run security:sbom` and attach output to the release record.
- [ ] Review `npm pack --dry-run`.
- [ ] Confirm the publish workflow uses `--provenance` and restricted access.

## Stage 15 runtime release checks

- [ ] Run `npm run quality:runtime`.
- [ ] Run `npm run test:runtime`.
- [ ] Verify `RUNTIME-INTEGRATION.md` with the consuming application team.
- [ ] Confirm runtime warnings are either resolved or intentionally accepted before publishing.

## Stage 17 Design-System Release Checks

- [ ] `npm run quality:design`
- [ ] `npm run test:design`
- [ ] Storybook `DesignSystemTheming` reviewed in light, dark and RTL contexts
- [ ] Brand `designTokens` validated with product design owner

## Stage 18 backend release checks

- Run `npm run quality:backend`.
- Verify Saved Views, preferences and telemetry endpoints in staging.
- Confirm `tableId` is stable across languages and routes.

- Confirm performance benchmark reports for small, medium, large and server-side scenarios.

## RC validation

Before stable promotion, run `npm run quality:rc`, review `RC-ACCEPTANCE-CHECKLIST.md`, and complete the dry-run package workflow.


## Stage 21 final release gate

- [ ] `npm run quality:final-release` passes.
- [ ] `RELEASE-MANIFEST-1.0.0.json` is reviewed.
- [ ] `FINAL-RELEASE-CHECKLIST.md` is signed off.


### Stage 22 Pivot sign-off

- [ ] `npm run quality:pivot` passes.
- [ ] `npm run test:pivot` passes.
- [ ] Pivot JSON/CSV/Excel exports are reviewed with real data.

## Pivot Async / Worker checks

- [ ] Run `npm run quality:pivot-async`.
- [ ] Run `npm run test:pivot-async` after installing dependencies.
- [ ] Validate `pivotComputeMode="auto"` with a large sample dataset.
- [ ] Validate `pivotComputeMode="worker"` in the target browser/CSP environment.
