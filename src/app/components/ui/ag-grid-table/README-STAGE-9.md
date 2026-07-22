# Stage 9 — Package & Release Readiness

این مرحله کامپوننت را از یک ماژول قابل کپی به یک library قابل مدیریت در monorepo یا registry داخلی نزدیک می‌کند.

## فایل‌های جدید

- `package.json`
- `tsconfig.json`
- `tsup.config.ts`
- `vitest.config.ts`
- `.npmignore`
- `public-api.ts`
- `version.ts`
- `README.md`
- `CHANGELOG.md`
- `COMPATIBILITY.md`
- `MIGRATION-STAGE-9.md`
- `RELEASE-CHECKLIST.md`
- `AGGridTable.package.example.tsx`
- `gridValidation.test.ts`
- `gridViews.test.ts`

## هدف این مرحله

1. داشتن یک entrypoint عمومی و پایدار برای import.
2. مشخص شدن peer dependencies و side effects.
3. داشتن build script برای ESM/CJS و declaration files.
4. داشتن typecheck/test scripts برای CI.
5. مستندسازی migration از copy/paste component به package.
6. اضافه شدن نسخه و compatibility metadata قابل استفاده در runtime.

## Public API

برای مصرف‌کننده‌ها دو مسیر import تعریف شده است:

```ts
import AGGridTable from '@nikan/ag-grid-table';
import { createAGGridTableActionBus } from '@nikan/ag-grid-table';
```

یا در صورت نیاز به سطح API پایدارتر:

```ts
import { AG_GRID_TABLE_VERSION } from '@nikan/ag-grid-table/public-api';
```

## Version metadata

فایل `version.ts` اطلاعات زیر را export می‌کند:

- `AG_GRID_TABLE_VERSION`
- `AG_GRID_TABLE_STAGE`
- `AG_GRID_TABLE_COMPATIBILITY`
- `getAGGridTablePackageInfo()`

این برای نمایش نسخه در پنل admin، health page، یا telemetry context مفید است.

## Build strategy

`tsup` برای ساخت bundle استفاده شده است:

```bash
npm run build
```

خروجی‌ها:

- `dist/index.js`
- `dist/index.cjs`
- `dist/index.d.ts`
- `dist/public-api.js`
- `dist/public-api.cjs`
- `dist/public-api.d.ts`

## CI پیشنهادشده

```bash
npm ci
npm run typecheck
npm test
npm run build
npm pack --dry-run
```

## نکته مهم درباره side effects

`index.tsx` هنگام import این کارها را انجام می‌دهد:

- import کردن CSSهای AG Grid
- register کردن AG Grid modules
- configure کردن license از env

بنابراین در `package.json` بخش `sideEffects` عمداً تعریف شده تا bundlerها این import را به اشتباه حذف نکنند.

## Migration impact

این مرحله backward-compatible است. مصرف قبلی با copy/paste همچنان کار می‌کند. تغییر اصلی برای تیم‌هایی است که می‌خواهند کامپوننت را به صورت package داخلی منتشر کنند.
