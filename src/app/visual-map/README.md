# visual-map

این پوشه باید مستقیماً داخل `src/app/visual-map` قرار بگیرد.

ساختار نهایی:

visual-map/
├── page.tsx
├── types.ts
├── components/
│   ├── BuildingOverview.tsx
│   ├── FloorSetupView.tsx
│   ├── InspectorPanel.tsx
│   ├── LiveCameraPreview.tsx
│   ├── MapHandles.tsx
│   ├── ResourceSidebar.tsx
│   ├── RoomNameDialog.tsx
│   └── VisualMapStyles.tsx
└── utils/
    └── mapUtils.ts

هیچ فولدر جداگانه‌ای کنار `app` لازم نیست.

تغییرات این نسخه:
- اضافه‌شدن حذف طبقه با تأیید
- جلوگیری از حذف آخرین طبقه
- حذف داده‌های همان طبقه هنگام حذف طبقه
- حذف کامل کادر بزرگ ساختمان از Canvas
- حفظ بخش‌ها، دوربین‌ها، اتاق‌ها، دیوارها، 2D/3D، Walkthrough و Live View
- ماژولارشدن صفحه و جداشدن UI/Types/Utils/Styles
