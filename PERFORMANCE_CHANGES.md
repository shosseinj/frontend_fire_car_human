# فهرست تغییرات عملکردی

## اصول اعمال‌شده

- فقط فرانت‌اند تغییر کرده است.
- هیچ Dependency جدیدی اضافه نشده است.
- `package-lock.json` تغییر نکرده است.
- Endpoint، Payload، Route و Permission تغییر نکرده‌اند.
- تغییرات به‌گونه‌ای انتخاب شدند که خروجی ظاهری و رفتاری حفظ شود.

---

## ۱. زیرساخت و اسکریپت‌ها

| فایل | تغییر |
|---|---|
| `package.json` | اضافه‌شدن Scriptهای `perf:audit`، `perf:regression` و `perf:benchmark`. |
| `scripts/performance-static-audit.mjs` | شمارش Client Components، Dynamic Imports، Effectها، Gridها، Row IDها و فایل‌های بزرگ. |
| `scripts/performance-regression.mjs` | ۲۸ کنترل معماری برای جلوگیری از بازگشت گلوگاه‌های اصلاح‌شده. |
| `scripts/performance-data-benchmark.mjs` | بنچمارک مصنوعی Grouping و Formatterهای تاریخ. |
| `performance-results/*` | خروجی Baseline، Final Audit، Regression، Benchmark، npm و TypeScript Summary. |

---

## ۲. Attendance و جدول‌های مرتبط

| فایل | تغییر اصلی |
|---|---|
| `src/app/attendance-reports/page.tsx` | Check-in به‌عنوان تب پیش‌فرض Eager؛ تب‌های غیرفعال همچنان Lazy. |
| `components/CheckInTab.tsx` | حذف Dynamic Import تو در تو Grid، Abort درخواست قبلی، Map رکوردها، `getRowId`، Modalهای شرطی. |
| `components/EmployeesTab.tsx` | Modalهای سنگین Lazy، Map پرسنل، `getRowId`، Image Loading بهتر. |
| `components/LeaveTab.tsx` | حذف Delay مصنوعی، Formatter مشترک و `getRowId`. |
| `components/PayrollTab.tsx` | Map رکوردها و `getRowId`. |
| `components/ShiftTab.tsx` | Modalهای Lazy، Map شیفت‌ها و `getRowId`. |
| `components/MonthlyWorkTab.tsx` | `getRowId` ترکیبی پایدار. |
| `components/TimesheetTab.tsx` | `getRowId`های ترکیبی و NumberFormatter مشترک. |
| `components/PersonnelRequestsTab.tsx` | RequestModal Lazy، Map درخواست‌ها، Formatter مشترک و `getRowId`. |
| `components/AnalyticsTab.tsx` | TimelineModal Lazy و شناسه پایدار گزارش‌ها. |

---

## ۳. AG Grid

| فایل | تغییر اصلی |
|---|---|
| `components/ui/ag-grid-table/index.tsx` | CSS کنار Entry Point، Chart Module هنگام نیاز، حفظ قابلیت‌های فعلی. |
| `components/ui/ag-grid-table/agGridRuntime.ts` | حذف Registration استاتیک Integrated Charts و `ag-charts-enterprise`؛ Loader اشتراکی Lazy. |
| `components/ui/AGGridTable.tsx` | پشتیبانی از `getRowId` در Wrapper قدیمی. |
| `components/reports/AGReportTable.tsx` | LogDetailModal Lazy، Map داده و Row ID پایدار. |
| `components/reports/AttendanceReportTable.tsx` | TimelineModal Lazy و Row ID ترکیبی. |
| `src/app/layout.tsx` | حذف Import سراسری `agGridTable.css`. |

---

## ۴. صفحات مدیریت ساختمان و مکان

| فایل | تغییر اصلی |
|---|---|
| `src/app/buildings/page.tsx` | حذف Grid Key، حذف Delay ۲۵۰ms، Grouping با Map، Building/Section Modalهای Lazy. |
| `src/app/section/page.tsx` | حذف Grid Key، حذف Fetch تکراری، درخواست‌های موازی، Grouping دوربین‌ها با Map، Modal Lazy. |
| `src/app/rooms/page.tsx` | حذف Grid Key، Modalهای اتاق/پلیگان/دسترسی Lazy و شرطی، حفظ Row ID. |

---

## ۵. Auth، Layout و Data Fetching

| فایل | تغییر اصلی |
|---|---|
| `providers/AuthProvider.tsx` | Callbackهای پایدار، Context Memo، Refresh Promise مشترک، GET in-flight dedupe، شروع فوری Hydration. |
| `services/cameraApi.ts` | اشتراک درخواست هم‌زمان فهرست دوربین‌ها در حالت بدون Signal. |
| `components/layout/Layout.tsx` | Memo و Memoization تنظیمات Layout. |
| `components/layout/Header.tsx` | Memo و Async Image Decode. |
| `components/layout/Sidebar.tsx` | Memo. |
| `components/layout/Footer.tsx` | Memo. |

---

## ۶. Modalها و قابلیت‌های سنگین

| فایل/صفحه | تغییر اصلی |
|---|---|
| `components/modals/PersonModal.tsx` | `face-api.js` فقط هنگام استفاده Import می‌شود؛ تصاویر لیستی Lazy/Async. |
| `components/modals/ImageModal.tsx` | Previewها Lazy/Async. |
| `components/modals/LogDetailModal.tsx` | تصاویر Async و Thumbnailها Lazy. |
| `components/modals/CameraModal.tsx` | Decode تصویر Health Check به‌صورت Async. |
| `components/modals/FacePreviewModal.tsx` | Decode Async. |
| `create-person/page.tsx` | Person/Image/Import Modal فقط هنگام بازشدن Render؛ Map پرسنل. |
| `person/[name]/page.tsx` | Person و Log Detail Modalهای Lazy و شرطی. |
| `logs/page.tsx` | LogDetailModal Lazy و شرطی. |
| `logs-table/page.tsx` | LogDetailModal Lazy، شروع مستقیم Fetch و Row ID پایدار. |
| `personnel-requests/page.tsx` | RequestModal Lazy، Map درخواست‌ها و Row ID پایدار. |
| `cameras/page.tsx` | CameraModal و StaticVideoModal Lazy و شرطی. |
| `users/page.tsx` | User/Password Modal Lazy و شرطی، Map کاربران و Row ID. |
| `car-plates/page.tsx` | ManagementModal Lazy؛ زیر‌درخت فرم هنگام بسته‌بودن ساخته نمی‌شود. |
| `model-exports/page.tsx` | ManagementModal Lazy؛ فرم بسته Render نمی‌شود؛ Formatter مشترک. |

---

## ۷. Dashboard، Logs، Media و Task Management

| فایل | تغییر اصلی |
|---|---|
| `src/app/page.tsx` | حذف `setTimeout(0)` از Initialization و جلوگیری از State Update پس از Unmount. |
| `fire-logs/page.tsx` | شروع مستقیم Fetch اولیه. |
| `plate-logs/page.tsx` | شروع مستقیم Fetch، Formatterهای مشترک و Mapهای Lookup. |
| `fire-logs/fireLogUtils.ts` | Formatterهای تاریخ/زمان مشترک. |
| `components/video/VideoPlayer.tsx` | Memo، Style و Menu Memo، حفظ Cleanupهای فعلی. |
| `task-management/page.tsx` | TaskConfigModal Lazy، Source Index، Memoized derived data. |
| `task-management/components/TaskCard.tsx` | Memo با Comparator کنترل‌شده برای جلوگیری از Re-render Previewها. |

---

## ۸. Date، Number و Image Utilities

| فایل | تغییر اصلی |
|---|---|
| `utils/dateUtils.ts` | Cache محدود برای خروجی DateTime پرتکرار. |
| `components/panels/PersonCard.tsx` | Formatterهای مشترک، Memo، Candidate Cache و Lazy Image. |
| `components/ui/ImageViewer.tsx` | Async Decode. |
| `components/ui/UserMenu.tsx` | Async Decode Avatar. |
| `profile/page.tsx` | Async Decode Profile Image. |

---

## ۹. تغییرات عمداً انجام‌نشده

- جابه‌جایی Routeها به Route Group مشترک
- تبدیل سراسری صفحات به Server Component
- تغییر Backend Pagination یا Endpointها
- حذف قابلیت‌های AG Grid Enterprise
- اضافه‌کردن Cache ماندگار داده عملیاتی
- اضافه‌کردن Dependency جدید
- حذف Assetها یا Dependencyهای مشکوک بدون Build و Coverage واقعی
- تغییر UI، Loading Text، ترتیب Toolbar یا CSS Theme
