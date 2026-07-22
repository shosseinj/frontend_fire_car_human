# AGGridTable Docs Preview Checklist

از این چک‌لیست قبل از انتشار Storybook داخلی یا معرفی نسخه جدید به تیم‌ها استفاده کنید.

## Visual / Layout

- [ ] حالت فارسی با RTL درست نمایش داده می‌شود.
- [ ] حالت انگلیسی با LTR درست نمایش داده می‌شود.
- [ ] Toolbar در عرض‌های کوچک شکسته یا خارج از صفحه نمی‌شود.
- [ ] Empty State و Error State قابل فهم هستند.
- [ ] مودال‌ها و Saved Views در theme روشن/تیره خوانا هستند.

## a11y

- [ ] Storybook a11y addon بدون خطای جدی اجرا می‌شود.
- [ ] دکمه‌های icon-only دارای `aria-label` هستند.
- [ ] پیام‌های status/toast با `aria-live` اعلام می‌شوند.
- [ ] Dialogها `role="dialog"` و `aria-modal` دارند.
- [ ] Focus بعد از بستن modal رفتار قابل پیش‌بینی دارد.

## Saved Views

- [ ] ذخیره نما با نام جدید کار می‌کند.
- [ ] اعمال Saved Views، فیلترها و ترتیب ستون‌ها را بازیابی می‌کند.
- [ ] حذف Saved Views با UI روشن و بدون خطای silent انجام می‌شود.
- [ ] Import/Export JSON برای سناریوی demo بررسی شده است.

## Telemetry

- [ ] `EnglishRuntimeQuality` رخدادهای telemetry را در console نشان می‌دهد.
- [ ] رخدادهای Export، Saved Views، Diagnostics و Actionها قابل مشاهده هستند.
- [ ] `tableId` در رخدادهای demo پایدار است.
- [ ] sample rate یا adapter سفارشی باعث crash نمی‌شود.

## Performance

- [ ] هشدارهای Performance در Story مربوطه قابل مشاهده هستند.
- [ ] بودجه‌های row/column/cell با مقدارهای demo قابل trigger هستند.
- [ ] Quick Filter debounce رفتار روانی دارد.
- [ ] باز کردن Pivot یا Saved Views باعث freeze محسوس Storybook نمی‌شود.

## Release Docs

- [ ] `README-STAGE-12.md` تغییرات docs را توضیح می‌دهد.
- [ ] `CHANGELOG.md` نسخه جدید را ثبت کرده است.
- [ ] `README-PROFESSIONALIZATION.md` به Stage 12 اشاره می‌کند.
- [ ] `npm run quality:docs` با موفقیت اجرا می‌شود.
