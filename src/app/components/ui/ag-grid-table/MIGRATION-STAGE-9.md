# Migration — From Local Component to Internal Package

## حالت قبلی

```tsx
import AGGridTable from '@/components/ui/ag-grid-table';
```

## حالت package-based

```tsx
import AGGridTable from '@nikan/ag-grid-table';
```

## مراحل پیشنهادی

1. نام package را در `package.json` تغییر دهید.
2. نسخه را مطابق versioning داخلی سازمان تنظیم کنید.
3. `private` را فقط زمانی false کنید که registry داخلی و access policy آماده باشد.
4. در پروژه میزبان peer dependencies را نصب یا هم‌نسخه کنید.
5. مقدار `NEXT_PUBLIC_AG_GRID_LICENSE_KEY` را در build environment قرار دهید.
6. یک smoke test برای جدول‌های اصلی پروژه اجرا کنید.
7. سپس importهای پروژه را از مسیر محلی به package تغییر دهید.

## Compatibility check قبل از migrate

```tsx
import { getAGGridTablePackageInfo } from '@nikan/ag-grid-table';

console.log(getAGGridTablePackageInfo());
```

## نکته برای monorepo

در monorepo می‌توانید package را در مسیر زیر قرار دهید:

```txt
packages/ag-grid-table/
  package.json
  index.tsx
  public-api.ts
  ...
```

و در app اصلی با workspace نصب کنید:

```json
{
  "dependencies": {
    "@nikan/ag-grid-table": "workspace:*"
  }
}
```
