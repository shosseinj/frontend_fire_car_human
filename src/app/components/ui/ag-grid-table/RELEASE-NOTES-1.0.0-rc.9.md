# Release notes — 1.0.0-rc.9

## هدف

بهبود responsive بودن جدول در مانیتورهای 1920×1080 و workspaceهای کوچک‌تر بدون برگشت به auto-fit/refresh تهاجمی.

## تغییرات

- scale جدول بر اساس اندازه واقعی container محاسبه می‌شود.
- row/header height حتی در صورت دریافت prop ثابت، در فضای محدود به‌صورت کنترل‌شده scale می‌شود.
- padding، font size، grid size و header padding به CSS variableهای responsive وصل شد.
- عرض ستون‌های explicit در containerهای کوچک‌تر به شکل امن scale می‌شود.
- یک نسخه responsive از `page.tsx` دوربین‌ها برای حذف قفل `rowHeight=64`، `headerHeight=48` و `visualDensity=spacious` آماده شد.

## محدودیت

Full typecheck/build نیازمند `node_modules` پروژه میزبان است.

## Known limitations

- Full TypeScript build verification must be run in the host project after installing dependencies.
- Pages that force very large custom wrappers, fixed outer heights or fixed table props may still need page-level cleanup.

## Promotion criteria

- Host app passes `npm run typecheck` and `npm run build`.
- Main table pages render correctly on 3440×1440, 1920×1080 and laptop-sized viewports.
- Header/body alignment remains stable after refresh, resize, column hide/show and saved view restore.
