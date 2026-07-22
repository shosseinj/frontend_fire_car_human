
## Stage 16 Large Data Checks

- [ ] `getRowId` is provided for large datasets.
- [ ] `rowModelType="serverSide"` is used for very large datasets.
- [ ] Backend returns `{ rows, totalRows }`.
- [ ] `cacheBlockSize` and backend page size are aligned.
- [ ] `npm run quality:large-data` passes.
# AGGridTable Production Checklist

قبل از استفاده از جدول در صفحات اصلی پروژه، این موارد را بررسی کنید:

## امنیت

- [ ] `cellRenderer` فقط ReactNode یا متن امن برمی‌گرداند.
- [ ] HTML خام از API داخل cell رندر نمی‌شود.
- [ ] لایسنس AG Grid فقط از `NEXT_PUBLIC_AG_GRID_LICENSE_KEY` خوانده می‌شود.

## پایداری داده

- [ ] برای هر جدول `storageKey` ثابت تعریف شده است.
- [ ] برای دیتاست‌های قابل بروزرسانی، `getRowId` تعریف شده است.
- [ ] ستون‌های مهم `fieldType` explicit دارند.
- [ ] `dynamicFilterColumn` دقیقاً با یکی از `field`های ستون‌ها برابر است.

## Performance

- [ ] دیتاست‌های بزرگ با Client-Side mode ارسال نمی‌شوند.
- [ ] Quick Search debounce دارد.
- [ ] Dynamic Filter برای ستون‌های high-cardinality محدود شده است.
- [ ] Pivot سفارشی فقط در صفحات واقعاً لازم فعال است.

## UX سازمانی

- [ ] Empty State و Error State اختصاصی برای صفحه‌های مهم تعریف شده است.
- [ ] Saved Views برای صفحات تحلیلی فعال است.
- [ ] Import/Export نماها فقط برای نقش‌های مجاز نمایش داده می‌شود.
- [ ] پیام‌های خطا به Toast/Logger سازمانی وصل شده‌اند.

## انتشار

- [ ] `showDiagnostics` در محیط توسعه روشن است.
- [ ] `strictValidation` در CI یا توسعه روشن است.
- [ ] `onValidationWarnings` به telemetry یا logger وصل شده است.
- [ ] READMEهای Stage 3 تا Stage 6 مرور شده‌اند.

## Stage 7 observability checks

- [ ] Every production grid has a stable `tableId`.
- [ ] Every production grid has a stable `storageKey`.
- [ ] `telemetryContext` includes at least module/route/environment where applicable.
- [ ] High-traffic pages use `telemetrySampleRate` lower than `1` if event volume is high.
- [ ] `onPerformanceWarnings` is wired to app-level logging or monitoring.
- [ ] Repeated `CELL_BUDGET_EXCEEDED` warnings are triaged for backend pagination/filtering.
- [ ] Render errors from `AGGridErrorBoundary` are visible in telemetry.
- [ ] Telemetry endpoint accepts batched events and does not block user interaction.

## Stage 8 enterprise integration checklist

- [ ] Every table used in a dashboard has a stable `tableId`.
- [ ] Parent shells use `controllerRef` or `actionBus`; they do not reach into internal React state.
- [ ] External commands are audited through `onActionResult` and telemetry.
- [ ] `storageKey` and `savedViewsStorageKey` are stable per logical table.
- [ ] Command-palette or keyboard actions are routed through `createAGGridTableActionBus`.
- [ ] Host apps avoid storing raw `GridApi` globally unless absolutely necessary; prefer `AGGridTableController`.

## Package release readiness

- [ ] `package.json` name/scope has been changed from placeholder and is now `@nikan/ag-grid-table`.
- [ ] `private` and `publishConfig.access` match the organization registry policy.
- [ ] `npm run typecheck` passes in the real repository.
- [ ] `npm test` passes in the real repository.
- [ ] `npm run build` creates ESM/CJS/declaration outputs.
- [ ] `npm pack --dry-run` includes only expected files.
- [ ] App-level smoke tests pass after consuming the package import path.
- [ ] Package version is visible through `getAGGridTablePackageInfo()`.


## Stage 11 distribution governance

- [ ] `package.json#name` is `@nikan/ag-grid-table`.
- [ ] `package.json#private` is not `true`.
- [ ] `publishConfig.access` is `restricted`.
- [ ] `publishConfig.provenance` is enabled when supported.
- [ ] `npm run quality:api` passes.
- [ ] `npm run release:dry-run` passes.
- [ ] Publish workflow uses a protected environment.
- [ ] `.npmrc.example` matches the intended internal registry scope.


## Accessibility automation

- Run `npm run quality:a11y` in every release candidate.
- Run `npm run test:a11y` after Storybook dependencies and Playwright browsers are installed.
- Review `KeyboardAndA11yReview` manually for keyboard traversal, focus visibility, screen reader labels and RTL layout.
- Document accepted AG Grid upstream limitations in the release notes.

## Security quality

- [ ] `npm run quality:security` passes.
- [ ] `npm run security:sbom` output is stored with the release record.
- [ ] `npm run security:audit` and `npm run audit:prod` are reviewed.
- [ ] No AG Grid Enterprise license key exists in source.
- [ ] Restricted publishing and npm provenance remain enabled.

## Runtime integration checks

- [ ] `npm run quality:runtime` passes.
- [ ] `npm run test:runtime` passes in the host repository.
- [ ] `showRuntimeWarnings` was reviewed in development/staging.
- [ ] Large data tables provide a stable `getRowId`.
- [ ] `autoResizeOnContainer` was tested in tabs, modals and dashboard panels.
- [ ] AG Grid Enterprise license configuration was validated in the target deployment environment.

## Design System Quality

- Run `npm run quality:design` before release.
- Review `DesignSystemTheming` in Storybook.
- Validate both RTL and LTR with `themeMode="system"`.
- Check focus rings, selected rows and high-contrast mode against product accessibility rules.

## Backend integration checklist

- Stable `tableId` is configured.
- Saved Views endpoint is available before enabling remote sync.
- Preferences endpoint is available before enabling auto-save.
- Telemetry batches are reviewed against backend rate limits.

- Run `npm run quality:performance` before approving dashboards with large data grids.

## Release candidate quality

- Run `npm run quality:rc`.
- Review API stability and migration documents.
- Confirm package files include RC documentation.


## Final release readiness

- `quality:final-release` must pass before any `1.0.0` promotion.
- Manual validation remains required in the host project.


### Pivot analytics

- Run `npm run quality:pivot`.
- Run `npm run test:pivot`.
- Verify median/distinct aggregations on realistic data.
- Verify Pivot drill-down returns exact source rows.

## Stage 23 — Pivot Async Quality

- [ ] `npm run quality:pivot-async` passes.
- [ ] Pivot modal shows compute status on large datasets.
- [ ] Changing Pivot fields cancels stale compute work.
- [ ] Worker mode falls back gracefully when workers are unavailable.
- [ ] `onPivotAsyncWarnings` is connected to telemetry in host apps when needed.

## Stage 24 Pivot server-side checks

- Confirm `quality:pivot-server` passes before enabling backend Pivot in production.
- Test `pivotServerSideMode="auto"` with datasets above and below thresholds.
- Test `pivotServerSideMode="required"` with network failure and invalid response shapes.
- Confirm backend responses include the same number of `cells` per row as `colValues`.
- Add a backend drill-down endpoint before using server-side Pivot when raw rows are not loaded in the browser.
