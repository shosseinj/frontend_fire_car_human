# مرحله سوم حرفه‌ای‌سازی AGGridTable

این مرحله روی آماده‌سازی کامپوننت برای استفاده پایدارتر در پروژه‌های بزرگ‌تر تمرکز دارد.

## تغییرات اصلی

### 1. مدیریت state جدول استاندارد شد

فایل جدید `gridPersistence.ts` اضافه شد و ذخیره/بازیابی state از داخل کامپوننت جدا شد.

موارد ذخیره‌شونده:

- `columnState`
- `filterModel`
- `quickFilter` در صورت فعال بودن `persistQuickFilter`
- `savedAt`
- `version`

همچنین با فرمت قبلی که فقط آرایه column state ذخیره می‌کرد سازگار است.

### 2. Reset layout اضافه شد

کنار دکمه‌های ذخیره و بازیابی، دکمه بازنشانی اضافه شد. این دکمه:

- state ذخیره‌شده در مرورگر را حذف می‌کند
- وضعیت ستون‌ها را reset می‌کند
- فیلترها را پاک می‌کند
- quick filter را خالی می‌کند

می‌توانید این کنترل‌ها را با prop زیر مخفی کنید:

```tsx
<AGGridTable showLayoutControls={false} />
```

### 3. Error Boundary اضافه شد

فایل `ErrorBoundary.tsx` اضافه شد. اگر renderer یا تنظیمات ستون باعث crash شود، کل صفحه نمی‌ریزد و پیام خطای کنترل‌شده نمایش داده می‌شود.

کامپوننت export هم شده است:

```ts
export { AGGridErrorBoundary } from './ErrorBoundary';
```

### 4. Export حرفه‌ای‌تر شد

فایل جدید `exportUtils.ts` اضافه شد.

- نام فایل خروجی sanitize می‌شود.
- کاراکترهای نامعتبر Windows/Linux حذف یا جایگزین می‌شوند.
- نام sheet در Excel به ۳۱ کاراکتر محدود می‌شود.
- در صورت نبود Excel Enterprise export، پیام قابل فهم نمایش داده می‌شود.

Prop جدید:

```tsx
<AGGridTable exportFileName="client-http-telemetry" />
```

### 5. Row identity قابل کنترل شد

برای جلوگیری از reset شدن selection/row state در دیتای بدون `id`، prop زیر اضافه شد:

```tsx
<AGGridTable
  getRowId={(row) => row.requestId}
/>
```

### 6. ارتفاع Grid قابل تنظیم شد

Prop جدید:

```tsx
<AGGridTable minGridHeight={520} />
```

یا:

```tsx
<AGGridTable minGridHeight="60vh" />
```

### 7. quick filter قابل persist شد

```tsx
<AGGridTable
  storageKey="telemetry-table"
  autoPersistColumnState
  persistQuickFilter
/>
```

### 8. خروجی‌های utility export شدند

برای استفاده بیرونی:

```ts
export { sanitizeExportFileName, createDatedExportFileName } from './exportUtils';
export { createGridStateStorageKey, clearGridState, restoreGridState, saveGridState } from './gridPersistence';
```

## Props جدید

| Prop | نوع | توضیح |
|---|---|---|
| `exportFileName` | `string` | نام پایه فایل CSV/Excel |
| `getRowId` | `(row, index?) => string \| number` | تعیین id پایدار ردیف |
| `minGridHeight` | `number \| string` | حداقل ارتفاع بخش Grid |
| `persistQuickFilter` | `boolean` | ذخیره quick filter همراه layout |
| `showLayoutControls` | `boolean` | نمایش/عدم نمایش دکمه‌های ذخیره، بازیابی، بازنشانی |

## پیشنهاد استفاده Production

```tsx
<AGGridTable
  title="HTTP Telemetry"
  data={rows}
  columns={columns}
  storageKey="http-telemetry-grid"
  exportFileName="http-telemetry"
  autoPersistColumnState
  autoRestoreColumnState
  persistQuickFilter
  getRowId={(row) => row.id}
  minGridHeight="65vh"
/>
```

## بررسی انجام‌شده

یک TypeScript syntax/type-check سبک با shim داخلی برای dependencyهای بیرونی انجام شد و خطای syntax/type-level در فایل‌های همین ماژول برنگشت. تست runtime هنوز نیازمند اجرای داخل پروژه اصلی با dependencyهای واقعی AG Grid است.
