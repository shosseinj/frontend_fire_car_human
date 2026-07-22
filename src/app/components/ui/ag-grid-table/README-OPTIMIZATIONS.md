# AGGridTable Production Hardening Notes

این نسخه روی بهبودهای Production-ready تمرکز دارد:

## تغییرات اصلی

1. **امنیت cellRenderer**
   - حذف رندر HTML مستقیم.
   - خروجی string از renderer اکنون به‌صورت متن امن نمایش داده می‌شود.

2. **مدیریت لایسنس AG Grid**
   - حذف لایسنس hardcoded از `index.tsx`.
   - اضافه شدن `agGridLicense.ts` برای خواندن لایسنس از `NEXT_PUBLIC_AG_GRID_LICENSE_KEY`.

3. **Pivot دقیق‌تر و قابل اعتمادتر**
   - Cache پیوت دیگر فقط به تعداد ردیف‌ها وابسته نیست و از fingerprint داده استفاده می‌کند.
   - Totalهای Pivot برای `avg`, `min`, `max`, `variance`, `stdDev` از raw values محاسبه می‌شوند.
   - هنگام جستجو/فیلتر ستون‌ها در Pivot، totalها دوباره از raw values محاسبه می‌شوند.

4. **Detail Modal واقعی**
   - داده‌های نمونه ثابت حذف شدند.
   - مودال جزئیات اکنون `detailData` واقعی همان سلول Pivot را در AG Grid نمایش می‌دهد.

5. **Dynamic Filter بهتر**
   - انتخاب فیلتر پویا دیگر فیلترهای دیگر جدول را پاک نمی‌کند.
   - فقط مدل فیلتر همان ستون تغییر می‌کند.

6. **UX تمیزتر**
   - `alert`های فرمول و کپی با پیام toast داخلی جایگزین شدند.
   - `console.log` توسعه‌ای حذف شد.
   - Refresh دیگر کل فیلترهای جدول را reset نمی‌کند.

7. **Type Safety بهتر**
   - `fieldType` به `AGGridColumn` اضافه شد تا تشخیص نوع ستون فقط وابسته به ردیف اول نباشد.
   - `CSSProperties` به‌صورت type-safe وارد شده است.

## نکته مهاجرت

اگر قبلاً `cellRenderer` تابعی داشتید که string حاوی HTML برمی‌گرداند، اکنون آن HTML به‌صورت متن نمایش داده می‌شود. برای UI سفارشی، خروجی renderer را به‌صورت JSX/ReactNode برگردانید.

نمونه:

```tsx
cellRenderer: (params) => (
  <span className="inline-flex rounded-full bg-emerald-50 px-2 py-1 text-emerald-700">
    {params.value}
  </span>
)
```

برای لایسنس AG Grid، در `.env.local` مقدار زیر را تنظیم کنید:

```env
NEXT_PUBLIC_AG_GRID_LICENSE_KEY=your_license_key_here
```

## Professionalization pass

در ادامه‌ی بهینه‌سازی اولیه، فایل `README-PROFESSIONALIZATION.md` نیز اضافه شد و قابلیت‌های زیر وارد کامپوننت شدند:

- Quick filter با debounce
- Empty/Error/Loading state قابل سفارشی‌سازی
- `storageKey`، `autoPersistColumnState` و `autoRestoreColumnState`
- ذخیره‌ی filter model کنار column state
- `maxDynamicFilterOptions`
- `dataVersion` برای Pivot cache
- بهبود RTL sticky column در Pivot
- بهبود Escape behavior در Detail Modal
- `useAGGridData` پیشرفته‌تر با options
