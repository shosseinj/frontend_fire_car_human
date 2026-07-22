
## Stage 16

Server-side row model support requires AG Grid Enterprise modules available through `ag-grid-enterprise >=32`.
# Compatibility Matrix

این فایل برای تیم توسعه و DevOps است تا قبل از publish یا upgrade وابستگی‌ها، سازگاری را بررسی کنند.

## Runtime expectations

| Dependency | Expected range | Notes |
|---|---:|---|
| React | `>=18` | پروژه میزبان باید React و React DOM را نصب کند. |
| TypeScript | `>=5.2` | برای declaration generation و generic-heavy props. |
| ag-grid-community | `>=32` | باید با نسخه `ag-grid-react` و `ag-grid-enterprise` هم‌نسخه یا سازگار باشد. |
| ag-grid-react | `>=32` | wrapper اصلی React. |
| ag-grid-enterprise | `>=32` | برای Pivot/Excel/Range/Sidebar/Charts. |
| ag-charts-enterprise | `>=10` | برای Integrated Charts. |
| lucide-react | `>=0.400.0` | فقط برای آیکون‌ها. |

## Environment variables

| Name | Required | Description |
|---|---|---|
| `NEXT_PUBLIC_AG_GRID_LICENSE_KEY` | Production with Enterprise features | کلید AG Grid Enterprise. |

## Browser features

- `localStorage` برای layout persistence و saved views.
- `Blob` و `URL.createObjectURL` برای خروجی JSON/CSV.
- `crypto.randomUUID` در صورت وجود؛ fallback داخلی وجود دارد.

## Known integration notes

1. در Next.js/App Router، این component باید در مسیر client-side مصرف شود چون `index.tsx` دارای `'use client'` است.
2. اگر پروژه میزبان CSS AG Grid را از جای دیگری import می‌کند، مراقب duplicate theme styles باشید.
3. برای دیتاست‌های بزرگ‌تر از چند هزار ردیف، `getRowId` و eventually server-side model پیشنهاد می‌شود.
4. برای انتشار عمومی، مقدار `license` و `private` در `package.json` باید مطابق سیاست سازمان تنظیم شود.


## Test automation compatibility

- `@playwright/test`: `>=1.45`
- `@axe-core/playwright`: `>=4.10`

## Stage 14 security tooling

Security checks assume Node.js 20+, npm 10+, npm provenance-capable publishing, and a registry that supports restricted package access.

## Runtime integration compatibility

Stage 15 expects a browser runtime for rendering. `ResizeObserver` is recommended for automatic container resizing; older test/browser environments should provide a polyfill or set `autoResizeOnContainer={false}`.

## Stage 17 Design-System Compatibility

- `themeMode="system"` follows the host application's `html.dark` class.
- CSS variables are scoped to the AGGridTable root wrapper.
- Density presets can be overridden by explicit `rowHeight` and `headerHeight` props.

## Backend integration

Stage 18 expects a REST-capable backend for optional Saved Views, preferences and telemetry sync. Browser storage remains the local fallback.

## Stage 19

- `performanceBenchmarking`: enabled
- `benchmarkQualityGate`: enabled

## Release candidate compatibility

`1.0.0-rc.8` keeps the same React, AG Grid, TypeScript, Node and npm compatibility declared in Stage 19.


## Final release readiness

The final `1.0.0` promotion keeps the same React, AG Grid, TypeScript, Node and npm compatibility declared for `1.0.0-rc.8`.

## Pivot server-side compatibility

Stage 24 is compatible with REST-style backend analytics APIs that can return the package `PivotResult` shape. The frontend can post a `PivotServerSideQuery` directly or map it with `createFetchPivotServerSideAdapter({ mapQuery, mapResponse })`.
