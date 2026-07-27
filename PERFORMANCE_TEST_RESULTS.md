# نتایج تست‌های بهینه‌سازی عملکرد

## ۱. محیط تست

| مورد | مقدار |
|---|---|
| سیستم‌عامل | Linux |
| Node.js | `v22.16.0` |
| npm | `10.9.2` |
| Next.js پروژه | `16.0.5` |
| React پروژه | `19.2.0` |
| Dependencyهای محلی | در فایل ZIP موجود نبودند |
| Backend | در دسترس نبود |
| Browser GUI / DevTools | برای اجرای پروژه در دسترس نبود |

---

## ۲. تست‌های موفق

### ۲.۱ Performance Regression

دستور:

```bash
npm run perf:regression
```

اجرای مستقیم استفاده‌شده:

```bash
node scripts/performance-regression.mjs
```

نتیجه:

```text
28/28 checks passed.
```

موارد کنترل‌شده شامل:

- CSS جدول در Root نیست.
- Check-in پیش‌فرض Eager است.
- تب‌های ثانویه Lazy هستند.
- Grid داخل Check-in Waterfall جدا ندارد.
- `face-api.js` Lazy است.
- Auth Context Memo شده است.
- GETهای هم‌زمان Deduplicate می‌شوند.
- Refresh Token مشترک است.
- Chartها Static Register نمی‌شوند.
- Gridهای Buildings/Sections/Rooms Remount اجباری ندارند.
- Fetchهای اولیه منتخب Timer Delay ندارند.
- Modalهای سنگین فقط هنگام بازشدن Render می‌شوند.
- حداقل ۲۵ Binding صریح Row ID وجود دارد؛ ۲۸ مورد یافت شد.

### ۲.۲ Static Performance Audit

دستور:

```bash
node scripts/performance-static-audit.mjs
```

مقایسه همان ابزار روی نسخه اولیه و نهایی:

| معیار | اولیه | نهایی |
|---|---:|---:|
| Client Components | ۱۰۵ | ۱۰۵ |
| Dynamic Imports | ۲۹ | ۶۱ |
| `authFetch` Calls | ۱۵۵ | ۱۵۵ |
| `useEffect` Calls | ۲۲۳ | ۲۲۲ |
| AG Grid usages | ۳۰ | ۳۰ |
| `getRowId` tokens | ۱۴ | ۳۰ |
| `<img>` tags | ۲۴ | ۲۴ |

تعداد Client Componentها عمداً کاهش سراسری پیدا نکرد؛ مهاجرت Server Component بدون Build/Auth Runtime پرریسک بود.

### ۲.۳ TypeScript Syntax و مقایسه Regression

دستور:

```bash
npx tsc --noEmit --incremental false --pretty false
```

توضیح مهم: این یک Type Check موفق پروژه نیست، چون Dependencyها نصب نبودند. از کامپایلر سراسری برای دو هدف استفاده شد:

1. تشخیص خطاهای Syntax و Parse
2. مقایسه Error Signature نسخه اولیه و اصلاح‌شده

نتیجه:

| معیار | نتیجه |
|---|---:|
| خطاهای Syntax نهایی | صفر |
| خطاهای جدید غیرمرتبط با نبود Module | صفر |
| خطاهای جدید `TS2307` | ۲۰ |

۲۰ خطای `TS2307` فقط مربوط به Importهای جدید `next/dynamic` یا `react` در محیط بدون `node_modules` هستند. نسخه اولیه نیز هزاران خطای Missing Module و JSX Runtime داشت.

### ۲.۴ بنچمارک مصنوعی Grouping

دستور:

```bash
node scripts/performance-data-benchmark.mjs
```

نتایج اندازه‌گیری‌شده:

| Dataset | Nested Filter | Indexed Map |
|---|---:|---:|
| ۱٬۰۰۰ / ۱٬۰۰۰ | ۷.۲۵۵ ms | ۰.۳۳۳ ms |
| ۵٬۰۰۰ / ۱۰٬۰۰۰ | ۱۷۷.۱۰۷ ms | ۱.۲۱۷ ms |

### ۲.۵ بنچمارک مصنوعی Intl

| روش | ۱۰۰٬۰۰۰ مقدار |
|---|---:|
| Formatter جدید برای هر آیتم | ۵٬۷۰۴.۴۲۶ ms |
| Formatter مشترک | ۸۲.۰۶۶ ms |

این نتایج فقط هزینه الگوریتمی را نشان می‌دهند و معیار سرعت کل سایت نیستند.

### ۲.۶ کنترل خروجی بسته

- `node_modules` حذف شد.
- `.next` حذف شد.
- `tsconfig.tsbuildinfo` حذف شد.
- فایل Environment حساس جدیدی ایجاد نشد.
- `package-lock.json` تغییر نکرد.
- Line Ending فایل‌های اصلی به CRLF اولیه بازگردانده شد تا Diff تمیز بماند.

---

## ۳. تست ناموفق

### `npm ci`

دستور نهایی:

```bash
npm ci --no-audit --no-fund --fetch-retries=0 --fetch-timeout=10000
```

نتیجه:

```text
npm error code E503
npm error 503 Service Temporarily Unavailable
GET .../zod-validation-error-4.0.2.tgz
```

وضعیت: ناموفق به‌علت Registry داخلی، نه خطای `package.json` یا Lock File.

پوشه نیمه‌کاره `node_modules` بعد از شکست حذف شد.

---

## ۴. تست‌های اجرا نشده

### Production Build

دستور موردنیاز:

```bash
npm ci
npm run build
```

دلیل اجرا نشدن: Dependencyها نصب نشدند.

ریسک باقی‌مانده:

- اندازه واقعی Chunkها مشخص نیست.
- Dynamic Importهای جدید در Build واقعی تأیید نشده‌اند.
- Lazy Registration Chart باید در Browser تست شود.

### ESLint

دستور:

```bash
npm run lint
```

دلیل: پکیج `eslint` محلی نصب نشد.

### Vitest

دستورها:

```bash
npm run test:developer
npm run test:dashboard
```

دلیل: `vitest` و Dependencyهای تست نصب نشدند.

### Storybook

دستور:

```bash
npm run build-storybook
```

دلیل: Dependencyهای Storybook نصب نشدند.

### Playwright و Regression مرورگر

مسیرهای لازم:

- Login/Logout/Refresh Token
- هر سه Role
- Check-in و Tab Switch
- CRUD ساختمان/بخش/اتاق
- Camera Modal
- Person Modal و Face Recognition
- Video Wall و WebSocket Reconnect
- Export و Pivot و Chart
- Dark Mode، RTL و Responsive

دلیل: برنامه و Backend قابل اجرا نبودند.

### Lighthouse و React Profiler

موارد اجرا نشده:

- LCP
- INP
- CLS
- Long Tasks
- React Commit Count
- Heap Snapshot
- Allocation Timeline
- Coverage
- Network Waterfall

دلیل: Build، Backend و Browser Runtime در دسترس نبود.

---

## ۵. روش پیشنهادی تأیید در محیط شما

```bash
npm ci
npm run perf:regression
npm run perf:audit
npm run perf:benchmark
npm run lint
npx tsc --noEmit
npm run test:developer
npm run test:dashboard
npm run build
npm run start
```

سپس با Chrome DevTools و حساب‌های هر سه Role، مسیرهای ذکرشده در گزارش اصلی تست شوند.

---

## ۶. جمع‌بندی اعتبار نتایج

### اندازه‌گیری‌شده

- ۲۸ از ۲۸ Regression Check موفق
- صفر خطای Syntax
- صفر خطای جدید غیر-Missing-Module نسبت به نسخه اولیه
- افزایش Dynamic Importها از ۲۹ به ۶۱
- افزایش Row IDهای استاتیک از ۱۴ به ۳۰ Token
- بنچمارک Grouping و Intl
- شکست `npm ci` با E503

### اندازه‌گیری‌نشده

- درصد کاهش Bundle
- زمان واقعی Navigation
- Lighthouse Score
- حافظه Browser
- تعداد واقعی Re-renderها
- زمان API و اولین داده مفید
- عملکرد WebSocket و Video Decode

هیچ مورد اندازه‌گیری‌نشده‌ای در گزارش به‌عنوان نتیجه قطعی معرفی نشده است.

### ۲.۷ اعتبارسنجی ZIP نهایی

پس از ساخت بسته تحویلی، ZIP در یک پوشه مستقل Extract و دوباره کنترل شد:

- هر ۳۲۷ ورودی `PERFORMANCE_FILE_MANIFEST.sha256` با موفقیت تأیید شد.
- آزمون Regression از داخل ZIP Extractشده: `28/28 checks passed`.
- خروجی Static Audit از داخل ZIP، JSON معتبر بود.
- خروجی Data Benchmark از داخل ZIP، JSON معتبر بود.
- هیچ مسیر `node_modules`، `.next`، `tsconfig.tsbuildinfo` یا فایل `.env` در ZIP وجود نداشت.

این تست، کامل‌بودن بسته و قابلیت اجرای اسکریپت‌های مستقل تحویلی را تأیید می‌کند؛ جایگزین Production Build مرورگر نیست.
