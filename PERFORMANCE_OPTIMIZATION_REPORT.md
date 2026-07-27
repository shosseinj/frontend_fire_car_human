# گزارش جامع بهینه‌سازی عملکرد فرانت‌اند

## وضعیت سند

- پروژه: `frontend_fire_car_human`
- محدوده عملیات: فقط فرانت‌اند
- Backend و قرارداد API: بدون تغییر
- ظاهر، RTL، Dark/Light Mode، مسیرها، Permissionها و قابلیت‌ها: بدون تغییر عمدی
- تاریخ اجرای ممیزی و اصلاحات: ۲۷ ژوئیه ۲۰۲۶
- نسخه محیط تحلیل: Node.js `v22.16.0` و npm `10.9.2`

---

## ۱. خلاصه مدیریتی

عملیات بهینه‌سازی روی گلوگاه‌های کم‌ریسک و قابل‌برگشت انجام شد. تمرکز اصلی روی کاهش Waterfallهای JavaScript، جلوگیری از Mount مجدد Grid، کاهش پردازش‌های تکراری، جداکردن قابلیت‌های سنگین از Chunk اولیه، کاهش Re-renderهای سراسری و شروع سریع‌تر درخواست‌های اولیه بود.

هیچ Endpoint، Payload، مدل Backend، مسیر صفحه، متن رابط کاربری، ترتیب ستون، فیلتر، Export، Permission، WebSocket یا رفتار CRUD تغییر داده نشد.

مهم‌ترین نتایج ساختاری اندازه‌گیری‌شده:

| معیار استاتیک | نسخه اولیه | نسخه اصلاح‌شده | توضیح |
|---|---:|---:|---|
| Dynamic Importهای شناسایی‌شده | ۲۹ | ۶۱ | Modalها و قابلیت‌های سنگین فقط هنگام نیاز بارگذاری می‌شوند. |
| Bindingهای صریح `getRowId` | ۱۴ | ۳۰ | هویت پایدار ردیف‌ها برای Refresh و Diff بهتر شده است. |
| `useEffect`های شناسایی‌شده | ۲۲۳ | ۲۲۲ | چند تأخیر مصنوعی و Effect اضافی حذف شد. |
| آزمون Regression اختصاصی | — | ۲۸ از ۲۸ موفق | آزمون‌های متنی و معماری کم‌ریسک. |
| خطای نحوی TypeScript جدید | — | صفر | با کامپایلر سراسری و مقایسه با نسخه اولیه. |
| خطای جدید غیرمرتبط با نبود Dependency | — | صفر | ۲۰ خطای جدید فقط به Importهای جدید و نبود `node_modules` مربوط‌اند. |

اندازه Bundle نهایی، زمان Build، Lighthouse و زمان واقعی Routeها اندازه‌گیری نشد؛ زیرا `npm ci` سه بار با خطای صریح `E503 Service Temporarily Unavailable` از Registry داخلی شکست خورد. بنابراین در این گزارش هیچ ادعای درصدی درباره Bundle یا زمان مرورگر ارائه نشده است.

---

## ۲. اصلاحات اصلی اعمال‌شده

### ۲.۱ حذف Waterfall تب ثبت تردد

در صفحه حضور و غیاب، تب پیش‌فرض Check-in قبلاً پس از Chunk صفحه، یک Chunk جداگانه برای Tab و سپس Chunk دیگری برای AG Grid دریافت می‌کرد. اکنون:

- تب پیش‌فرض Check-in به‌صورت مستقیم Import می‌شود.
- تب‌های غیرفعال همچنان Dynamic باقی مانده‌اند.
- AG Grid موردنیاز Check-in داخل همان Tab به‌صورت مستقیم Import می‌شود.
- Modalهای سنگین Check-in فقط هنگام بازشدن Render می‌شوند.
- Request قبلی هنگام تغییر فیلتر Abort می‌شود.
- درخواست‌های هم‌زمان یکسان Deduplicate می‌شوند.
- Lookup رکورد هنگام کلیک از `Array.find` به `Map` تبدیل شد.

خروجی بصری و رفتار فیلتر، Pagination، Export و Modalها حفظ شده است.

### ۲.۲ جلوگیری از Mount مجدد AG Grid

در صفحات Buildings، Sections و Rooms، تغییر `key` باعث Destroy و Mount کامل Grid می‌شد. این رفتار حذف شد تا:

- Grid Instance حفظ شود.
- Scroll و Column State کمتر از بین برود.
- Listenerها و ResizeObserverها دوباره ساخته نشوند.
- Refresh داده با Diff داخلی Grid انجام شود.

`dataVersion` برای Error Boundary و قابلیت‌های موجود حفظ شده است.

### ۲.۳ هویت پایدار ردیف‌ها

`getRowId` به جدول‌های اصلی اضافه شد، از جمله:

- Check-in
- Employees
- Payroll
- Shift
- Leave
- Timesheet
- Personnel Requests
- Users
- Create Person
- Buildings
- Sections
- Rooms
- Cameras
- گزارش‌های قدیمی مبتنی بر Wrapper قبلی AG Grid

Wrapper قدیمی `AGGridTable.tsx` نیز اکنون Prop مربوط به `getRowId` را پشتیبانی می‌کند.

### ۲.۴ جداکردن Modalهای سنگین از Bundle اولیه

Modalهای زیر به Dynamic Import واقعی تبدیل شدند و فقط هنگام بازبودن وارد Tree می‌شوند:

- PersonModal
- ImageModal
- ImportModal
- LogDetailModal
- RequestModal
- ShiftModal
- ShiftPersonnelModal
- CameraModal
- StaticVideoModal
- UserModal
- ChangePasswordModal
- BuildingModal
- SectionModal
- CreateAreaRoomModal
- RoomPolygonModal
- RoomAccessManagerModal
- GrantMultipleAccessModal
- TaskConfigModal
- TimelineModal
- ManagementModal

نکته مهم: صرف استفاده از `dynamic()` کافی نبود؛ در نسخه اصلاح‌شده Component بسته اصلاً Render نمی‌شود تا Chunk آن نیز در لود اولیه درخواست نشود.

### ۲.۵ Lazy Load واقعی تشخیص چهره و Chart

- Import استاتیک `face-api.js` حذف شد.
- کتابخانه فقط هنگام اجرای واقعی فرایند تشخیص چهره بارگذاری می‌شود.
- مدل‌های تشخیص همچنان با همان مسیر و همان رفتار قبلی استفاده می‌شوند.
- `ag-charts-enterprise` و Integrated Charts از Registration اولیه AG Grid خارج شدند.
- ماژول Chart هنگام اولین عملیات «ساخت نمودار» Import و Register می‌شود.
- قابلیت نمودار حذف نشده است.

### ۲.۶ بهینه‌سازی AuthProvider

بدون تغییر API عمومی Context:

- Callbackها با Reference پایدار ساخته شدند.
- مقدار Context با `useMemo` پایدار شد.
- Refresh Tokenهای هم‌زمان یک Promise مشترک دارند.
- GETهای هم‌زمان و کاملاً یکسان، در زمان اجرای مشترک Deduplicate می‌شوند.
- هر مصرف‌کننده `Response.clone()` مستقل دریافت می‌کند.
- Cache ماندگار یا Stale Data اضافه نشد.
- Cacheهای in-flight هنگام Logout پاک می‌شوند.
- دریافت پروفایل بدون `setTimeout(0)` آغاز می‌شود.
- Loading سراسری Update Profile و Change Password برای حفظ رفتار نسخه اصلی نگه داشته شد.

### ۲.۷ حذف پردازش‌های O(n×m)

در Buildings و Sections اتصال Parent/Child قبلاً با `map + filter/find` تکراری انجام می‌شد. اکنون داده‌ها یک‌بار در `Map` گروه‌بندی می‌شوند.

همین الگو برای تعامل‌های جدول‌های زیر نیز استفاده شد:

- Check-in
- Employees
- Payroll
- Shift
- Personnel Requests
- Users
- Create Person
- AG Report Table
- Task Management Sources

### ۲.۸ Cache کردن Formatterهای تاریخ و عدد

ساخت مکرر `Intl.DateTimeFormat` و `Intl.NumberFormat` از مسیرهای پرتکرار خارج شد:

- Timesheet
- Fire Logs
- Plate Logs
- Car Plates
- Model Exports
- Logs Table
- Personnel Requests
- Leave
- Person Cards

`dateUtils` یک Cache محدود ۲۰۴۸ موردی دارد تا خروجی فعلی حفظ شود و حافظه نامحدود رشد نکند.

### ۲.۹ بهینه‌سازی تصاویر

بدون تغییر URL، Crop یا Placeholder:

- برای Thumbnailهای خارج Viewport، `loading="lazy"` اضافه شد.
- برای تصاویر مناسب، `decoding="async"` اضافه شد.
- Candidateهای تصویر در PersonCard Memo شدند.
- Component کارت شخص Memo شد.
- تصویرهای Modal فقط هنگام بازبودن Modal وارد Tree می‌شوند.

تصویر Live Video عمداً Lazy نشد تا رفتار Stream و Frame Rendering تغییر نکند.

### ۲.۱۰ بهینه‌سازی Video و Task Cards

- `VideoPlayer` Memo شد.
- Styleها و Menu Itemهای مشتق‌شده Memo شدند.
- Cleanupهای URL، Listener و Connection موجود حفظ شد.
- `TaskCard` با Comparator کنترل‌شده Memo شد.
- انتخاب یک Task دیگر باعث Re-render غیرضروری تمام Previewهای ویدئویی نمی‌شود.
- Lookup منبع Task با Index پایدار انجام می‌شود.

### ۲.۱۱ شروع سریع‌تر درخواست‌های اولیه

تأخیر مصنوعی `setTimeout(..., 0)` از درخواست اولیه صفحات زیر حذف شد:

- Dashboard
- Fire Logs
- Car Plates
- Model Exports
- Plate Logs
- Logs Table
- Auth Profile Hydration

تأخیر ۲۵۰ تا ۳۰۰ میلی‌ثانیه مصنوعی نیز از Buildings و Leave حذف شد. Debounceهای واقعی Search/Filter که برای جلوگیری از Request زیاد لازم بودند حفظ شدند.

### ۲.۱۲ CSS جدول

`agGridTable.css` از Root Layout خارج و کنار Entry Point جدول قرار گرفت. در نتیجه صفحات بدون Grid نباید در Chunk اولیه خود CSS اختصاصی جدول را دریافت کنند.

این کار در App Router مجاز است و CSS پس از اولین ورود به یک Route جدول‌دار ممکن است برای ادامه Session باقی بماند؛ اما مسیر اولیه صفحات بدون جدول سبک‌تر می‌شود.

---

## ۳. نتایج بنچمارک مصنوعی

این اعداد با Node.js و داده Mock اندازه‌گیری شده‌اند و معادل زمان مرورگر یا Production نیستند.

### گروه‌بندی Parent/Child

| داده | روش قبلی `map + filter` | روش Map | نسبت تقریبی |
|---|---:|---:|---:|
| ۱٬۰۰۰ Parent / ۱٬۰۰۰ Child | ۷.۲۵۵ ms | ۰.۳۳۳ ms | حدود ۲۱.۸ برابر |
| ۵٬۰۰۰ Parent / ۱۰٬۰۰۰ Child | ۱۷۷.۱۰۷ ms | ۱.۲۱۷ ms | حدود ۱۴۵.۵ برابر |

### Formatter تاریخ برای ۱۰۰٬۰۰۰ مقدار

| روش | زمان |
|---|---:|
| ساخت Formatter برای هر آیتم | ۵٬۷۰۴.۴۲۶ ms |
| استفاده از Formatter مشترک | ۸۲.۰۶۶ ms |

نسبت مصنوعی این آزمایش حدود ۶۹.۵ برابر است. این عدد نباید به‌عنوان افزایش سرعت کل سایت تفسیر شود؛ فقط هزینه ساخت مکرر `Intl` را نشان می‌دهد.

---

## ۴. مواردی که عمداً انجام نشد

### تبدیل همه صفحات به Server Component

پروژه به Token مرورگر، Auth Context و APIهای Client وابستگی گسترده دارد. مهاجرت سراسری بدون Build و تست Backend ریسک Flash داده بدون مجوز، شکست Permission و تغییر خروجی دارد. بنابراین فقط Client Boundaryهای سنگین کوچک‌تر شدند.

### Route Group و Layout پایدار سراسری

انتقال تمام صفحات به `(dashboard)/layout.tsx` مستلزم جابه‌جایی گسترده فایل‌ها و حذف `Layout` از ده‌ها صفحه بود. بدون Build، Playwright و سه Role واقعی، این تغییر ریسک بالایی داشت و انجام نشد.

### تقسیم کامل AG Grid به Lite/Enterprise/Analytics

Chart به‌صورت Lazy جدا شد، اما بقیه ماژول‌های Enterprise فعلاً باقی ماندند؛ زیرا ویژگی‌های Pivot، Grouping، Sidebar، Excel و Saved Views در API پیش‌فرض کامپوننت فعال‌اند. تقسیم کامل بدون Bundle Build و Regression مرورگری ممکن است قابلیت موجود را حذف کند.

### Cache ماندگار داده API

فقط In-flight Deduplication اضافه شد. TTL Cache سراسری برای داده عملیاتی اضافه نشد تا داده قدیمی، Permission اشتباه یا خروجی متفاوت ایجاد نشود.

### Web Worker سراسری

داده فعلی صفحات عمدتاً حداکثر ۵۰۰ یا ۱۰۰۰ رکورد است. Worker برای این حجم ممکن است هزینه Clone بیشتری از سود آن داشته باشد. Worker فقط باید پس از Profiling واقعی اضافه شود.

### نمایش کامل میلیون‌ها رکورد در مرورگر

بدون تغییر Backend، مرورگر همچنان محدود به Response موجود API است. Virtualization مشکل DOM را حل می‌کند، اما Download، JSON Parse، حافظه و Search روی کل دیتاست را حل نمی‌کند. نسخه فعلی برای دریافت کامل میلیون‌ها رکورد در ۱ تا ۳ ثانیه ادعایی ندارد.

---

## ۵. ریسک Regression و وضعیت کنترل

| حوزه | ریسک | اقدام کنترلی |
|---|---|---|
| Auth و Refresh Token | متوسط | Public API حفظ شد؛ Loadingهای اصلی بازگردانده شد؛ Refresh مشترک است. |
| Permission | کم | هیچ شرط Permission یا Role تغییر نکرد. |
| AG Grid | متوسط | قابلیت‌ها حذف نشدند؛ ۲۸ تست Regression؛ `getRowId` اضافه شد. |
| Modalها | متوسط | فقط زمان Mount تغییر کرد؛ Props و محتوای فرم ثابت ماند. |
| Chart | متوسط | اولین استفاده نیازمند Dynamic Module Registration است؛ Build مرورگری لازم است. |
| Dark Mode و RTL | کم | CSS و Theme Tokenها تغییر ماهوی نکردند. |
| Video/WebSocket | کم تا متوسط | UI و Connection API ثابت؛ Component Memo شده است. |
| تصاویر | کم | فقط Decode/Lazy Loading برای تصاویر مناسب اضافه شد. |
| CRUD | کم | Endpoint، Payload و Handlerهای اصلی بدون تغییرند. |

---

## ۶. معیارهای قبولی پیشنهادی در محیط واقعی

پس از نصب Dependency و اتصال Backend، این مسیرها باید اندازه‌گیری شوند:

1. Dashboard Cold/Warm
2. Attendance → Check-in
3. تغییر سریع بین Check-in و Timesheet
4. Filter و Refresh Check-in
5. Buildings/Sections/Rooms بعد از CRUD
6. Cameras و بازکردن CameraModal
7. Create Person و اولین بازکردن PersonModal
8. Logs و اولین بازکردن LogDetailModal
9. Task Management و انتخاب چند کارت
10. Video Wall با چند Stream

بودجه پیشنهادی:

| معیار | هدف |
|---|---:|
| نمایش Shell Route در حالت Warm | کمتر از ۱۵۰ ms |
| اولین داده مفید | کمتر از ۳ ثانیه با API هدف |
| INP | کمتر از ۲۰۰ ms |
| LCP | کمتر از ۲.۵ ثانیه |
| CLS | کمتر از ۰.۱ |
| Long Task | کمتر از ۵۰ ms |
| React Commit اصلی | کمتر از ۱۰۰ ms |
| Heap صفحه عادی | کمتر از ۲۰۰ MB |
| Heap صفحه سنگین | کمتر از ۳۵۰ MB |

---

## ۷. نتیجه نهایی

نسخه تحویلی یک بهینه‌سازی گسترده Frontend-only با رویکرد محافظه‌کارانه است:

- مسیرها و UI حفظ شده‌اند.
- Backend و API Contract دست‌نخورده‌اند.
- بار اولیه قابلیت‌های سنگین کاهش یافته است.
- Gridها کمتر Remount می‌شوند.
- هویت ردیف‌ها پایدارتر است.
- Requestهای هم‌زمان تکراری کمتر شده‌اند.
- پردازش‌های خطی و O(n×m) در مسیرهای پرتردد کاهش یافته‌اند.
- Formatterها و تصاویر سبک‌تر مدیریت می‌شوند.

اندازه‌گیری نهایی Browser و Bundle باید در محیطی انجام شود که `npm ci`، Backend، WebSocket، AG Grid License و حساب‌های Role واقعی در دسترس باشند.

---

## ۱۰. اعتبارسنجی بسته تحویلی

نسخه ZIP نهایی در پوشه‌ای مستقل Extract شد و Manifest تمام فایل‌ها بررسی شد. هر ۳۲۷ فایل ثبت‌شده هش صحیح داشتند و مجموعه آزمون Regression از داخل همان خروجی Extractشده با نتیجه `28/28` موفق اجرا شد. فایل‌های موقت، Dependencyهای نصب‌شده، Build Cache و Environment خصوصی وارد بسته نشده‌اند.
