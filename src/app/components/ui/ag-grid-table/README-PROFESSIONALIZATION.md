
## Stage 16 — Server-Side & Large Data Ready

Large datasets can now use backend-driven server-side row model via `serverSideFetch` or `serverSideDatasource`, with diagnostics for cache, row identity and client-side overload risks.
# AGGridTable Professionalization Pass

این نسخه ادامه‌ی مرحله‌ی امنیت/Hotfix است و روی استفاده‌ی واقعی در پروژه‌های بزرگ تمرکز دارد.

## تغییرات کاربردی جدید

### 1) جستجوی سریع Debounced
- `quickFilterDebounceMs` اضافه شد.
- Quick filter دیگر روی هر keystroke مستقیماً grid را re-filter نمی‌کند.
- مقدار پیش‌فرض: `250ms`.

```tsx
<AGGridTable
  data={rows}
  columns={columns}
  quickFilterDebounceMs={350}
/>
```

### 2) Empty / Error / Loading State قابل سفارشی‌سازی
Props جدید:

- `error?: Error | string | null`
- `emptyState?: ReactNode`
- `loadingState?: ReactNode`

```tsx
<AGGridTable
  data={data}
  columns={columns}
  loading={loading}
  error={error}
  emptyState={<EmptyOrders />}
/>
```

### 3) Persistence حرفه‌ای‌تر وضعیت جدول
Props جدید:

- `storageKey?: string`
- `autoPersistColumnState?: boolean`
- `autoRestoreColumnState?: boolean`

اکنون علاوه بر column state، مدل فیلترها هم ذخیره و بازیابی می‌شود. برای سازگاری، state قدیمی که فقط آرایه‌ی column state بوده نیز قابل بازیابی است.

```tsx
<AGGridTable
  data={rows}
  columns={columns}
  storageKey="orders-table-v1"
  autoPersistColumnState
  autoRestoreColumnState
/>
```

### 4) کنترل بهتر Dynamic Filter
- `maxDynamicFilterOptions` اضافه شد.
- گزینه‌ها براساس بیشترین فراوانی مرتب می‌شوند.
- اگر تعداد گزینه‌ها زیاد باشد، فقط پرتکرارترین‌ها به‌صورت chip نمایش داده می‌شوند.

```tsx
<AGGridTable
  data={rows}
  columns={columns}
  dynamicFilterColumn="status"
  maxDynamicFilterOptions={10}
/>
```

### 5) Cache قابل کنترل برای Pivot
- `dataVersion` اضافه شد.
- برای داده‌های server-side یا refetchهای زیاد، می‌توانید version پایدار بدهید تا cache پیوت دقیق و قابل پیش‌بینی شود.

```tsx
<AGGridTable
  data={rows}
  columns={columns}
  dataVersion={queryUpdatedAt}
/>
```

### 6) بهبود Pivot برای RTL و UX
- sticky column در حالت فارسی از سمت راست sticky می‌شود.
- Escape وقتی Detail Modal باز است، ابتدا همان مودال را می‌بندد.
- مودال‌ها `role="dialog"` و `aria-modal` دارند.
- جستجوی داخلی Pivot با `useTransition` انجام می‌شود.
- تشخیص ستون عددی Pivot فقط به ردیف اول وابسته نیست.

### 7) Hook داده حرفه‌ای‌تر
`useAGGridData` اکنون option می‌پذیرد:

```tsx
const { data, loading, error, refetch, setData } = useAGGridData(fetchOrders, {
  enabled: true,
  initialData: [],
  keepPreviousData: true,
  onError: reportError,
});
```

## نکات مهاجرت

- استفاده‌ی قبلی از `useAGGridData(fetchFn)` همچنان کار می‌کند.
- اگر persistence دستی می‌خواهید، از دکمه‌های ذخیره/بازیابی همان UI استفاده کنید.
- برای چند جدول با title یکسان، حتماً `storageKey` اختصاصی بدهید.
- برای ستون‌هایی که داده‌شان ممکن است در ردیف اول `null` باشد، `fieldType` تعریف کنید.

## مرحله‌ی پیشنهادی بعدی

برای دیتاست‌های خیلی بزرگ، مرحله‌ی بعد بهتر است اضافه کردن adapter جداگانه برای Infinite/Server-side loading باشد. این مرحله نیازمند قرارداد backend برای pagination, sort, filter و search است، بنابراین عمداً داخل این ZIP بدون قرارداد API اضافه نشده است.

---

## تکمیل مرحله سوم

پس از نسخه professional اولیه، مرحله سوم نیز اعمال شد:

- اضافه شدن `gridPersistence.ts` برای جداسازی persistence از کامپوننت اصلی
- اضافه شدن `exportUtils.ts` برای sanitize نام فایل‌های خروجی
- اضافه شدن `ErrorBoundary.tsx` برای جلوگیری از crash کامل UI در صورت خطای renderer
- اضافه شدن propهای `exportFileName`, `getRowId`, `minGridHeight`, `persistQuickFilter`, `showLayoutControls`
- اضافه شدن reset layout در Toolbar
- رفع duplicate property مربوط به `valueGetter` در `columnDefs`
- اضافه شدن `aria-live` به toast/status داخلی

برای جزئیات کامل‌تر فایل `README-STAGE-3.md` را ببینید.


## Stage 4

مرحله چهارم با تمرکز روی نماهای ذخیره‌شده، persistence نسخه‌دار، و آماده‌سازی برای اتصال به Backend Preference API در `README-STAGE-4.md` مستند شده است.

## Stage 5 additions

- Saved Views can now be imported/exported as JSON.
- Saved Views can optionally sync with a backend preference API through `savedViewsSyncAdapter`.
- New public helpers were added for `mergeGridViews`, `replaceGridViews`, `exportGridViews`, and `importGridViews`.
- A REST adapter example is included in `savedViewsSyncAdapter.example.ts`.
- The component remains offline-first: backend failures do not destroy local saved views.

## Stage 6 اضافه شد — Production Diagnostics

در مرحله ۶، فایل `gridValidation.ts` و مستندات `README-STAGE-6.md` / `QUALITY-CHECKLIST.md` اضافه شد. این مرحله برای کنترل کیفیت قبل از انتشار طراحی شده و خطاهای رایج تنظیمات جدول را زودتر آشکار می‌کند.

پیشنهاد استفاده در توسعه:

```tsx
<AGGridTable
  showDiagnostics
  strictValidation
  onValidationWarnings={(warnings) => console.warn(warnings)}
/>
```

## Stage 7 summary — Observability & Runtime Quality

Stage 7 added a runtime observability layer:

- `gridTelemetry.ts` for typed telemetry events and performance-budget evaluation.
- `telemetryAdapter.example.ts` for batched HTTP reporting.
- `AGGridTable.observability.example.tsx` as a production integration example.
- New props for telemetry, sampling, table identity, telemetry context, performance budgets, and performance-warning UI.
- `AGGridErrorBoundary` now supports `onError` so render failures can be reported.
- Runtime events now cover grid readiness, refresh, exports, layout actions, saved-view actions, validation warnings, performance warnings, row clicks, selection changes, and render/export errors.

Recommended next production step: wire `telemetryAdapter` to your backend preference/observability API and aggregate events by `tableId`, `module`, and `environment`.

---

## Stage 8 — Enterprise Integration

Stage 8 adds an optional control layer for dashboards and enterprise shells:

- `controllerRef` exposes a safe imperative controller.
- `onControllerReady` lets a dashboard registry collect table instances.
- `actionBus` supports external commands from command palettes, global toolbars, widgets, or URL-driven actions.
- `onActionResult` reports whether a command succeeded.
- `grid.action.dispatched`, `grid.action.succeeded`, and `grid.action.failed` telemetry events make external control auditable.

See `README-STAGE-8.md` and `AGGridTable.integration.example.tsx`.

---

## Stage 9 — Package & Release Readiness

Stage 9 آماده‌سازی انتشار داخلی و package-based consumption را اضافه کرد:

- `package.json` برای انتشار در registry یا monorepo.
- `public-api.ts` به‌عنوان entrypoint عمومی پایدار.
- `version.ts` برای نمایش نسخه/compatibility در runtime.
- `tsconfig.json`, `tsup.config.ts`, `vitest.config.ts` برای typecheck/build/test.
- تست‌های اولیه برای `gridValidation` و `gridViews`.
- مستندات جدید: `README.md`, `README-STAGE-9.md`, `CHANGELOG.md`, `COMPATIBILITY.md`, `MIGRATION-STAGE-9.md`, `RELEASE-CHECKLIST.md`.
- نمونه جدید: `AGGridTable.package.example.tsx`.

این مرحله backward-compatible است و استفاده قبلی به شکل copy/paste را خراب نمی‌کند؛ اما حالا امکان تبدیل ماژول به package داخلی استاندارد هم وجود دارد.

## Stage 11 — Distribution Governance Ready

- Package identity finalized as `@nikan/ag-grid-table`.
- Added release dry-run and publish dry-run commands.
- Added public API verification.
- Added manual guarded publish workflow.
- Added release profile, API surface, security, support and contributing docs.

## Stage 10 — Release Quality & CI Ready

در این مرحله، کنترل کیفیت انتشار اضافه شد: quality gates قابل تست، اسکریپت verification مستقل، CI workflow، و هماهنگی نسخه بین `package.json` و `version.ts`. از این مرحله به بعد، انتشار داخلی بهتر است فقط بعد از اجرای `npm run quality` و `npm run build` انجام شود.


## Stage 12 — Developer Experience & Docs Preview Ready

Stage 12 adds Storybook-based documentation and demo review:

- React + Vite Storybook setup.
- a11y addon configuration.
- Stories for default, runtime quality, empty and error states.
- `docsQuality.ts` and `scripts/check-docs.mjs` for documentation quality gates.
- `DOCS-PREVIEW-CHECKLIST.md` for internal review before docs publication.

Recommended review command: `npm run quality:docs`, then `npm run storybook` for manual product/team review.


## Stage 13 — Accessibility & Test Automation Ready

The package now includes an accessibility quality gate, a dedicated Storybook review story, Playwright configuration and an axe smoke test. This stage makes accessibility review repeatable for CI while preserving a manual checklist for keyboard, screen reader, RTL and focus behavior.

## Stage 14 — Security & Supply Chain Ready

The package now has a dedicated security quality layer for internal release governance. It checks restricted publishing, provenance, dependency ranges, required security docs and forbidden high-risk source patterns.

## Stage 15 — Runtime Integration Ready

Stage 15 adds runtime integration hardening: browser/runtime diagnostics, idempotent AG Grid module registration, safe timing helpers, container resize handling and runtime quality gates. The table can now report runtime issues to the host app before they become unstable dashboard behavior.

## Stage 17 — Design System & Theme Ready

The table now supports typed theme tokens, density presets, visual variants, high-contrast mode and design readiness warnings. Use `themeMode`, `visualDensity`, `designVariant` and `designTokens` to align it with host design systems without editing package CSS.

## Stage 18 — Backend Integration Ready

The component now includes backend adapters for Saved Views, preference snapshots and batched telemetry, plus diagnostics for missing endpoints or unstable table identifiers.

## Stage 19 — Benchmark & Performance Ready

Added benchmark utilities, performance report formatting and a release quality gate for large-table scenarios.

## Stage 20 — Stable Release Candidate

The package is now locked as `1.0.0-rc.1` with an RC quality gate, API stability policy, release notes, migration guide and acceptance checklist.


## Stage 21 — Final Release Readiness

A final promotion package was added for controlled `1.0.0` release management: manifest, final notes, migration guide, checklist, maintenance policy and `quality:final-release`. The source remains on `1.0.0-rc.1` until real project validation signs off.


## Stage 22 — Pivot Performance & Analytics Ready

The custom Pivot layer now uses `pivotAnalytics.ts` for accumulator-based aggregation, exact drill-down, JSON export, analytics warnings and dedicated tests.
