# Stage 4 — Named Views & Preference-Ready Grid State

این مرحله کامپوننت را از یک جدول Enterprise-ready به یک کامپوننت مناسب داشبوردهای مدیریتی بزرگ‌تر نزدیک‌تر می‌کند. تمرکز اصلی روی «نماهای ذخیره‌شده» است؛ یعنی کاربر بتواند چند حالت مختلف از چیدمان جدول، فیلترها و جستجوی سریع را با نام ذخیره کند و سریع بین آن‌ها جابه‌جا شود.

## تغییرات کلیدی

- اضافه شدن فایل `gridViews.ts` برای مدیریت نماهای ذخیره‌شده.
- ارتقای `gridPersistence.ts` به نسخه state جدیدتر با `version: 4`.
- اضافه شدن snapshot/apply مستقل برای state جدول:
  - `createGridStateSnapshot`
  - `applyGridStateSnapshot`
  - `normalizeStoredGridState`
- اضافه شدن UI ذخیره/اعمال/حذف نما در Toolbar.
- هر نما شامل موارد زیر است:
  - `columnState`
  - `filterModel`
  - `quickFilter`
  - `createdAt`
  - `updatedAt`
  - `name`
  - `id`
- پشتیبانی از فرمت قدیمی state که فقط آرایه column state ذخیره می‌کرد.
- امکان sync با Backend از طریق callbackهای جدید.
- حذف fallback ناپایدار `Math.random()` از `getRowId` و جایگزینی با WeakMap داخلی برای شناسه‌های موقت پایدارتر.

## Props جدید

```tsx
<AGGridTable
  data={rows}
  columns={columns}
  storageKey="attendance.leaves.recent"
  withSavedViews
  maxSavedViews={20}
  savedViewsStorageKey="ui.preferences.ag-table.attendance.leaves.recent"
  onSavedViewsChange={(views) => {
    // Optional: sync to backend preferences API
  }}
  onSavedViewApplied={(view) => {
    // Optional: analytics/audit/logging
  }}
/>
```

## نکته درباره Backend Sync

در حال حاضر نماها در `localStorage` ذخیره می‌شوند، اما ساختار `StoredGridView` طوری طراحی شده که به‌راحتی بتوان آن را به API تنظیمات کاربر یا preference backend وصل کرد.

پیشنهاد نام‌گذاری key برای پروژه‌های سازمانی:

```txt
ui.preferences.ag-table.<module>.<screen>
```

مثال:

```txt
ui.preferences.ag-table.attendance.leaves.recent
```

## رفتار ذخیره نما

اگر کاربر یک نام تکراری وارد کند، نمای قبلی با همان نام به‌روزرسانی می‌شود. این رفتار عمداً idempotent طراحی شده تا خطاهای duplicate-key در سمت backend کمتر شود.

## Migration Notes

- `showLayoutControls` هنوز همان Save/Restore/Reset تک‌حالته قبلی را کنترل می‌کند.
- `withSavedViews` به‌صورت پیش‌فرض `true` است.
- برای مخفی کردن قابلیت نماهای ذخیره‌شده:

```tsx
<AGGridTable withSavedViews={false} />
```

## پیشنهاد مرحله بعد

مرحله بعد می‌تواند اتصال واقعی به backend preference API باشد:

- دریافت نماهای ذخیره‌شده از سرور هنگام mount
- ذخیره idempotent با key ثابت
- audit سبک برای اعمال/حذف/ویرایش نما
- محدود کردن طول messageهای audit در backend
