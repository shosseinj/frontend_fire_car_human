# Stage 12 — Developer Experience & Docs Preview Ready

این مرحله پکیج را از «قابل انتشار» به سمت «قابل معرفی، آموزش، بررسی و پذیرش تیمی» می‌برد. تمرکز روی Storybook، سناریوهای نمایشی، accessibility review و quality gate مستقل برای مستندات است.

## خروجی‌های جدید

- `.storybook/main.ts` برای راه‌اندازی Storybook با React + Vite.
- `.storybook/preview.ts` برای تنظیم layout، toolbar زبان و addon دسترسی‌پذیری.
- `stories/AGGridTable.stories.tsx` با چهار سناریوی اصلی:
  - `Default`
  - `EnglishRuntimeQuality`
  - `EmptyState`
  - `ErrorState`
- `stories/storyData.ts` برای داده و ستون‌های demo بدون وابستگی به پروژه اصلی.
- `docsQuality.ts` برای اعتبارسنجی قابل تست setup مستندات.
- `scripts/check-docs.mjs` برای quality gate مستقل مستندات.
- `DOCS-PREVIEW-CHECKLIST.md` برای review قبل از انتشار داخلی docs.
- `AGGridTable.docs.example.tsx` برای نمونه مصرف مستنداتی.

## اسکریپت‌های جدید

```bash
npm run storybook
npm run build:storybook
npm run quality:docs
```

`quality:release` اکنون علاوه بر package و public API، مستندات و Storybook setup را هم بررسی می‌کند.

## چرا این مرحله مهم است؟

برای یک کامپوننت Enterprise، فقط خروجی npm کافی نیست. تیم‌های مختلف باید بتوانند:

- قابلیت‌ها را بدون اجرای کل محصول ببینند.
- حالت‌های empty/error/performance را بررسی کنند.
- رفتار فارسی/انگلیسی و RTL/LTR را تست کنند.
- Saved Views، telemetry و diagnostics را در یک محیط کنترل‌شده ببینند.
- accessibility issues را قبل از merge یا publish کشف کنند.

## پیشنهاد استفاده در تیم

1. قبل از merge هر تغییر UI، `npm run storybook` را اجرا کنید.
2. برای انتشار docs داخلی، `npm run build:storybook` را اجرا کنید.
3. قبل از release، `npm run quality:release` را اجرا کنید.
4. اگر story جدید اضافه شد، `DOCS-PREVIEW-CHECKLIST.md` را هم به‌روزرسانی کنید.

## نکته درباره runtime

Storybook برای review طراحی شده است، نه جایگزین تست runtime داخل پروژه اصلی. تست نهایی همچنان باید داخل اپلیکیشن واقعی با dependencyهای واقعی AG Grid، theme اصلی و داده‌های واقعی انجام شود.
