## Stable focused patch — search/filter/formula/chart readability

- Added a visible, theme-aware animated border/ring to the main quick search and column search inputs without changing their behavior.
- Fixed AG Grid Set Filter item spacing and clipping for first/last values.
- Improved Pivot output and detail grid dark/light theme readability while preserving the existing layout.
- Fixed formula result extraction for selected ranges, including localized numeric strings, and simplified the modal to show calculation type, numeric cell count, result, copy, and close.
- Improved Chart Range and Chart Settings dark-mode readability and expanded Persian locale labels where AG Grid/Charts allow overrides.

# AGGridTable Enterprise Package

کامپوننت React سازمانی برای AG Grid با امکانات آماده برای پروژه‌های جدی: Pivot سفارشی، خروجی CSV/Excel، Saved Views، Diagnostics، Observability، External Controller و Action Bus.

> این پوشه اکنون علاوه بر قابلیت copy/paste داخل پروژه، ساختار لازم برای مصرف به‌عنوان package داخلی با workflow انتشار کنترل‌شده را هم دارد.


## نسخه فعلی: 1.0.0-rc.9

آخرین تغییر: responsive sizing پایدار، رفع misalignment هدر/بدنه، رنگ بهتر Pivot سفارشی و فارسی‌سازی Choose Columns.

به‌روزرسانی این نسخه: Custom Pivot Runtime Fix / Smart Column Auto-Fit — رفع خطای باز شدن Pivot سفارشی و اندازه‌گیری هوشمند ستون‌ها بعد از load و عملیات‌های جدول.

این نسخه روی بهینه‌سازی AG Grid و Pivot تمرکز دارد:

- اتصال دوباره رنگ‌های جدول، منوها، فیلترها، پنل‌ها، ردیف انتخاب‌شده، hover، pagination و Pivot به Theme System پروژه.
- پشتیبانی از تم‌های light/dark + رنگ‌های چندگانه از طریق CSS variables مثل `--accent`, `--accent-rgb`, `--accent-soft`, `--card-bg`, `--card-border`, `--foreground` و `--hover-bg`.
- اصلاح Pivot داخلی AG Grid با استفاده از Columns Tool Panel رسمی برای Row Groups / Values / Pivots / Pivot Mode.
- حذف دکمه‌های جداگانه `Pivot Panel` و فعال/غیرفعال کردن Pivot داخلی از toolbar.
- اضافه شدن برچسب native سمت راست جدول برای `ستون‌ها`، `فیلترها` و `پیوت` در حالت فارسی/RTL؛ کاربر Pivot داخلی را از داخل همان پنل AG Grid فعال می‌کند.
- تبدیل Pivot سفارشی به workspace تمام‌صفحه و حرفه‌ای بدون حالت shortcut/demo، بدون drag/window کوچک و با header/toolbar تمیزتر.
- ارتقای جدول نتیجه Pivot سفارشی به AG Grid با sorting، filtering، floating filters، column resize/move، side panels، range selection و status aggregation.
- حرفه‌ای‌سازی جدول جزئیات drill-down با fullscreen detail grid، جستجو، خروجی CSV، pagination، side panels و اتصال کامل به theme system.



### 1.0.0-rc.9 — Container-aware responsive table scale

این نسخه scale جدول را از اندازه واقعی container جدول محاسبه می‌کند، نه فقط از رزولوشن مانیتور. حتی اگر page مقدارهایی مثل `rowHeight`، `headerHeight` یا `visualDensity="spacious"` بدهد، در مانیتورهای کوچک‌تر ارتفاع ردیف، هدر، padding، font و عرض ستون‌ها به شکل کنترل‌شده کوچک‌تر می‌شوند تا جدول فضای اصلی صفحه را بگیرد و UI بیش از حد بزرگ دیده نشود.


## به‌روزرسانی AG Grid / Pivot UX — Vazir, Print Scope, Persian Errors

این نسخه ظاهر و خوانایی کل AG Grid و Pivot سفارشی را هماهنگ‌تر کرده است:

- فونت `Vazir` به‌صورت سراسری روی header، cell، floating filter، menu، tooltip، pagination، side panel، Pivot UI و chart wrapper اعمال شد و اندازه متن‌ها کمی خواناتر شد.
- استایل‌های hover، selected row، cell focus، button active/focus و رنگ متن‌ها با CSS variables تم هماهنگ‌تر شدند تا در dark/light خوانایی بهتر باشد.
- UI بخش Pivot سفارشی با رویکرد مینیمال و سازمانی بازچینی شد: مرحله‌بندی واضح برای ردیف‌ها، ستون‌ها، مقدار/تجمیع، helper text، کارت‌های تمیزتر و drop-zoneهای خواناتر.
- دکمه Print در Pivot دیگر کل صفحه را چاپ نمی‌کند و فقط جدول خروجی Pivot را با عنوان گزارش و تاریخ/زمان تولید چاپ می‌کند.
- خطاهای عمومی دریافت/نمایش داده با پیام فارسی کاربرپسند و ErrorBoundary هماهنگ با تم نمایش داده می‌شوند.
- برای داده‌های بسیار بزرگ، منطق موجود همچنان به مسیرهای server-side/infinite readiness وابسته است و باید از بارگذاری کامل میلیون‌ها رکورد سمت مرورگر جلوگیری شود.


## نصب در monorepo یا پروژه داخلی

```bash
npm install @nikan/ag-grid-table
```

پکیج در این نسخه با scope داخلی `@nikan` آماده شده و انتشار آن با `publishConfig.access=restricted` کنترل می‌شود.

## Peer dependencies

این کتابخانه AG Grid و React را bundle نمی‌کند. پروژه میزبان باید این پکیج‌ها را نصب کرده باشد:

```bash
npm install react react-dom ag-grid-react ag-grid-community ag-grid-enterprise ag-charts-enterprise lucide-react
```

## لایسنس Enterprise

کلید AG Grid Enterprise نباید hardcode شود. مقدار زیر را در محیط build قرار دهید:

```env
NEXT_PUBLIC_AG_GRID_LICENSE_KEY=your_license_key
```

## استفاده پایه

```tsx
import AGGridTable, { type AGGridColumn } from '@nikan/ag-grid-table';

type OrderRow = {
  id: string;
  status: string;
  amount: number;
};

const columns: AGGridColumn<OrderRow>[] = [
  { field: 'status', headerName: 'Status', fieldType: 'enum' },
  { field: 'amount', headerName: 'Amount', fieldType: 'number' },
];

export function OrdersTable({ rows }: { rows: OrderRow[] }) {
  return (
    <AGGridTable<OrderRow>
      tableId="orders"
      storageKey="orders-table-v1"
      data={rows}
      columns={columns}
      getRowId={(row) => row.id}
      withSearch
      withCsvExport
      withExcelExport
      withSavedViews
      showDiagnostics
    />
  );
}
```

## Build package

```bash
npm run quality
npm run build
npm run release:dry-run
```

خروجی build در `dist/` ساخته می‌شود و entrypoint اصلی پکیج `index.tsx`/`public-api.ts` است.

## APIهای مهم

- `AGGridTable`
- `useAGGridData`
- `createAGGridTableActionBus`
- `validateAGGridConfig`
- `createAGGridTelemetryEmitter`
- `listGridViews`, `importGridViews`, `exportGridViews`
- `restoreGridState`, `saveGridState`, `clearGridState`
- `getAGGridTablePackageInfo`

## فایل‌های مستندات

- `README-PROFESSIONALIZATION.md`: تاریخچه کلی بهینه‌سازی‌ها
- `README-STAGE-8.md`: External Control و Action Bus
- `README-STAGE-9.md`: آماده‌سازی پکیج و انتشار داخلی
- `README-STAGE-10.md`: CI و Quality Gates
- `README-STAGE-11.md`: Distribution Governance و Publish Workflow
- `RELEASE-PROFILE.md`: پروفایل انتشار داخلی
- `API-SURFACE.md`: سطح API عمومی و قرارداد import
- `COMPATIBILITY.md`: سازگاری و وابستگی‌ها
- `CHANGELOG.md`: تغییرات نسخه‌ها
- `MIGRATION-STAGE-9.md`: مهاجرت به مصرف package-based
- `QUALITY-CHECKLIST.md`: چک‌لیست قبل از Production


## Developer docs and Storybook

Stage 12 adds a Storybook preview environment for onboarding, UI review and accessibility checks.

```bash
npm run quality:docs
npm run storybook
npm run build:storybook
```

Use `DOCS-PREVIEW-CHECKLIST.md` before publishing internal documentation or announcing a new component release.


## Stage 13 accessibility/test automation

Version `1.0.0-stage.13` adds a repeatable accessibility layer for Storybook-based review:

```bash
npm run quality:a11y
npm run test:a11y
npm run test:e2e
```

Use `KeyboardAndA11yReview` in Storybook for manual keyboard, screen reader, focus and RTL review.

## Security and supply-chain checks

Stage 14 adds a dedicated security gate for internal release candidates:

```bash
npm run quality:security
npm run security:sbom
npm run security:audit
```

The package is configured for restricted publishing with npm provenance. Keep AG Grid Enterprise license keys in host-app environment variables only.

## Runtime integration checks

Stage 15 adds runtime integration diagnostics for real host applications:

```bash
npm run quality:runtime
npm run test:runtime
```

Use `showRuntimeWarnings` in development/staging to review DOM, ResizeObserver, AG Grid Enterprise license and stable row-id readiness before production rollout. See `README-STAGE-15.md` and `RUNTIME-INTEGRATION.md`.

### Server-side / large data

Use `rowModelType="serverSide"` with `serverSideFetch` for large backend-driven datasets. See `SERVER-SIDE-LARGE-DATA.md` and `AGGridTable.server-side.example.tsx`.

### Design-system theming

Stage 17 adds `themeMode`, `visualDensity`, `designVariant`, `designTokens`, `highContrast`, `showDesignWarnings` and `onDesignWarnings` so product teams can theme the grid without forking package CSS.

## Backend Integration

Stage 18 adds REST-ready adapters for Saved Views, layout preferences and telemetry. See `BACKEND-INTEGRATION.md` for endpoint contracts and examples.

## Stage 19 — Benchmark & Performance Ready

This package now includes benchmark helpers for evaluating table scale before release. See `PERFORMANCE-BENCHMARKS.md`.

## Release candidate

Current package version: `1.0.0-rc.9`. See `README-STAGE-20.md`, `RELEASE-NOTES-1.0.0-rc.5.md`, `MIGRATION-1.0.0-rc.5.md`, `API-STABILITY.md` and `RC-ACCEPTANCE-CHECKLIST.md` before promoting to stable.


## Stage 21 — Final Release Readiness

The package now includes a final release promotion package for `1.0.0`: release manifest, final release notes, migration guide, final checklist, post-release maintenance guide and `quality:final-release`. The npm version remains `1.0.0-rc.5` until the real host project completes manual validation.

### Pivot async/worker mode

For large client-side Pivot workloads, use async compute so UI state can render before heavy aggregation starts:

```tsx
<AGGridTable
  pivotComputeMode="auto"
  pivotAsyncThresholdRows={5000}
  pivotAsyncThresholdCells={25000}
  showPivotAsyncWarnings
/>
```

See `PIVOT-ASYNC-WORKER.md` and `README-STAGE-23.md` for worker integration and cancellation behavior.

### Pivot server-side mode

Stage 24 adds a backend-ready Pivot path for very large analytics workloads:

```tsx
<AGGridTable
  withPivot
  pivotServerSideMode="auto"
  pivotServerSideAdapter={pivotServerSideAdapter}
  showPivotServerSideWarnings
/>
```

Use `createFetchPivotServerSideAdapter` to connect the Pivot modal to a REST endpoint. See `PIVOT-SERVER-SIDE.md` and `README-STAGE-24.md`.


## Custom Pivot UX audit

The custom Pivot modal was reviewed as an analytical matrix builder. It receives Grid rows and manual column definitions, lets users choose row groups, column groups, a value field and an aggregation function, then renders the computed matrix back into AG Grid. The latest update improves the confusing parts of the UI by adding a visible build-flow panel, live configuration summary chips, validation messages for incomplete setups, stronger RTL spacing, responsive grid-shell sizing, and an Excel-like selection metrics bar.

A detailed strengths/weaknesses table is available in `PIVOT-UX-AUDIT.md`.

## Vazir / enterprise AG Grid visual requirements

This package now injects a stronger theme layer for Persian enterprise tables:

- Vazir/Vazirmatn is defined for weights 100, 300, 400, 500, 700 and 900 with `font-display: swap`.
- AG Grid cells target 16px text and headers target 16.5–17px text.
- Header text, Side Panel tab labels, tool panels, floating filters, menus, Pivot UI, Pivot output and drill-down tables inherit the same font and theme-aware color variables.
- Header/Side Panel labels no longer rely on fixed white/black text; they use dynamic theme variables designed to remain readable in light/dark modes and with accent themes such as cyan.

## Column search and Density Mode

The main table includes a column search panel for quickly finding columns and toggling their visibility. It is designed to remain compatible with normal Grid usage, row grouping and AG Grid native pivot mode. Column visibility changes are persisted in browser storage when available.

Density Mode provides compact, standard and spacious table density. The selected density is persisted in browser storage and affects row height, header height, padding and overall table density without reducing Persian text readability.

## Custom Pivot print behavior

Custom Pivot printing uses an isolated iframe print document. The print output is limited to:

1. report title,
2. generated date/time,
3. Pivot output table.

Toolbar controls, filters, buttons, side panels and the rest of the page are intentionally excluded from print output.

### Final AG Grid/Pivot stability notes

This release intentionally uses the previous stable package baseline and applies only focused fixes. The custom Pivot opens as a full-screen route-like view via `#custom-pivot` from the main table button. The main grid column search is now a simple input: users can type one or more column names separated by `-`, `،`, `,`, or spaces; matching columns stay visible and the previous visibility state is restored when the input is cleared.

The formula context-menu flow now opens a dedicated modal showing selected columns, selected numeric values, ignored non-numeric cells, and a live result. Users can switch between sum, average, count, min, and max inside the modal without selecting cells again.

All newly opened panels in the grid, Pivot, chart settings, formula modal, and drill-down modal are styled as opaque, theme-aware surfaces. Pivot and drill-down grids use the AG Grid theme, larger readable headers, resizable columns, and Vazir typography.

### Stable Patch Notes

This patch intentionally avoids broad redesign. It preserves the existing AG Grid/Pivot structure and changes only the requested areas: formula result modal, set-filter spacing, search input affordance, Pivot display options, Pivot column totals, Pivot print triggering, and Pivot detail table sizing/footer behavior.
