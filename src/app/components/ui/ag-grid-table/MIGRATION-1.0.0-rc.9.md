# Migration — 1.0.0-rc.9

## Breaking changes

ندارد.

## پیشنهاد مهم

اگر در pageها مقدارهای ثابت مثل زیر دارید:

```tsx
rowHeight={64}
headerHeight={48}
visualDensity="spacious"
```

برای صفحات 1920×1080 و لپ‌تاپ بهتر است حذف شوند یا `visualDensity="comfortable"` استفاده شود. نسخه rc.9 حتی مقدارهای ثابت را هم responsive scale می‌کند، اما بهترین UX وقتی است که صفحه ارتفاع ردیف را قفل نکند.

## Upgrade checklist

- Replace `src/app/components/ui/ag-grid-table` with the rc.9 folder.
- On pages that pass `rowHeight`, `headerHeight` and `visualDensity="spacious"`, prefer removing fixed heights or using `visualDensity="comfortable"`.
- Test the page at 3440×1440 and 1920×1080.
- Run `npm run typecheck` and `npm run build` in the host app.
