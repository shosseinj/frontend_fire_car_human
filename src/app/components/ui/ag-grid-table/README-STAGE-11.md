# Stage 11 — Distribution Governance Ready

این مرحله پکیج را از حالت «CI-ready» به حالت آماده‌تر برای توزیع داخلی و انتشار کنترل‌شده تبدیل می‌کند.

## تغییرات اصلی

- تغییر نام package از placeholder به `@nikan/ag-grid-table`
- ارتقای نسخه به `1.0.0-stage.11`
- تغییر stage به `distribution-governance-ready`
- حذف مانع publish با `private: false`
- حفظ انتشار محدود با `publishConfig.access = restricted`
- فعال‌سازی `publishConfig.provenance = true`
- اضافه شدن `engines` برای Node.js و npm
- اضافه شدن اسکریپت‌های release/publish:
  - `quality:api`
  - `quality:release`
  - `release:dry-run`
  - `publish:dry-run`
  - `publish:internal`
  - `prepublishOnly`
- اضافه شدن workflow انتشار دستی:
  - `.github/workflows/ag-grid-table-publish.yml`
- ارتقای CI به تست روی Node 20 و 22 و `npm pack --dry-run`
- اضافه شدن public API verification مستقل:
  - `scripts/check-public-api.mjs`
- اضافه شدن فایل‌های حاکمیتی و پشتیبانی:
  - `RELEASE-PROFILE.md`
  - `API-SURFACE.md`
  - `SECURITY.md`
  - `SUPPORT.md`
  - `CONTRIBUTING.md`
  - `.npmrc.example`

## مسیر انتشار پیشنهادی

```bash
npm ci
npm run quality
npm run build
npm run release:dry-run
npm run publish:dry-run
npm run publish:internal
```

در CI/CD، انتشار واقعی بهتر است فقط از workflow دستی `Publish AGGridTable` و با environment محافظت‌شده `npm-internal` انجام شود.

## نکته Registry

فایل `.npmrc.example` یک نمونه آماده برای scope `@nikan` دارد. اگر registry داخلی شما GitHub Packages، Verdaccio، Nexus یا Artifactory است، URL registry را در همان فایل و تنظیمات CI تغییر دهید.

## وضعیت فعلی

این نسخه برای انتشار داخلی کنترل‌شده آماده‌تر است، اما قبل از publish واقعی باید موارد زیر در پروژه میزبان بررسی شوند:

- نصب dependencyهای واقعی React و AG Grid
- اجرای کامل `npm run quality`
- اجرای build واقعی با `tsup`
- تست UI در اپلیکیشن میزبان
- بررسی لایسنس AG Grid Enterprise در محیط runtime
