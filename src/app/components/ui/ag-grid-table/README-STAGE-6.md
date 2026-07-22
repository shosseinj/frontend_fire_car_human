# Stage 6 — Production Diagnostics & Release Readiness

این مرحله، کامپوننت را از یک جدول پرقابلیت به یک ماژول قابل انتشار و قابل نگهداری نزدیک‌تر می‌کند. تمرکز اصلی روی تشخیص تنظیمات اشتباه قبل از ایجاد باگ‌های پنهان در Production است.

## تغییرات اصلی

### 1. ماژول Diagnostics

فایل جدید:

```txt
ag-grid-table/gridValidation.ts
```

این فایل تنظیمات جدول را بررسی می‌کند و هشدارهای ساختاری برمی‌گرداند؛ از جمله:

- نبود ستون‌ها
- `field` خالی
- `field` تکراری
- `headerName` خالی یا تکراری
- `dynamicFilterColumn` نامعتبر
- `pageSize` ناسازگار با `pageSizeOptions`
- دیتاست بزرگ در حالت Client-Side
- دیتاست بزرگ بدون `getRowId` پایدار
- فعال بودن قابلیت‌های Enterprise بدون متغیر محیطی لایسنس
- استفاده همزمان از `cellRenderer` و `valueFormatter`

### 2. Propهای جدید

```tsx
<AGGridTable
  showDiagnostics
  strictValidation
  onValidationWarnings={(warnings) => {
    // send to logger / telemetry / Sentry / internal dashboard
  }}
  maxRenderedRowsWarningThreshold={5000}
/>
```

| Prop | توضیح |
|---|---|
| `showDiagnostics` | نمایش پنل هشدارها داخل UI جدول |
| `strictValidation` | در صورت وجود خطای ساختاری، جدول رندر نمی‌شود |
| `onValidationWarnings` | ارسال هشدارها به سیستم لاگ/تلِمتری پروژه |
| `maxRenderedRowsWarningThreshold` | آستانه هشدار برای دیتاست بزرگ در Client-Side mode |

### 3. Exportهای جدید

```ts
export {
  validateAGGridConfig,
  formatValidationWarnings,
  getHighestValidationSeverity,
} from './gridValidation';

export type {
  AGGridValidationWarning,
  AGGridValidationInput,
  AGGridValidationSeverity,
} from './gridValidation';
```

## مثال استفاده سازمانی

```tsx
<AGGridTable
  title="گزارش درخواست‌ها"
  storageKey="reports.requests.main"
  data={rows}
  columns={columns}
  getRowId={(row) => row.requestId}
  showDiagnostics={process.env.NODE_ENV !== 'production'}
  strictValidation={process.env.NODE_ENV !== 'production'}
  onValidationWarnings={(warnings) => {
    if (warnings.length > 0) {
      console.warn('AGGrid diagnostics', warnings);
    }
  }}
/>
```

## پیشنهاد Production

در Production بهتر است:

- `showDiagnostics={false}` باشد.
- `onValidationWarnings` به logger داخلی، Sentry، یا داشبورد telemetry وصل شود.
- برای جدول‌های مهم، `storageKey` و `getRowId` همیشه explicit باشند.
- برای دیتاست‌های بزرگ‌تر از چند هزار ردیف، Server-Side Row Model یا pagination/filtering سمت Backend استفاده شود.

## نکته Migration

این مرحله schema ذخیره‌شده Saved Views را تغییر نمی‌دهد؛ بنابراین migration اجباری برای localStorage وجود ندارد.
