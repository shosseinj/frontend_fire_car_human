# Stage 10 — Release Quality & CI Ready

این مرحله کامپوننت را از حالت «package-ready» به حالت قابل کنترل برای انتشار تیمی/سازمانی نزدیک‌تر می‌کند.

## اضافه‌شده‌ها

- `qualityGates.ts` برای اعتبارسنجی قرارداد انتشار پکیج به‌صورت تست‌پذیر
- `qualityGates.test.ts` برای پوشش تستی سناریوهای نسخه، peer dependency و package name
- `scripts/verify-package.mjs` برای بررسی مستقل و سریع قبل از انتشار
- `.github/workflows/ag-grid-table-ci.yml` برای اجرای CI در Pull Request و Push
- اسکریپت‌های جدید package:
  - `quality:package`
  - `quality`
- بروزرسانی version/stage به `1.0.0-stage.10`

## Quality gates فعلی

اسکریپت `npm run quality:package` موارد زیر را بررسی می‌کند:

- هماهنگی نسخه بین `package.json` و `version.ts`
- وجود فایل‌های ضروری انتشار
- وجود scriptهای اصلی build/typecheck/test/quality/prepack
- وجود peer dependencyهای React و AG Grid
- allow-list مناسب در `package.json#files`
- export شدن helperهای quality در `public-api.ts`
- نبود لایسنس hardcoded AG Grid در فایل‌های source

## اجرای پیشنهادی قبل از انتشار

```bash
npm ci
npm run quality
npm run build
npm pack --dry-run
```

## نکته مهم

در Stage 11 نام package از حالت placeholder خارج شده و به `@nikan/ag-grid-table` تغییر کرده است. برای انتشار در registry دیگر، `.npmrc.example` و `publishConfig` را مطابق registry مقصد تنظیم کنید.
