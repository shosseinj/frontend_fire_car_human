// src/components/ui/ag-grid-table/styles.ts

export const GRID_STYLES = (rowHeight: number, headerHeight: number) => `
@font-face { font-family: 'Vazir Light UI'; src: local('Vazir Light UI'), local('Vazir Light'), local('Vazirmatn Light'), url('https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/fonts/webfonts/Vazirmatn-Light.woff2') format('woff2'); font-weight: 300; font-style: normal; font-display: swap; }
@font-face { font-family: 'Vazir Light UI'; src: local('Vazir UI'), local('Vazir'), local('Vazirmatn Regular'), url('https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/fonts/webfonts/Vazirmatn-Regular.woff2') format('woff2'); font-weight: 400; font-style: normal; font-display: swap; }
@font-face { font-family: 'Vazir Light UI'; src: local('Vazir Medium'), local('Vazirmatn Medium'), url('https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/fonts/webfonts/Vazirmatn-Medium.woff2') format('woff2'); font-weight: 500; font-style: normal; font-display: swap; }
@font-face { font-family: 'Vazir Light UI'; src: local('Vazir Bold'), local('Vazirmatn Bold'), url('https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/fonts/webfonts/Vazirmatn-Bold.woff2') format('woff2'); font-weight: 700; font-style: normal; font-display: swap; }
@font-face { font-family: 'Vazir'; src: local('Vazir Thin'), local('Vazirmatn Thin'), url('https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/fonts/webfonts/Vazirmatn-Thin.woff2') format('woff2'); font-weight: 100; font-style: normal; font-display: swap; }
@font-face { font-family: 'Vazir'; src: local('Vazir Light'), local('Vazirmatn Light'), url('https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/fonts/webfonts/Vazirmatn-Light.woff2') format('woff2'); font-weight: 300; font-style: normal; font-display: swap; }
@font-face { font-family: 'Vazir'; src: local('Vazir'), local('Vazirmatn Regular'), url('https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/fonts/webfonts/Vazirmatn-Regular.woff2') format('woff2'); font-weight: 400; font-style: normal; font-display: swap; }
@font-face { font-family: 'Vazir'; src: local('Vazir Medium'), local('Vazirmatn Medium'), url('https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/fonts/webfonts/Vazirmatn-Medium.woff2') format('woff2'); font-weight: 500; font-style: normal; font-display: swap; }
@font-face { font-family: 'Vazir'; src: local('Vazir Bold'), local('Vazirmatn Bold'), url('https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/fonts/webfonts/Vazirmatn-Bold.woff2') format('woff2'); font-weight: 700; font-style: normal; font-display: swap; }
@font-face { font-family: 'Vazir'; src: local('Vazir Black'), local('Vazirmatn Black'), url('https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/fonts/webfonts/Vazirmatn-Black.woff2') format('woff2'); font-weight: 900; font-style: normal; font-display: swap; }
/* =========================================================
  🎨 AG-GRID CUSTOM THEME — هماهنگ با Design System
  Light + Dark + Context Menu + Pivot Panel
  ========================================================= */

.ag-theme-alpine-custom {
  /* ---------- Typography ---------- */
  --ag-font-size: var(--ag-grid-table-font-size, 16px);
  --ag-font-family: var(--ag-grid-table-font-family, "Vazir Light UI", "Vazir", "Vazirmatn", Tahoma, Arial, system-ui, sans-serif);
  --ag-grid-table-header-font-size: var(--ag-grid-table-header-font-size-custom, 17px);
  --ag-row-height: ${rowHeight}px;
  --ag-header-height: ${headerHeight}px;
  --ag-cell-horizontal-padding: var(--ag-grid-table-cell-horizontal-padding, 16px);
  --ag-grid-size: var(--ag-grid-table-grid-size, 6px);
  --ag-grid-table-body-font-weight: 300;

  /* ---------- Host Theme Bridge ---------- */
  --ag-grid-table-theme-accent: var(--accent, var(--ag-grid-table-accent, #6366f1));
  --ag-grid-table-theme-accent-foreground: var(--accent-foreground, var(--ag-grid-table-accent-foreground, #ffffff));
  --ag-grid-table-header-text-dynamic: color-mix(in srgb, var(--ag-grid-table-theme-accent-foreground) 84%, var(--ag-grid-table-theme-text) 16%);
  --ag-grid-table-panel-text-dynamic: color-mix(in srgb, var(--ag-grid-table-header-text-dynamic) 78%, var(--ag-grid-table-theme-accent) 22%);
  --ag-grid-table-theme-accent-soft: var(--accent-soft, rgba(var(--accent-rgb, 99, 102, 241), 0.12));
  --ag-grid-table-theme-accent-softer: rgba(var(--accent-rgb, 99, 102, 241), 0.07);
  --ag-grid-table-theme-accent-glow: var(--accent-glow, rgba(var(--accent-rgb, 99, 102, 241), 0.24));
  --ag-grid-table-theme-surface: var(--card-bg, var(--ag-grid-table-light-surface, #ffffff));
  --ag-grid-table-theme-muted-surface: var(--hover-bg, var(--ag-grid-table-light-muted-surface, #f8fafc));
  --ag-grid-table-theme-text: var(--foreground, var(--ag-grid-table-light-text, #334155));
  --ag-grid-table-theme-muted-text: var(--text-secondary, var(--ag-grid-table-light-muted-text, #64748b));
  --ag-grid-table-theme-border: var(--card-border, var(--ag-grid-table-light-border, #e2e8f0));
  --ag-grid-table-theme-row-hover: var(--hover-bg, var(--ag-grid-table-light-row-hover, #f1f5f9));
  --ag-grid-table-theme-row-selected: var(--accent-soft, var(--ag-grid-table-light-selected-row, rgba(99, 102, 241, 0.12)));

  /* ---------- Range Selection ---------- */
  --ag-range-selection-border-color: var(--ag-grid-table-theme-accent);
  --ag-range-selection-background-color: var(--ag-grid-table-theme-accent-soft);
  --ag-range-selection-background-color-2: rgba(var(--accent-rgb, 99, 102, 241), 0.15);
  --ag-range-selection-background-color-3: rgba(var(--accent-rgb, 99, 102, 241), 0.20);
  --ag-range-selection-background-color-4: rgba(var(--accent-rgb, 99, 102, 241), 0.25);
  --ag-fill-handle-color: var(--ag-grid-table-theme-accent);

  /* ---------- Context Menu Variables ---------- */
  --ctx-bg: color-mix(in srgb, var(--ag-grid-table-theme-surface) 94%, transparent);
  --ctx-fg: var(--ag-grid-table-theme-text);
  --ctx-fg-muted: var(--ag-grid-table-theme-muted-text);
  --ctx-border: var(--ag-grid-table-theme-border);
  --ctx-hover: var(--ag-grid-table-theme-row-hover);
  --ctx-accent: var(--ag-grid-table-theme-accent);
  --ctx-accent-soft: var(--ag-grid-table-theme-accent-soft);
  --ctx-shadow: var(--ag-grid-table-shadow, 0 20px 40px -12px rgba(15, 23, 42, 0.16));
  --ctx-separator: var(--ag-grid-table-theme-border);
  --ctx-shortcut-bg: var(--ag-grid-table-theme-accent-soft);

  /* ---------- AG Grid Colors ---------- */
  --ag-header-background-color: var(--ag-grid-table-theme-accent);
  --ag-header-foreground-color: var(--ag-grid-table-header-text-dynamic);
  --ag-background-color: var(--ag-grid-table-theme-surface);
  --ag-foreground-color: var(--ag-grid-table-theme-text);
  --ag-secondary-foreground-color: var(--ag-grid-table-theme-muted-text);
  --ag-border-color: var(--ag-grid-table-theme-border);
  --ag-row-hover-color: var(--ag-grid-table-theme-row-hover);
  --ag-selected-row-background-color: var(--ag-grid-table-theme-row-selected);
  --ag-alternate-background-color: var(--ag-grid-table-theme-muted-surface);
  --ag-checkbox-background-color: var(--ag-grid-table-theme-surface);
  --ag-checkbox-unchecked-color: var(--ag-grid-table-theme-muted-text);
  --ag-menu-background-color: var(--ctx-bg);
  --ag-menu-foreground-color: var(--ctx-fg);
  --ag-menu-border-color: var(--ctx-border);
  --ag-panel-background-color: var(--ag-grid-table-theme-surface);
  --ag-panel-border-color: var(--ag-grid-table-theme-border);
  --ag-input-focus-border-color: var(--ag-grid-table-theme-accent);

  /* ---------- Floating Filter ---------- */
  --ag-floating-filter-bg: rgba(var(--accent-rgb, 99, 102, 241), 0.16);
  --ag-floating-filter-border: rgba(255, 255, 255, 0.30);
  --ag-floating-filter-text: var(--ag-grid-table-header-text-dynamic);
  --ag-floating-filter-placeholder: color-mix(in srgb, var(--ag-grid-table-header-text-dynamic) 68%, transparent);
}

/* =========================================================
  🔤 اعمال فونت وزیرمتن به صورت قطعی + حفظ فونت آیکون‌ها
  ========================================================= */
.ag-theme-alpine-custom,
.ag-theme-alpine-custom *:not(.ag-icon):not(.ag-icon-wrapper) {
  font-family: var(--ag-font-family) !important;
}

/* اعمال فونت روی کروم اصلی، Pivot سفارشی و Chart wrapper بدون خراب‌کردن آیکون‌ها */
.ag-grid-table-root,
.ag-grid-table-root *:not(.ag-icon):not(.ag-icon-wrapper):not(svg):not(path),
.ag-grid-table-pivot-workspace,
.ag-grid-table-pivot-workspace *:not(.ag-icon):not(.ag-icon-wrapper):not(svg):not(path),
.ag-grid-table-chart-root,
.ag-grid-table-chart-root *:not(svg):not(path) {
  font-family: var(--ag-font-family, "Vazir Light UI", "Vazir", "Vazirmatn", Tahoma, Arial, system-ui, sans-serif) !important;
}

.ag-theme-alpine-custom .ag-header-cell-text,
.ag-theme-alpine-custom .ag-header-group-text {
  font-family: var(--ag-font-family) !important;
  font-size: var(--ag-grid-table-header-font-size) !important;
  font-weight: 700;
  letter-spacing: 0;
}

.ag-theme-alpine-custom .ag-paging-panel,
.ag-theme-alpine-custom .ag-menu,
.ag-theme-alpine-custom .ag-tooltip,
.ag-theme-alpine-custom .ag-status-bar,
.ag-theme-alpine-custom .ag-side-bar,
.ag-theme-alpine-custom .ag-tool-panel-wrapper,
.ag-theme-alpine-custom .ag-floating-filter-input,
.ag-theme-alpine-custom .ag-input-field-input {
  font-family: var(--ag-font-family) !important;
  font-size: var(--ag-font-size) !important;
}

/* بازگرداندن فونت و سایز اصلی آیکون‌های AG Grid */
.ag-theme-alpine-custom .ag-icon,
.ag-theme-alpine-custom .ag-icon::before,
.ag-theme-alpine-custom .ag-icon::after {
  font-family: var(--ag-icon-font-family, "agFont") !important;
  font-size: var(--ag-icon-size, 16px) !important;
  line-height: 1 !important;
}

/* اعمال قطعی فونت و سایز به بدنه جدول و سلول‌ها */
.ag-theme-alpine-custom .ag-cell,
.ag-theme-alpine-custom .ag-cell-value,
.ag-theme-alpine-custom .ag-row,
.ag-theme-alpine-custom .ag-body-viewport,
.ag-theme-alpine-custom .ag-center-cols-viewport {
  font-family: var(--ag-font-family) !important;
  font-size: var(--ag-font-size) !important;
}

/* =========================================================
  🌙 / ☀️ HOST THEME MODE BRIDGE
  ========================================================= */
html.dark .ag-theme-alpine-custom,
.dark .ag-theme-alpine-custom,
body.dark .ag-theme-alpine-custom,
.ag-theme-alpine-custom.dark-grid {
  --ag-grid-table-theme-surface: var(--card-bg, var(--ag-grid-table-dark-surface, #0f172a));
  --ag-grid-table-theme-muted-surface: var(--hover-bg, var(--ag-grid-table-dark-muted-surface, #1e293b));
  --ag-grid-table-theme-text: var(--foreground, var(--ag-grid-table-dark-text, #e2e8f0));
  --ag-grid-table-theme-muted-text: var(--text-secondary, var(--ag-grid-table-dark-muted-text, #94a3b8));
  --ag-grid-table-theme-border: var(--card-border, var(--ag-grid-table-dark-border, #334155));
  --ag-grid-table-theme-row-hover: var(--hover-bg, var(--ag-grid-table-dark-row-hover, rgba(255,255,255,0.06)));
  --ag-grid-table-theme-row-selected: var(--accent-soft, var(--ag-grid-table-dark-selected-row, rgba(99, 102, 241, 0.20)));
  --ag-floating-filter-bg: rgba(255, 255, 255, 0.08);
  --ag-floating-filter-border: rgba(255, 255, 255, 0.16);
  --ag-floating-filter-text: var(--ag-grid-table-header-text-dynamic);
  --ag-floating-filter-placeholder: rgba(255, 255, 255, 0.64);
  --ctx-bg: color-mix(in srgb, var(--ag-grid-table-theme-surface) 94%, transparent);
  --ctx-shadow: 0 20px 40px -12px rgba(0, 0, 0, 0.76), 0 8px 20px -8px rgba(0, 0, 0, 0.48);
}

html.light .ag-theme-alpine-custom,
.light .ag-theme-alpine-custom,
body.light .ag-theme-alpine-custom,
.ag-theme-alpine-custom.light-grid {
  --ag-grid-table-theme-surface: var(--card-bg, var(--ag-grid-table-light-surface, #ffffff));
  --ag-grid-table-theme-muted-surface: var(--hover-bg, var(--ag-grid-table-light-muted-surface, #f8fafc));
  --ag-grid-table-theme-text: var(--foreground, var(--ag-grid-table-light-text, #334155));
  --ag-grid-table-theme-muted-text: var(--text-secondary, var(--ag-grid-table-light-muted-text, #64748b));
  --ag-grid-table-theme-border: var(--card-border, var(--ag-grid-table-light-border, #e2e8f0));
  --ag-grid-table-theme-row-hover: var(--hover-bg, var(--ag-grid-table-light-row-hover, #f1f5f9));
  --ag-grid-table-theme-row-selected: var(--accent-soft, var(--ag-grid-table-light-selected-row, rgba(99, 102, 241, 0.12)));
  --ctx-bg: color-mix(in srgb, var(--ag-grid-table-theme-surface) 96%, transparent);
  --ctx-shadow: 0 20px 40px -12px rgba(15, 23, 42, 0.16), 0 8px 20px -8px rgba(15, 23, 42, 0.08);
}


/* =========================================================
  🖱️ خوانایی و تعاملات جدول: hover / click / focus / selected
  ========================================================= */
.ag-theme-alpine-custom .ag-row {
  transition: background-color 160ms ease, color 160ms ease, box-shadow 160ms ease;
}

.ag-theme-alpine-custom .ag-row-hover:not(.ag-row-selected),
.ag-theme-alpine-custom .ag-row:hover:not(.ag-row-selected) {
  background-color: color-mix(in srgb, var(--ag-grid-table-theme-row-hover) 86%, var(--ag-grid-table-theme-accent) 14%) !important;
}

.ag-theme-alpine-custom .ag-row-selected {
  background-color: var(--ag-grid-table-theme-row-selected) !important;
  box-shadow: inset 3px 0 0 var(--ag-grid-table-theme-accent);
}

[dir="rtl"] .ag-theme-alpine-custom .ag-row-selected,
.ag-theme-alpine-custom[dir="rtl"] .ag-row-selected {
  box-shadow: inset -3px 0 0 var(--ag-grid-table-theme-accent);
}

.ag-theme-alpine-custom .ag-cell,
.ag-theme-alpine-custom .ag-full-width-row .ag-cell-wrapper {
  color: var(--ag-grid-table-theme-text) !important;
  font-weight: var(--ag-grid-table-body-font-weight, 300);
  line-height: 1.7;
}

.ag-theme-alpine-custom .ag-cell-focus,
.ag-theme-alpine-custom .ag-cell.ag-cell-focus:not(.ag-cell-range-selected):focus-within {
  border-color: var(--ag-grid-table-theme-accent) !important;
  box-shadow: inset 0 0 0 1px var(--ag-grid-table-theme-accent), 0 0 0 3px var(--ag-grid-table-theme-accent-soft) !important;
}

.ag-theme-alpine-custom .ag-header-cell,
.ag-theme-alpine-custom .ag-header-group-cell {
  color: var(--ag-header-foreground-color) !important;
}

.ag-theme-alpine-custom .ag-floating-filter-input input,
.ag-theme-alpine-custom .ag-input-field-input {
  color: var(--ag-grid-table-theme-text) !important;
  caret-color: var(--ag-grid-table-theme-accent);
}

.ag-theme-alpine-custom .ag-floating-filter-button-button:hover,
.ag-theme-alpine-custom .ag-header-icon:hover,
.ag-theme-alpine-custom .ag-column-button:hover {
  color: var(--ag-grid-table-theme-accent-foreground) !important;
  opacity: 0.92;
}

.ag-grid-table-root button,
.ag-grid-table-pivot-workspace button,
.ag-grid-table-root [role="button"],
.ag-grid-table-pivot-workspace [role="button"] {
  transition: background-color 160ms ease, border-color 160ms ease, color 160ms ease, transform 120ms ease, box-shadow 160ms ease;
}

.ag-grid-table-root button:active,
.ag-grid-table-pivot-workspace button:active {
  transform: translateY(1px);
}

.ag-grid-table-root button:focus-visible,
.ag-grid-table-pivot-workspace button:focus-visible,
.ag-grid-table-root select:focus-visible,
.ag-grid-table-pivot-workspace select:focus-visible,
.ag-grid-table-root input:focus-visible,
.ag-grid-table-pivot-workspace input:focus-visible {
  outline: none;
  box-shadow: 0 0 0 3px var(--ag-grid-table-theme-accent-soft), 0 0 0 1px var(--ag-grid-table-theme-accent);
}

/* =========================================================
  🧭 Pivot سفارشی بازطراحی‌شده
  ========================================================= */
.ag-grid-table-pivot-redesign {
  --pivot-card-bg: color-mix(in srgb, var(--card-bg, #ffffff) 96%, var(--accent, #6366f1) 4%);
  --pivot-card-border: color-mix(in srgb, var(--card-border, #e2e8f0) 82%, var(--accent, #6366f1) 18%);
  --pivot-muted-bg: color-mix(in srgb, var(--hover-bg, #f8fafc) 88%, var(--accent, #6366f1) 12%);
  color: var(--foreground);
  background:
    radial-gradient(circle at top right, rgba(var(--accent-rgb, 99,102,241), 0.10), transparent 34rem),
    var(--card-bg);
}

.dark .ag-grid-table-pivot-redesign,
html.dark .ag-grid-table-pivot-redesign,
.ag-grid-table-pivot-redesign.dark-grid {
  --pivot-card-bg: color-mix(in srgb, var(--card-bg, #0f172a) 88%, white 4%);
  --pivot-card-border: color-mix(in srgb, var(--card-border, #334155) 78%, var(--accent, #6366f1) 22%);
  --pivot-muted-bg: color-mix(in srgb, var(--hover-bg, #1e293b) 86%, var(--accent, #6366f1) 14%);
}

.ag-grid-table-pivot-redesign .ag-grid-table-pivot-header {
  border-bottom: 1px solid var(--card-border);
  background: linear-gradient(135deg, color-mix(in srgb, var(--card-bg) 94%, var(--accent) 6%), var(--card-bg));
}

.ag-grid-table-pivot-builder {
  scrollbar-gutter: stable;
}

.ag-grid-table-pivot-intro {
  background: var(--pivot-card-bg) !important;
  border-color: var(--pivot-card-border) !important;
  box-shadow: 0 18px 40px -28px rgba(15, 23, 42, 0.45);
}

.ag-grid-table-pivot-steps > div {
  min-width: 0;
  border: 1px solid var(--pivot-card-border);
  border-radius: 24px;
  padding: 18px;
  background: var(--pivot-card-bg);
  box-shadow: 0 18px 42px -32px rgba(15, 23, 42, 0.38);
}

.ag-grid-table-pivot-step-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
  font-size: 0.90625rem;
  font-weight: 800;
  line-height: 1.6;
}

.ag-grid-table-pivot-step-index {
  display: inline-flex;
  width: 26px;
  height: 26px;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  background: var(--ag-grid-table-theme-accent-soft);
  color: var(--ag-grid-table-theme-accent);
  font-size: var(--app-font-size-xs);
  font-weight: 800;
}

.ag-grid-table-pivot-step-help {
  min-height: 38px;
  margin-bottom: 12px;
  font-size: var(--app-font-size-sm);
  line-height: 1.8;
}

.ag-grid-table-pivot-drop-zone {
  min-height: 66px;
  border-style: dashed !important;
  background: color-mix(in srgb, var(--pivot-muted-bg) 70%, var(--card-bg) 30%) !important;
}

.ag-grid-table-pivot-drop-zone:hover {
  border-color: var(--ag-grid-table-theme-accent) !important;
  box-shadow: 0 16px 34px -28px rgba(15, 23, 42, 0.45), 0 0 0 3px var(--ag-grid-table-theme-accent-soft) !important;
}

@media (max-width: 1024px) {
  .ag-grid-table-pivot-steps > div { padding: 15px; border-radius: 20px; }
  .ag-grid-table-pivot-step-help { min-height: auto; }
}


/* =========================================================
  ✅ Senior enterprise refinements: dynamic text, grouping and icons
  ========================================================= */
.ag-theme-alpine-custom .ag-header,
.ag-theme-alpine-custom .ag-header-row,
.ag-theme-alpine-custom .ag-header-cell,
.ag-theme-alpine-custom .ag-header-group-cell {
  background: linear-gradient(135deg, color-mix(in srgb, var(--ag-grid-table-theme-accent) 88%, var(--ag-grid-table-theme-surface) 12%), var(--ag-grid-table-theme-accent)) !important;
  color: var(--ag-header-foreground-color) !important;
}

.ag-theme-alpine-custom .ag-header-cell-text,
.ag-theme-alpine-custom .ag-header-group-text,
.ag-theme-alpine-custom .ag-header-cell-label,
.ag-theme-alpine-custom .ag-header-group-cell-label,
.ag-theme-alpine-custom .ag-floating-filter,
.ag-theme-alpine-custom .ag-floating-filter *:not(.ag-icon) {
  color: var(--ag-header-foreground-color) !important;
}

.ag-theme-alpine-custom .ag-side-bar,
.ag-theme-alpine-custom .ag-side-buttons {
  background: linear-gradient(180deg, color-mix(in srgb, var(--ag-grid-table-theme-accent) 82%, var(--ag-grid-table-theme-surface) 18%), var(--ag-grid-table-theme-accent)) !important;
}

.ag-theme-alpine-custom .ag-side-button,
.ag-theme-alpine-custom .ag-side-button-label,
.ag-theme-alpine-custom .ag-side-button-icon-wrapper,
.ag-theme-alpine-custom .ag-side-button .ag-icon {
  color: var(--ag-grid-table-panel-text-dynamic) !important;
  fill: currentColor !important;
}

.ag-theme-alpine-custom .ag-side-button:hover,
.ag-theme-alpine-custom .ag-selected .ag-side-button {
  background: color-mix(in srgb, var(--ag-grid-table-theme-accent-foreground) 16%, transparent) !important;
  color: var(--ag-grid-table-header-text-dynamic) !important;
}

.ag-theme-alpine-custom .ag-cell-wrapper.ag-row-group,
.ag-theme-alpine-custom .ag-group-value,
.ag-theme-alpine-custom .ag-group-child-count,
.ag-theme-alpine-custom .ag-row-group-leaf-indent,
.ag-theme-alpine-custom .ag-row-level-0.ag-row-group,
.ag-theme-alpine-custom .ag-row.ag-row-group,
.ag-theme-alpine-custom .ag-row-group-expanded,
.ag-theme-alpine-custom .ag-row-group-contracted {
  color: var(--ag-grid-table-theme-text) !important;
  font-weight: 700 !important;
}

.ag-theme-alpine-custom .ag-row-group,
.ag-theme-alpine-custom .ag-row.ag-row-level-0:has(.ag-cell-wrapper.ag-row-group),
.ag-theme-alpine-custom .ag-row.ag-row-level-1:has(.ag-cell-wrapper.ag-row-group) {
  background: color-mix(in srgb, var(--ag-grid-table-theme-muted-surface) 82%, var(--ag-grid-table-theme-accent) 18%) !important;
  border-inline-start: 4px solid var(--ag-grid-table-theme-accent) !important;
}

.ag-theme-alpine-custom .ag-row:has(.ag-cell-wrapper.ag-row-group):hover {
  background: color-mix(in srgb, var(--ag-grid-table-theme-row-hover) 70%, var(--ag-grid-table-theme-accent) 30%) !important;
}

.ag-theme-alpine-custom .ag-group-expanded .ag-icon,
.ag-theme-alpine-custom .ag-group-contracted .ag-icon,
.ag-theme-alpine-custom .ag-icon-tree-open,
.ag-theme-alpine-custom .ag-icon-tree-closed,
.ag-theme-alpine-custom .ag-icon-menu-alt {
  color: currentColor !important;
  opacity: 1 !important;
  font-size: 1.25rem !important;
  width: 20px !important;
  height: 20px !important;
}

.ag-theme-alpine-custom .ag-icon-menu-alt:empty::before {
  content: '☰' !important;
  font-family: Arial, sans-serif !important;
  font-size: 1rem !important;
  line-height: 1 !important;
  display: inline-block !important;
  color: currentColor !important;
}

.ag-theme-alpine-custom .ag-header-cell-menu-button,
.ag-theme-alpine-custom .ag-header-cell-filter-button {
  min-width: 28px !important;
  min-height: 28px !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
}

.ag-grid-table-density-control,
.ag-grid-table-column-search-panel {
  font-family: var(--ag-font-family, 'Vazir Light UI', 'Vazir', 'Vazirmatn', Tahoma, Arial, sans-serif) !important;
}

.ag-grid-table-column-search-panel {
  max-height: 210px;
  overflow: auto;
  scrollbar-gutter: stable;
}

.ag-grid-table-column-search-item {
  min-height: 34px;
}

.ag-grid-table-pivot-redesign,
.ag-grid-table-pivot-redesign *:not(svg):not(path):not(.ag-icon) {
  font-family: var(--ag-font-family, 'Vazir Light UI', 'Vazir', 'Vazirmatn', Tahoma, Arial, sans-serif) !important;
}

.ag-grid-table-pivot-redesign {
  --pivot-control-font-size: 1rem;
  --pivot-chip-font-size: 0.9375rem;
}

.ag-grid-table-pivot-redesign input,
.ag-grid-table-pivot-redesign select,
.ag-grid-table-pivot-redesign button,
.ag-grid-table-pivot-redesign label {
  font-size: var(--pivot-control-font-size) !important;
}

.ag-grid-table-pivot-action {
  min-height: 38px;
  border: 1px solid transparent;
}

.ag-grid-table-pivot-action:hover {
  border-color: var(--card-border) !important;
  background: var(--hover-bg) !important;
}

.ag-grid-table-pivot-step-title { font-size: 1rem !important; }
.ag-grid-table-pivot-step-help { font-size: 0.90625rem !important; min-height: auto !important; }

.ag-grid-table-pivot-drop-zone {
  max-height: 132px;
  overflow: auto;
  scrollbar-gutter: stable;
  padding: 14px !important;
}

.ag-grid-table-pivot-steps > div {
  padding: 22px !important;
}

.ag-grid-table-pivot-steps {
  align-items: start;
}

.ag-grid-table-pivot-builder select,
.ag-grid-table-pivot-builder input {
  min-height: 40px;
}

.ag-grid-table-pivot-grid-shell .ag-cell,
.ag-grid-table-detail-grid-shell .ag-cell {
  font-size: 1rem !important;
}

.ag-grid-table-detail-grid-shell .ag-header-cell-text,
.ag-grid-table-pivot-grid-shell .ag-header-cell-text {
  font-size: 1.0625rem !important;
}

@media print {
  body * { visibility: hidden !important; }
  .ag-grid-table-pivot-print-area,
  .ag-grid-table-pivot-print-area * { visibility: visible !important; }
  .ag-grid-table-pivot-print-area { position: fixed !important; inset: 0 !important; background: white !important; color: #111827 !important; }
}

/* =========================================================
  📐 RESPONSIVE TABLE SCALE — grid first, chrome second
  ========================================================= */
.ag-grid-table-root {
  gap: clamp(0.35rem, calc(0.65rem * var(--ag-grid-table-responsive-scale, 1)), 0.85rem);
  min-width: 0;
  min-height: 0;
  container-type: inline-size;
}

.ag-grid-table-root .ag-grid-table-toolbar {
  gap: clamp(0.35rem, calc(0.7rem * var(--ag-grid-table-responsive-scale, 1)), 0.75rem);
  flex-shrink: 0;
}

.ag-grid-table-root .ag-grid-table-saved-views {
  min-width: min(100%, 280px);
}

.ag-grid-table-root .ag-grid-table-quick-search {
  width: min(100%, 420px);
}

.ag-grid-table-root .ag-grid-table-shell {
  min-width: 0;
  min-height: clamp(340px, 62vh, 760px);
}

@media (max-width: 1440px) {
  .ag-grid-table-root .ag-grid-table-toolbar h1 { font-size: 1.1rem; }
  .ag-grid-table-root .ag-grid-table-saved-views { padding: 0.55rem 0.65rem; }
  .ag-grid-table-root .ag-grid-table-saved-views button,
  .ag-grid-table-root .ag-grid-table-saved-views input,
  .ag-grid-table-root .ag-grid-table-saved-views select {
    height: 2.25rem;
    font-size: 0.82rem;
    border-radius: 0.75rem;
  }
}

@media (max-width: 1180px) {
  .ag-grid-table-root { gap: 0.42rem; }
  .ag-grid-table-root .ag-grid-table-toolbar { align-items: stretch; }
  .ag-grid-table-root .ag-grid-table-toolbar > div { min-width: 0; }
  .ag-grid-table-root .ag-grid-table-toolbar button,
  .ag-grid-table-root .ag-grid-table-toolbar input,
  .ag-grid-table-root .ag-grid-table-toolbar select {
    min-height: 2rem;
    font-size: 0.80rem;
  }
  .ag-grid-table-root .ag-grid-table-custom-pivot-button { height: 2.1rem; }
  .ag-grid-table-root .ag-grid-table-shell { min-height: clamp(340px, 64vh, 680px); }
  .ag-theme-alpine-custom .ag-side-bar { width: min(250px, 76vw); }
}



@container (max-width: 1280px) {
  .ag-grid-table-root .ag-grid-table-toolbar button,
  .ag-grid-table-root .ag-grid-table-toolbar input,
  .ag-grid-table-root .ag-grid-table-toolbar select {
    height: 2.15rem !important;
    min-height: 2.15rem !important;
    padding-inline: 0.75rem !important;
    font-size: 0.82rem !important;
  }

  .ag-grid-table-root .ag-grid-table-toolbar h1 {
    font-size: 1.05rem !important;
  }
}

@container (max-width: 980px) {
  .ag-grid-table-root .ag-grid-table-toolbar {
    gap: 0.35rem;
  }

  .ag-grid-table-root .ag-grid-table-toolbar button,
  .ag-grid-table-root .ag-grid-table-toolbar input,
  .ag-grid-table-root .ag-grid-table-toolbar select {
    height: 2rem !important;
    min-height: 2rem !important;
    padding-inline: 0.6rem !important;
    font-size: var(--app-font-size-sm) !important;
    border-radius: 0.65rem !important;
  }

  .ag-grid-table-root .ag-grid-table-quick-search {
    width: min(100%, 320px);
  }
}

/* =========================================================
  🧱 ROOT, ROW, CELL, HEADER
  ========================================================= */

/* Header text should be measured and displayed clearly after smart auto-fit. */
.ag-theme-alpine-custom .ag-header-cell,
.ag-theme-alpine-custom .ag-header-group-cell {
  min-width: 0;
}

.ag-theme-alpine-custom .ag-header-cell-label,
.ag-theme-alpine-custom .ag-header-group-cell-label {
  min-width: 0;
  width: 100%;
  gap: 6px;
}

.ag-theme-alpine-custom .ag-header-cell-text,
.ag-theme-alpine-custom .ag-header-group-text {
  min-width: 0;
  max-width: 100%;
  line-height: 1.35;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ag-theme-alpine-custom .ag-header-cell:hover .ag-header-cell-text,
.ag-theme-alpine-custom .ag-header-group-cell:hover .ag-header-group-text {
  color: var(--ag-header-foreground-color);
}

/* Keep header/body containers aligned. Do not force only the body container
   to min-width:100%; column fitting handles empty space instead. */
.ag-theme-alpine-custom .ag-header-viewport,
.ag-theme-alpine-custom .ag-center-cols-viewport,
.ag-theme-alpine-custom .ag-header-container,
.ag-theme-alpine-custom .ag-center-cols-container {
  min-width: 0;
}

.ag-theme-alpine-custom .ag-body-horizontal-scroll-viewport {
  min-height: 10px;
}

.ag-theme-alpine-custom .ag-root-wrapper {
  border-radius: 16px;
  border: 1px solid var(--ag-border-color);
  background-color: var(--ag-background-color);
  overflow: hidden;
}

.ag-theme-alpine-custom .ag-header,
.ag-theme-alpine-custom .ag-body,
.ag-theme-alpine-custom .ag-center-cols-viewport,
.ag-theme-alpine-custom .ag-center-cols-container {
  box-sizing: border-box;
}

.ag-theme-alpine-custom .ag-header-container,
.ag-theme-alpine-custom .ag-center-cols-container {
  will-change: transform;
}

.ag-theme-alpine-custom .ag-row {
  border-bottom: 1px solid var(--ag-border-color);
  transition: background-color 0.15s ease;
  color: var(--ag-foreground-color);
  background-color: var(--ag-background-color);
}

/* ---------- استریپ سطرها ---------- */
/* Light */
html.light .ag-theme-alpine-custom .ag-row-odd,
.light .ag-theme-alpine-custom .ag-row-odd,
body.light .ag-theme-alpine-custom .ag-row-odd {
  background-color: var(--ag-background-color) !important;
}
html.light .ag-theme-alpine-custom .ag-row-even,
.light .ag-theme-alpine-custom .ag-row-even,
body.light .ag-theme-alpine-custom .ag-row-even {
  background-color: var(--ag-alternate-background-color) !important;
}

/* Dark */
html.dark .ag-theme-alpine-custom .ag-row-odd,
.dark .ag-theme-alpine-custom .ag-row-odd,
body.dark .ag-theme-alpine-custom .ag-row-odd {
  background-color: var(--ag-background-color) !important;
}
html.dark .ag-theme-alpine-custom .ag-row-even,
.dark .ag-theme-alpine-custom .ag-row-even,
body.dark .ag-theme-alpine-custom .ag-row-even {
  background-color: var(--ag-alternate-background-color) !important;
}

.ag-theme-alpine-custom .ag-row:hover {
  background-color: var(--ag-row-hover-color) !important;
}

.ag-theme-alpine-custom .ag-row-selected {
  background-color: var(--ag-selected-row-background-color) !important;
  border-left: 3px solid var(--ag-grid-table-theme-accent);
}

/* ---------- سلول‌ها ---------- */
.ag-theme-alpine-custom .ag-cell {
  display: flex;
  align-items: center;
  padding: 0 var(--ag-cell-horizontal-padding);
  border-right: 1px solid var(--ag-border-color);
  font-size: var(--ag-font-size) !important;
  color: var(--ag-foreground-color);
  line-height: 1.6;
  background-color: transparent;
  font-weight: 500;
}
.ag-theme-alpine-custom .ag-cell:last-child {
  border-right: none;
}

/* ---------- هدر ---------- */
.ag-theme-alpine-custom .ag-header-cell {
  font-weight: 700;
  font-size: var(--ag-grid-table-header-font-size, 15px) !important;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  padding: 0 var(--ag-grid-table-header-horizontal-padding, var(--ag-cell-horizontal-padding));
  border-bottom: 2px solid var(--ag-grid-table-theme-accent);
  border-right: 1px solid var(--ag-border-color);
  color: var(--ag-header-foreground-color);
  background-color: var(--ag-header-background-color);
}
.ag-theme-alpine-custom .ag-header-cell:last-child {
  border-right: none;
}

.ag-theme-alpine-custom .ag-header-cell::after {
  display: none;
}

.ag-theme-alpine-custom .ag-header-cell-label {
  color: var(--ag-header-foreground-color);
  font-weight: 700;
}

/* =========================================================
  🎯 HEADER ACTION ICONS (ترمیم شده - بدون تغییر سایز)
  ========================================================= */
.ag-theme-alpine-custom .ag-header-cell .ag-icon,
.ag-theme-alpine-custom .ag-header-group-cell .ag-icon,
.ag-theme-alpine-custom .ag-header-cell .ag-header-icon,
.ag-theme-alpine-custom .ag-header-group-cell .ag-header-icon {
  color: var(--ag-header-foreground-color) !important;
  opacity: 0.85 !important;
  transition: all 0.2s ease !important;
}

.ag-theme-alpine-custom .ag-header-cell .ag-icon:hover,
.ag-theme-alpine-custom .ag-header-group-cell .ag-icon:hover,
.ag-theme-alpine-custom .ag-header-cell .ag-header-icon:hover,
.ag-theme-alpine-custom .ag-header-group-cell .ag-header-icon:hover {
  opacity: 1 !important;
  color: var(--ag-header-foreground-color) !important;
}

.ag-theme-alpine-custom .ag-sort-ascending-icon,
.ag-theme-alpine-custom .ag-sort-descending-icon,
.ag-theme-alpine-custom .ag-sort-none-icon {
  color: var(--ag-header-foreground-color) !important;
  opacity: 0.9 !important;
}

.ag-theme-alpine-custom .ag-header-cell-menu-button,
.ag-theme-alpine-custom .ag-header-cell-filter-button {
  color: var(--ag-header-foreground-color) !important;
  opacity: 0.85 !important;
  transition: all 0.2s ease !important;
  border-radius: 6px !important;
}

.ag-theme-alpine-custom .ag-header-cell-menu-button:hover,
.ag-theme-alpine-custom .ag-header-cell-filter-button:hover {
  opacity: 1 !important;
  color: var(--ag-header-foreground-color) !important;
  background-color: color-mix(in srgb, var(--ag-header-foreground-color) 12%, transparent) !important;
}

/* ---------- فوتر (Pagination + Status Bar) هم‌رنگ بدنه ---------- */
.ag-theme-alpine-custom .ag-paging-panel,
.ag-theme-alpine-custom .ag-status-bar {
  background-color: var(--ag-background-color);
  color: var(--ag-foreground-color);
  border-color: var(--ag-border-color);
}

/* =========================================================
  🎯  فیلتر شناور (Floating Filter) – کاملاً هم‌رنگ با هدر
  ========================================================= */
.ag-theme-alpine-custom .ag-floating-filter,
.ag-theme-alpine-custom .ag-floating-filter-body,
.ag-theme-alpine-custom .ag-floating-filter-input {
  background-color: var(--ag-header-background-color) !important;
  color: var(--ag-header-foreground-color) !important;
  border-color: var(--ag-border-color) !important;
}

/* خود input داخل فیلتر – شفاف با border ملایم */
.ag-theme-alpine-custom .ag-floating-filter-input .ag-input-field-input,
.ag-theme-alpine-custom .ag-floating-filter-input input,
.ag-theme-alpine-custom .ag-floating-filter-input .ag-text-field-input {
  background-color: var(--ag-floating-filter-bg) !important;
  color: var(--ag-floating-filter-text) !important;
  border: 1px solid var(--ag-floating-filter-border) !important;
  border-radius: 6px !important;
  padding: 6px 12px !important;
  font-size: 0.875rem !important;
  font-family: var(--ag-font-family) !important;
  transition: all 0.2s ease !important;
  width: 100% !important;
  box-shadow: none !important;
}

.ag-theme-alpine-custom .ag-floating-filter-input .ag-input-field-input::placeholder,
.ag-theme-alpine-custom .ag-floating-filter-input input::placeholder {
  color: var(--ag-floating-filter-placeholder) !important;
  opacity: 0.8 !important;
  font-weight: 400 !important;
}

.ag-theme-alpine-custom .ag-floating-filter-input .ag-input-field-input:focus,
.ag-theme-alpine-custom .ag-floating-filter-input input:focus {
  outline: none !important;
  border-color: var(--ag-input-focus-border-color) !important;
  box-shadow: 0 0 0 3px rgba(44, 125, 160, 0.25) !important;
  background-color: rgba(255, 255, 255, 0.30) !important;
}

/* Dark mode focus override */
html.dark .ag-theme-alpine-custom .ag-floating-filter-input .ag-input-field-input:focus,
.dark .ag-theme-alpine-custom .ag-floating-filter-input .ag-input-field-input:focus,
body.dark .ag-theme-alpine-custom .ag-floating-filter-input .ag-input-field-input:focus {
  box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.25) !important;
  background-color: rgba(255, 255, 255, 0.12) !important;
}

/* حذف هرگونه پس‌زمینه‌ی اضافی */
.ag-theme-alpine-custom .ag-floating-filter-input .ag-wrapper,
.ag-theme-alpine-custom .ag-floating-filter-input .ag-input-wrapper {
  background-color: transparent !important;
}

/* =========================================================
  📦 GROUP PANEL
  ========================================================= */
.ag-theme-alpine-custom .ag-row-group-panel {
  background: var(--ag-header-background-color);
  border-bottom: 2px solid var(--ag-grid-table-theme-accent);
  padding: calc(8px * var(--ag-grid-table-responsive-scale, 1)) calc(12px * var(--ag-grid-table-responsive-scale, 1));
  font-size: var(--ag-font-size);
  font-weight: 500;
  color: var(--ctx-fg-muted);
  min-height: calc(38px * var(--ag-grid-table-responsive-scale, 1));
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

/* =========================================================
  ☑️ CHECKBOX
  ========================================================= */
.ag-theme-alpine-custom .ag-checkbox-input-wrapper {
  border-color: var(--ag-checkbox-unchecked-color);
  background-color: var(--ag-checkbox-background-color);
  transition: all 0.15s ease;
}

.ag-theme-alpine-custom .ag-checkbox-input-wrapper.ag-checked {
  background-color: var(--ag-grid-table-theme-accent) !important;
  border-color: var(--ag-grid-table-theme-accent) !important;
}

.ag-theme-alpine-custom .ag-checkbox-input-wrapper.ag-checked::after {
  color: #ffffff;
}

/* =========================================================
  📄 PAGINATION
  ========================================================= */
.ag-theme-alpine-custom .ag-paging-panel {
  font-size: var(--ag-font-size);
  border-top: 1px solid var(--ag-border-color);
  padding: calc(7px * var(--ag-grid-table-responsive-scale, 1)) calc(14px * var(--ag-grid-table-responsive-scale, 1));
  background: var(--ag-background-color);
  color: var(--ag-foreground-color);
}

.ag-theme-alpine-custom .ag-paging-button {
  border-radius: 8px;
  transition: all 0.2s;
  color: var(--ag-foreground-color);
}

.ag-theme-alpine-custom .ag-paging-button:hover {
  border-color: var(--ag-grid-table-theme-accent);
  color: var(--ag-grid-table-theme-accent);
  background: var(--ag-grid-table-theme-accent-soft);
}

.ag-theme-alpine-custom .ag-paging-page-summary {
  color: var(--ag-foreground-color);
}

/* =========================================================
  📊 STATUS BAR
  ========================================================= */
.ag-theme-alpine-custom .ag-status-bar {
  border-top: 1px solid var(--ag-border-color);
  background: var(--ag-background-color);
  padding: 4px 12px;
  min-height: 36px;
  color: var(--ag-foreground-color);
  font-size: var(--ag-grid-table-header-font-size, 15px);
}

.ag-theme-alpine-custom .ag-status-name-value-value {
  color: var(--ag-grid-table-theme-accent);
  font-weight: 600;
}

/* =========================================================
  🗂️ TOOL PANEL (Side Bar)
  ========================================================= */
.ag-theme-alpine-custom .ag-tool-panel-wrapper {
  background: var(--ag-panel-background-color);
  border-inline-start: 1px solid var(--ag-panel-border-color);
  box-shadow: -12px 0 28px -24px var(--ag-grid-table-theme-accent-glow);
}

.ag-theme-alpine-custom .ag-side-bar,
.ag-theme-alpine-custom .ag-side-buttons {
  background: var(--ag-header-background-color);
  border-color: var(--ag-border-color);
}

.ag-theme-alpine-custom .ag-side-bar {
  border-inline-start: 1px solid var(--ag-border-color);
}

.ag-theme-alpine-custom .ag-side-buttons {
  width: 46px;
  min-width: 46px;
  padding-block: 8px;
  gap: 6px;
}

.ag-theme-alpine-custom .ag-side-button {
  color: var(--ag-foreground-color);
  transition: all 0.15s ease;
  font-size: 0.8125rem;
  min-height: 92px;
  border-radius: 12px 0 0 12px;
  margin-inline-start: 3px;
  overflow: hidden;
}

.ag-theme-alpine-custom .ag-side-button-button {
  min-height: 92px;
  padding: 8px 6px;
}

.ag-theme-alpine-custom .ag-side-button-label {
  color: inherit;
  font-size: var(--app-font-size-sm);
  font-weight: 900;
  letter-spacing: 0.01em;
  text-transform: none;
  writing-mode: vertical-rl;
  transform: rotate(180deg);
}

.ag-theme-alpine-custom .ag-side-button-icon-wrapper {
  color: inherit;
  opacity: 0.9;
}

.ag-theme-alpine-custom .ag-side-button:hover {
  background: var(--ag-grid-table-theme-accent-soft);
  color: var(--ag-grid-table-theme-accent);
}

.ag-theme-alpine-custom .ag-selected .ag-side-button {
  background: var(--ag-selected-row-background-color);
  color: var(--ag-grid-table-theme-accent);
  border-inline-end: 3px solid var(--ag-grid-table-theme-accent);
  box-shadow: inset 0 0 0 1px var(--ag-grid-table-theme-accent-soft);
}

.ag-theme-alpine-custom .ag-side-bar-right .ag-tool-panel-wrapper {
  border-inline-start: 1px solid var(--ag-panel-border-color);
}


/* =========================================================
  🧮 CUSTOM PIVOT ENTERPRISE GRID
  ========================================================= */

.ag-theme-alpine-custom.ag-grid-table-pivot-grid-shell .ag-root-wrapper,
.ag-theme-alpine-custom.ag-grid-table-detail-grid-shell .ag-root-wrapper {
  border-radius: 18px;
  box-shadow: 0 18px 60px -44px var(--ag-grid-table-theme-accent-glow);
}

.ag-theme-alpine-custom.ag-grid-table-pivot-grid-shell .ag-header,
.ag-theme-alpine-custom.ag-grid-table-detail-grid-shell .ag-header {
  border-bottom: 1px solid rgba(var(--accent-rgb, 99, 102, 241), 0.22);
}

.ag-theme-alpine-custom.ag-grid-table-pivot-grid-shell .ag-row,
.ag-theme-alpine-custom.ag-grid-table-detail-grid-shell .ag-row {
  --ag-row-hover-color: color-mix(in srgb, var(--ag-grid-table-theme-row-hover) 76%, var(--ag-grid-table-theme-accent-soft));
}

.ag-theme-alpine-custom.ag-grid-table-pivot-grid-shell .ag-status-bar,
.ag-theme-alpine-custom.ag-grid-table-detail-grid-shell .ag-status-bar {
  min-height: 34px;
  border-top: 1px solid var(--ag-grid-table-theme-border);
  background: linear-gradient(135deg, var(--ag-grid-table-theme-surface), var(--ag-grid-table-theme-muted-surface));
  color: var(--ag-grid-table-theme-muted-text);
  font-size: 0.8125rem;
}

.ag-theme-alpine-custom.ag-grid-table-pivot-grid-shell .ag-side-bar,
.ag-theme-alpine-custom.ag-grid-table-detail-grid-shell .ag-side-bar {
  background: var(--ag-grid-table-theme-surface);
}

.ag-theme-alpine-custom .ag-grid-table-pivot-value-cell {
  justify-content: center;
  transition: background-color 0.15s ease, box-shadow 0.15s ease, transform 0.15s ease;
}

.ag-theme-alpine-custom .ag-grid-table-pivot-value-cell:hover {
  box-shadow: inset 0 0 0 2px var(--ag-grid-table-theme-accent);
  background-color: var(--ag-grid-table-theme-accent-soft) !important;
  color: var(--ag-grid-table-theme-accent) !important;
}

.ag-theme-alpine-custom .ag-grid-table-pivot-total-cell {
  justify-content: center;
  font-weight: 900;
}

.ag-theme-alpine-custom .ag-floating-top,
.ag-theme-alpine-custom .ag-floating-bottom {
  background: var(--ag-grid-table-theme-accent-soft);
  color: var(--ag-grid-table-theme-accent);
}

/* =========================================================
  🎯 PIVOT MODE PANEL & DROP ZONES
  ========================================================= */
.ag-theme-alpine-custom .ag-pivot-mode-panel {
  background: var(--ag-header-background-color);
  border-bottom: 1px solid var(--ag-border-color);
  padding: 10px 16px;
  color: var(--ag-foreground-color);
  font-size: var(--ag-grid-table-header-font-size, 15px);
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 8px;
}

.ag-theme-alpine-custom .ag-pivot-mode-panel .ag-label {
  color: var(--ag-foreground-color);
  font-weight: 600;
}

.ag-theme-alpine-custom .ag-pivot-mode-panel .ag-checkbox-input-wrapper {
  border-color: var(--ag-border-color) !important;
  background-color: var(--ag-background-color) !important;
}

.ag-theme-alpine-custom .ag-pivot-mode-panel .ag-checkbox-input-wrapper.ag-checked {
  background-color: var(--ag-grid-table-theme-accent) !important;
  border-color: var(--ag-grid-table-theme-accent) !important;
}

.ag-theme-alpine-custom .ag-pivot-panel {
  background: var(--ag-panel-background-color);
  border-bottom: 1px solid var(--ag-border-color);
}

.ag-theme-alpine-custom .ag-pivot-panel-header {
  background: var(--ag-header-background-color);
  color: var(--ag-header-foreground-color);
  padding: calc(8px * var(--ag-grid-table-responsive-scale, 1)) calc(12px * var(--ag-grid-table-responsive-scale, 1));
  font-size: var(--ag-grid-table-header-font-size, 15px);
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border-bottom: 1px solid var(--ag-border-color);
  display: flex;
  align-items: center;
  gap: 8px;
}

.ag-theme-alpine-custom .ag-pivot-panel-header .ag-icon {
  color: var(--ag-grid-table-theme-accent);
}

.ag-theme-alpine-custom .ag-column-select-header-filter-wrapper input,
.ag-theme-alpine-custom .ag-column-select-header input {
  background-color: var(--ag-background-color) !important;
  color: var(--ag-foreground-color) !important;
  border: 1px solid var(--ag-border-color) !important;
  border-radius: 6px !important;
  padding: 6px 10px !important;
  font-size: 0.875rem !important;
  font-family: var(--ag-font-family);
}

.ag-theme-alpine-custom .ag-column-select-header-filter-wrapper input::placeholder,
.ag-theme-alpine-custom .ag-column-select-header input::placeholder {
  color: var(--ctx-fg-muted) !important;
  opacity: 0.8;
}

.ag-theme-alpine-custom .ag-column-drop-vertical {
  background: var(--ag-panel-background-color);
  border: 1px dashed var(--ag-border-color);
  border-radius: 12px;
  margin: 8px 12px;
  padding: 8px;
  min-height: calc(38px * var(--ag-grid-table-responsive-scale, 1));
  transition: all 0.2s ease;
}

.ag-theme-alpine-custom .ag-column-drop-vertical.ag-column-drop-vertical-hover {
  border-color: var(--ag-grid-table-theme-accent);
  background: var(--ag-grid-table-theme-accent-soft);
  box-shadow: 0 0 0 3px var(--ag-grid-table-theme-accent-soft);
}

.ag-theme-alpine-custom .ag-column-drop-vertical-empty-message,
.ag-theme-alpine-custom .ag-column-drop-horizontal-empty-message {
  color: var(--ctx-fg-muted);
  font-size: 0.8125rem;
  font-style: italic;
  padding: 8px 12px;
  text-align: center;
}

.ag-theme-alpine-custom .ag-column-drop-vertical-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 0;
  margin: 0;
}

.ag-theme-alpine-custom .ag-column-drop-cell {
  background: var(--ag-grid-table-theme-accent-soft);
  color: var(--ag-grid-table-theme-accent);
  border: 1px solid var(--ag-grid-table-theme-accent);
  border-radius: 8px;
  padding: 4px 10px;
  font-size: 0.875rem;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  transition: all 0.15s ease;
}

.ag-theme-alpine-custom .ag-column-drop-cell:hover {
  background: var(--ag-grid-table-theme-accent);
  color: #ffffff;
  box-shadow: 0 0 12px var(--ag-grid-table-theme-accent-glow);
}

.ag-theme-alpine-custom .ag-column-drop-cell .ag-column-drop-cell-text {
  color: inherit;
  font-weight: 600;
}

.ag-theme-alpine-custom .ag-column-drop-cell .ag-column-drop-cell-button {
  color: inherit;
  opacity: 0.7;
  transition: opacity 0.15s ease;
}

.ag-theme-alpine-custom .ag-column-drop-cell .ag-column-drop-cell-button:hover {
  opacity: 1;
}

.ag-theme-alpine-custom .ag-column-drop-vertical[aria-label*="Pivot"],
.ag-theme-alpine-custom .ag-pivot-drop-zone {
  border-color: var(--ag-grid-table-theme-accent);
  background: var(--ag-grid-table-theme-accent-soft);
}

.ag-theme-alpine-custom .ag-column-drop-horizontal {
  background: var(--ag-header-background-color);
  border-bottom: 2px solid var(--ag-grid-table-theme-accent);
  padding: 10px 16px;
  min-height: 48px;
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.ag-theme-alpine-custom .ag-column-drop-column-list {
  padding: 8px;
}

.ag-theme-alpine-custom .ag-column-drop-column-item {
  color: var(--ag-foreground-color);
  padding: 6px 10px;
  border-radius: 8px;
  transition: background-color 0.15s ease;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.875rem;
}

.ag-theme-alpine-custom .ag-column-drop-column-item:hover {
  background: var(--ctx-hover);
  color: var(--ag-grid-table-theme-accent);
}

.ag-theme-alpine-custom .ag-column-drop-column-item .ag-icon {
  color: var(--ag-grid-table-theme-accent);
}

.ag-theme-alpine-custom .ag-column-drop-cell .ag-pill-select {
  background: transparent;
  border: 1px solid var(--ag-grid-table-theme-accent);
  border-radius: 6px;
  color: var(--ag-grid-table-theme-accent);
  padding: 2px 6px;
  font-size: 0.8125rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s ease;
}

.ag-theme-alpine-custom .ag-column-drop-cell .ag-pill-select:hover {
  background: var(--ag-grid-table-theme-accent);
  color: #ffffff;
}

/* =========================================================
  🎯 CONTEXT MENU
  ========================================================= */
.ag-theme-alpine-custom .ag-popup,
.ag-popup.ag-theme-alpine-custom {
  background-color: transparent !important;
}

.ag-theme-alpine-custom .ag-menu,
.ag-theme-alpine-custom .ag-popup .ag-menu,
.ag-theme-alpine-custom .ag-context-menu,
.ag-popup .ag-theme-alpine-custom .ag-menu {
  background-color: var(--ctx-bg) !important;
  color: var(--ctx-fg) !important;
  border: 1px solid var(--ctx-border) !important;
  border-radius: 12px !important;
  box-shadow: var(--ctx-shadow) !important;
  padding: 6px !important;
  min-width: 220px !important;
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  font-family: var(--ag-font-family);
  overflow: hidden;
  font-size: 0.875rem;
}

.ag-theme-alpine-custom .ag-menu-list {
  background-color: transparent !important;
  padding: 0 !important;
  margin: 0 !important;
}

.ag-theme-alpine-custom .ag-menu-option {
  background-color: transparent !important;
  color: var(--ctx-fg) !important;
  padding: 8px 12px !important;
  border-radius: 8px !important;
  margin: 2px 0 !important;
  transition: background-color 0.15s ease, color 0.15s ease;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 0.875rem;
  font-weight: 500;
}

.ag-theme-alpine-custom .ag-menu-option:hover,
.ag-theme-alpine-custom .ag-menu-option-active {
  background-color: var(--ctx-hover) !important;
  color: var(--ctx-fg) !important;
}

.ag-theme-alpine-custom .ag-menu-option-icon {
  color: var(--ctx-fg-muted) !important;
  min-width: 18px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: color 0.15s ease;
}

.ag-theme-alpine-custom .ag-menu-option:hover .ag-menu-option-icon,
.ag-theme-alpine-custom .ag-menu-option-active .ag-menu-option-icon {
  color: var(--ag-grid-table-theme-accent) !important;
}

.ag-theme-alpine-custom .ag-menu-option-text {
  color: var(--ctx-fg) !important;
  flex: 1;
  font-weight: 500;
}

.ag-theme-alpine-custom .ag-menu-option-shortcut {
  color: var(--ctx-fg-muted) !important;
  font-size: var(--app-font-size-2xs);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  background: var(--ctx-shortcut-bg);
  padding: 2px 6px;
  border-radius: 4px;
  margin-left: 8px;
}

.ag-theme-alpine-custom .ag-menu-option-part {
  color: var(--ctx-fg) !important;
}

.ag-theme-alpine-custom .ag-menu-option-popup-pointer {
  color: var(--ctx-fg-muted) !important;
  margin-left: 8px;
  transition: color 0.15s ease, transform 0.15s ease;
}

.ag-theme-alpine-custom .ag-menu-option:hover .ag-menu-option-popup-pointer,
.ag-theme-alpine-custom .ag-menu-option-active .ag-menu-option-popup-pointer {
  color: var(--ag-grid-table-theme-accent) !important;
  transform: translateX(2px);
}

.ag-theme-alpine-custom .ag-menu-separator {
  border-top: 1px solid var(--ctx-separator) !important;
  margin: 6px 4px !important;
  opacity: 0.7;
}

.ag-theme-alpine-custom .ag-menu-option-disabled {
  opacity: 0.45 !important;
  cursor: not-allowed !important;
  pointer-events: none;
}

.ag-theme-alpine-custom .ag-menu .ag-menu {
  background-color: var(--ctx-bg) !important;
  border: 1px solid var(--ctx-border) !important;
  border-radius: 12px !important;
  box-shadow: var(--ctx-shadow) !important;
}

.ag-theme-alpine-custom .ag-menu-header {
  background-color: var(--ctx-bg) !important;
  color: var(--ctx-fg-muted) !important;
  font-size: var(--app-font-size-sm);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  padding: 8px 12px 4px !important;
  font-weight: 600;
}

.ag-theme-alpine-custom .ag-menu-option .ag-checkbox-input-wrapper {
  background-color: transparent !important;
  border-color: var(--ctx-border) !important;
}

.ag-theme-alpine-custom .ag-menu-option .ag-checkbox-input-wrapper.ag-checked {
  background-color: var(--ag-grid-table-theme-accent) !important;
  border-color: var(--ag-grid-table-theme-accent) !important;
}

/* =========================================================
  🎯 COLUMN MENU (Filter / Sort popup)
  ========================================================= */
.ag-theme-alpine-custom .ag-filter,
.ag-theme-alpine-custom .ag-column-select,
.ag-theme-alpine-custom .ag-set-filter-list,
.ag-theme-alpine-custom .ag-primary-cols-list-container {
  background-color: var(--ctx-bg) !important;
  color: var(--ctx-fg) !important;
}

.ag-theme-alpine-custom .ag-filter input,
.ag-theme-alpine-custom .ag-filter textarea,
.ag-theme-alpine-custom .ag-column-select input,
.ag-theme-alpine-custom .ag-text-field-input {
  background-color: var(--ag-background-color) !important;
  color: var(--ctx-fg) !important;
  border: 1px solid var(--ctx-border) !important;
  border-radius: 8px !important;
  padding: 8px 12px !important;
  font-size: 0.875rem !important;
  font-family: var(--ag-font-family);
}

.ag-theme-alpine-custom .ag-filter input::placeholder,
.ag-theme-alpine-custom .ag-text-field-input::placeholder {
  color: var(--ctx-fg-muted) !important;
  opacity: 0.7;
}

.ag-theme-alpine-custom .ag-filter input:focus,
.ag-theme-alpine-custom .ag-filter textarea:focus,
.ag-theme-alpine-custom .ag-text-field-input:focus {
  outline: none !important;
  border-color: var(--ag-grid-table-theme-accent) !important;
  box-shadow: 0 0 0 3px var(--ag-grid-table-theme-accent-soft) !important;
}

.ag-theme-alpine-custom .ag-filter-apply-panel {
  background-color: var(--ctx-bg) !important;
  border-top: 1px solid var(--ctx-separator) !important;
  padding: 10px !important;
}

.ag-theme-alpine-custom .ag-standard-button {
  background: var(--ag-grid-table-theme-accent) !important;
  color: #ffffff !important;
  border: none !important;
  border-radius: 8px !important;
  padding: 8px 16px !important;
  font-weight: 600 !important;
  font-size: 0.875rem !important;
  transition: all 0.15s ease !important;
  cursor: pointer;
}

.ag-theme-alpine-custom .ag-standard-button:hover {
  filter: brightness(1.1);
  box-shadow: 0 4px 12px var(--ag-grid-table-theme-accent-glow);
}

.ag-theme-alpine-custom .ag-set-filter-item {
  color: var(--ctx-fg) !important;
  padding: 4px 8px !important;
  border-radius: 6px !important;
  transition: background-color 0.15s ease;
  font-size: 0.875rem;
}

.ag-theme-alpine-custom .ag-set-filter-item:hover {
  background-color: var(--ctx-hover) !important;
}

.ag-theme-alpine-custom .ag-set-filter-item.ag-selected {
  background-color: var(--ag-grid-table-theme-accent-soft) !important;
  color: var(--ag-grid-table-theme-accent) !important;
  font-weight: 500;
}

.ag-theme-alpine-custom .ag-column-select-column {
  color: var(--ctx-fg) !important;
  padding: 4px 8px !important;
  border-radius: 6px !important;
  transition: background-color 0.15s ease;
  font-size: 0.875rem;
}

.ag-theme-alpine-custom .ag-column-select-column:hover {
  background-color: var(--ctx-hover) !important;
}

.ag-theme-alpine-custom .ag-column-select-column-readonly,
.ag-theme-alpine-custom .ag-column-select-column-group {
  color: var(--ctx-fg-muted) !important;
}

.ag-theme-alpine-custom .ag-tabs-header {
  border-bottom: 1px solid var(--ctx-separator) !important;
  background-color: var(--ctx-bg) !important;
}

.ag-theme-alpine-custom .ag-tab {
  color: var(--ctx-fg-muted) !important;
  padding: 8px 12px !important;
  transition: color 0.15s ease, border-color 0.15s ease;
  font-size: 0.875rem;
}

.ag-theme-alpine-custom .ag-tab:hover {
  color: var(--ag-grid-table-theme-accent) !important;
}

.ag-theme-alpine-custom .ag-tab-selected {
  color: var(--ag-grid-table-theme-accent) !important;
  border-bottom-color: var(--ag-grid-table-theme-accent) !important;
}

/* =========================================================
  📜 SCROLLBAR
  ========================================================= */
.ag-theme-alpine-custom ::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

.ag-theme-alpine-custom ::-webkit-scrollbar-thumb {
  background: var(--accent-gradient, linear-gradient(180deg, var(--ag-grid-table-theme-accent), var(--ag-grid-table-theme-accent)));
  border-radius: 4px;
}

.ag-theme-alpine-custom ::-webkit-scrollbar-track {
  background: transparent;
}

html.dark .ag-theme-alpine-custom ::-webkit-scrollbar-thumb {
  background: var(--accent-gradient, linear-gradient(180deg, var(--ag-grid-table-theme-accent), var(--ag-grid-table-theme-accent)));
}

html.dark .ag-theme-alpine-custom ::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.03);
}

/* =========================================================
  🗂️ GROUP ROWS & FOOTER
  ========================================================= */
.ag-theme-alpine-custom .ag-row-group {
  font-weight: 600 !important;
  background-color: var(--ag-row-hover-color) !important;
  color: var(--ag-foreground-color);
  font-size: 0.875rem;
}

.ag-theme-alpine-custom .ag-row-group .ag-group-expanded,
.ag-theme-alpine-custom .ag-row-group .ag-group-contracted {
  color: var(--ag-grid-table-theme-accent);
  cursor: pointer;
}

.ag-theme-alpine-custom .ag-row-footer {
  font-weight: 700 !important;
  font-style: italic;
  background-color: var(--ag-grid-table-theme-accent-soft) !important;
  border-top: 2px solid var(--ag-grid-table-theme-accent) !important;
  color: var(--ag-foreground-color);
  font-size: 0.875rem;
}

.ag-theme-alpine-custom .ag-grand-total-row {
  font-weight: 800 !important;
  background-color: var(--ag-grid-table-theme-accent-soft) !important;
  border-top: 2px solid var(--ag-grid-table-theme-accent) !important;
  color: var(--ag-foreground-color);
  font-size: 0.875rem;
}

/* =========================================================
  🎯 LOADING OVERLAY
  ========================================================= */
.ag-theme-alpine-custom .ag-overlay-loading-wrapper {
  background-color: rgba(15, 23, 42, 0.5) !important;
  backdrop-filter: blur(4px);
}

.ag-theme-alpine-custom .ag-overlay-loading-center {
  background-color: var(--ctx-bg) !important;
  color: var(--ctx-fg) !important;
  border: 1px solid var(--ctx-border) !important;
  border-radius: 12px !important;
  padding: 20px 28px !important;
  box-shadow: var(--ctx-shadow) !important;
  font-size: 0.875rem;
}

.ag-theme-alpine-custom .ag-overlay-loading-center .ag-loading-icon {
  color: var(--ag-grid-table-theme-accent);
}

.ag-theme-alpine-custom .ag-overlay-loading-center .ag-loading-text {
  color: var(--ctx-fg);
  font-weight: 500;
  font-size: 0.875rem;
}

/* =========================================================
  🎯 EMPTY STATE
  ========================================================= */
.ag-theme-alpine-custom .ag-overlay-no-rows-wrapper {
  background-color: var(--ag-background-color) !important;
  color: var(--ctx-fg-muted) !important;
  font-size: 0.875rem;
}

/* =========================================================
  🎯 TOOLTIP
  ========================================================= */
.ag-theme-alpine-custom .ag-tooltip-custom,
.ag-theme-alpine-custom .ag-popup .ag-tooltip {
  background-color: var(--ctx-bg) !important;
  color: var(--ctx-fg) !important;
  border: 1px solid var(--ctx-border) !important;
  border-radius: 8px !important;
  padding: 6px 10px !important;
  font-size: 0.8125rem !important;
  box-shadow: var(--ctx-shadow) !important;
  backdrop-filter: blur(12px);
}

/* =========================================================
  🎯 RICH SELECT / DROPDOWN
  ========================================================= */
.ag-theme-alpine-custom .ag-select .ag-picker-field-wrapper {
  background-color: var(--ag-background-color) !important;
  color: var(--ctx-fg) !important;
  border: 1px solid var(--ctx-border) !important;
  border-radius: 8px !important;
  padding: 6px 10px !important;
  font-size: 0.875rem;
}

.ag-theme-alpine-custom .ag-select .ag-picker-field-wrapper:focus {
  border-color: var(--ag-grid-table-theme-accent) !important;
  box-shadow: 0 0 0 3px var(--ag-grid-table-theme-accent-soft) !important;
}

/* =========================================================
  🎯 CELL EDITORS
  ========================================================= */
.ag-theme-alpine-custom .ag-cell-edit-input {
  background-color: var(--ag-background-color) !important;
  color: var(--ctx-fg) !important;
  border: 2px solid var(--ag-grid-table-theme-accent) !important;
  border-radius: 6px !important;
  padding: 4px 8px !important;
  font-family: var(--ag-font-family);
  font-size: 0.875rem;
}

.ag-theme-alpine-custom .ag-cell-edit-input:focus {
  outline: none !important;
  box-shadow: 0 0 0 3px var(--ag-grid-table-theme-accent-soft) !important;
}

/* =========================================================
  🎯 FILTER BUILDER (Advanced Filter)
  ========================================================= */
.ag-theme-alpine-custom .ag-advanced-filter-builder {
  background-color: var(--ctx-bg) !important;
  color: var(--ctx-fg) !important;
  padding: 12px !important;
  font-size: 0.875rem;
}

.ag-theme-alpine-custom .ag-filter-builder-group {
  background-color: var(--ag-background-color) !important;
  border: 1px solid var(--ctx-border) !important;
  border-radius: 8px !important;
  padding: 8px !important;
  margin-bottom: 8px !important;
}

.ag-theme-alpine-custom .ag-filter-builder-group-join {
  color: var(--ag-grid-table-theme-accent) !important;
  font-weight: 700 !important;
  background: var(--ag-grid-table-theme-accent-soft) !important;
  padding: 2px 8px !important;
  border-radius: 4px !important;
  font-size: 0.8125rem;
}

/* =========================================================
  🎯 RICH SELECT DROPDOWN LIST
  ========================================================= */
.ag-theme-alpine-custom .ag-picker-expanded {
  background-color: var(--ctx-bg) !important;
  border: 1px solid var(--ctx-border) !important;
  border-radius: 12px !important;
  box-shadow: var(--ctx-shadow) !important;
  backdrop-filter: blur(16px);
}

.ag-theme-alpine-custom .ag-list-item-selected,
.ag-theme-alpine-custom .ag-list-item-hovered {
  background-color: var(--ctx-hover) !important;
  color: var(--ag-grid-table-theme-accent) !important;
  font-size: 0.875rem;
}

/* =========================================================
  🎯 HEADER FILTER ICON & SORT ICON
  ========================================================= */
.ag-theme-alpine-custom .ag-header-icon {
  color: var(--ag-header-foreground-color);
  opacity: 0.7;
  transition: all 0.15s ease;
}

.ag-theme-alpine-custom .ag-header-icon:hover {
  color: var(--ag-grid-table-theme-accent);
  opacity: 1;
}

.ag-theme-alpine-custom .ag-header-cell-menu-button:hover {
  color: var(--ag-grid-table-theme-accent) !important;
}

.ag-theme-alpine-custom .ag-sort-ascending-icon,
.ag-theme-alpine-custom .ag-sort-descending-icon {
  color: var(--ag-grid-table-theme-accent) !important;
}

/* =========================================================
  🎯 FOCUS STATES
  ========================================================= */
.ag-theme-alpine-custom *:focus-visible {
  outline: 2px solid var(--ag-grid-table-theme-accent) !important;
  outline-offset: 2px;
  border-radius: 4px;
}

/* =========================================================
  🎯 SELECTION HIGHLIGHT
  ========================================================= */
.ag-theme-alpine-custom .ag-range-selected {
  background-color: var(--ag-grid-table-theme-accent-soft) !important;
}

.ag-theme-alpine-custom .ag-cell-range-selected {
  border-color: var(--ag-grid-table-theme-accent) !important;
}

.ag-theme-alpine-custom .ag-cell-range-selected-1 {
  background-color: var(--ag-grid-table-theme-accent-soft) !important;
}

/* =========================================================
  🎯 RESPONSIVE — موبایل
  ========================================================= */
@media (max-width: 768px) {
  .ag-theme-alpine-custom {
    --ag-font-size: 0.8125rem;
    --ag-cell-horizontal-padding: 7px;
    --ag-grid-size: 3px;
  }

  .ag-theme-alpine-custom .ag-header-cell {
    font-size: 0.875rem;
    padding: 0 7px;
  }

  .ag-theme-alpine-custom .ag-column-drop-cell {
    font-size: 0.8125rem;
    padding: 2px 6px;
  }
}

@media (max-width: 1280px) {
  .ag-theme-alpine-custom .ag-row,
  .ag-theme-alpine-custom .ag-cell {
    line-height: 1.25;
  }
}

/* =========================================================
  🧩 DESIGN-SYSTEM DENSITY / VARIANT / DIRECTION CLASSES
  ========================================================= */
.ag-theme-alpine-custom.ag-grid-table-density-compact,
.ag-theme-alpine-custom.ag-grid-table-density-comfortable,
.ag-theme-alpine-custom.ag-grid-table-density-spacious {
  --ag-cell-horizontal-padding: var(--ag-grid-table-cell-horizontal-padding, 12px);
  --ag-grid-size: var(--ag-grid-table-grid-size, 5px);
}

.ag-theme-alpine-custom.ag-grid-table-variant-minimal .ag-root-wrapper {
  border-color: transparent;
  box-shadow: none;
}

.ag-theme-alpine-custom.ag-grid-table-variant-bordered .ag-root-wrapper {
  border: 1px solid var(--ag-grid-table-theme-border);
}

.ag-theme-alpine-custom.ag-grid-table-variant-elevated .ag-root-wrapper {
  box-shadow: var(--ag-grid-table-shadow, 0 20px 40px -24px rgba(15, 23, 42, 0.45));
}

.ag-theme-alpine-custom.ag-grid-table-high-contrast {
  --ag-border-color: color-mix(in srgb, var(--ag-grid-table-theme-border) 70%, var(--ag-grid-table-theme-accent) 30%);
  --ag-selected-row-background-color: rgba(var(--accent-rgb, 99, 102, 241), 0.26);
}

.ag-theme-alpine-custom.ag-grid-table-rtl {
  direction: rtl;
}

.ag-theme-alpine-custom.ag-grid-table-ltr {
  direction: ltr;
}

/* =========================================================
  🧮 CUSTOM PIVOT — responsive enterprise workspace
  ========================================================= */
.ag-grid-table-pivot-workspace {
  --pivot-toolbar-height: clamp(38px, 4.2vh, 46px);
}

.ag-grid-table-pivot-action {
  border: 1px solid color-mix(in srgb, var(--ag-grid-table-theme-accent) 42%, var(--ag-grid-table-theme-border)) !important;
  background: linear-gradient(135deg, color-mix(in srgb, var(--ag-grid-table-theme-accent) 18%, var(--ag-grid-table-theme-surface)), color-mix(in srgb, var(--ag-grid-table-theme-accent) 8%, var(--ag-grid-table-theme-surface))) !important;
  color: var(--ag-grid-table-theme-text) !important;
  box-shadow: 0 10px 24px -20px var(--ag-grid-table-theme-accent-glow);
}

.ag-grid-table-pivot-action:hover {
  border-color: var(--ag-grid-table-theme-accent) !important;
  background: linear-gradient(135deg, color-mix(in srgb, var(--ag-grid-table-theme-accent) 26%, var(--ag-grid-table-theme-surface)), color-mix(in srgb, var(--ag-grid-table-theme-accent) 12%, var(--ag-grid-table-theme-surface))) !important;
  color: var(--ag-grid-table-theme-accent) !important;
}

.ag-grid-table-pivot-grid-shell .ag-root-wrapper,
.ag-grid-table-detail-grid-shell .ag-root-wrapper {
  border-radius: 14px;
}

.ag-grid-table-pivot-workspace select,
.ag-grid-table-pivot-workspace input {
  font-family: inherit;
}

.ag-grid-table-pivot-workspace [dir='rtl'],
.ag-grid-table-pivot-workspace[dir='rtl'] {
  text-align: right;
}

.ag-grid-table-pivot-workspace .ag-grid-table-pivot-grid-shell {
  min-height: max(420px, calc(100vh - 220px));
}

.ag-grid-table-pivot-workspace .ag-header-cell-label,
.ag-grid-table-pivot-workspace .ag-cell {
  line-height: 1.7;
}

.ag-grid-table-pivot-workspace .ag-grid-table-pivot-value-cell {
  transition: background-color 120ms ease, box-shadow 120ms ease;
}

.ag-grid-table-pivot-workspace .ag-grid-table-pivot-total-cell {
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ag-grid-table-theme-accent) 20%, transparent);
}

@media (max-width: 900px) {
  .ag-grid-table-pivot-workspace .ag-grid-table-pivot-grid-shell {
    min-height: max(400px, calc(100vh - 250px));
  }
}

@media (max-width: 1440px) {
  .ag-grid-table-pivot-workspace .pivot-chrome-compact { padding: 0.5rem 0.75rem !important; }
  .ag-grid-table-pivot-workspace .pivot-title { font-size: 1rem !important; }
  .ag-grid-table-pivot-workspace .pivot-subtitle { font-size: var(--app-font-size-sm) !important; }
}

@media (max-width: 1180px) {
  .ag-grid-table-pivot-workspace .pivot-extra-stat { display: none; }
  .ag-grid-table-pivot-workspace .ag-grid-table-pivot-grid-shell { min-height: calc(100vh - 190px) !important; }
}

/* Final stability patch: opaque panels, compact drag ghost, Pivot page polish */
.ag-theme-alpine-custom .ag-menu,
.ag-theme-alpine-custom .ag-menu-list,
.ag-theme-alpine-custom .ag-tabs,
.ag-theme-alpine-custom .ag-popup-child,
.ag-theme-alpine-custom .ag-popup,
.ag-theme-alpine-custom .ag-select-list,
.ag-theme-alpine-custom .ag-rich-select,
.ag-theme-alpine-custom .ag-picker-field-wrapper,
.ag-theme-alpine-custom .ag-chart-menu,
.ag-theme-alpine-custom .ag-chart-settings-nav-bar,
.ag-theme-alpine-custom .ag-chart-settings-panel,
.ag-theme-alpine-custom .ag-chart-tabbed-menu,
.ag-theme-alpine-custom .ag-panel,
.ag-theme-alpine-custom .ag-dialog,
.ag-theme-alpine-custom .ag-column-select,
.ag-theme-alpine-custom .ag-filter,
.ag-grid-table-pivot-workspace .ag-grid-table-pivot-action,
.ag-grid-table-pivot-workspace select,
.ag-grid-table-pivot-workspace input,
.ag-grid-table-pivot-workspace [role='listbox'],
.ag-grid-table-pivot-workspace [role='dialog'] {
  background-color: var(--card-bg, var(--ag-grid-table-theme-surface, #fff)) !important;
  color: var(--foreground, var(--ag-grid-table-theme-text, #111827)) !important;
  backdrop-filter: none !important;
}

.ag-theme-alpine-custom .ag-drag-ghost,
.ag-theme-alpine-custom .ag-column-moving .ag-drag-ghost {
  width: auto !important;
  max-width: 240px !important;
  min-height: 34px !important;
  padding: 7px 12px !important;
  border-radius: 12px !important;
  border: 1px solid var(--card-border, #e5e7eb) !important;
  background: var(--card-bg, #fff) !important;
  color: var(--foreground, #111827) !important;
  box-shadow: 0 14px 34px -18px rgba(0,0,0,.42) !important;
  font-family: var(--ag-font-family, 'Vazir', Tahoma, sans-serif) !important;
  font-size: 0.875rem !important;
  overflow: hidden !important;
}

.ag-theme-alpine-custom .ag-drag-ghost * {
  background: transparent !important;
  color: inherit !important;
  font-family: var(--ag-font-family, 'Vazir', Tahoma, sans-serif) !important;
}

.ag-grid-table-pivot-workspace {
  font-family: var(--ag-font-family, 'Vazir', 'Vazirmatn', Tahoma, sans-serif) !important;
  font-size: 1rem !important;
}
.ag-grid-table-pivot-workspace .ag-grid-table-pivot-step-help,
.ag-grid-table-pivot-workspace .ag-grid-table-pivot-intro { display: none !important; }
.ag-grid-table-pivot-workspace .ag-grid-table-pivot-steps > div,
.ag-grid-table-pivot-workspace .ag-grid-table-pivot-display-options {
  min-width: 0 !important;
  padding: 12px !important;
  border-radius: 18px !important;
  border: 1px solid var(--card-border) !important;
  background: var(--card-bg) !important;
}
.ag-grid-table-pivot-workspace .ag-grid-table-pivot-drop-zone {
  min-height: 52px !important;
  max-height: 120px !important;
  overflow: auto !important;
}
.ag-grid-table-pivot-workspace .ag-grid-table-pivot-grid-shell .ag-header,
.ag-grid-table-detail-grid-shell .ag-header { min-height: 48px !important; }
.ag-grid-table-pivot-workspace .ag-header-cell-text,
.ag-grid-table-detail-grid-shell .ag-header-cell-text {
  font-size: 1.03125rem !important;
  line-height: 1.45 !important;
  white-space: normal !important;
  overflow: visible !important;
  text-overflow: clip !important;
}
.ag-grid-table-pivot-workspace .ag-cell,
.ag-grid-table-detail-grid-shell .ag-cell {
  font-size: 1rem !important;
  line-height: 1.65 !important;
}
.ag-grid-table-column-search-inline input::placeholder { color: var(--text-tertiary, #94a3b8); }

.ag-theme-alpine-custom .ag-chart-menu,
.ag-theme-alpine-custom .ag-chart-menu *,
.ag-theme-alpine-custom .ag-chart-settings-panel,
.ag-theme-alpine-custom .ag-chart-settings-panel * {
  color: var(--foreground, #e5e7eb) !important;
  font-family: var(--ag-font-family, 'Vazir', Tahoma, sans-serif) !important;
}

.ag-theme-alpine-custom .ag-row-group,
.ag-theme-alpine-custom .ag-row-group .ag-cell,
.ag-theme-alpine-custom .ag-group-value {
  font-size: 1rem !important;
  font-weight: 700 !important;
}

/* Stable patch: clearer set-filter rows and non-intrusive animated search affordance. */
.ag-theme-alpine-custom .ag-set-filter-item {
  padding-block: 6px !important;
  margin-block: 2px !important;
  min-height: 34px !important;
}

@keyframes ag-grid-table-search-ring-spin {
  0% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
  100% { background-position: 0% 50%; }
}

.ag-grid-table-search-ring {
  border-color: transparent !important;
  background:
    linear-gradient(var(--card-bg), var(--card-bg)) padding-box,
    linear-gradient(120deg,
      color-mix(in srgb, var(--accent) 18%, transparent),
      color-mix(in srgb, var(--accent) 75%, white 16%),
      color-mix(in srgb, var(--accent) 22%, transparent)) border-box !important;
  background-size: 100% 100%, 240% 240% !important;
  animation: ag-grid-table-search-ring-spin 7s ease-in-out infinite !important;
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--accent) 8%, transparent), 0 8px 22px -20px var(--accent-glow) !important;
}

.ag-grid-table-search-ring:focus {
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 24%, transparent), 0 10px 28px -20px var(--accent-glow) !important;
}

@media (prefers-reduced-motion: reduce) {
  .ag-grid-table-search-ring { animation: none !important; }
}

.ag-grid-table-pivot-display-options {
  min-height: 118px;
}

.ag-grid-table-pivot-workspace .ag-grid-table-pivot-display-options input[type="checkbox"] {
  cursor: pointer;
}

.ag-grid-table-detail-grid-shell .ag-paging-panel {
  min-height: 42px !important;
  padding-inline: 10px !important;
  background: var(--card-bg) !important;
  color: var(--foreground) !important;
  border-top: 1px solid var(--card-border) !important;
}

.ag-grid-table-detail-grid-shell .ag-root-wrapper {
  min-height: 0 !important;
}

.ag-grid-table-pivot-grid-shell .ag-grid-table-pivot-column-total-row .ag-cell {
  background: var(--accent-soft) !important;
  color: var(--accent) !important;
  font-weight: 900 !important;
  border-top: 1px solid color-mix(in srgb, var(--accent) 40%, var(--card-border)) !important;
}


/* Final focused patch: only remaining bug fixes (search ring, set filter spacing, dark charts/pivot readability). */
.ag-grid-table-search-animated-frame {
  position: relative;
  isolation: isolate;
}

.ag-grid-table-search-animated-frame::before {
  content: "";
  position: absolute;
  inset: -2px;
  border-radius: 0.9rem;
  padding: 2px;
  pointer-events: none;
  z-index: 0;
  background: conic-gradient(
    from var(--ag-grid-table-search-angle, 0deg),
    color-mix(in srgb, var(--accent, #6366f1) 12%, transparent),
    color-mix(in srgb, var(--accent, #6366f1) 85%, white 10%),
    color-mix(in srgb, var(--accent, #6366f1) 18%, transparent),
    color-mix(in srgb, var(--accent, #6366f1) 72%, white 12%),
    color-mix(in srgb, var(--accent, #6366f1) 12%, transparent)
  );
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
  animation: ag-grid-table-search-border-rotate 8s linear infinite;
  opacity: 0.72;
}

.ag-grid-table-search-animated-frame:focus-within::before {
  opacity: 0.95;
  filter: drop-shadow(0 0 8px color-mix(in srgb, var(--accent, #6366f1) 35%, transparent));
}

.ag-grid-table-search-animated-frame > input,
.ag-grid-table-search-animated-frame > svg,
.ag-grid-table-search-animated-frame > .ag-grid-table-search-ring {
  position: relative;
  z-index: 1;
}

.ag-grid-table-search-animated-frame .ag-grid-table-search-ring {
  background: var(--card-bg, var(--ag-grid-table-theme-surface, #fff)) !important;
  border-color: color-mix(in srgb, var(--accent, #6366f1) 42%, var(--card-border, #e5e7eb)) !important;
  animation: none !important;
  box-shadow: 0 8px 22px -20px var(--accent-glow, rgba(99,102,241,.35)) !important;
}

@keyframes ag-grid-table-search-border-rotate {
  to { --ag-grid-table-search-angle: 360deg; }
}

@property --ag-grid-table-search-angle {
  syntax: '<angle>';
  initial-value: 0deg;
  inherits: false;
}

@media (prefers-reduced-motion: reduce) {
  .ag-grid-table-search-animated-frame::before { animation: none !important; }
}

/* AG Set Filter rows: AG Grid virtual list uses fixed rows, so spacing must be applied at row + checkbox level. */
.ag-theme-alpine-custom .ag-set-filter-list,
.ag-theme-alpine-custom .ag-set-filter .ag-virtual-list-viewport {
  padding-block: 8px !important;
  box-sizing: border-box !important;
}

.ag-theme-alpine-custom .ag-set-filter .ag-virtual-list-item,
.ag-theme-alpine-custom .ag-set-filter-list .ag-virtual-list-item {
  min-height: 40px !important;
  display: flex !important;
  align-items: center !important;
  box-sizing: border-box !important;
  padding-block: 3px !important;
}

.ag-theme-alpine-custom .ag-set-filter-item {
  width: 100% !important;
  min-height: 36px !important;
  padding: 7px 10px !important;
  margin: 2px 4px !important;
  border-radius: 9px !important;
  display: flex !important;
  align-items: center !important;
  box-sizing: border-box !important;
}

.ag-theme-alpine-custom .ag-set-filter-item-checkbox,
.ag-theme-alpine-custom .ag-set-filter-item .ag-checkbox,
.ag-theme-alpine-custom .ag-set-filter-item .ag-input-field {
  min-height: 30px !important;
  display: flex !important;
  align-items: center !important;
  gap: 8px !important;
  width: 100% !important;
}

.ag-theme-alpine-custom .ag-set-filter-item .ag-checkbox-label,
.ag-theme-alpine-custom .ag-set-filter-item .ag-label,
.ag-theme-alpine-custom .ag-set-filter-item .ag-input-field-label {
  line-height: 1.6 !important;
  min-height: 24px !important;
  display: flex !important;
  align-items: center !important;
  color: var(--ag-grid-table-theme-text) !important;
}

/* Keep Pivot/detail grids visually aligned with the main grid in light and dark mode; no layout change. */
.ag-grid-table-pivot-workspace .ag-theme-alpine-custom,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom,
.ag-grid-table-detail-modal .ag-theme-alpine-custom {
  --ag-background-color: var(--ag-grid-table-theme-surface) !important;
  --ag-foreground-color: var(--ag-grid-table-theme-text) !important;
  --ag-header-background-color: var(--ag-grid-table-theme-accent) !important;
  --ag-header-foreground-color: var(--ag-grid-table-header-text-dynamic) !important;
  --ag-border-color: var(--ag-grid-table-theme-border) !important;
  --ag-row-hover-color: var(--ag-grid-table-theme-row-hover) !important;
  --ag-selected-row-background-color: var(--ag-grid-table-theme-row-selected) !important;
  background-color: var(--ag-grid-table-theme-surface) !important;
  color: var(--ag-grid-table-theme-text) !important;
}

.ag-grid-table-pivot-workspace .ag-theme-alpine-custom .ag-root-wrapper,
.ag-grid-table-pivot-workspace .ag-theme-alpine-custom .ag-center-cols-viewport,
.ag-grid-table-pivot-workspace .ag-theme-alpine-custom .ag-center-cols-container,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-root-wrapper,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-root-wrapper {
  background-color: var(--ag-grid-table-theme-surface) !important;
  color: var(--ag-grid-table-theme-text) !important;
}

.ag-grid-table-pivot-workspace .ag-theme-alpine-custom .ag-cell,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-cell,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-cell,
.ag-grid-table-pivot-workspace .ag-theme-alpine-custom .ag-paging-panel,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-paging-panel,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-paging-panel {
  color: var(--ag-grid-table-theme-text) !important;
  background-color: transparent !important;
  border-color: var(--ag-grid-table-theme-border) !important;
}

/* Chart popup/settings readability in both modes without changing chart behavior. */
.ag-theme-alpine-custom .ag-chart-menu,
.ag-theme-alpine-custom .ag-chart-menu .ag-menu-list,
.ag-theme-alpine-custom .ag-chart-menu .ag-menu-option,
.ag-theme-alpine-custom .ag-chart-settings-panel,
.ag-theme-alpine-custom .ag-chart-tabbed-menu,
.ag-theme-alpine-custom .ag-chart-settings-nav-bar,
.ag-theme-alpine-custom .ag-chart-menu-panel,
.ag-theme-alpine-custom .ag-chart-format-section,
.ag-theme-alpine-custom .ag-chart-data-section {
  background-color: var(--ag-grid-table-theme-surface) !important;
  color: var(--ag-grid-table-theme-text) !important;
  border-color: var(--ag-grid-table-theme-border) !important;
  backdrop-filter: none !important;
}

.ag-theme-alpine-custom .ag-chart-menu label,
.ag-theme-alpine-custom .ag-chart-menu span,
.ag-theme-alpine-custom .ag-chart-menu button,
.ag-theme-alpine-custom .ag-chart-settings-panel label,
.ag-theme-alpine-custom .ag-chart-settings-panel span,
.ag-theme-alpine-custom .ag-chart-settings-panel button,
.ag-theme-alpine-custom .ag-chart-settings-panel input,
.ag-theme-alpine-custom .ag-chart-settings-panel select,
.ag-theme-alpine-custom .ag-chart-settings-panel .ag-label,
.ag-theme-alpine-custom .ag-chart-settings-panel .ag-picker-field-display,
.ag-theme-alpine-custom .ag-chart-settings-panel .ag-picker-field-icon {
  color: var(--ag-grid-table-theme-text) !important;
  font-family: var(--ag-font-family, 'Vazir', Tahoma, sans-serif) !important;
}

.ag-theme-alpine-custom .ag-chart-settings-panel input,
.ag-theme-alpine-custom .ag-chart-settings-panel select,
.ag-theme-alpine-custom .ag-chart-settings-panel .ag-picker-field-wrapper,
.ag-theme-alpine-custom .ag-chart-settings-panel .ag-input-wrapper {
  background-color: var(--ag-grid-table-theme-muted-surface) !important;
  border-color: var(--ag-grid-table-theme-border) !important;
}


/* =========================================================
  HR React legacy visual merge layer
  Source intent: Quartz-like contrast, strong header, visible row
  striping, centered Persian cells, explicit vertical grid lines,
  and clearer side/filter panels. Existing AG Grid package API and
  behavior stay intact; this is a skin-level merge only.
  ========================================================= */
.ag-theme-alpine-custom {
  --ag-grid-table-legacy-header-light: rgba(0, 136, 139, 0.92);
  --ag-grid-table-legacy-header-dark: rgb(20, 20, 80);
  --ag-grid-table-legacy-header-text: #ffffff;
  --ag-grid-table-legacy-grid-bg-light: rgba(230, 230, 235, 1);
  --ag-grid-table-legacy-grid-bg-dark: rgba(48, 47, 47, 1);
  --ag-grid-table-legacy-row-odd-light: rgba(187, 183, 183, 0.30);
  --ag-grid-table-legacy-row-even-light: rgba(255, 255, 255, 0.96);
  --ag-grid-table-legacy-row-odd-dark: rgba(75, 75, 78, 1);
  --ag-grid-table-legacy-row-even-dark: rgb(40, 40, 50);
  --ag-grid-table-legacy-hover-light: rgba(246, 59, 106, 0.22);
  --ag-grid-table-legacy-hover-dark: rgba(246, 59, 106, 0.42);
  --ag-grid-table-legacy-selected-light: rgba(43, 142, 192, 0.32);
  --ag-grid-table-legacy-selected-dark: rgba(10, 170, 250, 0.34);
  --ag-grid-table-legacy-border-light: rgba(2, 9, 17, 0.22);
  --ag-grid-table-legacy-border-dark: rgba(255, 255, 255, 0.16);
}

.ag-theme-alpine-custom.light-grid,
html.light .ag-theme-alpine-custom,
.light .ag-theme-alpine-custom,
body.light .ag-theme-alpine-custom {
  --ag-header-background-color: var(--ag-grid-table-legacy-header-light) !important;
  --ag-header-foreground-color: var(--ag-grid-table-legacy-header-text) !important;
  --ag-background-color: var(--ag-grid-table-legacy-row-even-light) !important;
  --ag-alternate-background-color: var(--ag-grid-table-legacy-row-odd-light) !important;
  --ag-row-hover-color: var(--ag-grid-table-legacy-hover-light) !important;
  --ag-selected-row-background-color: var(--ag-grid-table-legacy-selected-light) !important;
  --ag-border-color: var(--ag-grid-table-legacy-border-light) !important;
  --ag-grid-table-theme-row-hover: var(--ag-grid-table-legacy-hover-light) !important;
  --ag-grid-table-theme-row-selected: var(--ag-grid-table-legacy-selected-light) !important;
  --ag-grid-table-theme-border: var(--ag-grid-table-legacy-border-light) !important;
}

.ag-theme-alpine-custom.dark-grid,
html.dark .ag-theme-alpine-custom,
.dark .ag-theme-alpine-custom,
body.dark .ag-theme-alpine-custom {
  --ag-header-background-color: var(--ag-grid-table-legacy-header-dark) !important;
  --ag-header-foreground-color: var(--ag-grid-table-legacy-header-text) !important;
  --ag-background-color: var(--ag-grid-table-legacy-row-even-dark) !important;
  --ag-alternate-background-color: var(--ag-grid-table-legacy-row-odd-dark) !important;
  --ag-row-hover-color: var(--ag-grid-table-legacy-hover-dark) !important;
  --ag-selected-row-background-color: var(--ag-grid-table-legacy-selected-dark) !important;
  --ag-border-color: var(--ag-grid-table-legacy-border-dark) !important;
  --ag-grid-table-theme-row-hover: var(--ag-grid-table-legacy-hover-dark) !important;
  --ag-grid-table-theme-row-selected: var(--ag-grid-table-legacy-selected-dark) !important;
  --ag-grid-table-theme-border: var(--ag-grid-table-legacy-border-dark) !important;
}

.ag-grid-table-shell {
  background: var(--ag-grid-table-legacy-grid-bg-light, var(--card-bg)) !important;
}
.dark .ag-grid-table-shell,
html.dark .ag-grid-table-shell,
.ag-theme-alpine-custom.dark-grid .ag-root-wrapper {
  background: var(--ag-grid-table-legacy-grid-bg-dark, var(--card-bg)) !important;
}

.ag-theme-alpine-custom .ag-root-wrapper,
.ag-theme-alpine-custom .ag-root,
.ag-theme-alpine-custom .ag-body-viewport,
.ag-theme-alpine-custom .ag-center-cols-viewport {
  background-color: var(--ag-background-color) !important;
}

.ag-theme-alpine-custom .ag-header,
.ag-theme-alpine-custom .ag-header-row,
.ag-theme-alpine-custom .ag-header-cell,
.ag-theme-alpine-custom .ag-header-group-cell,
.ag-theme-alpine-custom .ag-row-group-panel {
  background: var(--ag-header-background-color) !important;
  color: var(--ag-header-foreground-color) !important;
}

.ag-theme-alpine-custom .ag-header-cell,
.ag-theme-alpine-custom .ag-header-group-cell {
  border-inline-end: 1px solid rgba(255, 255, 255, 0.28) !important;
  border-bottom: 2px solid rgba(255, 255, 255, 0.92) !important;
  text-align: center !important;
}

.ag-theme-alpine-custom .ag-header-cell-label,
.ag-theme-alpine-custom .ag-header-group-cell-label {
  justify-content: center !important;
  text-align: center !important;
}

.ag-theme-alpine-custom .ag-header-cell-text,
.ag-theme-alpine-custom .ag-header-group-text {
  color: var(--ag-header-foreground-color) !important;
  font-weight: 800 !important;
  text-transform: none !important;
  letter-spacing: 0 !important;
}

.ag-theme-alpine-custom .ag-header-cell-filtered {
  background: rgba(0, 17, 255, 0.26) !important;
}

.ag-theme-alpine-custom .ag-row-even {
  background-color: var(--ag-background-color) !important;
}
.ag-theme-alpine-custom .ag-row-odd {
  background-color: var(--ag-alternate-background-color) !important;
}

.ag-theme-alpine-custom .ag-row:hover:not(.ag-row-selected),
.ag-theme-alpine-custom .ag-row-hover:not(.ag-row-selected) {
  background-color: var(--ag-row-hover-color) !important;
}

.ag-theme-alpine-custom .ag-row-selected,
.ag-theme-alpine-custom .ag-row-selected:hover {
  background-color: var(--ag-selected-row-background-color) !important;
  color: var(--ag-foreground-color) !important;
  box-shadow: inset 4px 0 0 var(--ag-grid-table-theme-accent), inset 0 0 0 1px color-mix(in srgb, var(--ag-grid-table-theme-accent) 38%, transparent) !important;
}

[dir="rtl"] .ag-theme-alpine-custom .ag-row-selected,
.ag-theme-alpine-custom.ag-grid-table-rtl .ag-row-selected {
  box-shadow: inset -4px 0 0 var(--ag-grid-table-theme-accent), inset 0 0 0 1px color-mix(in srgb, var(--ag-grid-table-theme-accent) 38%, transparent) !important;
}

.ag-theme-alpine-custom .ag-cell,
.ag-theme-alpine-custom .ag-full-width-row .ag-cell-wrapper {
  justify-content: center;
  text-align: center;
  border-inline-end: 1px solid var(--ag-border-color) !important;
  color: var(--ag-foreground-color) !important;
  font-weight: 500;
}

.ag-theme-alpine-custom .ag-cell-value,
.ag-theme-alpine-custom .ag-group-value {
  width: 100%;
  text-align: center;
}

.ag-theme-alpine-custom .ag-column-drop-cell {
  background-color: #e0d1d1 !important;
  border: 1px solid rgba(0, 0, 0, 0.78) !important;
  border-radius: 6px !important;
  color: #111827 !important;
  font-weight: 800 !important;
  padding: 4px 10px !important;
  min-height: 30px !important;
}

.ag-theme-alpine-custom .ag-column-drop-cell-text {
  color: #111827 !important;
  font-weight: 800 !important;
}

.ag-theme-alpine-custom .ag-column-drop-cell-button,
.ag-theme-alpine-custom .ag-column-drop-cell .ag-icon-cancel {
  color: #ef0000 !important;
}

.ag-theme-alpine-custom .ag-column-drop-cell:hover {
  background-color: #c8b9b9 !important;
  border-color: #ffeb3b !important;
}

.ag-theme-alpine-custom .ag-tool-panel-wrapper,
.ag-theme-alpine-custom .ag-column-select-header,
.ag-theme-alpine-custom .ag-filter-toolpanel-header,
.ag-theme-alpine-custom .ag-pivot-toolpanel-header,
.ag-theme-alpine-custom .ag-panel-title-bar,
.ag-theme-alpine-custom .ag-list-item,
.ag-theme-alpine-custom .ag-column-select-list,
.ag-theme-alpine-custom .ag-filter-toolpanel-instance {
  color: var(--ag-foreground-color) !important;
  background-color: var(--ag-background-color) !important;
  border-color: var(--ag-border-color) !important;
}

.ag-theme-alpine-custom .ag-side-bar,
.ag-theme-alpine-custom .ag-side-buttons {
  background: linear-gradient(180deg, var(--ag-header-background-color), color-mix(in srgb, var(--ag-header-background-color) 86%, #111827 14%)) !important;
}

.ag-theme-alpine-custom .ag-status-bar,
.ag-theme-alpine-custom .ag-paging-panel {
  min-height: 40px !important;
  background-color: var(--ag-background-color) !important;
  color: var(--ag-foreground-color) !important;
  border-top: 1px solid var(--ag-border-color) !important;
}

.ag-grid-table-empty-state-icon {
  display: inline-flex;
  font-size: 3.375rem;
  line-height: 1;
  opacity: 0.58;
  animation: ag-grid-table-empty-bounce 1.8s ease-in-out infinite;
}

@keyframes ag-grid-table-empty-bounce {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-8px); }
}

.ag-grid-table-toast {
  border: 1px solid var(--card-border);
  box-shadow: 0 18px 42px -24px var(--accent-glow, rgba(15, 23, 42, 0.35));
  font-weight: 700;
}

.ag-grid-table-error-overlay {
  box-shadow: 0 18px 55px -35px rgba(239, 68, 68, 0.55);
}

.ag-grid-table-root .ag-grid-table-toolbar,
.ag-grid-table-root .ag-grid-table-saved-views,
.ag-grid-table-root .ag-grid-table-column-search-inline,
.ag-grid-table-root .ag-grid-table-quick-search {
  font-family: var(--ag-font-family, "Vazir Light UI", "Vazir", "Vazirmatn", Tahoma, Arial, system-ui, sans-serif) !important;
}



/* =========================================================
  Stable theme-sync patch: keep the stable layout, align visual chrome with host site.
  ========================================================= */
.ag-theme-alpine-custom {
  --ag-header-background-color: color-mix(in srgb, var(--ag-grid-table-theme-muted-surface) 86%, var(--ag-grid-table-theme-surface) 14%) !important;
  --ag-header-foreground-color: var(--ag-grid-table-theme-text) !important;
  --ag-floating-filter-bg: var(--ag-grid-table-theme-surface) !important;
  --ag-floating-filter-border: var(--ag-grid-table-theme-border) !important;
  --ag-floating-filter-text: var(--ag-grid-table-theme-text) !important;
  --ag-floating-filter-placeholder: var(--ag-grid-table-theme-muted-text) !important;
  --ag-row-border-color: var(--ag-grid-table-theme-border) !important;
}

.ag-theme-alpine-custom .ag-root-wrapper {
  border-color: var(--ag-grid-table-theme-border) !important;
  border-radius: var(--ag-grid-table-radius, 14px) !important;
  background: var(--ag-grid-table-theme-surface) !important;
  box-shadow: var(--shadow-sm, 0 12px 36px -30px rgba(15, 23, 42, 0.45)) !important;
}

.ag-theme-alpine-custom .ag-header,
.ag-theme-alpine-custom .ag-header-row,
.ag-theme-alpine-custom .ag-header-cell,
.ag-theme-alpine-custom .ag-header-group-cell {
  background: var(--ag-header-background-color) !important;
  color: var(--ag-grid-table-theme-text) !important;
  border-color: var(--ag-grid-table-theme-border) !important;
}

.ag-theme-alpine-custom .ag-header-cell-text,
.ag-theme-alpine-custom .ag-header-group-text,
.ag-theme-alpine-custom .ag-header-cell-label,
.ag-theme-alpine-custom .ag-header-group-cell-label,
.ag-theme-alpine-custom .ag-floating-filter,
.ag-theme-alpine-custom .ag-floating-filter *:not(.ag-icon) {
  color: var(--ag-grid-table-theme-text) !important;
}

.ag-theme-alpine-custom .ag-header-cell-filtered,
.ag-theme-alpine-custom .ag-header-cell.ag-header-cell-filtered {
  background: color-mix(in srgb, var(--ag-grid-table-theme-muted-surface) 78%, var(--ag-grid-table-theme-accent) 10%) !important;
  box-shadow: inset 0 -2px 0 var(--ag-grid-table-theme-accent) !important;
}

.ag-theme-alpine-custom .ag-side-bar,
.ag-theme-alpine-custom .ag-side-buttons,
.ag-theme-alpine-custom .ag-tool-panel-wrapper,
.ag-theme-alpine-custom .ag-column-panel,
.ag-theme-alpine-custom .ag-filters-tool-panel,
.ag-theme-alpine-custom .ag-pivot-mode-panel,
.ag-theme-alpine-custom .ag-pivot-panel {
  background: var(--ag-grid-table-theme-surface) !important;
  color: var(--ag-grid-table-theme-text) !important;
  border-color: var(--ag-grid-table-theme-border) !important;
}

.ag-theme-alpine-custom .ag-side-button,
.ag-theme-alpine-custom .ag-side-button-label,
.ag-theme-alpine-custom .ag-side-button-icon-wrapper,
.ag-theme-alpine-custom .ag-side-button .ag-icon {
  color: var(--ag-grid-table-theme-muted-text) !important;
}

.ag-theme-alpine-custom .ag-side-button:hover,
.ag-theme-alpine-custom .ag-selected .ag-side-button {
  background: var(--ag-grid-table-theme-row-hover) !important;
  color: var(--ag-grid-table-theme-accent) !important;
}

.ag-theme-alpine-custom .ag-menu,
.ag-theme-alpine-custom .ag-popup-child,
.ag-theme-alpine-custom .ag-filter,
.ag-theme-alpine-custom .ag-select-list,
.ag-theme-alpine-custom .ag-rich-select,
.ag-theme-alpine-custom .ag-tooltip {
  background: var(--ag-grid-table-theme-surface) !important;
  color: var(--ag-grid-table-theme-text) !important;
  border-color: var(--ag-grid-table-theme-border) !important;
  box-shadow: var(--shadow-lg, 0 20px 48px -32px rgba(15, 23, 42, 0.55)) !important;
}

.ag-theme-alpine-custom .ag-menu-option:hover,
.ag-theme-alpine-custom .ag-menu-option-active,
.ag-theme-alpine-custom .ag-list-item:hover,
.ag-theme-alpine-custom .ag-list-item.ag-active-item,
.ag-theme-alpine-custom .ag-column-tool-panel-column:hover,
.ag-theme-alpine-custom .ag-filter-toolpanel-header:hover {
  background: var(--ag-grid-table-theme-row-hover) !important;
  color: var(--ag-grid-table-theme-text) !important;
}

.ag-theme-alpine-custom .ag-row-hover:not(.ag-row-selected),
.ag-theme-alpine-custom .ag-row:hover:not(.ag-row-selected) {
  background-color: var(--ag-grid-table-theme-row-hover) !important;
}

.ag-theme-alpine-custom .ag-row-selected {
  background-color: var(--ag-grid-table-theme-row-selected) !important;
}

.ag-grid-table-root .ag-grid-table-toolbar,
.ag-grid-table-root .ag-grid-table-saved-views,
.ag-grid-table-root .ag-grid-table-font-controls {
  color: var(--foreground, var(--ag-grid-table-theme-text)) !important;
}

.ag-grid-table-root .ag-grid-table-search-controls {
  flex: 1 1 520px;
  max-width: min(100%, 760px);
  align-items: center !important;
}

.ag-grid-table-root .ag-grid-table-search-controls .ag-grid-table-quick-search,
.ag-grid-table-root .ag-grid-table-search-controls .ag-grid-table-column-search-inline {
  max-width: 360px;
}

.ag-grid-table-root .ag-grid-table-search-controls .ag-grid-table-search-ring,
.ag-grid-table-root .ag-grid-table-search-controls .ag-grid-table-search-clear {
  height: 34px !important;
  min-height: 34px !important;
  border-radius: calc(var(--ag-grid-table-radius, 14px) - 5px) !important;
  border: 1px solid var(--card-border, var(--ag-grid-table-theme-border)) !important;
  background: var(--card-bg, var(--ag-grid-table-theme-surface)) !important;
  color: var(--foreground, var(--ag-grid-table-theme-text)) !important;
  box-shadow: none !important;
  animation: none !important;
  font-size: var(--app-font-size-sm) !important;
}

.ag-grid-table-root .ag-grid-table-search-controls .ag-grid-table-search-ring:focus,
.ag-grid-table-root .ag-grid-table-search-controls .ag-grid-table-search-ring:focus-visible,
.ag-grid-table-root .ag-grid-table-search-controls .ag-grid-table-search-clear:focus-visible {
  border-color: var(--accent, var(--ag-grid-table-theme-accent)) !important;
  box-shadow: 0 0 0 3px var(--accent-soft, var(--ag-grid-table-theme-accent-soft)) !important;
}

.ag-grid-table-root .ag-grid-table-search-controls .ag-grid-table-search-ring::placeholder {
  color: var(--text-tertiary, var(--ag-grid-table-theme-muted-text)) !important;
  opacity: 0.85;
}

@media (max-width: 720px) {
  .ag-grid-table-root .ag-grid-table-search-controls {
    flex-basis: 100%;
  }
  .ag-grid-table-root .ag-grid-table-search-controls .ag-grid-table-quick-search,
  .ag-grid-table-root .ag-grid-table-search-controls .ag-grid-table-column-search-inline {
    min-width: 100% !important;
    max-width: 100% !important;
  }
}

.ag-grid-table-pivot-workspace,
.ag-grid-table-pivot-workspace *:not(svg):not(path):not(.ag-icon),
.ag-grid-table-detail-modal,
.ag-grid-table-detail-modal *:not(svg):not(path):not(.ag-icon),
.ag-grid-table-detail-grid-shell,
.ag-grid-table-detail-grid-shell *:not(svg):not(path):not(.ag-icon) {
  font-family: var(--ag-font-family, "Vazir Light UI", "Vazir", "Vazirmatn", Tahoma, Arial, system-ui, sans-serif) !important;
}

.ag-grid-table-pivot-redesign {
  --pivot-card-bg: var(--card-bg, var(--ag-grid-table-theme-surface, #ffffff));
  --pivot-card-border: var(--card-border, var(--ag-grid-table-theme-border, #e2e8f0));
  --pivot-muted-bg: var(--hover-bg, var(--ag-grid-table-theme-row-hover, #f8fafc));
  background: var(--card-bg, var(--ag-grid-table-theme-surface)) !important;
  color: var(--foreground, var(--ag-grid-table-theme-text)) !important;
}

.dark .ag-grid-table-pivot-redesign,
html.dark .ag-grid-table-pivot-redesign,
.ag-grid-table-pivot-redesign.dark-grid {
  --pivot-card-bg: var(--card-bg, var(--ag-grid-table-theme-surface, #0f172a));
  --pivot-card-border: var(--card-border, var(--ag-grid-table-theme-border, #334155));
  --pivot-muted-bg: var(--hover-bg, var(--ag-grid-table-theme-row-hover, #1e293b));
}

.ag-grid-table-pivot-redesign .ag-grid-table-pivot-header {
  background: var(--card-bg, var(--ag-grid-table-theme-surface)) !important;
  border-color: var(--card-border, var(--ag-grid-table-theme-border)) !important;
}

.ag-grid-table-pivot-steps > div,
.ag-grid-table-pivot-intro,
.ag-grid-table-pivot-drop-zone,
.ag-grid-table-pivot-display-options,
.ag-grid-table-detail-modal {
  background: var(--card-bg, var(--ag-grid-table-theme-surface)) !important;
  border-color: var(--card-border, var(--ag-grid-table-theme-border)) !important;
  box-shadow: var(--shadow-sm, 0 12px 36px -32px rgba(15, 23, 42, 0.45)) !important;
}

.ag-grid-table-pivot-steps > div {
  border-radius: var(--ag-grid-table-radius, 14px) !important;
  padding: 14px !important;
}

.ag-grid-table-pivot-drop-zone {
  background: var(--hover-bg, var(--ag-grid-table-theme-row-hover)) !important;
  border-style: dashed !important;
}

.ag-grid-table-pivot-step-index {
  background: var(--accent-soft, var(--ag-grid-table-theme-accent-soft)) !important;
  color: var(--accent, var(--ag-grid-table-theme-accent)) !important;
}

.ag-grid-table-pivot-action,
.ag-grid-table-pivot-workspace button,
.ag-grid-table-detail-modal button,
.ag-grid-table-pivot-workspace select,
.ag-grid-table-pivot-workspace input,
.ag-grid-table-detail-modal input,
.ag-grid-table-detail-modal select {
  border-color: var(--card-border, var(--ag-grid-table-theme-border)) !important;
  background-color: var(--card-bg, var(--ag-grid-table-theme-surface)) !important;
  color: var(--foreground, var(--ag-grid-table-theme-text)) !important;
  box-shadow: none !important;
}

.ag-grid-table-pivot-action:hover,
.ag-grid-table-pivot-workspace button:hover,
.ag-grid-table-detail-modal button:hover {
  background-color: var(--hover-bg, var(--ag-grid-table-theme-row-hover)) !important;
  border-color: var(--card-border, var(--ag-grid-table-theme-border)) !important;
}

.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom,
.ag-grid-table-detail-modal .ag-theme-alpine-custom {
  --ag-header-background-color: color-mix(in srgb, var(--ag-grid-table-theme-muted-surface) 86%, var(--ag-grid-table-theme-surface) 14%) !important;
  --ag-header-foreground-color: var(--ag-grid-table-theme-text) !important;
  --ag-background-color: var(--ag-grid-table-theme-surface) !important;
  --ag-foreground-color: var(--ag-grid-table-theme-text) !important;
  --ag-border-color: var(--ag-grid-table-theme-border) !important;
  background: var(--ag-grid-table-theme-surface) !important;
  color: var(--ag-grid-table-theme-text) !important;
}

.ag-grid-table-pivot-grid-shell .ag-header,
.ag-grid-table-detail-grid-shell .ag-header,
.ag-grid-table-detail-modal .ag-header {
  background: var(--ag-header-background-color) !important;
  color: var(--ag-grid-table-theme-text) !important;
  border-color: var(--ag-grid-table-theme-border) !important;
}

.ag-grid-table-pivot-grid-shell .ag-cell,
.ag-grid-table-detail-grid-shell .ag-cell,
.ag-grid-table-detail-modal .ag-cell,
.ag-grid-table-pivot-grid-shell .ag-header-cell-text,
.ag-grid-table-detail-grid-shell .ag-header-cell-text,
.ag-grid-table-detail-modal .ag-header-cell-text {
  color: var(--ag-grid-table-theme-text) !important;
  font-family: var(--ag-font-family, "Vazir Light UI", "Vazir", "Vazirmatn", Tahoma, Arial, system-ui, sans-serif) !important;
}

.ag-grid-table-pivot-grid-shell .ag-row-hover:not(.ag-row-selected),
.ag-grid-table-detail-grid-shell .ag-row-hover:not(.ag-row-selected),
.ag-grid-table-detail-modal .ag-row-hover:not(.ag-row-selected) {
  background: var(--ag-grid-table-theme-row-hover) !important;
}

@media print {
  .ag-grid-table-pivot-workspace,
  .ag-grid-table-pivot-grid-shell,
  .ag-grid-table-pivot-grid-shell * {
    font-family: "Vazir Light UI", "Vazir", "Vazirmatn", Tahoma, Arial, sans-serif !important;
  }
  .ag-grid-table-pivot-grid-shell .ag-header {
    background: #f3f4f6 !important;
    color: #111827 !important;
  }
}


/* =========================================================
  Final stable repair patch — site theme bridge + compact search spacing.
  This block intentionally comes last to neutralize older legacy hard-coded colors.
  ========================================================= */
.ag-grid-table-root {
  --ag-grid-table-site-font: var(--ag-grid-table-font-family, "Vazir Light UI", "Vazir", "Vazirmatn", Tahoma, Arial, system-ui, sans-serif);
  --ag-grid-table-site-accent: var(--accent, var(--primary, var(--theme-primary, var(--color-primary, var(--ag-grid-table-accent, #6366f1)))));
  --ag-grid-table-site-accent-soft: var(--accent-soft, var(--primary-soft, color-mix(in srgb, var(--ag-grid-table-site-accent) 14%, transparent)));
  --ag-grid-table-site-surface: var(--card-bg, var(--card, var(--surface, var(--background, var(--ag-grid-table-light-surface, #ffffff)))));
  --ag-grid-table-site-muted-surface: var(--hover-bg, var(--muted, var(--muted-bg, color-mix(in srgb, var(--ag-grid-table-site-surface) 92%, var(--ag-grid-table-site-accent) 8%))));
  --ag-grid-table-site-header: var(--table-header-bg, var(--card-header-bg, color-mix(in srgb, var(--ag-grid-table-site-muted-surface) 82%, var(--ag-grid-table-site-surface) 18%)));
  --ag-grid-table-site-text: var(--foreground, var(--text-primary, var(--card-foreground, var(--ag-grid-table-light-text, #334155))));
  --ag-grid-table-site-muted-text: var(--text-secondary, var(--muted-foreground, var(--secondary-foreground, var(--ag-grid-table-light-muted-text, #64748b))));
  --ag-grid-table-site-border: var(--card-border, var(--border, var(--input-border, var(--ag-grid-table-light-border, #e2e8f0))));
  --ag-grid-table-site-radius: var(--radius-lg, var(--card-radius, var(--ag-grid-table-radius, 14px)));
  --ag-grid-table-theme-accent: var(--ag-grid-table-site-accent) !important;
  --ag-grid-table-theme-accent-soft: var(--ag-grid-table-site-accent-soft) !important;
  --ag-grid-table-theme-surface: var(--ag-grid-table-site-surface) !important;
  --ag-grid-table-theme-muted-surface: var(--ag-grid-table-site-muted-surface) !important;
  --ag-grid-table-theme-text: var(--ag-grid-table-site-text) !important;
  --ag-grid-table-theme-muted-text: var(--ag-grid-table-site-muted-text) !important;
  --ag-grid-table-theme-border: var(--ag-grid-table-site-border) !important;
  --ag-grid-table-theme-row-hover: var(--ag-grid-table-site-muted-surface) !important;
  --ag-grid-table-theme-row-selected: var(--ag-grid-table-site-accent-soft) !important;
  --ag-font-family: var(--ag-grid-table-site-font) !important;
  gap: clamp(0.18rem, 0.45vw, 0.42rem) !important;
  padding-block-end: clamp(0.65rem, 1.4vh, 1rem) !important;
  font-family: var(--ag-grid-table-site-font) !important;
}

.dark .ag-grid-table-root,
html.dark .ag-grid-table-root,
body.dark .ag-grid-table-root,
[data-theme="dark"] .ag-grid-table-root,
.ag-grid-table-root:has(.ag-theme-alpine-custom.dark-grid) {
  --ag-grid-table-site-surface: var(--card-bg, var(--card, var(--surface, var(--background, var(--ag-grid-table-dark-surface, #0f172a)))));
  --ag-grid-table-site-muted-surface: var(--hover-bg, var(--muted, var(--muted-bg, color-mix(in srgb, var(--ag-grid-table-site-surface) 82%, #ffffff 8%))));
  --ag-grid-table-site-header: var(--table-header-bg, var(--card-header-bg, color-mix(in srgb, var(--ag-grid-table-site-muted-surface) 86%, var(--ag-grid-table-site-surface) 14%)));
  --ag-grid-table-site-text: var(--foreground, var(--text-primary, var(--card-foreground, var(--ag-grid-table-dark-text, #e2e8f0))));
  --ag-grid-table-site-muted-text: var(--text-secondary, var(--muted-foreground, var(--secondary-foreground, var(--ag-grid-table-dark-muted-text, #94a3b8))));
  --ag-grid-table-site-border: var(--card-border, var(--border, var(--input-border, var(--ag-grid-table-dark-border, #334155))));
}

.ag-theme-alpine-custom,
.ag-theme-alpine-custom.light-grid,
.ag-theme-alpine-custom.dark-grid,
html.light .ag-theme-alpine-custom,
html.dark .ag-theme-alpine-custom,
.light .ag-theme-alpine-custom,
.dark .ag-theme-alpine-custom,
body.light .ag-theme-alpine-custom,
body.dark .ag-theme-alpine-custom {
  --ag-header-background-color: var(--ag-grid-table-site-header) !important;
  --ag-header-foreground-color: var(--ag-grid-table-site-text) !important;
  --ag-background-color: var(--ag-grid-table-site-surface) !important;
  --ag-foreground-color: var(--ag-grid-table-site-text) !important;
  --ag-secondary-foreground-color: var(--ag-grid-table-site-muted-text) !important;
  --ag-alternate-background-color: color-mix(in srgb, var(--ag-grid-table-site-muted-surface) 64%, var(--ag-grid-table-site-surface) 36%) !important;
  --ag-row-hover-color: var(--ag-grid-table-site-muted-surface) !important;
  --ag-selected-row-background-color: var(--ag-grid-table-site-accent-soft) !important;
  --ag-border-color: var(--ag-grid-table-site-border) !important;
  --ag-row-border-color: var(--ag-grid-table-site-border) !important;
  --ag-range-selection-border-color: var(--ag-grid-table-site-accent) !important;
  --ag-input-focus-border-color: var(--ag-grid-table-site-accent) !important;
  --ag-menu-background-color: var(--ag-grid-table-site-surface) !important;
  --ag-menu-foreground-color: var(--ag-grid-table-site-text) !important;
  --ag-menu-border-color: var(--ag-grid-table-site-border) !important;
  --ag-panel-background-color: var(--ag-grid-table-site-surface) !important;
  --ag-panel-border-color: var(--ag-grid-table-site-border) !important;
  --ag-font-family: var(--ag-grid-table-site-font) !important;
}

.ag-grid-table-shell {
  background: var(--ag-grid-table-site-surface) !important;
  border-color: var(--ag-grid-table-site-border) !important;
  border-radius: var(--ag-grid-table-site-radius) !important;
  box-shadow: var(--shadow-sm, 0 14px 34px -30px rgba(15, 23, 42, 0.45)) !important;
  margin-block-end: clamp(0.45rem, 1vh, 0.8rem) !important;
  min-height: clamp(320px, 58vh, 720px) !important;
}

.ag-theme-alpine-custom .ag-root-wrapper,
.ag-theme-alpine-custom .ag-root,
.ag-theme-alpine-custom .ag-body-viewport,
.ag-theme-alpine-custom .ag-center-cols-viewport,
.ag-theme-alpine-custom .ag-center-cols-container,
.ag-theme-alpine-custom .ag-pinned-left-cols-container,
.ag-theme-alpine-custom .ag-pinned-right-cols-container,
.ag-theme-alpine-custom .ag-floating-top,
.ag-theme-alpine-custom .ag-floating-bottom {
  background: var(--ag-grid-table-site-surface) !important;
  color: var(--ag-grid-table-site-text) !important;
}

.ag-theme-alpine-custom .ag-root-wrapper {
  border: 1px solid var(--ag-grid-table-site-border) !important;
  border-radius: var(--ag-grid-table-site-radius) !important;
  overflow: hidden !important;
}

.ag-theme-alpine-custom .ag-header,
.ag-theme-alpine-custom .ag-header-row,
.ag-theme-alpine-custom .ag-header-cell,
.ag-theme-alpine-custom .ag-header-group-cell,
.ag-theme-alpine-custom .ag-row-group-panel,
.ag-theme-alpine-custom .ag-floating-filter,
.ag-theme-alpine-custom .ag-floating-filter-body,
.ag-theme-alpine-custom .ag-floating-filter-input {
  background: var(--ag-grid-table-site-header) !important;
  color: var(--ag-grid-table-site-text) !important;
  border-color: var(--ag-grid-table-site-border) !important;
}

.ag-theme-alpine-custom .ag-header-cell,
.ag-theme-alpine-custom .ag-header-group-cell {
  border-inline-end: 1px solid var(--ag-grid-table-site-border) !important;
  border-bottom: 1px solid var(--ag-grid-table-site-border) !important;
}

.ag-theme-alpine-custom .ag-header-cell-text,
.ag-theme-alpine-custom .ag-header-group-text,
.ag-theme-alpine-custom .ag-header-cell-label,
.ag-theme-alpine-custom .ag-header-group-cell-label,
.ag-theme-alpine-custom .ag-header-icon,
.ag-theme-alpine-custom .ag-sort-indicator-icon,
.ag-theme-alpine-custom .ag-icon-asc,
.ag-theme-alpine-custom .ag-icon-desc,
.ag-theme-alpine-custom .ag-icon-filter {
  color: var(--ag-grid-table-site-text) !important;
}

.ag-theme-alpine-custom .ag-header-cell-filtered,
.ag-theme-alpine-custom .ag-header-cell.ag-header-cell-filtered {
  background: color-mix(in srgb, var(--ag-grid-table-site-header) 78%, var(--ag-grid-table-site-accent) 10%) !important;
  box-shadow: inset 0 -2px 0 var(--ag-grid-table-site-accent) !important;
}

.ag-theme-alpine-custom .ag-row-even { background-color: var(--ag-grid-table-site-surface) !important; }
.ag-theme-alpine-custom .ag-row-odd { background-color: var(--ag-alternate-background-color) !important; }
.ag-theme-alpine-custom .ag-row-hover:not(.ag-row-selected),
.ag-theme-alpine-custom .ag-row:hover:not(.ag-row-selected) { background-color: var(--ag-grid-table-site-muted-surface) !important; }
.ag-theme-alpine-custom .ag-row-selected,
.ag-theme-alpine-custom .ag-row-selected:hover {
  background-color: var(--ag-grid-table-site-accent-soft) !important;
  color: var(--ag-grid-table-site-text) !important;
  box-shadow: inset 3px 0 0 var(--ag-grid-table-site-accent) !important;
}
[dir="rtl"] .ag-theme-alpine-custom .ag-row-selected,
.ag-theme-alpine-custom.ag-grid-table-rtl .ag-row-selected { box-shadow: inset -3px 0 0 var(--ag-grid-table-site-accent) !important; }

.ag-theme-alpine-custom .ag-cell,
.ag-theme-alpine-custom .ag-cell-value,
.ag-theme-alpine-custom .ag-group-value,
.ag-theme-alpine-custom .ag-full-width-row .ag-cell-wrapper {
  color: var(--ag-grid-table-site-text) !important;
  border-color: var(--ag-grid-table-site-border) !important;
  font-family: var(--ag-grid-table-site-font) !important;
}

.ag-theme-alpine-custom .ag-cell-focus,
.ag-theme-alpine-custom .ag-cell.ag-cell-focus {
  border-color: var(--ag-grid-table-site-accent) !important;
  box-shadow: inset 0 0 0 1px var(--ag-grid-table-site-accent), 0 0 0 2px var(--ag-grid-table-site-accent-soft) !important;
}

.ag-theme-alpine-custom .ag-side-bar,
.ag-theme-alpine-custom .ag-side-buttons,
.ag-theme-alpine-custom .ag-tool-panel-wrapper,
.ag-theme-alpine-custom .ag-column-panel,
.ag-theme-alpine-custom .ag-filters-tool-panel,
.ag-theme-alpine-custom .ag-pivot-mode-panel,
.ag-theme-alpine-custom .ag-pivot-panel,
.ag-theme-alpine-custom .ag-status-bar,
.ag-theme-alpine-custom .ag-paging-panel,
.ag-theme-alpine-custom .ag-menu,
.ag-theme-alpine-custom .ag-popup-child,
.ag-theme-alpine-custom .ag-filter,
.ag-theme-alpine-custom .ag-select-list,
.ag-theme-alpine-custom .ag-rich-select,
.ag-theme-alpine-custom .ag-tooltip {
  background: var(--ag-grid-table-site-surface) !important;
  color: var(--ag-grid-table-site-text) !important;
  border-color: var(--ag-grid-table-site-border) !important;
}

.ag-theme-alpine-custom .ag-column-drop-cell,
.ag-theme-alpine-custom .ag-column-drop-cell:hover {
  background: var(--ag-grid-table-site-muted-surface) !important;
  color: var(--ag-grid-table-site-text) !important;
  border: 1px solid var(--ag-grid-table-site-border) !important;
  box-shadow: none !important;
}
.ag-theme-alpine-custom .ag-column-drop-cell-text { color: var(--ag-grid-table-site-text) !important; }
.ag-theme-alpine-custom .ag-column-drop-cell-button,
.ag-theme-alpine-custom .ag-column-drop-cell .ag-icon-cancel { color: var(--ag-grid-table-site-accent) !important; }

.ag-grid-table-root .ag-grid-table-toolbar,
.ag-grid-table-root .ag-grid-table-saved-views,
.ag-grid-table-root .ag-grid-table-font-controls,
.ag-grid-table-root .ag-grid-table-search-controls {
  background: transparent !important;
  color: var(--ag-grid-table-site-text) !important;
  font-family: var(--ag-grid-table-site-font) !important;
}

.ag-grid-table-root .ag-grid-table-search-controls {
  flex: 0 1 min(100%, 620px) !important;
  max-width: min(100%, 620px) !important;
  gap: 0.4rem !important;
  margin-block: -0.08rem -0.28rem !important;
  align-items: center !important;
}
.ag-grid-table-root .ag-grid-table-search-controls + .ag-grid-table-shell {
  margin-block-start: -0.1rem !important;
}
.ag-grid-table-root .ag-grid-table-search-controls .ag-grid-table-quick-search,
.ag-grid-table-root .ag-grid-table-search-controls .ag-grid-table-column-search-inline {
  min-width: min(100%, 210px) !important;
  max-width: 300px !important;
  flex: 1 1 210px !important;
}
.ag-grid-table-root .ag-grid-table-search-controls .ag-grid-table-search-ring,
.ag-grid-table-root .ag-grid-table-search-controls .ag-grid-table-search-clear {
  height: 32px !important;
  min-height: 32px !important;
  border-radius: calc(var(--ag-grid-table-site-radius) - 6px) !important;
  border: 1px solid var(--ag-grid-table-site-border) !important;
  background: var(--input-bg, var(--ag-grid-table-site-surface)) !important;
  color: var(--ag-grid-table-site-text) !important;
  box-shadow: none !important;
  animation: none !important;
  font-family: var(--ag-grid-table-site-font) !important;
  font-size: var(--app-font-size-sm) !important;
  line-height: 1.2 !important;
}
.ag-grid-table-root .ag-grid-table-search-controls .ag-grid-table-search-ring:focus,
.ag-grid-table-root .ag-grid-table-search-controls .ag-grid-table-search-ring:focus-visible,
.ag-grid-table-root .ag-grid-table-search-controls .ag-grid-table-search-clear:focus-visible {
  border-color: var(--ag-grid-table-site-accent) !important;
  box-shadow: 0 0 0 2px var(--ag-grid-table-site-accent-soft) !important;
}
.ag-grid-table-root .ag-grid-table-search-controls .ag-grid-table-search-ring::placeholder {
  color: var(--ag-grid-table-site-muted-text) !important;
  opacity: 0.82 !important;
}

.ag-grid-table-pivot-workspace,
.ag-grid-table-pivot-workspace *:not(svg):not(path):not(.ag-icon):not(.ag-icon-wrapper),
.ag-grid-table-detail-modal,
.ag-grid-table-detail-modal *:not(svg):not(path):not(.ag-icon):not(.ag-icon-wrapper),
.ag-grid-table-detail-grid-shell,
.ag-grid-table-detail-grid-shell *:not(svg):not(path):not(.ag-icon):not(.ag-icon-wrapper) {
  font-family: var(--ag-grid-table-site-font) !important;
}

.ag-grid-table-pivot-workspace,
.ag-grid-table-pivot-header,
.ag-grid-table-pivot-builder,
.ag-grid-table-pivot-display-options,
.ag-grid-table-detail-modal {
  background: var(--ag-grid-table-site-surface) !important;
  color: var(--ag-grid-table-site-text) !important;
  border-color: var(--ag-grid-table-site-border) !important;
}
.ag-grid-table-pivot-drop-zone,
.ag-grid-table-pivot-value-row,
.ag-grid-table-pivot-chip,
.ag-grid-table-pivot-card,
.ag-grid-table-pivot-summary-card,
.ag-grid-table-detail-modal input,
.ag-grid-table-detail-modal select,
.ag-grid-table-detail-modal button,
.ag-grid-table-pivot-workspace input,
.ag-grid-table-pivot-workspace select,
.ag-grid-table-pivot-workspace button {
  font-family: var(--ag-grid-table-site-font) !important;
  border-color: var(--ag-grid-table-site-border) !important;
}
.ag-grid-table-pivot-workspace input,
.ag-grid-table-pivot-workspace select,
.ag-grid-table-detail-modal input,
.ag-grid-table-detail-modal select {
  background: var(--input-bg, var(--ag-grid-table-site-surface)) !important;
  color: var(--ag-grid-table-site-text) !important;
}
.ag-grid-table-pivot-action,
.ag-grid-table-pivot-workspace button {
  color: var(--ag-grid-table-site-text) !important;
}
.ag-grid-table-pivot-action:hover,
.ag-grid-table-pivot-workspace button:hover:not(:disabled) {
  background: var(--ag-grid-table-site-muted-surface) !important;
}
.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom {
  --ag-header-background-color: var(--ag-grid-table-site-header) !important;
  --ag-header-foreground-color: var(--ag-grid-table-site-text) !important;
  --ag-background-color: var(--ag-grid-table-site-surface) !important;
  --ag-foreground-color: var(--ag-grid-table-site-text) !important;
  --ag-border-color: var(--ag-grid-table-site-border) !important;
  border-color: var(--ag-grid-table-site-border) !important;
  background: var(--ag-grid-table-site-surface) !important;
  box-shadow: var(--shadow-sm, none) !important;
}

@media (max-width: 720px) {
  .ag-grid-table-root .ag-grid-table-search-controls {
    flex-basis: 100% !important;
    max-width: 100% !important;
    margin-block-end: 0 !important;
  }
  .ag-grid-table-root .ag-grid-table-search-controls .ag-grid-table-quick-search,
  .ag-grid-table-root .ag-grid-table-search-controls .ag-grid-table-column-search-inline {
    min-width: 100% !important;
    max-width: 100% !important;
  }
  .ag-grid-table-shell { margin-block-end: 0.75rem !important; }
}


/* =========================================================
  🧩 FINAL UX COMPACT TOOLBAR + SEARCH ATTACHMENT
  Keep structure/API intact; only layout polish for the stable toolbar.
  ========================================================= */
.ag-grid-table-root {
  gap: 0 !important;
  --ag-grid-table-control-shadow: var(--shadow-md, 0 12px 28px -18px rgba(15, 23, 42, 0.38), 0 2px 8px -6px rgba(15, 23, 42, 0.18));
  --ag-grid-table-control-shadow-hover: var(--shadow-lg, 0 16px 34px -20px rgba(15, 23, 42, 0.46), 0 4px 12px -8px rgba(15, 23, 42, 0.22));
  --ag-grid-table-toolbar-shadow: var(--shadow-lg, 0 16px 42px -26px rgba(15, 23, 42, 0.48), 0 5px 14px -10px rgba(15, 23, 42, 0.20));
  --ag-grid-table-control-height: 34px;
  --ag-grid-table-control-radius: min(14px, var(--ag-grid-table-site-radius, 16px));
}

html.dark .ag-grid-table-root,
body.dark .ag-grid-table-root,
.dark .ag-grid-table-root,
[data-theme="dark"] .ag-grid-table-root {
  --ag-grid-table-control-shadow: var(--shadow-md, 0 14px 30px -20px rgba(0, 0, 0, 0.72), 0 2px 10px -7px rgba(0, 0, 0, 0.55));
  --ag-grid-table-control-shadow-hover: var(--shadow-lg, 0 18px 38px -20px rgba(0, 0, 0, 0.78), 0 5px 14px -8px rgba(0, 0, 0, 0.62));
  --ag-grid-table-toolbar-shadow: var(--shadow-lg, 0 18px 46px -24px rgba(0, 0, 0, 0.82), 0 7px 18px -10px rgba(0, 0, 0, 0.64));
}

.ag-grid-table-root .ag-grid-table-toolbar {
  width: 100% !important;
  margin: 0 !important;
  padding: 8px 12px !important;
  gap: 8px !important;
  min-height: 52px !important;
  align-items: center !important;
  justify-content: flex-start !important;
  border: 1px solid var(--ag-grid-table-site-border) !important;
  border-radius: calc(var(--ag-grid-table-site-radius, 18px) + 2px) !important;
  background: color-mix(in srgb, var(--ag-grid-table-site-surface) 96%, transparent) !important;
  color: var(--ag-grid-table-site-text) !important;
  box-shadow: var(--ag-grid-table-toolbar-shadow) !important;
  backdrop-filter: blur(8px);
}

.ag-grid-table-root .ag-grid-table-toolbar > div:first-child:empty,
.ag-grid-table-root .ag-grid-table-toolbar > div:first-child:not(:has(*)) {
  display: none !important;
}

.ag-grid-table-root .ag-grid-table-toolbar > div:first-child {
  min-width: 0 !important;
  margin: 0 !important;
}

.ag-grid-table-root .ag-grid-table-toolbar > div:last-child {
  gap: 8px !important;
  min-width: 0 !important;
  align-items: center !important;
}

.ag-grid-table-root .ag-grid-table-custom-pivot-button,
.ag-grid-table-root .ag-grid-table-font-controls,
.ag-grid-table-root .ag-grid-table-saved-views,
.ag-grid-table-root .ag-grid-table-toolbar button,
.ag-grid-table-root .ag-grid-table-toolbar input,
.ag-grid-table-root .ag-grid-table-toolbar select,
.ag-grid-table-root .ag-grid-table-search-controls .ag-grid-table-search-ring,
.ag-grid-table-root .ag-grid-table-search-controls .ag-grid-table-search-clear {
  box-shadow: var(--ag-grid-table-control-shadow) !important;
}

.ag-grid-table-root .ag-grid-table-toolbar button:hover:not(:disabled),
.ag-grid-table-root .ag-grid-table-toolbar input:hover,
.ag-grid-table-root .ag-grid-table-toolbar select:hover,
.ag-grid-table-root .ag-grid-table-search-controls .ag-grid-table-search-ring:hover,
.ag-grid-table-root .ag-grid-table-search-controls .ag-grid-table-search-clear:hover:not(:disabled) {
  box-shadow: var(--ag-grid-table-control-shadow-hover) !important;
}

.ag-grid-table-root .ag-grid-table-custom-pivot-button,
.ag-grid-table-root .ag-grid-table-toolbar button,
.ag-grid-table-root .ag-grid-table-toolbar input,
.ag-grid-table-root .ag-grid-table-toolbar select {
  height: var(--ag-grid-table-control-height) !important;
  min-height: var(--ag-grid-table-control-height) !important;
  border-radius: var(--ag-grid-table-control-radius) !important;
  font-size: var(--app-font-size-sm) !important;
  line-height: 1.2 !important;
  padding-block: 0 !important;
}

.ag-grid-table-root .ag-grid-table-toolbar select,
.ag-grid-table-root .ag-grid-table-toolbar input {
  border-width: 1px !important;
  padding-inline: 10px !important;
  background: var(--input-bg, var(--ag-grid-table-site-surface)) !important;
  border-color: color-mix(in srgb, var(--ag-grid-table-site-border) 86%, var(--ag-grid-table-site-accent) 14%) !important;
  color: var(--ag-grid-table-site-text) !important;
}

.ag-grid-table-root .ag-grid-table-font-controls,
.ag-grid-table-root .ag-grid-table-saved-views {
  min-height: 38px !important;
  height: auto !important;
  padding: 4px 6px !important;
  gap: 6px !important;
  border-radius: calc(var(--ag-grid-table-site-radius, 18px) + 1px) !important;
  border: 1px solid var(--ag-grid-table-site-border) !important;
  background: color-mix(in srgb, var(--ag-grid-table-site-surface) 97%, transparent) !important;
}

.ag-grid-table-root .ag-grid-table-saved-views {
  min-width: min(100%, 430px) !important;
  flex: 0 1 auto !important;
}

.ag-grid-table-root .ag-grid-table-font-controls select {
  min-width: 124px !important;
}

.ag-grid-table-root .ag-grid-table-saved-views input {
  min-width: 132px !important;
  flex: 0 1 168px !important;
}

.ag-grid-table-root .ag-grid-table-saved-views select {
  min-width: 138px !important;
  flex: 0 1 158px !important;
}

.ag-grid-table-root .ag-grid-table-saved-views button {
  padding-inline: 10px !important;
  white-space: nowrap !important;
}

.ag-grid-table-root .ag-grid-table-search-controls {
  width: min(100%, 640px) !important;
  max-width: min(100%, 640px) !important;
  flex: 0 0 auto !important;
  align-self: flex-end !important;
  margin-top: 7px !important;
  margin-bottom: 6px !important;
  margin-left: auto !important;
  margin-right: 0 !important;
  padding: 0 !important;
  gap: 8px !important;
  justify-content: flex-end !important;
  align-items: center !important;
  background: transparent !important;
}

.ag-grid-table-root .ag-grid-table-search-controls .ag-grid-table-quick-search,
.ag-grid-table-root .ag-grid-table-search-controls .ag-grid-table-column-search-inline {
  min-width: 220px !important;
  max-width: 312px !important;
  flex: 1 1 220px !important;
}

.ag-grid-table-root .ag-grid-table-search-controls .ag-grid-table-column-search-inline {
  gap: 6px !important;
}

.ag-grid-table-root .ag-grid-table-search-controls .ag-grid-table-search-ring,
.ag-grid-table-root .ag-grid-table-search-controls .ag-grid-table-search-clear {
  height: 34px !important;
  min-height: 34px !important;
  border-radius: var(--ag-grid-table-control-radius) !important;
  border: 1px solid color-mix(in srgb, var(--ag-grid-table-site-border) 82%, var(--ag-grid-table-site-accent) 18%) !important;
  background: var(--input-bg, var(--ag-grid-table-site-surface)) !important;
  color: var(--ag-grid-table-site-text) !important;
  font-size: var(--app-font-size-sm) !important;
  font-weight: 500 !important;
}

.ag-grid-table-root .ag-grid-table-search-controls .ag-grid-table-search-ring:focus,
.ag-grid-table-root .ag-grid-table-search-controls .ag-grid-table-search-ring:focus-visible,
.ag-grid-table-root .ag-grid-table-search-controls .ag-grid-table-search-clear:focus-visible,
.ag-grid-table-root .ag-grid-table-toolbar input:focus,
.ag-grid-table-root .ag-grid-table-toolbar input:focus-visible,
.ag-grid-table-root .ag-grid-table-toolbar select:focus,
.ag-grid-table-root .ag-grid-table-toolbar select:focus-visible {
  border-color: var(--ag-grid-table-site-accent) !important;
  box-shadow: var(--ag-grid-table-control-shadow), 0 0 0 2px var(--ag-grid-table-site-accent-soft) !important;
}

.ag-grid-table-root .ag-grid-table-shell {
  margin-top: 0 !important;
  margin-bottom: 8px !important;
  border-radius: calc(var(--ag-grid-table-site-radius, 18px) + 2px) !important;
  border: 1px solid var(--ag-grid-table-site-border) !important;
  box-shadow: var(--ag-grid-table-toolbar-shadow) !important;
}

.ag-grid-table-root .ag-grid-table-search-controls + .ag-grid-table-shell,
.ag-grid-table-root .ag-grid-table-search-controls + .rounded-xl + .ag-grid-table-shell {
  margin-top: 0 !important;
}

.ag-grid-table-root .ag-grid-table-toolbar + .ag-grid-table-shell,
.ag-grid-table-root .ag-grid-table-toolbar + .ag-grid-table-search-controls + .ag-grid-table-shell {
  margin-top: 0 !important;
}

@media (max-width: 1180px) {
  .ag-grid-table-root .ag-grid-table-toolbar {
    padding: 7px 8px !important;
    gap: 6px !important;
  }
  .ag-grid-table-root .ag-grid-table-font-controls,
  .ag-grid-table-root .ag-grid-table-saved-views {
    padding: 4px 5px !important;
  }
  .ag-grid-table-root .ag-grid-table-search-controls {
    width: 100% !important;
    max-width: 100% !important;
    margin-top: 6px !important;
    margin-bottom: 5px !important;
  }
}

@media (max-width: 720px) {
  .ag-grid-table-root .ag-grid-table-toolbar,
  .ag-grid-table-root .ag-grid-table-search-controls {
    width: 100% !important;
  }
  .ag-grid-table-root .ag-grid-table-search-controls {
    flex-direction: column !important;
    align-items: stretch !important;
  }
  .ag-grid-table-root .ag-grid-table-search-controls .ag-grid-table-quick-search,
  .ag-grid-table-root .ag-grid-table-search-controls .ag-grid-table-column-search-inline {
    min-width: 100% !important;
    max-width: 100% !important;
  }
}


/* =========================================================
  FINAL PATCH: put search controls inside the toolbar chrome
  and attach the grid directly below it.
  ========================================================= */
.ag-grid-table-root .ag-grid-table-toolbar {
  padding: 8px 10px !important;
  row-gap: 6px !important;
  column-gap: 8px !important;
  align-items: center !important;
}

.ag-grid-table-root .ag-grid-table-toolbar > div:last-child {
  flex: 1 1 auto !important;
  display: flex !important;
  flex-wrap: wrap !important;
  align-items: center !important;
  justify-content: flex-end !important;
  gap: 6px !important;
  min-width: 0 !important;
}

.ag-grid-table-root .ag-grid-table-toolbar .ag-grid-table-toolbar-search-controls,
.ag-grid-table-root .ag-grid-table-toolbar .ag-grid-table-search-controls {
  width: auto !important;
  max-width: none !important;
  flex: 0 1 520px !important;
  align-self: center !important;
  margin: 0 !important;
  padding: 0 !important;
  gap: 6px !important;
  justify-content: flex-end !important;
  background: transparent !important;
}

.ag-grid-table-root .ag-grid-table-toolbar .ag-grid-table-search-controls .ag-grid-table-quick-search,
.ag-grid-table-root .ag-grid-table-toolbar .ag-grid-table-search-controls .ag-grid-table-column-search-inline {
  min-width: 190px !important;
  max-width: 260px !important;
  flex: 1 1 200px !important;
}

.ag-grid-table-root .ag-grid-table-toolbar .ag-grid-table-search-controls .ag-grid-table-search-ring,
.ag-grid-table-root .ag-grid-table-toolbar .ag-grid-table-search-controls .ag-grid-table-search-clear {
  height: 32px !important;
  min-height: 32px !important;
  border-radius: var(--ag-grid-table-control-radius) !important;
  box-shadow: var(--ag-grid-table-control-shadow) !important;
}

.ag-grid-table-root .ag-grid-table-toolbar .ag-grid-table-search-controls .ag-grid-table-search-ring:hover,
.ag-grid-table-root .ag-grid-table-toolbar .ag-grid-table-search-controls .ag-grid-table-search-clear:hover:not(:disabled) {
  box-shadow: var(--ag-grid-table-control-shadow-hover) !important;
}

.ag-grid-table-root .ag-grid-table-toolbar + .ag-grid-table-shell,
.ag-grid-table-root .ag-grid-table-toolbar + .rounded-xl + .ag-grid-table-shell,
.ag-grid-table-root .ag-grid-table-toolbar + .flex + .ag-grid-table-shell {
  margin-top: 0 !important;
}

.ag-grid-table-root .ag-grid-table-shell {
  margin-top: 0 !important;
  border-top-left-radius: var(--ag-grid-table-control-radius) !important;
  border-top-right-radius: var(--ag-grid-table-control-radius) !important;
}

@media (max-width: 980px) {
  .ag-grid-table-root .ag-grid-table-toolbar .ag-grid-table-toolbar-search-controls,
  .ag-grid-table-root .ag-grid-table-toolbar .ag-grid-table-search-controls {
    flex: 1 1 100% !important;
    width: 100% !important;
  }

  .ag-grid-table-root .ag-grid-table-toolbar .ag-grid-table-search-controls .ag-grid-table-quick-search,
  .ag-grid-table-root .ag-grid-table-toolbar .ag-grid-table-search-controls .ag-grid-table-column-search-inline {
    min-width: min(100%, 190px) !important;
    max-width: none !important;
  }
}



/* Native AG Grid Pivot side panel stability patch.
   Scope: only AG Grid's built-in column/pivot drop zones and tool panel.
   Reason: the package UI should not interfere with AG Grid's drag/drop service. */
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-panel,
.ag-grid-table-root .ag-theme-alpine-custom .ag-pivot-mode-panel,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-vertical,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-horizontal {
  pointer-events: auto !important;
  position: relative !important;
  overflow: visible !important;
  font-family: var(--ag-font-family, "Vazir Light UI", "Vazir", "Vazirmatn", Tahoma, Arial, sans-serif) !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-vertical-list,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-list {
  display: block !important;
  flex-wrap: initial !important;
  overflow: visible !important;
  min-height: 28px !important;
  padding: 4px !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell {
  pointer-events: auto !important;
  user-select: none !important;
  cursor: grab !important;
  touch-action: none !important;
  font-family: var(--ag-font-family, "Vazir Light UI", "Vazir", "Vazirmatn", Tahoma, Arial, sans-serif) !important;
  background: var(--ag-grid-table-site-muted-surface, var(--ag-grid-table-theme-muted-surface, var(--card-bg, #fff))) !important;
  color: var(--ag-grid-table-site-text, var(--ag-grid-table-theme-text, var(--foreground, #111827))) !important;
  border-color: var(--ag-grid-table-site-border, var(--ag-grid-table-theme-border, var(--card-border, #e5e7eb))) !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell:active,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell.ag-dragging {
  cursor: grabbing !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-vertical.ag-column-drop-vertical-hover,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-horizontal.ag-column-drop-horizontal-hover,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop.ag-column-drop-vertical-hover,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop.ag-column-drop-horizontal-hover {
  border-color: var(--ag-grid-table-site-accent, var(--ag-grid-table-theme-accent, var(--accent, #ef476f))) !important;
  background: color-mix(in srgb, var(--ag-grid-table-site-accent, var(--ag-grid-table-theme-accent, var(--accent, #ef476f))) 10%, var(--ag-grid-table-site-surface, var(--card-bg, #fff))) !important;
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ag-grid-table-site-accent, var(--ag-grid-table-theme-accent, var(--accent, #ef476f))) 35%, transparent) !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-drag-ghost,
.ag-grid-table-root .ag-theme-alpine-custom .ag-dnd-ghost {
  pointer-events: none !important;
  z-index: 999999 !important;
  font-family: var(--ag-font-family, "Vazir Light UI", "Vazir", "Vazirmatn", Tahoma, Arial, sans-serif) !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper *,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-panel *,
.ag-grid-table-root .ag-theme-alpine-custom .ag-pivot-mode-panel *,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop * {
  font-family: var(--ag-font-family, "Vazir Light UI", "Vazir", "Vazirmatn", Tahoma, Arial, sans-serif) !important;
}

/* Scoped bugfix: row-group/pivot drop zones must not overlap when multiple labels exist. */
.ag-theme-alpine-custom .ag-column-drop-horizontal,
.ag-theme-alpine-custom .ag-column-drop,
.ag-theme-alpine-custom .ag-column-drop-list,
.ag-theme-alpine-custom .ag-column-drop-wrapper,
.ag-theme-alpine-custom .ag-column-drop-container {
  min-height: 42px !important;
  height: auto !important;
  overflow: visible !important;
}

.ag-theme-alpine-custom .ag-column-drop-horizontal .ag-column-drop-list,
.ag-theme-alpine-custom .ag-column-drop-horizontal .ag-column-drop-cell-container,
.ag-theme-alpine-custom .ag-column-drop-horizontal .ag-column-drop-empty-message {
  display: flex !important;
  flex-wrap: wrap !important;
  align-items: center !important;
  gap: 6px !important;
  min-height: 32px !important;
  height: auto !important;
  overflow: visible !important;
  white-space: normal !important;
}

.ag-theme-alpine-custom .ag-column-drop-horizontal .ag-column-drop-cell,
.ag-theme-alpine-custom .ag-column-drop-cell {
  position: relative !important;
  inset: auto !important;
  flex: 0 0 auto !important;
  max-width: min(220px, 100%) !important;
  min-height: 30px !important;
  line-height: 1.35 !important;
  white-space: nowrap !important;
  margin: 2px !important;
  z-index: 1 !important;
}

.ag-theme-alpine-custom .ag-column-drop-horizontal .ag-column-drop-cell-text,
.ag-theme-alpine-custom .ag-column-drop-cell-text {
  min-width: 0 !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
}

/* Scoped built-in Pivot panel parity with the stable hr_react behavior. */
.ag-theme-alpine-custom .ag-side-bar,
.ag-theme-alpine-custom .ag-tool-panel-wrapper,
.ag-theme-alpine-custom .ag-column-panel,
.ag-theme-alpine-custom .ag-column-select,
.ag-theme-alpine-custom .ag-column-drop,
.ag-theme-alpine-custom .ag-column-drop-list,
.ag-theme-alpine-custom .ag-column-drop-cell,
.ag-theme-alpine-custom .ag-column-tool-panel-column,
.ag-theme-alpine-custom .ag-column-tool-panel-column-label,
.ag-theme-alpine-custom .ag-column-select-header,
.ag-theme-alpine-custom .ag-filter-toolpanel-header,
.ag-theme-alpine-custom .ag-pivot-toolpanel-header,
.ag-theme-alpine-custom .ag-panel-title-bar {
  font-family: var(--ag-grid-table-font-family, var(--ag-font-family, 'Vazir Light UI', 'Vazir', 'Vazirmatn', Tahoma, sans-serif)) !important;
}

.ag-theme-alpine-custom .ag-column-drop-vertical,
.ag-theme-alpine-custom .ag-column-drop-vertical .ag-column-drop-list {
  min-height: 52px !important;
  height: auto !important;
  overflow: visible !important;
}

.ag-theme-alpine-custom .ag-column-drop-vertical .ag-column-drop-cell {
  width: calc(100% - 8px) !important;
  max-width: calc(100% - 8px) !important;
  margin: 4px !important;
  justify-content: space-between !important;
}

.ag-theme-alpine-custom .ag-column-drop-empty-message {
  color: var(--muted-foreground, var(--ag-grid-table-theme-text-muted, #64748b)) !important;
  font-family: var(--ag-grid-table-font-family, var(--ag-font-family, 'Vazir Light UI', Tahoma, sans-serif)) !important;
}

.ag-theme-alpine-custom .ag-column-drop.ag-column-drop-vertical.ag-column-drop-cell-dragging,
.ag-theme-alpine-custom .ag-column-drop.ag-column-drop-horizontal.ag-column-drop-cell-dragging,
.ag-theme-alpine-custom .ag-column-drop.ag-column-drop-vertical:hover,
.ag-theme-alpine-custom .ag-column-drop.ag-column-drop-horizontal:hover {
  border-color: var(--accent, var(--ag-grid-table-theme-accent, #f43f5e)) !important;
  background: color-mix(in srgb, var(--accent, var(--ag-grid-table-theme-accent, #f43f5e)) 9%, var(--card-bg, #fff)) !important;
}

/* Column search now scrolls/highlights columns instead of hiding non-matches. */
.ag-theme-alpine-custom .ag-header-cell.ag-column-search-match-header,
.ag-theme-alpine-custom .ag-header-group-cell.ag-column-search-match-header {
  box-shadow: inset 0 -3px 0 var(--accent, var(--ag-grid-table-theme-accent, #f43f5e)) !important;
  background: color-mix(in srgb, var(--accent, var(--ag-grid-table-theme-accent, #f43f5e)) 10%, var(--ag-header-background-color, var(--card-bg, #fff))) !important;
}

.ag-theme-alpine-custom .ag-header-cell.ag-column-search-active-header,
.ag-theme-alpine-custom .ag-header-group-cell.ag-column-search-active-header {
  box-shadow: inset 0 0 0 2px var(--accent, var(--ag-grid-table-theme-accent, #f43f5e)), inset 0 -3px 0 var(--accent, var(--ag-grid-table-theme-accent, #f43f5e)) !important;
  background: color-mix(in srgb, var(--accent, var(--ag-grid-table-theme-accent, #f43f5e)) 15%, var(--ag-header-background-color, var(--card-bg, #fff))) !important;
}

.ag-theme-alpine-custom .ag-cell.ag-column-search-match {
  background: color-mix(in srgb, var(--accent, var(--ag-grid-table-theme-accent, #f43f5e)) 7%, transparent) !important;
}

.ag-theme-alpine-custom .ag-cell.ag-column-search-active {
  background: color-mix(in srgb, var(--accent, var(--ag-grid-table-theme-accent, #f43f5e)) 12%, transparent) !important;
  box-shadow: inset 0 0 0 1px var(--accent, var(--ag-grid-table-theme-accent, #f43f5e)) !important;
}

.ag-theme-alpine-custom .ag-row-selected .ag-cell,
.ag-theme-alpine-custom .ag-row-selected .ag-cell-focus {
  background: color-mix(in srgb, var(--accent, var(--ag-grid-table-theme-accent, #f43f5e)) 12%, var(--ag-background-color, var(--card-bg, #fff))) !important;
}


/* =========================================================
  Final scoped fixes: selection defaults, Pivot panel smoothness, filter list spacing, dark Pivot/detail colors
  ========================================================= */
.ag-theme-alpine-custom {
  --ag-list-item-height: 38px;
}

/* A subtle but clearer table header that still follows site tokens. */
.ag-theme-alpine-custom .ag-header,
.ag-theme-alpine-custom .ag-header-viewport,
.ag-theme-alpine-custom .ag-header-container,
.ag-theme-alpine-custom .ag-header-row {
  background: var(--ag-grid-table-site-header, var(--ag-header-background-color)) !important;
  color: var(--ag-grid-table-site-text, var(--ag-header-foreground-color)) !important;
}

.ag-theme-alpine-custom .ag-header {
  border-bottom: 2px solid color-mix(in srgb, var(--ag-grid-table-site-border, var(--ag-border-color)) 88%, var(--ag-grid-table-site-accent, var(--accent, #6366f1)) 12%) !important;
  box-shadow: inset 0 -1px 0 color-mix(in srgb, var(--ag-grid-table-site-accent, var(--accent, #6366f1)) 14%, transparent) !important;
}

.ag-theme-alpine-custom .ag-header-cell,
.ag-theme-alpine-custom .ag-header-group-cell {
  background: transparent !important;
}

.ag-theme-alpine-custom .ag-header-cell-text,
.ag-theme-alpine-custom .ag-header-group-text {
  font-weight: 700 !important;
}

/* Built-in Pivot / Columns tool panel: keep resize/drag smooth and avoid expensive repaint styles. */
.ag-theme-alpine-custom .ag-tool-panel-wrapper,
.ag-theme-alpine-custom .ag-column-panel,
.ag-theme-alpine-custom .ag-column-select,
.ag-theme-alpine-custom .ag-column-drop,
.ag-theme-alpine-custom .ag-column-drop-list {
  font-family: var(--ag-font-family, "Vazir Light UI", "Vazir", Tahoma, sans-serif) !important;
  contain: layout paint;
  transition-property: background-color, border-color, color !important;
  transition-duration: 120ms !important;
  transition-timing-function: ease !important;
  box-shadow: none !important;
}

.ag-theme-alpine-custom .ag-column-drop-vertical,
.ag-theme-alpine-custom .ag-column-drop-horizontal {
  overflow: visible !important;
  min-height: 38px !important;
  padding: 6px 8px !important;
  gap: 6px !important;
}

.ag-theme-alpine-custom .ag-column-drop-cell {
  will-change: transform;
  box-shadow: 0 4px 10px -8px color-mix(in srgb, var(--ag-grid-table-site-accent, var(--accent, #6366f1)) 38%, transparent) !important;
}

/* AG Grid set filter list: fixed virtual row height + inner spacing so first/last items are not clipped. */
.ag-theme-alpine-custom .ag-filter,
.ag-theme-alpine-custom .ag-set-filter,
.ag-theme-alpine-custom .ag-filter-body,
.ag-theme-alpine-custom .ag-set-filter-list {
  font-family: var(--ag-font-family, "Vazir Light UI", "Vazir", Tahoma, sans-serif) !important;
  background: var(--ag-grid-table-site-surface, var(--ag-background-color)) !important;
  color: var(--ag-grid-table-site-text, var(--ag-foreground-color)) !important;
}

.ag-theme-alpine-custom .ag-set-filter-list,
.ag-theme-alpine-custom .ag-set-filter .ag-virtual-list-viewport {
  padding: 10px 6px !important;
  box-sizing: border-box !important;
}

.ag-theme-alpine-custom .ag-set-filter .ag-virtual-list-container {
  padding-block: 2px !important;
}

.ag-theme-alpine-custom .ag-set-filter .ag-virtual-list-item,
.ag-theme-alpine-custom .ag-set-filter-list .ag-virtual-list-item {
  height: 38px !important;
  min-height: 38px !important;
  max-height: 38px !important;
  padding: 3px 4px !important;
  display: flex !important;
  align-items: center !important;
  box-sizing: border-box !important;
  overflow: visible !important;
}

.ag-theme-alpine-custom .ag-set-filter-item {
  width: 100% !important;
  min-height: 31px !important;
  height: 31px !important;
  margin: 0 !important;
  padding: 4px 10px !important;
  border-radius: 9px !important;
  display: flex !important;
  align-items: center !important;
  gap: 8px !important;
  background: transparent !important;
  color: var(--ag-grid-table-site-text, var(--ag-foreground-color)) !important;
  box-sizing: border-box !important;
}

.ag-theme-alpine-custom .ag-set-filter-item:hover {
  background: var(--ag-grid-table-site-muted-surface, var(--ag-row-hover-color)) !important;
}

.ag-theme-alpine-custom .ag-set-filter-item .ag-checkbox,
.ag-theme-alpine-custom .ag-set-filter-item-checkbox,
.ag-theme-alpine-custom .ag-set-filter-item .ag-checkbox-label,
.ag-theme-alpine-custom .ag-set-filter-item .ag-label {
  min-height: 24px !important;
  line-height: 1.45 !important;
  display: inline-flex !important;
  align-items: center !important;
  gap: 8px !important;
  color: var(--ag-grid-table-site-text, var(--ag-foreground-color)) !important;
  font-family: var(--ag-font-family, "Vazir Light UI", "Vazir", Tahoma, sans-serif) !important;
}

/* Custom Pivot and cell detail grids must never use light zebra rows in dark mode. */
.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom,
.ag-grid-table-detail-modal .ag-theme-alpine-custom {
  --ag-background-color: var(--ag-grid-table-site-surface, var(--card-bg, #ffffff)) !important;
  --ag-foreground-color: var(--ag-grid-table-site-text, var(--foreground, #0f172a)) !important;
  --ag-header-background-color: var(--ag-grid-table-site-header, var(--hover-bg, #f8fafc)) !important;
  --ag-header-foreground-color: var(--ag-grid-table-site-text, var(--foreground, #0f172a)) !important;
  --ag-alternate-background-color: color-mix(in srgb, var(--ag-grid-table-site-muted-surface, var(--hover-bg, #f8fafc)) 58%, var(--ag-grid-table-site-surface, var(--card-bg, #ffffff)) 42%) !important;
  --ag-row-hover-color: var(--ag-grid-table-site-muted-surface, var(--hover-bg, #f8fafc)) !important;
  --ag-border-color: var(--ag-grid-table-site-border, var(--card-border, #e5e7eb)) !important;
  background: var(--ag-background-color) !important;
  color: var(--ag-foreground-color) !important;
}

.dark .ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom,
html.dark .ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom,
body.dark .ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom,
[data-theme="dark"] .ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom,
.dark .ag-grid-table-detail-grid-shell.ag-theme-alpine-custom,
html.dark .ag-grid-table-detail-grid-shell.ag-theme-alpine-custom,
body.dark .ag-grid-table-detail-grid-shell.ag-theme-alpine-custom,
[data-theme="dark"] .ag-grid-table-detail-grid-shell.ag-theme-alpine-custom,
.dark .ag-grid-table-detail-modal .ag-theme-alpine-custom,
html.dark .ag-grid-table-detail-modal .ag-theme-alpine-custom,
body.dark .ag-grid-table-detail-modal .ag-theme-alpine-custom,
[data-theme="dark"] .ag-grid-table-detail-modal .ag-theme-alpine-custom {
  --ag-background-color: var(--ag-grid-table-site-surface, var(--card-bg, #0f172a)) !important;
  --ag-foreground-color: var(--ag-grid-table-site-text, var(--foreground, #e5e7eb)) !important;
  --ag-header-background-color: var(--ag-grid-table-site-header, color-mix(in srgb, var(--ag-grid-table-site-surface, #0f172a) 74%, #ffffff 7%)) !important;
  --ag-header-foreground-color: var(--ag-grid-table-site-text, var(--foreground, #e5e7eb)) !important;
  --ag-alternate-background-color: color-mix(in srgb, var(--ag-grid-table-site-muted-surface, #1e293b) 52%, var(--ag-grid-table-site-surface, #0f172a) 48%) !important;
  --ag-row-hover-color: color-mix(in srgb, var(--ag-grid-table-site-muted-surface, #1e293b) 82%, var(--ag-grid-table-site-accent, #6366f1) 8%) !important;
  --ag-border-color: var(--ag-grid-table-site-border, #334155) !important;
}

.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-row,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-row,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-row {
  background-color: var(--ag-background-color) !important;
  color: var(--ag-foreground-color) !important;
}

.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-row-odd,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-row-odd,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-row-odd {
  background-color: var(--ag-alternate-background-color) !important;
}

.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-row-even,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-row-even,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-row-even {
  background-color: var(--ag-background-color) !important;
}

.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-header,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-header,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-header {
  background: var(--ag-header-background-color) !important;
  color: var(--ag-header-foreground-color) !important;
  border-bottom: 2px solid var(--ag-border-color) !important;
}

.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-cell,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-cell,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-cell {
  background: transparent !important;
  color: var(--ag-foreground-color) !important;
  border-color: var(--ag-border-color) !important;
  font-family: var(--ag-font-family, "Vazir Light UI", "Vazir", Tahoma, sans-serif) !important;
}

/* Selection column and selected rows: visible by default and aligned with the site accent. */
.ag-theme-alpine-custom .ag-selection-column,
.ag-theme-alpine-custom .ag-header-cell.ag-selection-column {
  background: var(--ag-background-color) !important;
  border-inline-end: 1px solid var(--ag-border-color) !important;
}

.ag-theme-alpine-custom .ag-checkbox-input-wrapper.ag-checked,
.ag-theme-alpine-custom .ag-checkbox-input-wrapper.ag-indeterminate {
  background-color: var(--ag-grid-table-site-accent, var(--accent, #6366f1)) !important;
  border-color: var(--ag-grid-table-site-accent, var(--accent, #6366f1)) !important;
}


/* =========================================================
  FINAL TARGETED FIXES — scoped to AG Grid internals only
  - visible inactive checkboxes like hr_react
  - row selection checkboxes
  - action columns remain hide/show-able while excluded from pivot/value/group
  - pivot/detail dark mode inherits the main grid palette
  - hr_react-inspired grouping chips without changing behavior
  ========================================================= */

.ag-theme-alpine-custom {
  --ag-grid-table-checkbox-size: 18px;
  --ag-grid-table-checkbox-border: color-mix(in srgb, var(--ag-border-color) 72%, var(--ag-foreground-color) 28%);
  --ag-grid-table-checkbox-bg: color-mix(in srgb, var(--ag-background-color) 92%, var(--ag-foreground-color) 8%);
  --ag-grid-table-checkbox-shadow: inset 0 0 0 1px rgba(255,255,255,0.08), 0 1px 2px rgba(15,23,42,0.12);
  --ag-odd-row-background-color: var(--ag-alternate-background-color);
}

.dark .ag-theme-alpine-custom,
html.dark .ag-theme-alpine-custom,
body.dark .ag-theme-alpine-custom,
[data-theme="dark"] .ag-theme-alpine-custom,
.ag-theme-alpine-custom.dark-grid {
  --ag-grid-table-checkbox-bg: color-mix(in srgb, var(--ag-background-color) 84%, white 10%);
  --ag-grid-table-checkbox-border: color-mix(in srgb, var(--ag-border-color) 58%, white 28%);
  --ag-grid-table-checkbox-shadow: inset 0 0 0 1px rgba(255,255,255,0.10), 0 1px 3px rgba(0,0,0,0.30);
}

.ag-theme-alpine-custom .ag-checkbox-input-wrapper,
.ag-theme-alpine-custom .ag-checkbox-input-wrapper::before,
.ag-theme-alpine-custom .ag-checkbox-input-wrapper::after {
  box-sizing: border-box !important;
}

.ag-theme-alpine-custom .ag-checkbox-input-wrapper {
  width: var(--ag-grid-table-checkbox-size) !important;
  height: var(--ag-grid-table-checkbox-size) !important;
  min-width: var(--ag-grid-table-checkbox-size) !important;
  min-height: var(--ag-grid-table-checkbox-size) !important;
  border: 2px solid var(--ag-grid-table-checkbox-border) !important;
  border-radius: 6px !important;
  background: var(--ag-grid-table-checkbox-bg) !important;
  box-shadow: var(--ag-grid-table-checkbox-shadow) !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  opacity: 1 !important;
  outline: none !important;
  transition: border-color 120ms ease, background-color 120ms ease, box-shadow 120ms ease, transform 120ms ease !important;
}

.ag-theme-alpine-custom .ag-checkbox-input-wrapper:hover {
  border-color: var(--ag-grid-table-theme-accent) !important;
  background: color-mix(in srgb, var(--ag-grid-table-checkbox-bg) 82%, var(--ag-grid-table-theme-accent) 18%) !important;
  box-shadow: var(--ag-grid-table-checkbox-shadow), 0 0 0 3px var(--ag-grid-table-theme-accent-soft) !important;
}

.ag-theme-alpine-custom .ag-checkbox-input-wrapper:focus-within,
.ag-theme-alpine-custom .ag-checkbox-input-wrapper.ag-focused {
  border-color: var(--ag-grid-table-theme-accent) !important;
  box-shadow: 0 0 0 3px var(--ag-grid-table-theme-accent-soft), var(--ag-grid-table-checkbox-shadow) !important;
}

.ag-theme-alpine-custom .ag-checkbox-input-wrapper.ag-checked,
.ag-theme-alpine-custom .ag-checkbox-input-wrapper.ag-indeterminate {
  background: var(--ag-grid-table-theme-accent) !important;
  border-color: var(--ag-grid-table-theme-accent) !important;
  color: var(--ag-grid-table-theme-accent-foreground) !important;
  box-shadow: 0 0 0 3px var(--ag-grid-table-theme-accent-soft), inset 0 0 0 1px rgba(255,255,255,0.22) !important;
}

.ag-theme-alpine-custom .ag-checkbox-input-wrapper.ag-disabled,
.ag-theme-alpine-custom .ag-disabled .ag-checkbox-input-wrapper {
  opacity: 0.58 !important;
  cursor: not-allowed !important;
  filter: grayscale(0.2);
}

.ag-theme-alpine-custom .ag-checkbox-input-wrapper .ag-checkbox-input,
.ag-theme-alpine-custom input.ag-checkbox-input {
  cursor: pointer !important;
  opacity: 0.01 !important;
}

.ag-theme-alpine-custom .ag-selection-checkbox,
.ag-theme-alpine-custom .ag-header-select-all,
.ag-theme-alpine-custom .ag-cell .ag-checkbox,
.ag-theme-alpine-custom .ag-column-select-checkbox,
.ag-theme-alpine-custom .ag-set-filter-item-checkbox {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  min-width: 24px !important;
  min-height: 24px !important;
  opacity: 1 !important;
  visibility: visible !important;
}

.ag-theme-alpine-custom .ag-row-selected .ag-cell {
  background-color: var(--ag-selected-row-background-color) !important;
  color: var(--ag-foreground-color) !important;
}

/* hr_react-inspired grouping and pivot drop chips: clear, compact, non-overlapping. */
.ag-theme-alpine-custom .ag-row-group-panel,
.ag-theme-alpine-custom .ag-column-drop-horizontal,
.ag-theme-alpine-custom .ag-column-drop-vertical,
.ag-theme-alpine-custom .ag-column-drop {
  min-height: 38px !important;
  align-items: center !important;
  gap: 8px !important;
  overflow: visible !important;
  flex-wrap: wrap !important;
  background: color-mix(in srgb, var(--ag-header-background-color) 72%, var(--ag-background-color) 28%) !important;
  color: var(--ag-foreground-color) !important;
  border-color: var(--ag-border-color) !important;
}

.ag-theme-alpine-custom .ag-column-drop-list,
.ag-theme-alpine-custom .ag-column-drop-column-list,
.ag-theme-alpine-custom .ag-column-drop-vertical-list {
  display: flex !important;
  flex-wrap: wrap !important;
  align-items: center !important;
  gap: 7px !important;
  min-height: 32px !important;
  overflow: visible !important;
  padding-block: 4px !important;
}

.ag-theme-alpine-custom .ag-column-drop-cell,
.ag-theme-alpine-custom .ag-column-drop-column-item {
  position: relative !important;
  display: inline-flex !important;
  align-items: center !important;
  gap: 7px !important;
  max-width: min(260px, 100%) !important;
  min-height: 28px !important;
  padding: 5px 9px !important;
  margin: 0 !important;
  border: 1px solid color-mix(in srgb, var(--ag-border-color) 68%, var(--ag-grid-table-theme-accent) 32%) !important;
  border-radius: 9px !important;
  background: color-mix(in srgb, var(--ag-background-color) 82%, var(--ag-grid-table-theme-accent) 10%) !important;
  color: var(--ag-foreground-color) !important;
  box-shadow: 0 8px 20px -16px var(--ag-grid-table-theme-accent-glow), inset 0 0 0 1px rgba(255,255,255,0.05) !important;
  white-space: nowrap !important;
  overflow: hidden !important;
  transition: background-color 120ms ease, border-color 120ms ease, box-shadow 120ms ease !important;
}

.ag-theme-alpine-custom .ag-column-drop-cell:hover,
.ag-theme-alpine-custom .ag-column-drop-column-item:hover {
  border-color: var(--ag-grid-table-theme-accent) !important;
  background: color-mix(in srgb, var(--ag-background-color) 74%, var(--ag-grid-table-theme-accent) 18%) !important;
  box-shadow: 0 10px 24px -17px var(--ag-grid-table-theme-accent-glow), 0 0 0 3px var(--ag-grid-table-theme-accent-soft) !important;
}

.ag-theme-alpine-custom .ag-column-drop-cell-text,
.ag-theme-alpine-custom .ag-column-drop-column-item .ag-column-drop-cell-text {
  color: var(--ag-foreground-color) !important;
  font-weight: 700 !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
}

.ag-theme-alpine-custom .ag-column-drop-cell-button,
.ag-theme-alpine-custom .ag-column-drop-cell .ag-icon-cancel,
.ag-theme-alpine-custom .ag-column-drop-column-item .ag-icon-cancel {
  color: var(--danger, #ef4444) !important;
  opacity: 0.95 !important;
}

.ag-theme-alpine-custom .ag-column-drop-vertical-empty-message,
.ag-theme-alpine-custom .ag-column-drop-horizontal-empty-message {
  color: var(--ag-secondary-foreground-color) !important;
  font-weight: 600 !important;
  opacity: 0.82 !important;
}

.ag-theme-alpine-custom .ag-column-drop-vertical.ag-column-drop-vertical-hover,
.ag-theme-alpine-custom .ag-column-drop-horizontal.ag-column-drop-horizontal-hover,
.ag-theme-alpine-custom .ag-column-drop.ag-column-drop-empty.ag-column-drop-horizontal-hover {
  background: color-mix(in srgb, var(--ag-background-color) 74%, var(--ag-grid-table-theme-accent) 18%) !important;
  border-color: var(--ag-grid-table-theme-accent) !important;
  box-shadow: inset 0 0 0 1px var(--ag-grid-table-theme-accent), 0 0 0 3px var(--ag-grid-table-theme-accent-soft) !important;
}

/* Exact main-grid palette for custom pivot and drill-down detail grids. */
.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom,
.ag-grid-table-detail-modal .ag-theme-alpine-custom {
  --ag-background-color: var(--ag-grid-table-theme-surface, var(--card-bg, #ffffff)) !important;
  --ag-foreground-color: var(--ag-grid-table-theme-text, var(--foreground, #0f172a)) !important;
  --ag-header-background-color: color-mix(in srgb, var(--ag-grid-table-theme-muted-surface, var(--hover-bg, #f8fafc)) 68%, var(--ag-grid-table-theme-surface, var(--card-bg, #ffffff)) 32%) !important;
  --ag-header-foreground-color: var(--ag-grid-table-theme-text, var(--foreground, #0f172a)) !important;
  --ag-border-color: var(--ag-grid-table-theme-border, var(--card-border, #e5e7eb)) !important;
  --ag-row-hover-color: var(--ag-grid-table-theme-row-hover, var(--hover-bg, #f8fafc)) !important;
  --ag-selected-row-background-color: var(--ag-grid-table-theme-row-selected, var(--accent-soft, rgba(99,102,241,0.12))) !important;
  --ag-alternate-background-color: color-mix(in srgb, var(--ag-grid-table-theme-muted-surface, var(--hover-bg, #f8fafc)) 42%, var(--ag-grid-table-theme-surface, var(--card-bg, #ffffff)) 58%) !important;
  --ag-odd-row-background-color: var(--ag-alternate-background-color) !important;
  background: var(--ag-background-color) !important;
  color: var(--ag-foreground-color) !important;
}

.dark .ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom,
html.dark .ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom,
body.dark .ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom,
[data-theme="dark"] .ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom,
.dark .ag-grid-table-detail-grid-shell.ag-theme-alpine-custom,
html.dark .ag-grid-table-detail-grid-shell.ag-theme-alpine-custom,
body.dark .ag-grid-table-detail-grid-shell.ag-theme-alpine-custom,
[data-theme="dark"] .ag-grid-table-detail-grid-shell.ag-theme-alpine-custom,
.dark .ag-grid-table-detail-modal .ag-theme-alpine-custom,
html.dark .ag-grid-table-detail-modal .ag-theme-alpine-custom,
body.dark .ag-grid-table-detail-modal .ag-theme-alpine-custom,
[data-theme="dark"] .ag-grid-table-detail-modal .ag-theme-alpine-custom {
  --ag-background-color: var(--ag-grid-table-theme-surface, var(--card-bg, #0f172a)) !important;
  --ag-foreground-color: var(--ag-grid-table-theme-text, var(--foreground, #e5e7eb)) !important;
  --ag-header-background-color: color-mix(in srgb, var(--ag-grid-table-theme-muted-surface, #1e293b) 58%, var(--ag-grid-table-theme-surface, #0f172a) 42%) !important;
  --ag-header-foreground-color: var(--ag-grid-table-theme-text, var(--foreground, #f8fafc)) !important;
  --ag-alternate-background-color: color-mix(in srgb, var(--ag-grid-table-theme-muted-surface, #1e293b) 36%, var(--ag-grid-table-theme-surface, #0f172a) 64%) !important;
  --ag-odd-row-background-color: var(--ag-alternate-background-color) !important;
}

.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-root-wrapper,
.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-root,
.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-body,
.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-body-viewport,
.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-center-cols-viewport,
.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-center-cols-container,
.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-pinned-left-cols-container,
.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-pinned-right-cols-container,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-root-wrapper,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-root,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-body,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-body-viewport,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-center-cols-viewport,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-center-cols-container,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-pinned-left-cols-container,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-pinned-right-cols-container,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-root-wrapper,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-root,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-body,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-body-viewport,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-center-cols-viewport,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-center-cols-container,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-pinned-left-cols-container,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-pinned-right-cols-container {
  background: var(--ag-background-color) !important;
  color: var(--ag-foreground-color) !important;
}

.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-row,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-row,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-row {
  background: var(--ag-background-color) !important;
  color: var(--ag-foreground-color) !important;
}

.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-row-odd,
.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-row-odd .ag-cell,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-row-odd,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-row-odd .ag-cell,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-row-odd,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-row-odd .ag-cell {
  background: var(--ag-odd-row-background-color) !important;
  color: var(--ag-foreground-color) !important;
}

.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-row-even,
.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-row-even .ag-cell,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-row-even,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-row-even .ag-cell,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-row-even,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-row-even .ag-cell {
  background: var(--ag-background-color) !important;
  color: var(--ag-foreground-color) !important;
}

.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-header,
.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-header-cell,
.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-header-group-cell,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-header,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-header-cell,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-header-group-cell,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-header,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-header-cell,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-header-group-cell {
  background: var(--ag-header-background-color) !important;
  color: var(--ag-header-foreground-color) !important;
  border-color: var(--ag-border-color) !important;
}

.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-cell,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-cell,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-cell {
  color: var(--ag-foreground-color) !important;
  border-color: var(--ag-border-color) !important;
}

.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-row-hover .ag-cell,
.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-row:hover .ag-cell,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-row-hover .ag-cell,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-row:hover .ag-cell,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-row-hover .ag-cell,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-row:hover .ag-cell {
  background: var(--ag-row-hover-color) !important;
  color: var(--ag-foreground-color) !important;
}

/* Slightly clearer main header without disconnecting it from the site theme. */
.ag-theme-alpine-custom .ag-header,
.ag-theme-alpine-custom .ag-header-cell,
.ag-theme-alpine-custom .ag-header-group-cell {
  border-bottom-color: color-mix(in srgb, var(--ag-border-color) 70%, var(--ag-grid-table-theme-accent) 30%) !important;
}

/* =========================================================
  FINAL REPAIR PASS: single selection checkbox, Pivot chip delete UX,
  drag-out safety, and exact main-grid theming for Pivot/detail grids.
  ========================================================= */

/* Dedicated selection column: one checkbox location only, with a visible HR-style frame. */
.ag-theme-alpine-custom .ag-grid-table-selection-column-header,
.ag-theme-alpine-custom .ag-grid-table-selection-column-cell {
  width: 48px !important;
  max-width: 52px !important;
  min-width: 48px !important;
  justify-content: center !important;
  text-align: center !important;
  background: var(--ag-background-color) !important;
  border-inline-end: 1px solid var(--ag-border-color) !important;
  padding-inline: 0 !important;
}

.ag-theme-alpine-custom .ag-grid-table-selection-column-header .ag-header-cell-label,
.ag-theme-alpine-custom .ag-grid-table-selection-column-cell .ag-cell-wrapper,
.ag-theme-alpine-custom .ag-grid-table-selection-column-cell .ag-cell-value {
  justify-content: center !important;
  align-items: center !important;
  width: 100% !important;
}

.ag-theme-alpine-custom .ag-grid-table-selection-column-header .ag-checkbox,
.ag-theme-alpine-custom .ag-grid-table-selection-column-cell .ag-checkbox,
.ag-theme-alpine-custom .ag-grid-table-selection-column-header .ag-selection-checkbox,
.ag-theme-alpine-custom .ag-grid-table-selection-column-cell .ag-selection-checkbox {
  margin: 0 auto !important;
  transform: none !important;
}

/* Internal Pivot and group chips: keep the remove button visible at narrow widths. */
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-panel,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-select,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-list,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-vertical-list,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-horizontal-list,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-column-list {
  contain: none !important;
  overflow: visible !important;
  min-width: 0 !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-column-item {
  display: inline-flex !important;
  align-items: center !important;
  min-width: 0 !important;
  max-width: 100% !important;
  overflow: visible !important;
  gap: 6px !important;
  padding-inline: 8px 6px !important;
  cursor: grab !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-vertical .ag-column-drop-cell,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-vertical .ag-column-drop-column-item {
  width: calc(100% - 8px) !important;
  max-width: calc(100% - 8px) !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell-text,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-column-item .ag-column-drop-cell-text,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell .ag-pill-select,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-column-item .ag-pill-select {
  min-width: 0 !important;
  flex: 1 1 auto !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell-button,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell .ag-icon-cancel,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-column-item .ag-icon-cancel,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-column-item .ag-column-drop-cell-button {
  flex: 0 0 22px !important;
  width: 22px !important;
  min-width: 22px !important;
  height: 22px !important;
  min-height: 22px !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  opacity: 1 !important;
  visibility: visible !important;
  margin-inline-start: auto !important;
  border-radius: 999px !important;
  color: var(--danger, #ef4444) !important;
  background: color-mix(in srgb, var(--danger, #ef4444) 11%, transparent) !important;
  pointer-events: auto !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell-button:hover,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell .ag-icon-cancel:hover,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-column-item .ag-icon-cancel:hover {
  background: color-mix(in srgb, var(--danger, #ef4444) 20%, transparent) !important;
}

/* Drag-out/release should not be trapped by decorative wrappers. */
.ag-grid-table-root .ag-theme-alpine-custom .ag-row-group-panel,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-horizontal,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-vertical,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-list {
  pointer-events: auto !important;
  z-index: auto !important;
  transform: none !important;
  user-select: none !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-drag-ghost,
.ag-grid-table-root .ag-theme-alpine-custom .ag-dnd-ghost {
  pointer-events: none !important;
  z-index: 2147483647 !important;
}

/* More polished but still theme-native table chrome. */
.ag-theme-alpine-custom .ag-root-wrapper {
  border: 1px solid var(--ag-border-color) !important;
  border-radius: var(--ag-grid-table-site-radius, 16px) !important;
  box-shadow: var(--shadow-md, 0 18px 46px -34px rgba(15, 23, 42, 0.42)) !important;
}

.ag-theme-alpine-custom .ag-header {
  background: linear-gradient(180deg,
    color-mix(in srgb, var(--ag-header-background-color) 94%, var(--ag-grid-table-theme-accent) 6%),
    var(--ag-header-background-color)
  ) !important;
  border-bottom: 2px solid color-mix(in srgb, var(--ag-border-color) 62%, var(--ag-grid-table-theme-accent) 38%) !important;
}

.ag-theme-alpine-custom .ag-header-cell,
.ag-theme-alpine-custom .ag-header-group-cell {
  font-weight: 750 !important;
}

.ag-theme-alpine-custom .ag-row {
  transition: background-color 120ms ease, box-shadow 120ms ease !important;
}

.ag-theme-alpine-custom .ag-cell {
  line-height: 1.55 !important;
}

/* Exact main-grid palette for custom Pivot and drill-down detail tables. */
.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom,
.ag-grid-table-detail-modal .ag-theme-alpine-custom {
  --ag-background-color: var(--ag-grid-table-site-surface, var(--ag-grid-table-theme-surface)) !important;
  --ag-foreground-color: var(--ag-grid-table-site-text, var(--ag-grid-table-theme-text)) !important;
  --ag-header-background-color: var(--ag-grid-table-site-header, color-mix(in srgb, var(--ag-grid-table-site-muted-surface) 68%, var(--ag-grid-table-site-surface) 32%)) !important;
  --ag-header-foreground-color: var(--ag-grid-table-site-text, var(--ag-grid-table-theme-text)) !important;
  --ag-border-color: var(--ag-grid-table-site-border, var(--ag-grid-table-theme-border)) !important;
  --ag-row-hover-color: var(--ag-grid-table-site-muted-surface, var(--ag-grid-table-theme-row-hover)) !important;
  --ag-selected-row-background-color: var(--ag-grid-table-site-accent-soft, var(--ag-grid-table-theme-row-selected)) !important;
  --ag-alternate-background-color: color-mix(in srgb, var(--ag-grid-table-site-muted-surface, var(--ag-grid-table-theme-muted-surface)) 64%, var(--ag-grid-table-site-surface, var(--ag-grid-table-theme-surface)) 36%) !important;
  --ag-odd-row-background-color: var(--ag-alternate-background-color) !important;
  background: var(--ag-background-color) !important;
  color: var(--ag-foreground-color) !important;
}

.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-root-wrapper,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-root-wrapper,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-root-wrapper {
  background: var(--ag-background-color) !important;
  border-color: var(--ag-border-color) !important;
  box-shadow: var(--shadow-sm, 0 14px 34px -30px rgba(15,23,42,0.45)) !important;
}

.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-row,
.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-row .ag-cell,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-row,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-row .ag-cell,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-row,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-row .ag-cell {
  color: var(--ag-foreground-color) !important;
  border-color: var(--ag-border-color) !important;
}

.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-row-even,
.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-row-even .ag-cell,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-row-even,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-row-even .ag-cell,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-row-even,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-row-even .ag-cell {
  background: var(--ag-background-color) !important;
}

.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-row-odd,
.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-row-odd .ag-cell,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-row-odd,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-row-odd .ag-cell,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-row-odd,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-row-odd .ag-cell {
  background: var(--ag-alternate-background-color) !important;
}

.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-header,
.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-header-cell,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-header,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-header-cell,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-header,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-header-cell {
  background: var(--ag-header-background-color) !important;
  color: var(--ag-header-foreground-color) !important;
  border-color: var(--ag-border-color) !important;
}

.dark .ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-cell,
html.dark .ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-cell,
.dark .ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-cell,
html.dark .ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-cell,
.dark .ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-cell,
html.dark .ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-cell {
  color: var(--ag-foreground-color, #e5e7eb) !important;
}

/* =========================================================
  FINAL ENTERPRISE UI/UX POLISH — theme-native + hr_react-inspired
  Scope: AGGridTable only. Keeps behavior/API intact.
  ========================================================= */
.ag-grid-table-root {
  --ag-grid-table-site-surface: var(--card-bg, var(--ag-grid-table-theme-surface, #ffffff));
  --ag-grid-table-site-muted-surface: var(--hover-bg, var(--ag-grid-table-theme-muted-surface, #f8fafc));
  --ag-grid-table-site-text: var(--foreground, var(--ag-grid-table-theme-text, #0f172a));
  --ag-grid-table-site-muted-text: var(--text-secondary, var(--ag-grid-table-theme-muted-text, #64748b));
  --ag-grid-table-site-border: var(--card-border, var(--border, var(--ag-grid-table-theme-border, #e2e8f0)));
  --ag-grid-table-site-accent: var(--accent, var(--ag-grid-table-theme-accent, #6366f1));
  --ag-grid-table-site-accent-soft: var(--accent-soft, rgba(var(--accent-rgb, 99, 102, 241), 0.12));
  --ag-grid-table-site-header: color-mix(in srgb, var(--ag-grid-table-site-muted-surface) 74%, var(--ag-grid-table-site-surface) 26%);
  --ag-grid-table-site-row-odd: color-mix(in srgb, var(--ag-grid-table-site-muted-surface) 42%, var(--ag-grid-table-site-surface) 58%);
  --ag-grid-table-site-shadow: var(--shadow-md, 0 18px 48px -34px rgba(15, 23, 42, 0.42));
  --ag-grid-table-site-soft-shadow: var(--shadow-sm, 0 12px 30px -26px rgba(15, 23, 42, 0.36));
  --ag-grid-table-site-radius: var(--radius-xl, 16px);
}

html.dark .ag-grid-table-root,
.dark .ag-grid-table-root,
body.dark .ag-grid-table-root,
[data-theme="dark"] .ag-grid-table-root {
  --ag-grid-table-site-surface: var(--card-bg, #0f172a);
  --ag-grid-table-site-muted-surface: var(--hover-bg, #172033);
  --ag-grid-table-site-text: var(--foreground, #e5e7eb);
  --ag-grid-table-site-muted-text: var(--text-secondary, #94a3b8);
  --ag-grid-table-site-border: var(--card-border, rgba(148, 163, 184, 0.24));
  --ag-grid-table-site-header: color-mix(in srgb, var(--ag-grid-table-site-muted-surface) 78%, var(--ag-grid-table-site-surface) 22%);
  --ag-grid-table-site-row-odd: color-mix(in srgb, var(--ag-grid-table-site-muted-surface) 38%, var(--ag-grid-table-site-surface) 62%);
}

.ag-grid-table-root .ag-theme-alpine-custom {
  --ag-background-color: var(--ag-grid-table-site-surface) !important;
  --ag-foreground-color: var(--ag-grid-table-site-text) !important;
  --ag-secondary-foreground-color: var(--ag-grid-table-site-muted-text) !important;
  --ag-header-background-color: var(--ag-grid-table-site-header) !important;
  --ag-header-foreground-color: var(--ag-grid-table-site-text) !important;
  --ag-border-color: var(--ag-grid-table-site-border) !important;
  --ag-row-hover-color: color-mix(in srgb, var(--ag-grid-table-site-accent-soft) 46%, var(--ag-grid-table-site-muted-surface) 54%) !important;
  --ag-selected-row-background-color: color-mix(in srgb, var(--ag-grid-table-site-accent-soft) 78%, var(--ag-grid-table-site-muted-surface) 22%) !important;
  --ag-alternate-background-color: var(--ag-grid-table-site-row-odd) !important;
  --ag-odd-row-background-color: var(--ag-grid-table-site-row-odd) !important;
  --ag-panel-background-color: var(--ag-grid-table-site-surface) !important;
  --ag-panel-border-color: var(--ag-grid-table-site-border) !important;
  --ag-menu-background-color: color-mix(in srgb, var(--ag-grid-table-site-surface) 96%, transparent) !important;
  --ag-menu-foreground-color: var(--ag-grid-table-site-text) !important;
  --ag-menu-border-color: var(--ag-grid-table-site-border) !important;
  --ctx-bg: color-mix(in srgb, var(--ag-grid-table-site-surface) 96%, transparent) !important;
  --ctx-fg: var(--ag-grid-table-site-text) !important;
  --ctx-fg-muted: var(--ag-grid-table-site-muted-text) !important;
  --ctx-border: var(--ag-grid-table-site-border) !important;
  --ctx-hover: var(--ag-grid-table-site-muted-surface) !important;
  --ctx-accent: var(--ag-grid-table-site-accent) !important;
}

/* Whole table chrome: cleaner card-like enterprise surface. */
.ag-grid-table-root .ag-grid-table-shell {
  background: var(--ag-grid-table-site-surface) !important;
  border-color: var(--ag-grid-table-site-border) !important;
  border-radius: var(--ag-grid-table-site-radius) !important;
  box-shadow: var(--ag-grid-table-site-shadow) !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-root-wrapper {
  background: var(--ag-grid-table-site-surface) !important;
  border-color: var(--ag-grid-table-site-border) !important;
  border-radius: var(--ag-grid-table-site-radius) !important;
  overflow: hidden !important;
  box-shadow: var(--ag-grid-table-site-soft-shadow) !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-header,
.ag-grid-table-root .ag-theme-alpine-custom .ag-header-row,
.ag-grid-table-root .ag-theme-alpine-custom .ag-header-cell,
.ag-grid-table-root .ag-theme-alpine-custom .ag-header-group-cell {
  background: linear-gradient(180deg,
    color-mix(in srgb, var(--ag-grid-table-site-header) 94%, var(--ag-grid-table-site-accent) 6%),
    var(--ag-grid-table-site-header)
  ) !important;
  color: var(--ag-grid-table-site-text) !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-header {
  border-bottom: 1px solid color-mix(in srgb, var(--ag-grid-table-site-border) 70%, var(--ag-grid-table-site-accent) 30%) !important;
  box-shadow: inset 0 -1px 0 color-mix(in srgb, var(--ag-grid-table-site-accent) 20%, transparent) !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-header-cell,
.ag-grid-table-root .ag-theme-alpine-custom .ag-header-group-cell {
  border-inline-end: 1px solid color-mix(in srgb, var(--ag-grid-table-site-border) 82%, transparent) !important;
  padding-inline: var(--ag-grid-table-header-horizontal-padding, 14px) !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-header-cell-text,
.ag-grid-table-root .ag-theme-alpine-custom .ag-header-group-text {
  color: var(--ag-grid-table-site-text) !important;
  font-weight: 800 !important;
  letter-spacing: -0.01em !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-row,
.ag-grid-table-root .ag-theme-alpine-custom .ag-row .ag-cell {
  background: var(--ag-background-color) !important;
  color: var(--ag-foreground-color) !important;
  border-color: color-mix(in srgb, var(--ag-grid-table-site-border) 78%, transparent) !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-row-odd,
.ag-grid-table-root .ag-theme-alpine-custom .ag-row-odd .ag-cell {
  background: var(--ag-alternate-background-color) !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-row-hover:not(.ag-row-selected),
.ag-grid-table-root .ag-theme-alpine-custom .ag-row:hover:not(.ag-row-selected),
.ag-grid-table-root .ag-theme-alpine-custom .ag-row-hover:not(.ag-row-selected) .ag-cell,
.ag-grid-table-root .ag-theme-alpine-custom .ag-row:hover:not(.ag-row-selected) .ag-cell {
  background: var(--ag-row-hover-color) !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-row-selected,
.ag-grid-table-root .ag-theme-alpine-custom .ag-row-selected .ag-cell {
  background: var(--ag-selected-row-background-color) !important;
  color: var(--ag-grid-table-site-text) !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-row-selected::before {
  background: color-mix(in srgb, var(--ag-grid-table-site-accent) 18%, transparent) !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-cell {
  border-inline-end: 1px solid color-mix(in srgb, var(--ag-grid-table-site-border) 56%, transparent) !important;
  padding-inline: var(--ag-grid-table-cell-horizontal-padding, 14px) !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-cell-focus,
.ag-grid-table-root .ag-theme-alpine-custom .ag-cell.ag-cell-focus:not(.ag-cell-range-selected):focus-within {
  box-shadow: inset 0 0 0 1.5px var(--ag-grid-table-site-accent) !important;
}

/* Toolbar controls: same structure, cleaner visual polish. */
.ag-grid-table-root .ag-grid-table-toolbar,
.ag-grid-table-root .ag-grid-table-toolbar-panel,
.ag-grid-table-root .ag-grid-table-toolbar .ag-grid-table-toolbar-section,
.ag-grid-table-root .ag-grid-table-search-row {
  border-color: var(--ag-grid-table-site-border) !important;
  background: color-mix(in srgb, var(--ag-grid-table-site-surface) 90%, var(--ag-grid-table-site-muted-surface) 10%) !important;
  box-shadow: var(--ag-grid-table-site-soft-shadow) !important;
}

.ag-grid-table-root button,
.ag-grid-table-root select,
.ag-grid-table-root input:not(.ag-checkbox-input),
.ag-grid-table-root .ag-grid-table-search-input,
.ag-grid-table-root .ag-grid-table-toolbar-select {
  border-color: var(--ag-grid-table-site-border) !important;
  box-shadow: 0 8px 20px -18px rgba(15, 23, 42, 0.42) !important;
}

.ag-grid-table-root input:not(.ag-checkbox-input):focus,
.ag-grid-table-root select:focus,
.ag-grid-table-root button:focus-visible {
  outline: none !important;
  border-color: var(--ag-grid-table-site-accent) !important;
  box-shadow: 0 0 0 3px var(--ag-grid-table-site-accent-soft), 0 8px 20px -18px rgba(15, 23, 42, 0.42) !important;
}

/* hr_react-inspired grouping/drop-zone chips, adapted to theme. */
.ag-grid-table-root .ag-theme-alpine-custom .ag-row-group-panel,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-horizontal,
.ag-grid-table-root .ag-theme-alpine-custom .ag-pivot-panel,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-vertical {
  background: color-mix(in srgb, var(--ag-grid-table-site-muted-surface) 84%, var(--ag-grid-table-site-surface) 16%) !important;
  color: var(--ag-grid-table-site-muted-text) !important;
  border-color: var(--ag-grid-table-site-border) !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-row-group-panel,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-horizontal {
  min-height: 44px !important;
  padding: 8px 12px !important;
  gap: 8px !important;
  flex-wrap: wrap !important;
  border-bottom: 1px solid var(--ag-grid-table-site-border) !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-vertical {
  border-style: dashed !important;
  border-radius: 14px !important;
  margin: 8px 10px !important;
  padding: 8px !important;
  box-shadow: inset 0 1px 0 color-mix(in srgb, var(--ag-grid-table-site-surface) 70%, transparent) !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-column-item {
  background: color-mix(in srgb, var(--ag-grid-table-site-accent-soft) 58%, var(--ag-grid-table-site-surface) 42%) !important;
  color: var(--ag-grid-table-site-text) !important;
  border: 1px solid color-mix(in srgb, var(--ag-grid-table-site-accent) 34%, var(--ag-grid-table-site-border) 66%) !important;
  border-radius: 999px !important;
  box-shadow: 0 8px 18px -16px rgba(15, 23, 42, 0.5) !important;
  padding: 5px 8px !important;
  min-height: 30px !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell:hover,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-column-item:hover {
  background: color-mix(in srgb, var(--ag-grid-table-site-accent-soft) 72%, var(--ag-grid-table-site-surface) 28%) !important;
  border-color: var(--ag-grid-table-site-accent) !important;
  transform: translateY(-1px) !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell-text,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-column-item .ag-column-drop-cell-text {
  color: var(--ag-grid-table-site-text) !important;
  font-weight: 800 !important;
  min-width: 0 !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell-button,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell .ag-icon-cancel,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-column-item .ag-icon-cancel {
  opacity: 1 !important;
  visibility: visible !important;
  flex: 0 0 22px !important;
  width: 22px !important;
  height: 22px !important;
  min-width: 22px !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  margin-inline-start: auto !important;
  border-radius: 999px !important;
  background: color-mix(in srgb, var(--danger, #ef4444) 13%, var(--ag-grid-table-site-surface) 87%) !important;
  color: var(--danger, #ef4444) !important;
  pointer-events: auto !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-vertical-list,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-horizontal-list,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-list {
  display: flex !important;
  flex-wrap: wrap !important;
  gap: 8px !important;
  overflow: visible !important;
  min-width: 0 !important;
}

/* Stronger checkbox visibility, including unchecked/inactive states. */
.ag-grid-table-root .ag-theme-alpine-custom .ag-checkbox-input-wrapper,
.ag-grid-table-root .ag-theme-alpine-custom .ag-selection-checkbox .ag-checkbox-input-wrapper,
.ag-grid-table-root .ag-theme-alpine-custom .ag-picker-field-wrapper,
.ag-grid-table-root .ag-theme-alpine-custom .ag-checkbox {
  color: var(--ag-grid-table-site-text) !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-checkbox-input-wrapper {
  width: 18px !important;
  height: 18px !important;
  min-width: 18px !important;
  border: 1.8px solid color-mix(in srgb, var(--ag-grid-table-site-muted-text) 68%, var(--ag-grid-table-site-border) 32%) !important;
  background: color-mix(in srgb, var(--ag-grid-table-site-surface) 86%, var(--ag-grid-table-site-muted-surface) 14%) !important;
  border-radius: 5px !important;
  box-shadow: inset 0 1px 0 color-mix(in srgb, #ffffff 35%, transparent), 0 4px 12px -10px rgba(15, 23, 42, 0.45) !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-checkbox-input-wrapper:hover,
.ag-grid-table-root .ag-theme-alpine-custom .ag-checkbox-input-wrapper:focus-within {
  border-color: var(--ag-grid-table-site-accent) !important;
  box-shadow: 0 0 0 3px var(--ag-grid-table-site-accent-soft), inset 0 1px 0 color-mix(in srgb, #ffffff 30%, transparent) !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-checkbox-input-wrapper.ag-checked,
.ag-grid-table-root .ag-theme-alpine-custom .ag-checkbox-input-wrapper.ag-indeterminate {
  background: var(--ag-grid-table-site-accent) !important;
  border-color: var(--ag-grid-table-site-accent) !important;
  color: var(--accent-foreground, #ffffff) !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-checkbox-input-wrapper.ag-checked::after,
.ag-grid-table-root .ag-theme-alpine-custom .ag-checkbox-input-wrapper.ag-indeterminate::after {
  color: var(--accent-foreground, #ffffff) !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-checkbox-input {
  cursor: pointer !important;
}

/* Dedicated selection column: one single obvious place. */
.ag-grid-table-root .ag-theme-alpine-custom .ag-grid-table-selection-column-header,
.ag-grid-table-root .ag-theme-alpine-custom .ag-grid-table-selection-column-cell {
  background: color-mix(in srgb, var(--ag-grid-table-site-muted-surface) 70%, var(--ag-grid-table-site-surface) 30%) !important;
  border-inline-end: 1px solid var(--ag-grid-table-site-border) !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-grid-table-selection-column-header .ag-header-cell-label,
.ag-grid-table-root .ag-theme-alpine-custom .ag-grid-table-selection-column-cell .ag-cell-wrapper,
.ag-grid-table-root .ag-theme-alpine-custom .ag-grid-table-selection-column-cell .ag-cell-value {
  justify-content: center !important;
  align-items: center !important;
}

/* Custom Pivot full workspace: match site and main grid, not a separate visual system. */
.ag-grid-table-pivot-workspace {
  --ag-grid-table-pivot-surface: var(--ag-grid-table-site-surface, var(--card-bg));
  --ag-grid-table-pivot-muted-surface: var(--ag-grid-table-site-muted-surface, var(--hover-bg));
  --ag-grid-table-pivot-text: var(--ag-grid-table-site-text, var(--foreground));
  --ag-grid-table-pivot-muted-text: var(--ag-grid-table-site-muted-text, var(--text-secondary));
  --ag-grid-table-pivot-border: var(--ag-grid-table-site-border, var(--card-border));
  background: var(--ag-grid-table-pivot-surface) !important;
  color: var(--ag-grid-table-pivot-text) !important;
  font-family: var(--ag-font-family, "Vazir Light UI", "Vazir", Tahoma, sans-serif) !important;
}

html.dark .ag-grid-table-pivot-workspace,
.dark .ag-grid-table-pivot-workspace,
body.dark .ag-grid-table-pivot-workspace,
[data-theme="dark"] .ag-grid-table-pivot-workspace {
  --ag-grid-table-pivot-surface: var(--card-bg, #0f172a);
  --ag-grid-table-pivot-muted-surface: var(--hover-bg, #172033);
  --ag-grid-table-pivot-text: var(--foreground, #e5e7eb);
  --ag-grid-table-pivot-muted-text: var(--text-secondary, #94a3b8);
  --ag-grid-table-pivot-border: var(--card-border, rgba(148, 163, 184, 0.24));
}

.ag-grid-table-pivot-workspace .ag-grid-table-pivot-header,
.ag-grid-table-pivot-workspace .pivot-chrome-compact,
.ag-grid-table-pivot-workspace .ag-grid-table-pivot-builder,
.ag-grid-table-pivot-workspace .ag-grid-table-pivot-display-options,
.ag-grid-table-pivot-workspace .ag-grid-table-pivot-drop-zone {
  background: color-mix(in srgb, var(--ag-grid-table-pivot-surface) 90%, var(--ag-grid-table-pivot-muted-surface) 10%) !important;
  color: var(--ag-grid-table-pivot-text) !important;
  border-color: var(--ag-grid-table-pivot-border) !important;
  box-shadow: var(--ag-grid-table-site-soft-shadow, 0 12px 30px -26px rgba(15, 23, 42, 0.36)) !important;
}

.ag-grid-table-pivot-workspace input,
.ag-grid-table-pivot-workspace select,
.ag-grid-table-pivot-workspace button,
.ag-grid-table-pivot-workspace .ag-grid-table-pivot-action {
  color: var(--ag-grid-table-pivot-text) !important;
  background-color: color-mix(in srgb, var(--ag-grid-table-pivot-surface) 92%, var(--ag-grid-table-pivot-muted-surface) 8%) !important;
  border-color: var(--ag-grid-table-pivot-border) !important;
}

.ag-grid-table-pivot-workspace button:hover,
.ag-grid-table-pivot-workspace .ag-grid-table-pivot-action:hover {
  background-color: var(--ag-grid-table-pivot-muted-surface) !important;
}

.ag-grid-table-pivot-workspace .ag-grid-table-pivot-step-title,
.ag-grid-table-pivot-workspace .pivot-title,
.ag-grid-table-pivot-workspace h1,
.ag-grid-table-pivot-workspace h2,
.ag-grid-table-pivot-workspace h3 {
  color: var(--ag-grid-table-pivot-text) !important;
}

.ag-grid-table-pivot-workspace .ag-grid-table-pivot-step-help,
.ag-grid-table-pivot-workspace p,
.ag-grid-table-pivot-workspace .pivot-extra-stat {
  color: var(--ag-grid-table-pivot-muted-text) !important;
}

/* Custom Pivot and detail AG Grid shells: force exact main-grid palette. */
.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom,
.ag-grid-table-detail-modal .ag-theme-alpine-custom {
  --ag-grid-table-site-surface: var(--card-bg, var(--ag-grid-table-theme-surface, #ffffff));
  --ag-grid-table-site-muted-surface: var(--hover-bg, var(--ag-grid-table-theme-muted-surface, #f8fafc));
  --ag-grid-table-site-text: var(--foreground, var(--ag-grid-table-theme-text, #0f172a));
  --ag-grid-table-site-muted-text: var(--text-secondary, var(--ag-grid-table-theme-muted-text, #64748b));
  --ag-grid-table-site-border: var(--card-border, var(--ag-grid-table-theme-border, #e2e8f0));
  --ag-grid-table-site-accent: var(--accent, var(--ag-grid-table-theme-accent, #6366f1));
  --ag-grid-table-site-accent-soft: var(--accent-soft, rgba(var(--accent-rgb, 99, 102, 241), 0.12));
  --ag-background-color: var(--ag-grid-table-site-surface) !important;
  --ag-foreground-color: var(--ag-grid-table-site-text) !important;
  --ag-header-background-color: var(--ag-grid-table-site-header, color-mix(in srgb, var(--ag-grid-table-site-muted-surface) 74%, var(--ag-grid-table-site-surface) 26%)) !important;
  --ag-header-foreground-color: var(--ag-grid-table-site-text) !important;
  --ag-border-color: var(--ag-grid-table-site-border) !important;
  --ag-row-hover-color: color-mix(in srgb, var(--ag-grid-table-site-accent-soft) 46%, var(--ag-grid-table-site-muted-surface) 54%) !important;
  --ag-selected-row-background-color: color-mix(in srgb, var(--ag-grid-table-site-accent-soft) 78%, var(--ag-grid-table-site-muted-surface) 22%) !important;
  --ag-alternate-background-color: color-mix(in srgb, var(--ag-grid-table-site-muted-surface) 42%, var(--ag-grid-table-site-surface) 58%) !important;
  background: var(--ag-background-color) !important;
  color: var(--ag-foreground-color) !important;
}

html.dark .ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom,
.dark .ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom,
body.dark .ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom,
[data-theme="dark"] .ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom,
html.dark .ag-grid-table-detail-grid-shell.ag-theme-alpine-custom,
.dark .ag-grid-table-detail-grid-shell.ag-theme-alpine-custom,
body.dark .ag-grid-table-detail-grid-shell.ag-theme-alpine-custom,
[data-theme="dark"] .ag-grid-table-detail-grid-shell.ag-theme-alpine-custom,
html.dark .ag-grid-table-detail-modal .ag-theme-alpine-custom,
.dark .ag-grid-table-detail-modal .ag-theme-alpine-custom,
body.dark .ag-grid-table-detail-modal .ag-theme-alpine-custom,
[data-theme="dark"] .ag-grid-table-detail-modal .ag-theme-alpine-custom {
  --ag-grid-table-site-surface: var(--card-bg, #0f172a) !important;
  --ag-grid-table-site-muted-surface: var(--hover-bg, #172033) !important;
  --ag-grid-table-site-text: var(--foreground, #e5e7eb) !important;
  --ag-grid-table-site-muted-text: var(--text-secondary, #94a3b8) !important;
  --ag-grid-table-site-border: var(--card-border, rgba(148, 163, 184, 0.24)) !important;
}

.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-root-wrapper,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-root-wrapper,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-root-wrapper,
.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-body,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-body,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-body,
.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-center-cols-viewport,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-center-cols-viewport,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-center-cols-viewport {
  background: var(--ag-background-color) !important;
  color: var(--ag-foreground-color) !important;
  border-color: var(--ag-border-color) !important;
}

.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-row,
.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-row .ag-cell,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-row,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-row .ag-cell,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-row,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-row .ag-cell {
  background: var(--ag-background-color) !important;
  color: var(--ag-foreground-color) !important;
  border-color: var(--ag-border-color) !important;
}

.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-row-odd,
.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-row-odd .ag-cell,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-row-odd,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-row-odd .ag-cell,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-row-odd,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-row-odd .ag-cell {
  background: var(--ag-alternate-background-color) !important;
}

.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-row:hover,
.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-row:hover .ag-cell,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-row:hover,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-row:hover .ag-cell,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-row:hover,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-row:hover .ag-cell {
  background: var(--ag-row-hover-color) !important;
}

.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-header,
.ag-grid-table-pivot-grid-shell.ag-theme-alpine-custom .ag-header-cell,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-header,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-header-cell,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-header,
.ag-grid-table-detail-modal .ag-theme-alpine-custom .ag-header-cell {
  background: var(--ag-header-background-color) !important;
  color: var(--ag-header-foreground-color) !important;
  border-color: var(--ag-border-color) !important;
}

.ag-grid-table-detail-modal,
.ag-grid-table-detail-modal > div,
.ag-grid-table-detail-modal .ag-grid-table-detail-grid-shell {
  background: var(--ag-grid-table-site-surface, var(--card-bg)) !important;
  color: var(--ag-grid-table-site-text, var(--foreground)) !important;
  border-color: var(--ag-grid-table-site-border, var(--card-border)) !important;
}

/* Responsive polish without moving toolbar/search structure. */
@media (max-width: 1024px) {
  .ag-grid-table-root {
    --ag-grid-table-site-radius: 14px;
  }
  .ag-grid-table-root .ag-theme-alpine-custom .ag-header-cell-text,
  .ag-grid-table-root .ag-theme-alpine-custom .ag-cell-value {
    max-width: 100% !important;
    overflow: hidden !important;
    text-overflow: ellipsis !important;
    white-space: nowrap !important;
  }
  .ag-grid-table-root .ag-theme-alpine-custom .ag-side-bar {
    width: min(290px, 82vw) !important;
  }
}

@media (max-width: 720px) {
  .ag-grid-table-root .ag-theme-alpine-custom .ag-row-group-panel,
  .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-horizontal {
    padding: 6px 8px !important;
    min-height: 40px !important;
  }
  .ag-grid-table-pivot-workspace .ag-grid-table-pivot-steps {
    grid-template-columns: 1fr !important;
  }
  .ag-grid-table-detail-modal {
    width: min(98vw, 1280px) !important;
    height: min(88vh, 820px) !important;
    border-radius: 14px !important;
  }
}


/* =========================================================
  Final toolbar + internal Pivot + custom Pivot/detail polish
  Scope: AG Grid table only. No business logic changes.
  ========================================================= */
.ag-grid-table-root .ag-grid-table-toolbar {
  display: flex !important;
  flex-wrap: nowrap !important;
  align-items: center !important;
  justify-content: flex-start !important;
  gap: 8px !important;
  overflow-x: auto !important;
  overflow-y: hidden !important;
  white-space: nowrap !important;
  min-height: 48px !important;
  padding: 4px 2px 8px !important;
  scrollbar-width: thin;
  direction: rtl;
}
.ag-grid-table-root .ag-grid-table-toolbar::-webkit-scrollbar { height: 7px; }
.ag-grid-table-root .ag-grid-table-toolbar::-webkit-scrollbar-track { background: transparent; }
.ag-grid-table-root .ag-grid-table-toolbar::-webkit-scrollbar-thumb {
  background: color-mix(in srgb, var(--ag-grid-table-theme-border, var(--card-border)) 72%, var(--ag-grid-table-theme-accent) 28%);
  border-radius: 999px;
}
.ag-grid-table-root .ag-grid-table-toolbar > * {
  flex: 0 0 auto !important;
  min-width: 0;
}
.ag-grid-table-root .ag-grid-table-toolbar > div:first-child {
  order: 0;
  max-width: 260px;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ag-grid-table-root .ag-grid-table-toolbar > .ag-grid-table-custom-pivot-button {
  order: 40;
  margin-inline-start: 0 !important;
  flex: 0 0 auto !important;
  height: 38px !important;
}
.ag-grid-table-root .ag-grid-table-toolbar > div:last-child {
  order: 10;
  display: flex !important;
  flex-wrap: nowrap !important;
  align-items: center !important;
  gap: 8px !important;
  min-width: max-content !important;
  flex: 0 0 auto !important;
  direction: rtl;
}
.ag-grid-table-root .ag-grid-table-toolbar-search-controls {
  order: -20 !important;
  display: flex !important;
  flex-wrap: nowrap !important;
  align-items: center !important;
  gap: 8px !important;
  min-width: max-content !important;
  flex: 0 0 auto !important;
}
.ag-grid-table-root .ag-grid-table-toolbar-search-controls .ag-grid-table-quick-search,
.ag-grid-table-root .ag-grid-table-toolbar-search-controls .ag-grid-table-column-search-inline {
  flex: 0 0 auto !important;
  min-width: 210px !important;
  width: 230px !important;
}
.ag-grid-table-root .ag-grid-table-toolbar-search-controls input {
  height: 36px !important;
  box-shadow: 0 10px 24px -22px rgba(15, 23, 42, 0.55) !important;
}
.ag-grid-table-root .ag-grid-table-font-controls,
.ag-grid-table-root .ag-grid-table-saved-views,
.ag-grid-table-root .ag-grid-table-saved-views > *,
.ag-grid-table-root .ag-grid-table-font-controls > * {
  flex-shrink: 0 !important;
  white-space: nowrap !important;
}
.ag-grid-table-root .ag-grid-table-font-controls,
.ag-grid-table-root .ag-grid-table-saved-views {
  flex-wrap: nowrap !important;
  min-width: max-content !important;
  min-height: 42px !important;
  padding-block: 4px !important;
  border-radius: 14px !important;
}
.ag-grid-table-root .ag-grid-table-saved-views input { width: 150px !important; flex: 0 0 150px !important; }
.ag-grid-table-root .ag-grid-table-saved-views select { width: 160px !important; flex: 0 0 160px !important; }
.ag-grid-table-root .ag-grid-table-saved-views button,
.ag-grid-table-root .ag-grid-table-font-controls select,
.ag-grid-table-root .ag-grid-table-search-clear {
  height: 36px !important;
  border-radius: 12px !important;
}
html[dir="ltr"] .ag-grid-table-root .ag-grid-table-toolbar,
.ag-grid-table-root[dir="ltr"] .ag-grid-table-toolbar { direction: ltr; }

/* HR-like internal Pivot/sidebar panel. Scoped to this AG Grid theme. */
.ag-grid-table-root .ag-theme-alpine-custom .ag-side-bar,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper {
  background: var(--ag-grid-table-theme-surface, var(--card-bg)) !important;
  color: var(--ag-grid-table-theme-text, var(--foreground)) !important;
  border-color: var(--ag-grid-table-theme-border, var(--card-border)) !important;
}
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-panel,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-select,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-select-list,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-select-virtual-list-viewport,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-select-virtual-list-container,
.ag-grid-table-root .ag-theme-alpine-custom .ag-pivot-mode-panel {
  background: var(--ag-grid-table-theme-surface, var(--card-bg)) !important;
  color: var(--ag-grid-table-theme-text, var(--foreground)) !important;
}
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-select-header,
.ag-grid-table-root .ag-theme-alpine-custom .ag-filter-toolpanel-header,
.ag-grid-table-root .ag-theme-alpine-custom .ag-pivot-toolpanel-header,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-title-bar,
.ag-grid-table-root .ag-theme-alpine-custom .ag-panel-title-bar {
  min-height: 38px !important;
  padding: 8px 10px !important;
  color: var(--ag-grid-table-theme-text, var(--foreground)) !important;
  background: color-mix(in srgb, var(--ag-grid-table-theme-muted-surface, var(--hover-bg)) 74%, var(--ag-grid-table-theme-surface, var(--card-bg)) 26%) !important;
  border-bottom: 1px solid var(--ag-grid-table-theme-border, var(--card-border)) !important;
  font-weight: 800 !important;
}
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-horizontal,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-vertical {
  background: var(--ag-grid-table-theme-muted-surface, var(--hover-bg)) !important;
  color: var(--ag-grid-table-theme-text, var(--foreground)) !important;
  border: 1px solid var(--ag-grid-table-theme-border, var(--card-border)) !important;
  border-radius: 0 !important;
  overflow: visible !important;
}
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-vertical {
  padding: 10px !important;
  gap: 8px !important;
}
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-horizontal {
  min-height: 42px !important;
  padding: 6px 10px !important;
}
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-list {
  display: flex !important;
  flex-wrap: wrap !important;
  align-items: center !important;
  gap: 7px !important;
  width: 100% !important;
  min-width: 0 !important;
  overflow: visible !important;
}
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-vertical .ag-column-drop-list {
  flex-direction: row !important;
  align-items: flex-start !important;
}
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-empty-message,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-empty-message span {
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  width: 100% !important;
  min-height: 76px !important;
  padding: 14px 12px !important;
  white-space: normal !important;
  overflow: visible !important;
  text-align: center !important;
  line-height: 1.85 !important;
  color: var(--ag-grid-table-theme-muted-text, var(--text-secondary)) !important;
  font-size: 0.8125rem !important;
  border: 1px dashed color-mix(in srgb, var(--ag-grid-table-theme-border, var(--card-border)) 76%, var(--ag-grid-table-theme-accent) 24%) !important;
  border-radius: 10px !important;
  background: color-mix(in srgb, var(--ag-grid-table-theme-surface, var(--card-bg)) 78%, var(--ag-grid-table-theme-muted-surface, var(--hover-bg)) 22%) !important;
}
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell {
  display: inline-flex !important;
  align-items: center !important;
  gap: 6px !important;
  min-width: 0 !important;
  max-width: 100% !important;
  height: 28px !important;
  padding: 0 8px !important;
  margin: 0 !important;
  border: 1px solid color-mix(in srgb, var(--ag-grid-table-theme-border, var(--card-border)) 62%, var(--ag-grid-table-theme-accent) 38%) !important;
  border-radius: 7px !important;
  background: color-mix(in srgb, var(--ag-grid-table-theme-surface, var(--card-bg)) 72%, var(--ag-grid-table-theme-accent-soft, rgba(var(--accent-rgb), .12)) 28%) !important;
  color: var(--ag-grid-table-theme-text, var(--foreground)) !important;
  box-shadow: 0 8px 18px -17px rgba(15, 23, 42, 0.7) !important;
  overflow: visible !important;
  transform: none !important;
}
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell:hover {
  background: color-mix(in srgb, var(--ag-grid-table-theme-surface, var(--card-bg)) 58%, var(--ag-grid-table-theme-accent-soft, rgba(var(--accent-rgb), .12)) 42%) !important;
  border-color: var(--ag-grid-table-theme-accent, var(--accent)) !important;
}
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell-text {
  min-width: 0 !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
  color: var(--ag-grid-table-theme-text, var(--foreground)) !important;
  font-weight: 800 !important;
  line-height: 1.4 !important;
}
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell-button,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell-button .ag-icon,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell-button .ag-icon::before {
  flex: 0 0 auto !important;
  width: 20px !important;
  min-width: 20px !important;
  height: 20px !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  color: #ef4444 !important;
  opacity: 1 !important;
  visibility: visible !important;
  font-weight: 900 !important;
}
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell-button:hover {
  background: rgba(239, 68, 68, 0.14) !important;
  border-radius: 999px !important;
}
.ag-grid-table-root .ag-theme-alpine-custom .ag-side-button-button {
  color: var(--ag-grid-table-theme-text, var(--foreground)) !important;
  background: transparent !important;
  border-inline-start: 1px solid transparent !important;
}
.ag-grid-table-root .ag-theme-alpine-custom .ag-side-button-button.ag-selected {
  background: var(--ag-grid-table-theme-accent-soft, rgba(var(--accent-rgb), .12)) !important;
  color: var(--ag-grid-table-theme-accent, var(--accent)) !important;
  border-color: var(--ag-grid-table-theme-accent, var(--accent)) !important;
}

/* Visible checkboxes/search inputs in AG Grid panels and toolbar. */
.ag-grid-table-root .ag-theme-alpine-custom .ag-checkbox-input-wrapper,
.ag-grid-table-root .ag-theme-alpine-custom .ag-checkbox-input-wrapper::after {
  opacity: 1 !important;
}
.ag-grid-table-root .ag-theme-alpine-custom .ag-checkbox-input-wrapper {
  width: 18px !important;
  height: 18px !important;
  min-width: 18px !important;
  border: 1.5px solid color-mix(in srgb, var(--ag-grid-table-theme-border, var(--card-border)) 52%, var(--ag-grid-table-theme-muted-text, var(--text-secondary)) 48%) !important;
  border-radius: 5px !important;
  background: var(--ag-grid-table-theme-surface, var(--card-bg)) !important;
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ag-grid-table-theme-surface, var(--card-bg)) 80%, transparent) !important;
}
.ag-grid-table-root .ag-theme-alpine-custom .ag-checkbox-input-wrapper:hover,
.ag-grid-table-root .ag-theme-alpine-custom .ag-checkbox-input-wrapper:focus-within {
  border-color: var(--ag-grid-table-theme-accent, var(--accent)) !important;
  box-shadow: 0 0 0 3px var(--ag-grid-table-theme-accent-soft, rgba(var(--accent-rgb), .12)) !important;
}
.ag-grid-table-root .ag-theme-alpine-custom .ag-checkbox-input-wrapper.ag-checked,
.ag-grid-table-root .ag-theme-alpine-custom .ag-checkbox-input-wrapper.ag-indeterminate {
  border-color: var(--ag-grid-table-theme-accent, var(--accent)) !important;
  background: var(--ag-grid-table-theme-accent, var(--accent)) !important;
  color: var(--ag-grid-table-theme-accent-foreground, #fff) !important;
}
.ag-grid-table-root .ag-theme-alpine-custom .ag-checkbox-input-wrapper.ag-disabled {
  opacity: .58 !important;
  filter: grayscale(.22);
}
.ag-grid-table-root .ag-theme-alpine-custom .ag-input-field-input,
.ag-grid-table-root .ag-theme-alpine-custom .ag-picker-field-wrapper {
  border: 1px solid var(--ag-grid-table-theme-border, var(--card-border)) !important;
  background: var(--ag-grid-table-theme-surface, var(--card-bg)) !important;
  color: var(--ag-grid-table-theme-text, var(--foreground)) !important;
  border-radius: 8px !important;
}
.ag-grid-table-root .ag-theme-alpine-custom .ag-input-field-input:focus,
.ag-grid-table-root .ag-theme-alpine-custom .ag-picker-field-wrapper:focus-within {
  border-color: var(--ag-grid-table-theme-accent, var(--accent)) !important;
  box-shadow: 0 0 0 3px var(--ag-grid-table-theme-accent-soft, rgba(var(--accent-rgb), .12)) !important;
}

/* Dedicated, readable custom Pivot theme independent from host token quirks. */
.ag-grid-table-pivot-workspace {
  --custom-pivot-bg: #f3f6fb;
  --custom-pivot-surface: #ffffff;
  --custom-pivot-surface-2: #f8fafc;
  --custom-pivot-header: #e8eef7;
  --custom-pivot-row: #ffffff;
  --custom-pivot-row-alt: #f5f8fc;
  --custom-pivot-text: #0f172a;
  --custom-pivot-muted: #64748b;
  --custom-pivot-border: #d7e0ee;
  --custom-pivot-hover: #eef4ff;
  --custom-pivot-accent: var(--accent, #2563eb);
  background: var(--custom-pivot-bg) !important;
  color: var(--custom-pivot-text) !important;
}
.dark .ag-grid-table-pivot-workspace,
html.dark .ag-grid-table-pivot-workspace,
body.dark .ag-grid-table-pivot-workspace,
[data-theme="dark"] .ag-grid-table-pivot-workspace {
  --custom-pivot-bg: #07111f;
  --custom-pivot-surface: #0d1a2b;
  --custom-pivot-surface-2: #122238;
  --custom-pivot-header: #172a44;
  --custom-pivot-row: #0f1d30;
  --custom-pivot-row-alt: #14243a;
  --custom-pivot-text: #eef6ff;
  --custom-pivot-muted: #a9b8ca;
  --custom-pivot-border: #24405f;
  --custom-pivot-hover: #1c3452;
  --custom-pivot-accent: #60a5fa;
}
.ag-grid-table-pivot-workspace,
.ag-grid-table-pivot-workspace *:not(svg):not(path):not(.ag-icon):not(.ag-icon-wrapper) {
  color: var(--custom-pivot-text) !important;
}
.ag-grid-table-pivot-workspace .ag-grid-table-pivot-header,
.ag-grid-table-pivot-workspace .pivot-chrome-compact,
.ag-grid-table-pivot-workspace .ag-grid-table-pivot-builder,
.ag-grid-table-pivot-workspace .ag-grid-table-pivot-intro,
.ag-grid-table-pivot-workspace .ag-grid-table-pivot-display-options,
.ag-grid-table-pivot-workspace .ag-grid-table-pivot-drop-zone {
  background: var(--custom-pivot-surface) !important;
  color: var(--custom-pivot-text) !important;
  border-color: var(--custom-pivot-border) !important;
}
.ag-grid-table-pivot-workspace .ag-grid-table-pivot-header {
  background: linear-gradient(135deg, var(--custom-pivot-surface), var(--custom-pivot-surface-2)) !important;
}
.ag-grid-table-pivot-workspace input,
.ag-grid-table-pivot-workspace select,
.ag-grid-table-pivot-workspace button {
  border-color: var(--custom-pivot-border) !important;
  color: var(--custom-pivot-text) !important;
}
.ag-grid-table-pivot-workspace input,
.ag-grid-table-pivot-workspace select {
  background: var(--custom-pivot-surface-2) !important;
}
.ag-grid-table-pivot-workspace .ag-grid-table-pivot-action:hover,
.ag-grid-table-pivot-workspace button:hover {
  background: var(--custom-pivot-hover) !important;
}
.ag-grid-table-pivot-workspace .ag-theme-alpine-custom.ag-grid-table-pivot-grid-shell,
.ag-grid-table-pivot-workspace .ag-theme-alpine-custom.ag-grid-table-pivot-grid-shell .ag-root-wrapper,
.ag-grid-table-pivot-workspace .ag-theme-alpine-custom.ag-grid-table-pivot-grid-shell .ag-root,
.ag-grid-table-pivot-workspace .ag-theme-alpine-custom.ag-grid-table-pivot-grid-shell .ag-body,
.ag-grid-table-pivot-workspace .ag-theme-alpine-custom.ag-grid-table-pivot-grid-shell .ag-body-viewport,
.ag-grid-table-pivot-workspace .ag-theme-alpine-custom.ag-grid-table-pivot-grid-shell .ag-center-cols-viewport,
.ag-grid-table-pivot-workspace .ag-theme-alpine-custom.ag-grid-table-pivot-grid-shell .ag-center-cols-container {
  background: var(--custom-pivot-surface) !important;
  color: var(--custom-pivot-text) !important;
  border-color: var(--custom-pivot-border) !important;
}
.ag-grid-table-pivot-workspace .ag-theme-alpine-custom.ag-grid-table-pivot-grid-shell .ag-header,
.ag-grid-table-pivot-workspace .ag-theme-alpine-custom.ag-grid-table-pivot-grid-shell .ag-header-cell,
.ag-grid-table-pivot-workspace .ag-theme-alpine-custom.ag-grid-table-pivot-grid-shell .ag-header-group-cell {
  background: var(--custom-pivot-header) !important;
  color: var(--custom-pivot-text) !important;
  border-color: var(--custom-pivot-border) !important;
}
.ag-grid-table-pivot-workspace .ag-theme-alpine-custom.ag-grid-table-pivot-grid-shell .ag-row,
.ag-grid-table-pivot-workspace .ag-theme-alpine-custom.ag-grid-table-pivot-grid-shell .ag-row .ag-cell {
  background: var(--custom-pivot-row) !important;
  color: var(--custom-pivot-text) !important;
  border-color: var(--custom-pivot-border) !important;
}
.ag-grid-table-pivot-workspace .ag-theme-alpine-custom.ag-grid-table-pivot-grid-shell .ag-row-odd,
.ag-grid-table-pivot-workspace .ag-theme-alpine-custom.ag-grid-table-pivot-grid-shell .ag-row-odd .ag-cell {
  background: var(--custom-pivot-row-alt) !important;
}
.ag-grid-table-pivot-workspace .ag-theme-alpine-custom.ag-grid-table-pivot-grid-shell .ag-row:hover,
.ag-grid-table-pivot-workspace .ag-theme-alpine-custom.ag-grid-table-pivot-grid-shell .ag-row:hover .ag-cell,
.ag-grid-table-pivot-workspace .ag-theme-alpine-custom.ag-grid-table-pivot-grid-shell .ag-row-hover .ag-cell {
  background: var(--custom-pivot-hover) !important;
}
.ag-grid-table-pivot-workspace .ag-theme-alpine-custom.ag-grid-table-pivot-grid-shell .ag-cell,
.ag-grid-table-pivot-workspace .ag-theme-alpine-custom.ag-grid-table-pivot-grid-shell .ag-header-cell-text {
  color: var(--custom-pivot-text) !important;
}

/* Dedicated detail modal/table theme. */
.ag-grid-table-detail-modal {
  --pivot-detail-bg: #f3f6fb;
  --pivot-detail-surface: #ffffff;
  --pivot-detail-header: #e8eef7;
  --pivot-detail-row: #ffffff;
  --pivot-detail-row-alt: #f5f8fc;
  --pivot-detail-text: #0f172a;
  --pivot-detail-muted: #64748b;
  --pivot-detail-border: #d7e0ee;
  --pivot-detail-hover: #eef4ff;
  background: var(--pivot-detail-surface) !important;
  color: var(--pivot-detail-text) !important;
  border-color: var(--pivot-detail-border) !important;
}
.dark .ag-grid-table-detail-modal,
html.dark .ag-grid-table-detail-modal,
body.dark .ag-grid-table-detail-modal,
[data-theme="dark"] .ag-grid-table-detail-modal {
  --pivot-detail-bg: #07111f;
  --pivot-detail-surface: #0d1a2b;
  --pivot-detail-header: #172a44;
  --pivot-detail-row: #0f1d30;
  --pivot-detail-row-alt: #14243a;
  --pivot-detail-text: #eef6ff;
  --pivot-detail-muted: #a9b8ca;
  --pivot-detail-border: #24405f;
  --pivot-detail-hover: #1c3452;
}
.ag-grid-table-detail-modal,
.ag-grid-table-detail-modal *:not(svg):not(path):not(.ag-icon):not(.ag-icon-wrapper) {
  color: var(--pivot-detail-text) !important;
}
.ag-grid-table-detail-modal > div,
.ag-grid-table-detail-modal input,
.ag-grid-table-detail-modal select,
.ag-grid-table-detail-modal button {
  border-color: var(--pivot-detail-border) !important;
}
.ag-grid-table-detail-modal input,
.ag-grid-table-detail-modal select {
  background: var(--pivot-detail-row-alt) !important;
  color: var(--pivot-detail-text) !important;
}
.ag-grid-table-detail-modal .ag-theme-alpine-custom.ag-grid-table-detail-grid-shell,
.ag-grid-table-detail-modal .ag-theme-alpine-custom.ag-grid-table-detail-grid-shell .ag-root-wrapper,
.ag-grid-table-detail-modal .ag-theme-alpine-custom.ag-grid-table-detail-grid-shell .ag-root,
.ag-grid-table-detail-modal .ag-theme-alpine-custom.ag-grid-table-detail-grid-shell .ag-body,
.ag-grid-table-detail-modal .ag-theme-alpine-custom.ag-grid-table-detail-grid-shell .ag-center-cols-viewport,
.ag-grid-table-detail-modal .ag-theme-alpine-custom.ag-grid-table-detail-grid-shell .ag-center-cols-container,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-root-wrapper,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-root,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-body,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-center-cols-viewport,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-center-cols-container {
  background: var(--pivot-detail-surface) !important;
  color: var(--pivot-detail-text) !important;
  border-color: var(--pivot-detail-border) !important;
}
.ag-grid-table-detail-modal .ag-theme-alpine-custom.ag-grid-table-detail-grid-shell .ag-header,
.ag-grid-table-detail-modal .ag-theme-alpine-custom.ag-grid-table-detail-grid-shell .ag-header-cell,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-header,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-header-cell {
  background: var(--pivot-detail-header) !important;
  color: var(--pivot-detail-text) !important;
  border-color: var(--pivot-detail-border) !important;
}
.ag-grid-table-detail-modal .ag-theme-alpine-custom.ag-grid-table-detail-grid-shell .ag-row,
.ag-grid-table-detail-modal .ag-theme-alpine-custom.ag-grid-table-detail-grid-shell .ag-row .ag-cell,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-row,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-row .ag-cell {
  background: var(--pivot-detail-row) !important;
  color: var(--pivot-detail-text) !important;
  border-color: var(--pivot-detail-border) !important;
}
.ag-grid-table-detail-modal .ag-theme-alpine-custom.ag-grid-table-detail-grid-shell .ag-row-odd,
.ag-grid-table-detail-modal .ag-theme-alpine-custom.ag-grid-table-detail-grid-shell .ag-row-odd .ag-cell,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-row-odd,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-row-odd .ag-cell {
  background: var(--pivot-detail-row-alt) !important;
}
.ag-grid-table-detail-modal .ag-theme-alpine-custom.ag-grid-table-detail-grid-shell .ag-row:hover,
.ag-grid-table-detail-modal .ag-theme-alpine-custom.ag-grid-table-detail-grid-shell .ag-row:hover .ag-cell,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-row:hover,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-row:hover .ag-cell {
  background: var(--pivot-detail-hover) !important;
}
.ag-grid-table-detail-modal .ag-theme-alpine-custom.ag-grid-table-detail-grid-shell .ag-cell,
.ag-grid-table-detail-modal .ag-theme-alpine-custom.ag-grid-table-detail-grid-shell .ag-header-cell-text,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-cell,
.ag-grid-table-detail-grid-shell.ag-theme-alpine-custom .ag-header-cell-text {
  color: var(--pivot-detail-text) !important;
}

@media (max-width: 900px) {
  .ag-grid-table-root .ag-grid-table-toolbar {
    max-width: 100% !important;
  }
  .ag-grid-table-root .ag-grid-table-toolbar-search-controls .ag-grid-table-quick-search,
  .ag-grid-table-root .ag-grid-table-toolbar-search-controls .ag-grid-table-column-search-inline {
    min-width: 190px !important;
    width: 205px !important;
  }
  .ag-grid-table-root .ag-grid-table-saved-views input { width: 130px !important; flex-basis: 130px !important; }
  .ag-grid-table-root .ag-grid-table-saved-views select { width: 142px !important; flex-basis: 142px !important; }
  .ag-grid-table-pivot-workspace .pivot-chrome-compact,
  .ag-grid-table-detail-modal .flex.items-center.justify-between {
    overflow-x: auto !important;
    flex-wrap: nowrap !important;
  }
}


/* Final debug patch: reliable column-search target visibility and responsive internal pivot panel. */
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-search-active-header,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-search-active-header .ag-header-cell-label {
  background: linear-gradient(180deg,
    color-mix(in srgb, var(--ag-grid-table-theme-accent, var(--accent, #2563eb)) 24%, var(--ag-header-background-color, #f8fafc) 76%),
    color-mix(in srgb, var(--ag-grid-table-theme-accent, var(--accent, #2563eb)) 12%, var(--ag-header-background-color, #f8fafc) 88%)) !important;
  color: var(--ag-foreground-color, var(--foreground, #0f172a)) !important;
  box-shadow: inset 0 -2px 0 var(--ag-grid-table-theme-accent, var(--accent, #2563eb)),
    inset 0 0 0 999px rgba(var(--accent-rgb, 37, 99, 235), 0.04) !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-column-search-active,
.ag-grid-table-root .ag-theme-alpine-custom .ag-cell.ag-column-search-active {
  background: color-mix(in srgb, var(--ag-grid-table-theme-accent, var(--accent, #2563eb)) 15%, var(--ag-background-color, #ffffff) 85%) !important;
  box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--ag-grid-table-theme-accent, var(--accent, #2563eb)) 58%, transparent) !important;
  color: var(--ag-foreground-color, var(--foreground, #0f172a)) !important;
}

.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-column-search-active,
html.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-column-search-active,
[data-theme="dark"] .ag-grid-table-root .ag-theme-alpine-custom .ag-column-search-active {
  background: color-mix(in srgb, var(--ag-grid-table-theme-accent, #60a5fa) 22%, var(--ag-background-color, #0f172a) 78%) !important;
  color: var(--ag-foreground-color, #f8fafc) !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-cell-focus.ag-column-search-active,
.ag-grid-table-root .ag-theme-alpine-custom .ag-cell.ag-cell-focus.ag-column-search-active {
  outline: 2px solid var(--ag-grid-table-theme-accent, var(--accent, #2563eb)) !important;
  outline-offset: -2px !important;
}

/* Responsive, HR-like internal Pivot / group panel behavior. */
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-panel,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-select,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-select-list,
.ag-grid-table-root .ag-theme-alpine-custom .ag-pivot-panel,
.ag-grid-table-root .ag-theme-alpine-custom .ag-pivot-mode-panel {
  min-width: 0 !important;
  max-width: 100% !important;
  contain: layout style !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-side-bar,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper {
  overflow: hidden auto !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-vertical,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-horizontal,
.ag-grid-table-root .ag-theme-alpine-custom .ag-pivot-drop-zone {
  min-width: 0 !important;
  max-width: 100% !important;
  height: auto !important;
  min-height: 58px !important;
  overflow: visible !important;
  padding: 8px !important;
  box-sizing: border-box !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-list,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-vertical-list,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-horizontal-list,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-column-list {
  display: flex !important;
  flex-wrap: wrap !important;
  align-items: center !important;
  align-content: flex-start !important;
  gap: 6px !important;
  min-width: 0 !important;
  max-width: 100% !important;
  width: 100% !important;
  height: auto !important;
  overflow: visible !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-column-item {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: flex-start !important;
  gap: 6px !important;
  min-width: 0 !important;
  max-width: min(100%, 240px) !important;
  height: 28px !important;
  padding: 3px 7px !important;
  overflow: visible !important;
  box-sizing: border-box !important;
  border: 1px solid color-mix(in srgb, var(--ag-border-color, #d1d5db) 72%, var(--ag-grid-table-theme-accent, var(--accent, #2563eb)) 28%) !important;
  border-radius: 7px !important;
  background: color-mix(in srgb, var(--ag-background-color, #ffffff) 82%, var(--ag-grid-table-theme-accent, var(--accent, #2563eb)) 18%) !important;
  box-shadow: none !important;
  transform: none !important;
  transition: background-color .12s ease, border-color .12s ease, color .12s ease !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell:hover,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-column-item:hover {
  background: color-mix(in srgb, var(--ag-row-hover-color, #eef2ff) 72%, var(--ag-grid-table-theme-accent, var(--accent, #2563eb)) 28%) !important;
  border-color: var(--ag-grid-table-theme-accent, var(--accent, #2563eb)) !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell-text,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-column-item .ag-column-drop-cell-text {
  display: block !important;
  flex: 1 1 auto !important;
  min-width: 0 !important;
  max-width: 100% !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
  line-height: 1.65 !important;
  font-weight: 700 !important;
  color: var(--ag-foreground-color, var(--foreground, #0f172a)) !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell-button,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell .ag-icon-cancel,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-column-item .ag-icon-cancel {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  flex: 0 0 18px !important;
  width: 18px !important;
  min-width: 18px !important;
  height: 18px !important;
  margin: 0 !important;
  opacity: 1 !important;
  visibility: visible !important;
  color: var(--danger, #ef4444) !important;
  border-radius: 999px !important;
  cursor: pointer !important;
  z-index: 2 !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell-button:hover,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell .ag-icon-cancel:hover {
  background: color-mix(in srgb, var(--danger, #ef4444) 16%, transparent) !important;
  color: var(--danger, #dc2626) !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-vertical-empty-message,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-horizontal-empty-message,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-empty-message {
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  width: 100% !important;
  min-height: 48px !important;
  padding: 10px 12px !important;
  box-sizing: border-box !important;
  white-space: normal !important;
  overflow-wrap: anywhere !important;
  text-align: center !important;
  line-height: 1.8 !important;
  color: var(--ag-secondary-foreground-color, var(--text-secondary, #64748b)) !important;
  border: 1px dashed color-mix(in srgb, var(--ag-border-color, #cbd5e1) 82%, var(--ag-grid-table-theme-accent, var(--accent, #2563eb)) 18%) !important;
  border-radius: 8px !important;
  background: color-mix(in srgb, var(--ag-background-color, #ffffff) 88%, var(--ag-row-hover-color, #f1f5f9) 12%) !important;
}

.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell,
html.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell,
[data-theme="dark"] .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell,
.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-column-item,
html.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-column-item,
[data-theme="dark"] .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-column-item {
  background: color-mix(in srgb, var(--ag-background-color, #0f172a) 78%, var(--ag-grid-table-theme-accent, #60a5fa) 22%) !important;
  border-color: color-mix(in srgb, var(--ag-border-color, #334155) 68%, var(--ag-grid-table-theme-accent, #60a5fa) 32%) !important;
}

.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-vertical-empty-message,
html.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-vertical-empty-message,
[data-theme="dark"] .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-vertical-empty-message,
.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-horizontal-empty-message,
html.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-horizontal-empty-message,
[data-theme="dark"] .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-horizontal-empty-message,
.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-empty-message,
html.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-empty-message,
[data-theme="dark"] .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-empty-message {
  background: color-mix(in srgb, var(--ag-background-color, #0f172a) 88%, var(--ag-grid-table-theme-accent, #60a5fa) 12%) !important;
  color: var(--ag-secondary-foreground-color, #cbd5e1) !important;
  border-color: color-mix(in srgb, var(--ag-border-color, #334155) 76%, var(--ag-grid-table-theme-accent, #60a5fa) 24%) !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell.ag-dragging,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell .ag-dragging,
.ag-grid-table-root .ag-theme-alpine-custom .ag-drag-ghost {
  pointer-events: none !important;
}

@media (max-width: 700px) {
  .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell,
  .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-column-item {
    max-width: min(100%, 180px) !important;
    height: 27px !important;
    font-size: var(--app-font-size-sm) !important;
  }

  .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop,
  .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-vertical,
  .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-horizontal {
    padding: 6px !important;
  }
}


/* =========================================================
   Final narrow debug pass: no auto-layout persistence, responsive built-in Pivot,
   visible cell range selection, stable column resize, and controlled theme mapping.
   ========================================================= */

/* Cell/range selection must be visible without changing range-selection behavior. */
.ag-grid-table-root .ag-theme-alpine-custom .ag-cell-focus,
.ag-grid-table-root .ag-theme-alpine-custom .ag-cell.ag-cell-focus {
  outline: 2px solid var(--ag-grid-table-theme-accent, var(--accent, #2563eb)) !important;
  outline-offset: -2px !important;
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ag-grid-table-theme-accent, var(--accent, #2563eb)) 70%, transparent) !important;
  background: color-mix(in srgb, var(--ag-background-color, var(--card-bg, #fff)) 78%, var(--ag-grid-table-theme-accent, var(--accent, #2563eb)) 22%) !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-cell-range-selected,
.ag-grid-table-root .ag-theme-alpine-custom .ag-cell-range-selected-1,
.ag-grid-table-root .ag-theme-alpine-custom .ag-cell-range-selected-2,
.ag-grid-table-root .ag-theme-alpine-custom .ag-cell-range-selected-3,
.ag-grid-table-root .ag-theme-alpine-custom .ag-cell-range-selected-4 {
  background: color-mix(in srgb, var(--ag-background-color, var(--card-bg, #fff)) 72%, var(--ag-grid-table-theme-accent, var(--accent, #2563eb)) 28%) !important;
  color: var(--ag-foreground-color, var(--foreground, #0f172a)) !important;
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ag-grid-table-theme-accent, var(--accent, #2563eb)) 72%, transparent) !important;
}

.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-cell-range-selected,
html.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-cell-range-selected,
[data-theme="dark"] .ag-grid-table-root .ag-theme-alpine-custom .ag-cell-range-selected,
.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-cell-focus,
html.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-cell-focus,
[data-theme="dark"] .ag-grid-table-root .ag-theme-alpine-custom .ag-cell-focus {
  background: color-mix(in srgb, var(--ag-background-color, #0f172a) 68%, var(--ag-grid-table-theme-accent, var(--accent, #60a5fa)) 32%) !important;
  color: var(--ag-foreground-color, #f8fafc) !important;
}

/* Column-search highlight must never hide or replace header text. */
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-search-match-header,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-search-active-header {
  color: var(--ag-header-foreground-color, var(--foreground, #0f172a)) !important;
  overflow: visible !important;
}
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-search-active-header .ag-header-cell-comp-wrapper,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-search-active-header .ag-header-cell-label,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-search-active-header .ag-header-cell-text,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-search-match-header .ag-header-cell-comp-wrapper,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-search-match-header .ag-header-cell-label,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-search-match-header .ag-header-cell-text {
  display: flex !important;
  visibility: visible !important;
  opacity: 1 !important;
  color: var(--ag-header-foreground-color, var(--foreground, #0f172a)) !important;
  min-width: 0 !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
  position: relative !important;
  z-index: 1 !important;
}
.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-column-search-active-header .ag-header-cell-text,
html.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-column-search-active-header .ag-header-cell-text,
[data-theme="dark"] .ag-grid-table-root .ag-theme-alpine-custom .ag-column-search-active-header .ag-header-cell-text {
  color: var(--ag-header-foreground-color, #f8fafc) !important;
}

/* Column resize: keep handles clickable and inexpensive; prevent layout styles from blocking drag. */
.ag-grid-table-root .ag-theme-alpine-custom .ag-header-cell-resize,
.ag-grid-table-root .ag-theme-alpine-custom .ag-header-cell-resize::after {
  pointer-events: auto !important;
  touch-action: none !important;
  z-index: 8 !important;
  width: 8px !important;
  min-width: 8px !important;
  opacity: 0.68 !important;
  transform: none !important;
  transition: opacity .12s ease, background-color .12s ease !important;
}
.ag-grid-table-root .ag-theme-alpine-custom .ag-header-cell-resize:hover,
.ag-grid-table-root .ag-theme-alpine-custom .ag-header-cell:hover .ag-header-cell-resize {
  opacity: 1 !important;
}
.ag-grid-table-root .ag-theme-alpine-custom .ag-header-cell,
.ag-grid-table-root .ag-theme-alpine-custom .ag-header-cell-comp-wrapper,
.ag-grid-table-root .ag-theme-alpine-custom .ag-header-cell-label {
  min-width: 0 !important;
  box-sizing: border-box !important;
}
.ag-grid-table-root .ag-theme-alpine-custom .ag-pinned-left-header,
.ag-grid-table-root .ag-theme-alpine-custom .ag-pinned-right-header,
.ag-grid-table-root .ag-theme-alpine-custom .ag-center-cols-container,
.ag-grid-table-root .ag-theme-alpine-custom .ag-header-container {
  transform: none;
}

/* Built-in Pivot: sectioned, RTL-friendly, and responsive under sidebar resize. */
.ag-grid-table-root .ag-theme-alpine-custom .ag-side-bar,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-panel,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-select {
  min-width: 0 !important;
  max-width: 100% !important;
  box-sizing: border-box !important;
}
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-horizontal,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-vertical {
  width: 100% !important;
  min-width: 0 !important;
  max-width: 100% !important;
  box-sizing: border-box !important;
  direction: rtl !important;
  text-align: right !important;
  overflow: visible !important;
  padding: 8px !important;
  margin-block: 6px !important;
  border-radius: 10px !important;
  border: 1px solid color-mix(in srgb, var(--ag-border-color, var(--card-border, #d1d5db)) 78%, var(--ag-grid-table-theme-accent, var(--accent, #2563eb)) 22%) !important;
  background: color-mix(in srgb, var(--ag-background-color, var(--card-bg, #fff)) 88%, var(--ag-row-hover-color, #f8fafc) 12%) !important;
  box-shadow: none !important;
  transform: none !important;
  transition: border-color .12s ease, background-color .12s ease !important;
}
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-title,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-title-bar {
  width: 100% !important;
  justify-content: flex-start !important;
  text-align: right !important;
  direction: rtl !important;
  padding: 5px 6px 7px !important;
  color: var(--ag-foreground-color, var(--foreground, #0f172a)) !important;
  font-weight: 900 !important;
  letter-spacing: 0 !important;
}
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-list,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-vertical-list,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-horizontal .ag-column-drop-list,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell-container {
  display: flex !important;
  flex-flow: row wrap !important;
  justify-content: flex-start !important;
  align-items: center !important;
  align-content: flex-start !important;
  gap: 6px !important;
  width: 100% !important;
  min-width: 0 !important;
  max-width: 100% !important;
  height: auto !important;
  min-height: 34px !important;
  overflow: visible !important;
  box-sizing: border-box !important;
  direction: rtl !important;
}
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-column-item {
  display: inline-flex !important;
  flex: 0 1 min(100%, 220px) !important;
  align-items: center !important;
  justify-content: flex-start !important;
  gap: 6px !important;
  min-width: 0 !important;
  max-width: 100% !important;
  height: 30px !important;
  padding: 4px 8px !important;
  margin: 0 !important;
  box-sizing: border-box !important;
  overflow: visible !important;
  text-align: right !important;
  direction: rtl !important;
}
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell-text,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-column-item .ag-column-drop-cell-text {
  flex: 1 1 auto !important;
  min-width: 0 !important;
  max-width: 100% !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
  text-align: right !important;
}
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell-button,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell .ag-icon-cancel,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-column-item .ag-icon-cancel {
  flex: 0 0 20px !important;
  width: 20px !important;
  min-width: 20px !important;
  height: 20px !important;
  opacity: 1 !important;
  visibility: visible !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  pointer-events: auto !important;
}
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-empty-message,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-vertical-empty-message,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-horizontal-empty-message {
  width: 100% !important;
  max-width: 100% !important;
  min-height: 42px !important;
  padding: 9px 10px !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  text-align: center !important;
  white-space: normal !important;
  overflow-wrap: anywhere !important;
  line-height: 1.75 !important;
  box-sizing: border-box !important;
}

/* Keep the existing clean Pivot/detail look, but map it to site tokens with safe fallbacks. */
.ag-grid-table-pivot-workspace {
  --custom-pivot-bg: var(--page-bg, var(--background, #f3f6fb));
  --custom-pivot-surface: var(--card-bg, #ffffff);
  --custom-pivot-surface-2: var(--hover-bg, #eef3fb);
  --custom-pivot-text: var(--foreground, #102033);
  --custom-pivot-muted: var(--text-secondary, #607089);
  --custom-pivot-border: var(--card-border, #d9e2ef);
  --custom-pivot-hover: var(--hover-bg, #e8eef7);
  --custom-pivot-header: var(--ag-header-background-color, var(--card-bg, #eaf0f8));
  --custom-pivot-row: var(--ag-background-color, var(--card-bg, #ffffff));
  --custom-pivot-row-alt: var(--ag-odd-row-background-color, #f6f9fd);
}
.dark .ag-grid-table-pivot-workspace,
html.dark .ag-grid-table-pivot-workspace,
body.dark .ag-grid-table-pivot-workspace,
[data-theme="dark"] .ag-grid-table-pivot-workspace {
  --custom-pivot-bg: var(--page-bg, var(--background, #07111f));
  --custom-pivot-surface: var(--card-bg, #0f1b2d);
  --custom-pivot-surface-2: var(--hover-bg, #16243a);
  --custom-pivot-text: var(--foreground, #eef4ff);
  --custom-pivot-muted: var(--text-secondary, #a9b8cf);
  --custom-pivot-border: var(--card-border, #263752);
  --custom-pivot-hover: var(--hover-bg, #1d2d46);
  --custom-pivot-header: var(--ag-header-background-color, #16243a);
  --custom-pivot-row: var(--ag-background-color, #0f1b2d);
  --custom-pivot-row-alt: var(--ag-odd-row-background-color, #132139);
}
.ag-grid-table-detail-modal,
.ag-grid-table-detail-grid-shell {
  --pivot-detail-bg: var(--page-bg, var(--background, #f3f6fb));
  --pivot-detail-surface: var(--card-bg, #ffffff);
  --pivot-detail-header: var(--ag-header-background-color, var(--card-bg, #eaf0f8));
  --pivot-detail-row: var(--ag-background-color, var(--card-bg, #ffffff));
  --pivot-detail-row-alt: var(--ag-odd-row-background-color, #f6f9fd);
  --pivot-detail-text: var(--foreground, #102033);
  --pivot-detail-muted: var(--text-secondary, #607089);
  --pivot-detail-border: var(--card-border, #d9e2ef);
  --pivot-detail-hover: var(--hover-bg, #e8eef7);
}
.dark .ag-grid-table-detail-modal,
html.dark .ag-grid-table-detail-modal,
[data-theme="dark"] .ag-grid-table-detail-modal,
.dark .ag-grid-table-detail-grid-shell,
html.dark .ag-grid-table-detail-grid-shell,
[data-theme="dark"] .ag-grid-table-detail-grid-shell {
  --pivot-detail-bg: var(--page-bg, var(--background, #07111f));
  --pivot-detail-surface: var(--card-bg, #0f1b2d);
  --pivot-detail-header: var(--ag-header-background-color, #16243a);
  --pivot-detail-row: var(--ag-background-color, #0f1b2d);
  --pivot-detail-row-alt: var(--ag-odd-row-background-color, #132139);
  --pivot-detail-text: var(--foreground, #eef4ff);
  --pivot-detail-muted: var(--text-secondary, #a9b8cf);
  --pivot-detail-border: var(--card-border, #263752);
  --pivot-detail-hover: var(--hover-bg, #1d2d46);
}


/* =========================================================
   HR React parity patch: built-in Pivot only + clearer cell selection.
   Scope intentionally limited to AG Grid internal Pivot/drop zones and
   range/cell selection visuals. No toolbar/custom pivot/detail styling.
   ========================================================= */

/* AG Grid range-selection variables: improves visibility without changing selection logic. */
.ag-grid-table-root .ag-theme-alpine-custom {
  --ag-range-selection-border-color: var(--ag-grid-table-theme-accent, var(--accent, #2563eb));
  --ag-range-selection-background-color: rgba(var(--accent-rgb, 37, 99, 235), 0.18);
  --ag-range-selection-background-color-2: rgba(var(--accent-rgb, 37, 99, 235), 0.23);
  --ag-range-selection-background-color-3: rgba(var(--accent-rgb, 37, 99, 235), 0.28);
  --ag-range-selection-background-color-4: rgba(var(--accent-rgb, 37, 99, 235), 0.33);
}

.dark .ag-grid-table-root .ag-theme-alpine-custom,
html.dark .ag-grid-table-root .ag-theme-alpine-custom,
[data-theme="dark"] .ag-grid-table-root .ag-theme-alpine-custom {
  --ag-range-selection-border-color: var(--ag-grid-table-theme-accent, var(--accent, #7dd3fc));
  --ag-range-selection-background-color: rgba(var(--accent-rgb, 96, 165, 250), 0.24);
  --ag-range-selection-background-color-2: rgba(var(--accent-rgb, 96, 165, 250), 0.30);
  --ag-range-selection-background-color-3: rgba(var(--accent-rgb, 96, 165, 250), 0.36);
  --ag-range-selection-background-color-4: rgba(var(--accent-rgb, 96, 165, 250), 0.42);
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-cell-range-selected,
.ag-grid-table-root .ag-theme-alpine-custom .ag-cell-range-selected-1,
.ag-grid-table-root .ag-theme-alpine-custom .ag-cell-range-selected-2,
.ag-grid-table-root .ag-theme-alpine-custom .ag-cell-range-selected-3,
.ag-grid-table-root .ag-theme-alpine-custom .ag-cell-range-selected-4,
.ag-grid-table-root .ag-theme-alpine-custom .ag-cell-range-single-cell {
  background-image: linear-gradient(0deg, rgba(var(--accent-rgb, 37, 99, 235), 0.18), rgba(var(--accent-rgb, 37, 99, 235), 0.18)) !important;
  background-color: color-mix(in srgb, var(--ag-background-color, var(--card-bg, #ffffff)) 66%, var(--ag-grid-table-theme-accent, var(--accent, #2563eb)) 34%) !important;
  color: var(--ag-foreground-color, var(--foreground, #0f172a)) !important;
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--ag-grid-table-theme-accent, var(--accent, #2563eb)) 82%, transparent),
    inset 0 0 0 999px rgba(var(--accent-rgb, 37, 99, 235), 0.035) !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-cell-focus,
.ag-grid-table-root .ag-theme-alpine-custom .ag-cell.ag-cell-focus,
.ag-grid-table-root .ag-theme-alpine-custom .ag-cell-range-single-cell.ag-cell-focus {
  outline: 3px solid var(--ag-grid-table-theme-accent, var(--accent, #2563eb)) !important;
  outline-offset: -3px !important;
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--ag-grid-table-theme-accent, var(--accent, #2563eb)) 92%, transparent),
    0 0 0 1px rgba(var(--accent-rgb, 37, 99, 235), 0.14) !important;
  z-index: 2 !important;
}

.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-cell-range-selected,
html.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-cell-range-selected,
[data-theme="dark"] .ag-grid-table-root .ag-theme-alpine-custom .ag-cell-range-selected,
.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-cell-range-selected-1,
html.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-cell-range-selected-1,
[data-theme="dark"] .ag-grid-table-root .ag-theme-alpine-custom .ag-cell-range-selected-1,
.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-cell-range-selected-2,
html.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-cell-range-selected-2,
[data-theme="dark"] .ag-grid-table-root .ag-theme-alpine-custom .ag-cell-range-selected-2,
.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-cell-range-selected-3,
html.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-cell-range-selected-3,
[data-theme="dark"] .ag-grid-table-root .ag-theme-alpine-custom .ag-cell-range-selected-3,
.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-cell-range-selected-4,
html.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-cell-range-selected-4,
[data-theme="dark"] .ag-grid-table-root .ag-theme-alpine-custom .ag-cell-range-selected-4,
.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-cell-range-single-cell,
html.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-cell-range-single-cell,
[data-theme="dark"] .ag-grid-table-root .ag-theme-alpine-custom .ag-cell-range-single-cell {
  background-image: linear-gradient(0deg, rgba(var(--accent-rgb, 96, 165, 250), 0.26), rgba(var(--accent-rgb, 96, 165, 250), 0.26)) !important;
  background-color: color-mix(in srgb, var(--ag-background-color, #0f172a) 58%, var(--ag-grid-table-theme-accent, var(--accent, #60a5fa)) 42%) !important;
  color: var(--ag-foreground-color, #f8fafc) !important;
}

.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-cell-focus,
html.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-cell-focus,
[data-theme="dark"] .ag-grid-table-root .ag-theme-alpine-custom .ag-cell-focus,
.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-cell.ag-cell-focus,
html.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-cell.ag-cell-focus,
[data-theme="dark"] .ag-grid-table-root .ag-theme-alpine-custom .ag-cell.ag-cell-focus {
  outline-color: var(--ag-grid-table-theme-accent, var(--accent, #7dd3fc)) !important;
  color: var(--ag-foreground-color, #f8fafc) !important;
}

/* HR-react-equivalent built-in Pivot/drop-zone layout.  The HR project uses
   simple high-contrast column-drop chips.  This scoped adaptation keeps the
   current theme but mirrors the HR behavior: clear chips, visible remove icon,
   RTL start on the right, responsive wrapping and no hidden delete controls. */
.ag-grid-table-root .ag-theme-alpine-custom .ag-side-bar {
  direction: rtl !important;
  color: var(--ag-foreground-color, var(--foreground, #111827)) !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-side-buttons,
.ag-grid-table-root .ag-theme-alpine-custom .ag-side-button,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-select-header,
.ag-grid-table-root .ag-theme-alpine-custom .ag-filter-toolpanel-header,
.ag-grid-table-root .ag-theme-alpine-custom .ag-pivot-toolpanel-header,
.ag-grid-table-root .ag-theme-alpine-custom .ag-panel-title-bar,
.ag-grid-table-root .ag-theme-alpine-custom .ag-list-item {
  color: var(--ag-foreground-color, var(--foreground, #111827)) !important;
  font-family: var(--ag-font-family, var(--font-vazir, Vazir, Tahoma, sans-serif)) !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-horizontal,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-vertical {
  direction: rtl !important;
  text-align: right !important;
  justify-content: flex-start !important;
  align-items: stretch !important;
  width: 100% !important;
  min-width: 0 !important;
  max-width: 100% !important;
  min-height: 54px !important;
  height: auto !important;
  padding: 8px !important;
  margin: 6px 0 !important;
  overflow: visible !important;
  box-sizing: border-box !important;
  border: 1px solid color-mix(in srgb, var(--ag-border-color, var(--card-border, #d1d5db)) 70%, #000 30%) !important;
  border-radius: 8px !important;
  background: color-mix(in srgb, var(--ag-background-color, var(--card-bg, #ffffff)) 82%, #e0d1d1 18%) !important;
  box-shadow: none !important;
  transform: none !important;
  transition: background-color .1s ease, border-color .1s ease !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-title,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-title-bar,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop > .ag-column-drop-title-bar {
  display: flex !important;
  align-items: center !important;
  justify-content: flex-start !important;
  width: 100% !important;
  min-width: 0 !important;
  direction: rtl !important;
  text-align: right !important;
  padding: 3px 4px 7px !important;
  margin: 0 !important;
  color: var(--ag-foreground-color, var(--foreground, #111827)) !important;
  font-weight: 800 !important;
  line-height: 1.7 !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-list,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-vertical-list,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-horizontal-list,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-column-list,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell-container {
  display: flex !important;
  flex-direction: row !important;
  flex-wrap: wrap !important;
  justify-content: flex-start !important;
  align-items: center !important;
  align-content: flex-start !important;
  gap: 6px !important;
  direction: rtl !important;
  width: 100% !important;
  min-width: 0 !important;
  max-width: 100% !important;
  height: auto !important;
  min-height: 28px !important;
  overflow: visible !important;
  box-sizing: border-box !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-column-item {
  display: inline-flex !important;
  flex-direction: row !important;
  align-items: center !important;
  justify-content: flex-start !important;
  gap: 6px !important;
  direction: rtl !important;
  max-width: min(100%, 220px) !important;
  min-width: 0 !important;
  height: 30px !important;
  padding: 4px 8px !important;
  overflow: visible !important;
  box-sizing: border-box !important;
  border: 1px solid color-mix(in srgb, var(--ag-border-color, #111827) 72%, #000 28%) !important;
  border-radius: 6px !important;
  background: color-mix(in srgb, var(--ag-background-color, #ffffff) 44%, #e0d1d1 56%) !important;
  color: #111827 !important;
  font-weight: 800 !important;
  box-shadow: none !important;
  transform: none !important;
  user-select: none !important;
  transition: background-color .1s ease, border-color .1s ease !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell:hover,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-column-item:hover {
  background: color-mix(in srgb, var(--ag-background-color, #ffffff) 22%, #968585 78%) !important;
  border-color: #ffeb3b !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell-text,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-column-item .ag-column-drop-cell-text,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell .ag-column-drop-cell-text {
  display: block !important;
  flex: 1 1 auto !important;
  min-width: 0 !important;
  max-width: 100% !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
  color: #111827 !important;
  font-weight: 900 !important;
  line-height: 1.7 !important;
  text-align: right !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell-button,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell .ag-icon-cancel,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-column-item .ag-icon-cancel,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-column-item .ag-column-drop-cell-button {
  display: inline-flex !important;
  flex: 0 0 20px !important;
  width: 20px !important;
  min-width: 20px !important;
  height: 20px !important;
  align-items: center !important;
  justify-content: center !important;
  margin: 0 !important;
  opacity: 1 !important;
  visibility: visible !important;
  color: rgb(255, 0, 0) !important;
  border-radius: 999px !important;
  cursor: pointer !important;
  z-index: 3 !important;
  overflow: visible !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell-button:hover,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell .ag-icon-cancel:hover,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-column-item .ag-icon-cancel:hover {
  background: rgba(255, 0, 0, 0.12) !important;
  color: #b91c1c !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-empty-message,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-empty-message span,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-vertical-empty-message,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-horizontal-empty-message {
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  width: 100% !important;
  min-height: 42px !important;
  padding: 8px 10px !important;
  box-sizing: border-box !important;
  direction: rtl !important;
  text-align: center !important;
  white-space: normal !important;
  overflow-wrap: anywhere !important;
  word-break: normal !important;
  line-height: 1.8 !important;
  color: var(--ag-secondary-foreground-color, var(--text-secondary, #64748b)) !important;
  border: 1px dashed color-mix(in srgb, var(--ag-border-color, #cbd5e1) 78%, #968585 22%) !important;
  border-radius: 7px !important;
  background: color-mix(in srgb, var(--ag-background-color, #ffffff) 88%, #e0d1d1 12%) !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-empty-message[style*="display: none"],
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-vertical-empty-message[style*="display: none"],
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-horizontal-empty-message[style*="display: none"] {
  display: none !important;
}

.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-side-buttons,
html.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-side-buttons,
[data-theme="dark"] .ag-grid-table-root .ag-theme-alpine-custom .ag-side-buttons,
.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-side-button,
html.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-side-button,
[data-theme="dark"] .ag-grid-table-root .ag-theme-alpine-custom .ag-side-button,
.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-column-select-header,
html.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-column-select-header,
[data-theme="dark"] .ag-grid-table-root .ag-theme-alpine-custom .ag-column-select-header,
.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-filter-toolpanel-header,
html.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-filter-toolpanel-header,
[data-theme="dark"] .ag-grid-table-root .ag-theme-alpine-custom .ag-filter-toolpanel-header,
.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-pivot-toolpanel-header,
html.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-pivot-toolpanel-header,
[data-theme="dark"] .ag-grid-table-root .ag-theme-alpine-custom .ag-pivot-toolpanel-header,
.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-panel-title-bar,
html.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-panel-title-bar,
[data-theme="dark"] .ag-grid-table-root .ag-theme-alpine-custom .ag-panel-title-bar,
.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-list-item,
html.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-list-item,
[data-theme="dark"] .ag-grid-table-root .ag-theme-alpine-custom .ag-list-item {
  color: var(--ag-foreground-color, #f8fafc) !important;
}

.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop,
html.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop,
[data-theme="dark"] .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop,
.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-horizontal,
html.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-horizontal,
[data-theme="dark"] .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-horizontal,
.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-vertical,
html.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-vertical,
[data-theme="dark"] .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-vertical {
  background: color-mix(in srgb, var(--ag-background-color, #0f172a) 82%, #e0d1d1 18%) !important;
  border-color: color-mix(in srgb, var(--ag-border-color, #334155) 70%, #e0d1d1 30%) !important;
}

.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell,
html.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell,
[data-theme="dark"] .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell,
.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-column-item,
html.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-column-item,
[data-theme="dark"] .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-column-item {
  background: color-mix(in srgb, var(--ag-background-color, #0f172a) 34%, #e0d1d1 66%) !important;
  border-color: color-mix(in srgb, #e0d1d1 70%, #000 30%) !important;
  color: #111827 !important;
}

.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell-text,
html.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell-text,
[data-theme="dark"] .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell-text,
.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-column-item .ag-column-drop-cell-text,
html.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-column-item .ag-column-drop-cell-text,
[data-theme="dark"] .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-column-item .ag-column-drop-cell-text {
  color: #111827 !important;
}

.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-empty-message,
html.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-empty-message,
[data-theme="dark"] .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-empty-message,
.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-vertical-empty-message,
html.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-vertical-empty-message,
[data-theme="dark"] .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-vertical-empty-message,
.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-horizontal-empty-message,
html.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-horizontal-empty-message,
[data-theme="dark"] .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-horizontal-empty-message {
  color: var(--ag-secondary-foreground-color, #cbd5e1) !important;
  background: color-mix(in srgb, var(--ag-background-color, #0f172a) 86%, #e0d1d1 14%) !important;
  border-color: color-mix(in srgb, var(--ag-border-color, #334155) 70%, #e0d1d1 30%) !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell.ag-dragging,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell .ag-dragging,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-column-item.ag-dragging,
.ag-grid-table-root .ag-theme-alpine-custom .ag-drag-ghost {
  pointer-events: none !important;
  transform: none !important;
}

@media (max-width: 760px) {
  .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-cell,
  .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-column-item {
    max-width: min(100%, 170px) !important;
    height: 28px !important;
    font-size: var(--app-font-size-sm) !important;
    padding-inline: 6px !important;
  }

  .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop,
  .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-horizontal,
  .ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-vertical {
    padding: 6px !important;
    min-height: 50px !important;
  }
}


/* Final micro patch: keep column-search typing focused, widen search inputs without wrapping, compact Pivot chips. */
.ag-grid-table-root .ag-grid-table-toolbar {
  display: flex !important;
  flex-wrap: nowrap !important;
  overflow-x: auto !important;
  overflow-y: hidden !important;
  white-space: nowrap !important;
  scrollbar-width: thin;
}

.ag-grid-table-root .ag-grid-table-toolbar > * {
  flex-shrink: 0 !important;
}

.ag-grid-table-root .ag-grid-table-toolbar > div:last-child {
  display: flex !important;
  flex-wrap: nowrap !important;
  align-items: center !important;
  justify-content: flex-end !important;
  min-width: max-content !important;
}

.ag-grid-table-root .ag-grid-table-toolbar .ag-grid-table-toolbar-search-controls,
.ag-grid-table-root .ag-grid-table-toolbar .ag-grid-table-search-controls {
  display: inline-flex !important;
  flex-wrap: nowrap !important;
  width: auto !important;
  min-width: max-content !important;
  max-width: none !important;
  flex: 0 0 auto !important;
  align-items: center !important;
  justify-content: flex-end !important;
  margin: 0 !important;
  overflow: visible !important;
  white-space: nowrap !important;
}

.ag-grid-table-root .ag-grid-table-toolbar .ag-grid-table-search-controls .ag-grid-table-quick-search,
.ag-grid-table-root .ag-grid-table-toolbar .ag-grid-table-search-controls .ag-grid-table-column-search-inline {
  width: 180px !important;
  min-width: 180px !important;
  max-width: 180px !important;
  flex: 0 0 180px !important;
}

.ag-grid-table-root .ag-grid-table-toolbar .ag-grid-table-search-controls .ag-grid-table-column-search-inline {
  min-width: clamp(292px, 24vw, 380px) !important;
  max-width: 400px !important;
  flex-basis: clamp(292px, 24vw, 380px) !important;
}

@media (max-width: 1180px) {
  .ag-grid-table-root .ag-grid-table-toolbar .ag-grid-table-toolbar-search-controls,
  .ag-grid-table-root .ag-grid-table-toolbar .ag-grid-table-search-controls {
    width: auto !important;
    max-width: none !important;
    margin: 0 !important;
    flex-direction: row !important;
    align-items: center !important;
  }
}

@media (max-width: 720px) {
  .ag-grid-table-root .ag-grid-table-toolbar .ag-grid-table-toolbar-search-controls,
  .ag-grid-table-root .ag-grid-table-toolbar .ag-grid-table-search-controls {
    flex-direction: row !important;
    align-items: center !important;
  }
  .ag-grid-table-root .ag-grid-table-toolbar .ag-grid-table-search-controls .ag-grid-table-quick-search,
  .ag-grid-table-root .ag-grid-table-toolbar .ag-grid-table-search-controls .ag-grid-table-column-search-inline {
    width: 160px !important;
    min-width: 160px !important;
    max-width: 160px !important;
    flex: 0 0 160px !important;
  }
  .ag-grid-table-root .ag-grid-table-toolbar .ag-grid-table-search-controls .ag-grid-table-column-search-inline {
    width: 180px !important;
    min-width: 180px !important;
    max-width: 180px !important;
    flex: 0 0 180px !important;
  }
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-column-search-match-header .ag-header-cell-text,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-search-active-header .ag-header-cell-text {
  display: inline-block !important;
  width: auto !important;
  max-width: 100% !important;
  min-width: 0 !important;
  visibility: visible !important;
  opacity: 1 !important;
  text-indent: 0 !important;
  transform: none !important;
  pointer-events: auto !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-column-search-match-header .ag-header-cell-label,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-search-active-header .ag-header-cell-label {
  overflow: hidden !important;
  min-width: 0 !important;
}

/* Compact internal Pivot chips for many selected fields; scoped to the tool panel only. */
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-vertical,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-horizontal,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-pivot-drop-zone {
  padding: 6px !important;
  min-height: 48px !important;
  max-height: 176px !important;
  overflow-x: hidden !important;
  overflow-y: auto !important;
  scrollbar-width: thin;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-list,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-vertical-list,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-horizontal-list,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-column-list {
  gap: 4px !important;
  align-content: flex-start !important;
  justify-content: flex-start !important;
  overflow-x: hidden !important;
  overflow-y: auto !important;
  max-height: 128px !important;
  padding-inline-end: 2px !important;
  scrollbar-width: thin;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-cell,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-column-item {
  height: 24px !important;
  min-height: 24px !important;
  max-width: min(100%, 168px) !important;
  padding: 2px 6px !important;
  gap: 4px !important;
  font-size: var(--app-font-size-sm) !important;
  line-height: 1.2 !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-cell-text,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-column-item .ag-column-drop-cell-text {
  max-width: 120px !important;
  line-height: 1.35 !important;
  font-size: var(--app-font-size-sm) !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-cell-button,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-cell .ag-icon-cancel,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-column-item .ag-icon-cancel {
  flex: 0 0 16px !important;
  width: 16px !important;
  min-width: 16px !important;
  height: 16px !important;
  opacity: 1 !important;
  visibility: visible !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-empty-message,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-vertical-empty-message,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-horizontal-empty-message {
  min-height: 40px !important;
  padding: 8px 10px !important;
  font-size: var(--app-font-size-sm) !important;
  line-height: 1.65 !important;
}


/* Final last-mile patch: highlight column-search targets without touching AG Grid layout geometry. */
.ag-grid-table-root .ag-theme-alpine-custom .ag-header-cell.ag-column-search-match-header,
.ag-grid-table-root .ag-theme-alpine-custom .ag-header-group-cell.ag-column-search-match-header,
.ag-grid-table-root .ag-theme-alpine-custom .ag-header-cell.ag-column-search-active-header,
.ag-grid-table-root .ag-theme-alpine-custom .ag-header-group-cell.ag-column-search-active-header {
  background: rgba(var(--accent-rgb, 99, 102, 241), 0.10) !important;
  box-shadow: inset 0 -2px 0 rgba(var(--accent-rgb, 99, 102, 241), 0.72) !important;
  color: var(--ag-header-foreground-color, var(--foreground, #0f172a)) !important;
}
.ag-grid-table-root .ag-theme-alpine-custom .ag-header-cell.ag-column-search-active-header,
.ag-grid-table-root .ag-theme-alpine-custom .ag-header-group-cell.ag-column-search-active-header {
  background: rgba(var(--accent-rgb, 99, 102, 241), 0.18) !important;
  box-shadow: inset 0 -3px 0 rgba(var(--accent-rgb, 99, 102, 241), 0.86) !important;
}
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-search-match-header .ag-header-cell-comp-wrapper,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-search-active-header .ag-header-cell-comp-wrapper,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-search-match-header .ag-header-cell-label,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-search-active-header .ag-header-cell-label {
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
}
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-search-match-header .ag-header-cell-text,
.ag-grid-table-root .ag-theme-alpine-custom .ag-column-search-active-header .ag-header-cell-text {
  max-width: 100% !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
  visibility: visible !important;
  opacity: 1 !important;
  color: var(--ag-header-foreground-color, var(--foreground, #0f172a)) !important;
}
.ag-grid-table-root .ag-theme-alpine-custom .ag-cell.ag-column-search-match,
.ag-grid-table-root .ag-theme-alpine-custom .ag-cell.ag-column-search-active {
  background: rgba(var(--accent-rgb, 99, 102, 241), 0.08) !important;
}
.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-column-search-match-header,
html.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-column-search-match-header,
[data-theme="dark"] .ag-grid-table-root .ag-theme-alpine-custom .ag-column-search-match-header,
.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-column-search-active-header,
html.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-column-search-active-header,
[data-theme="dark"] .ag-grid-table-root .ag-theme-alpine-custom .ag-column-search-active-header {
  color: var(--ag-header-foreground-color, #f8fafc) !important;
}

/* Custom Pivot/detail grids do not need Columns/Filters side buttons. Scoped only to those two grids. */
.ag-grid-table-pivot-grid-shell .ag-side-bar,
.ag-grid-table-detail-grid-shell .ag-side-bar,
.ag-grid-table-pivot-grid-shell .ag-side-buttons,
.ag-grid-table-detail-grid-shell .ag-side-buttons {
  display: none !important;
}

/* Compact internal Pivot chips for high item counts without changing drag/drop logic. */
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-list,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-vertical-list,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-horizontal-list,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-column-list {
  gap: 3px !important;
  align-content: flex-start !important;
  justify-content: flex-start !important;
  max-height: 122px !important;
  overflow-y: auto !important;
  overflow-x: hidden !important;
  scrollbar-width: thin;
}
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-cell,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-column-item {
  height: 22px !important;
  min-height: 22px !important;
  max-width: min(100%, 150px) !important;
  padding: 2px 5px !important;
  gap: 3px !important;
  font-size: var(--app-font-size-sm) !important;
  line-height: 1.2 !important;
}
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-cell-text,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-column-item .ag-column-drop-cell-text {
  min-width: 0 !important;
  max-width: clamp(68px, 10vw, 108px) !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
  font-size: var(--app-font-size-sm) !important;
  line-height: 1.25 !important;
}
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-cell-button,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-cell .ag-icon-cancel,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-column-item .ag-icon-cancel {
  flex: 0 0 15px !important;
  width: 15px !important;
  min-width: 15px !important;
  height: 15px !important;
  opacity: 1 !important;
  visibility: visible !important;
}



/* Grouped rows use one React renderer and one stateful toggle. */
.ag-grid-table-root .ag-theme-alpine-custom .ag-grid-table-auto-group-header,
.ag-grid-table-root .ag-theme-alpine-custom .ag-header-cell.ag-grid-table-auto-group-header {
  text-align: right !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-grid-table-auto-group-cell,
.ag-grid-table-root .ag-theme-alpine-custom .ag-cell.ag-grid-table-auto-group-cell {
  min-width: 0 !important;
  overflow: hidden !important;
  padding-inline: 8px !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-grid-table-auto-group-cell .ag-cell-wrapper,
.ag-grid-table-root .ag-theme-alpine-custom .ag-grid-table-auto-group-cell .ag-cell-value {
  width: 100% !important;
  min-width: 0 !important;
  height: 100% !important;
  padding: 0 !important;
}

.ag-grid-table-group-row-content {
  --ag-grid-table-group-level: 0;
  display: flex;
  align-items: center;
  gap: 7px;
  width: 100%;
  min-width: 0;
  height: 100%;
  padding-inline-start: calc(var(--ag-grid-table-group-level) * 18px);
}

.ag-grid-table-group-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 26px;
  width: 26px;
  height: 26px;
  padding: 0;
  border: 1px solid color-mix(in srgb, var(--ag-grid-table-theme-border, #e2e8f0) 72%, var(--ag-grid-table-theme-accent, #6366f1) 28%);
  border-radius: 7px;
  color: var(--ag-grid-table-theme-accent, var(--accent, #6366f1));
  background: color-mix(in srgb, var(--ag-grid-table-theme-surface, #ffffff) 88%, var(--ag-grid-table-theme-accent-soft, rgba(99, 102, 241, 0.10)) 12%);
  cursor: pointer;
  transition: border-color 120ms ease, background-color 120ms ease, color 120ms ease, box-shadow 120ms ease;
}

.ag-grid-table-group-toggle svg {
  display: block;
  width: 15px;
  height: 15px;
  stroke-width: 2.35;
  pointer-events: none;
}

.ag-grid-table-group-toggle:hover {
  border-color: var(--ag-grid-table-theme-accent, var(--accent, #6366f1));
  background: var(--ag-grid-table-theme-accent-soft, rgba(99, 102, 241, 0.12));
}

.ag-grid-table-group-toggle:focus-visible {
  outline: none;
  border-color: var(--ag-grid-table-theme-accent, var(--accent, #6366f1));
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--ag-grid-table-theme-accent, #6366f1) 22%, transparent);
}

.ag-grid-table-group-toggle.is-expanded {
  color: var(--ag-grid-table-theme-accent-foreground, #ffffff);
  border-color: var(--ag-grid-table-theme-accent, var(--accent, #6366f1));
  background: var(--ag-grid-table-theme-accent, var(--accent, #6366f1));
}

.ag-grid-table-group-label {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  line-height: 1.45;
  font-weight: 700;
  color: var(--ag-grid-table-theme-text);
}

.ag-grid-table-group-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  min-width: 24px;
  height: 20px;
  padding-inline: 6px;
  border-radius: 999px;
  font-size: var(--app-font-size-xs);
  font-weight: 600;
  line-height: 1;
  color: var(--ag-grid-table-theme-muted-text, #64748b);
  background: color-mix(in srgb, var(--ag-grid-table-theme-muted-surface, #f1f5f9) 84%, transparent);
}

/* Internal pivot drop-zone focus/expand for high item counts; CSS-only and scoped to the main grid. */
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-vertical,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-horizontal {
  cursor: default;
}
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop:focus-within,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop:hover,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-vertical:focus-within,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-vertical:hover,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-horizontal:focus-within,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-horizontal:hover {
  border-color: rgba(var(--accent-rgb, 99, 102, 241), 0.46) !important;
  box-shadow: inset 0 0 0 1px rgba(var(--accent-rgb, 99, 102, 241), 0.22) !important;
}
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop:focus-within .ag-column-drop-list,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop:hover .ag-column-drop-list,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-vertical:focus-within .ag-column-drop-list,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-vertical:hover .ag-column-drop-list,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-horizontal:focus-within .ag-column-drop-list,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-horizontal:hover .ag-column-drop-list {
  max-height: 188px !important;
  overflow-y: auto !important;
  scrollbar-width: thin !important;
}
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-list::after {
  content: "برای مشاهده آیتم‌های بیشتر، پنل را بزرگ‌تر کنید";
  display: block;
  flex: 1 0 100%;
  margin-top: 3px;
  font-size: var(--app-font-size-sm);
  line-height: 1.4;
  color: var(--muted-foreground, #64748b);
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.12s ease;
}
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop:hover .ag-column-drop-list::after,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop:focus-within .ag-column-drop-list::after {
  opacity: 0.74;
}


/* Final limited patch: hr_react-like section borders and safe vertical resizing for the built-in Pivot tool panel only. */
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-vertical,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-horizontal {
  position: relative !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 5px !important;
  min-height: 72px !important;
  max-height: 260px !important;
  height: auto;
  resize: vertical;
  overflow: auto !important;
  scrollbar-width: thin;
  margin: 7px 8px !important;
  padding: 7px 8px 13px !important;
  border: 1px solid color-mix(in srgb, var(--ag-border-color, #d1d5db) 82%, var(--ag-grid-table-theme-accent, var(--accent, #2563eb)) 18%) !important;
  border-radius: 10px !important;
  background: color-mix(in srgb, var(--ag-background-color, #ffffff) 86%, var(--ag-header-background-color, #f8fafc) 14%) !important;
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.08) !important;
  contain: layout style !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop::after,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-vertical::after,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-horizontal::after {
  content: "";
  position: absolute;
  inset-inline: 14px;
  bottom: 5px;
  height: 2px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--ag-border-color, #cbd5e1) 58%, var(--ag-grid-table-theme-accent, var(--accent, #2563eb)) 42%);
  opacity: .72;
  pointer-events: none;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop:hover,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop:focus-within,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-vertical:hover,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-vertical:focus-within,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-horizontal:hover,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-horizontal:focus-within {
  max-height: 320px !important;
  border-color: color-mix(in srgb, var(--ag-grid-table-theme-accent, var(--accent, #2563eb)) 56%, var(--ag-border-color, #d1d5db) 44%) !important;
  box-shadow: inset 0 0 0 1px rgba(var(--accent-rgb, 99, 102, 241), .16) !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-title,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-title-bar {
  flex: 0 0 auto !important;
  width: 100% !important;
  min-height: 22px !important;
  padding: 0 0 5px !important;
  margin: 0 0 3px !important;
  border-bottom: 1px solid color-mix(in srgb, var(--ag-border-color, #d1d5db) 78%, transparent) !important;
  color: var(--ag-foreground-color, var(--foreground, #0f172a)) !important;
  font-weight: 800 !important;
  text-align: right !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-list,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-vertical-list,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-horizontal-list,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-column-list {
  flex: 1 1 auto !important;
  min-height: 28px !important;
  max-height: none !important;
  overflow-y: auto !important;
  overflow-x: hidden !important;
  scrollbar-width: thin !important;
  padding-block: 3px 8px !important;
  align-content: flex-start !important;
  justify-content: flex-start !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-cell,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-column-item {
  height: 23px !important;
  min-height: 23px !important;
  max-width: min(100%, 160px) !important;
  padding: 2px 5px !important;
  gap: 4px !important;
}

.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop,
html.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop,
[data-theme="dark"] .ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop,
.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-vertical,
html.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-vertical,
[data-theme="dark"] .ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-vertical,
.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-horizontal,
html.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-horizontal,
[data-theme="dark"] .ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-horizontal {
  background: color-mix(in srgb, var(--ag-background-color, #0f172a) 82%, var(--ag-header-background-color, #111827) 18%) !important;
  border-color: color-mix(in srgb, var(--ag-border-color, #334155) 72%, var(--ag-grid-table-theme-accent, #60a5fa) 28%) !important;
}


/* Final Pivot internal section splitters: real drag handles between built-in Pivot drop zones. */
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop::after,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-vertical::after,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-horizontal::after {
  content: none !important;
  display: none !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-grid-table-pivot-section-resizable,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop.ag-grid-table-pivot-section-resizable,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-vertical.ag-grid-table-pivot-section-resizable,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-horizontal.ag-grid-table-pivot-section-resizable {
  resize: none !important;
  overflow: auto !important;
  min-height: 72px !important;
  max-height: 240px !important;
  scroll-behavior: auto !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-grid-table-pivot-section-resizable.ag-grid-table-pivot-section-user-sized {
  max-height: none !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-grid-table-pivot-section-splitter {
  position: relative !important;
  flex: 0 0 12px !important;
  height: 12px !important;
  min-height: 12px !important;
  margin: 0 10px !important;
  cursor: row-resize !important;
  touch-action: none !important;
  user-select: none !important;
  z-index: 5 !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-grid-table-pivot-section-splitter::before {
  content: "" !important;
  position: absolute !important;
  inset-inline: 0 !important;
  top: 5px !important;
  height: 2px !important;
  border-radius: 999px !important;
  background: color-mix(in srgb, var(--ag-border-color, #cbd5e1) 62%, var(--ag-grid-table-theme-accent, var(--accent, #2563eb)) 38%) !important;
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--ag-background-color, #fff) 80%, transparent) !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-grid-table-pivot-section-splitter:hover::before,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-grid-table-pivot-section-splitter.is-dragging::before {
  height: 3px !important;
  top: 4px !important;
  background: var(--ag-grid-table-theme-accent, var(--accent, #2563eb)) !important;
}

.ag-grid-table-root.ag-grid-table-pivot-section-resizing,
.ag-grid-table-root.ag-grid-table-pivot-section-resizing * {
  cursor: row-resize !important;
  user-select: none !important;
}

.ag-grid-table-root.ag-grid-table-pivot-section-resizing .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-cell,
.ag-grid-table-root.ag-grid-table-pivot-section-resizing .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-tool-panel-column {
  pointer-events: none !important;
}


/* Final strict HR-style built-in Pivot panel polish: scoped to internal AG Grid tool panels only. */
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-vertical,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-horizontal {
  overflow-x: hidden !important;
  overflow-y: auto !important;
  min-width: 0 !important;
  max-width: 100% !important;
  border: 1px solid var(--ag-border-color, #d1d5db) !important;
  border-radius: 8px !important;
  background: color-mix(in srgb, var(--ag-background-color, #ffffff) 90%, var(--ag-header-background-color, #f8fafc) 10%) !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-list,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-vertical-list,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-horizontal-list,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-column-list {
  display: flex !important;
  flex-wrap: wrap !important;
  direction: rtl !important;
  justify-content: flex-start !important;
  align-content: flex-start !important;
  align-items: flex-start !important;
  gap: 4px !important;
  max-width: 100% !important;
  min-width: 0 !important;
  overflow-x: hidden !important;
  overflow-y: auto !important;
  scrollbar-width: thin !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-cell,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-column-item {
  display: inline-flex !important;
  flex: 0 1 auto !important;
  align-items: center !important;
  max-width: min(100%, 168px) !important;
  min-width: 0 !important;
  overflow: hidden !important;
  background-color: #e0d1d1 !important;
  border: 1px solid rgb(0, 0, 0) !important;
  border-radius: 5px !important;
  color: #000 !important;
  padding: 2px 5px !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-cell-text,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-column-item .ag-column-drop-cell-text {
  display: inline-block !important;
  min-width: 0 !important;
  max-width: 128px !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
  color: #000 !important;
  font-weight: 700 !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-cell-button,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-cell .ag-icon-cancel,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-column-item .ag-icon-cancel {
  flex: 0 0 16px !important;
  width: 16px !important;
  min-width: 16px !important;
  color: rgb(255, 0, 0) !important;
  opacity: 1 !important;
  visibility: visible !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-cell:hover,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-column-item:hover {
  background-color: #968585 !important;
  border-color: #ffeb3b !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-title,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-title-bar,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-select-header,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-filter-toolpanel-header,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-pivot-toolpanel-header,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-panel-title-bar,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-list-item {
  color: var(--ag-foreground-color, #000) !important;
  text-align: right !important;
}

.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-select-header,
html.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-select-header,
[data-theme="dark"] .ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-select-header,
.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-filter-toolpanel-header,
html.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-filter-toolpanel-header,
[data-theme="dark"] .ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-filter-toolpanel-header,
.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-pivot-toolpanel-header,
html.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-pivot-toolpanel-header,
[data-theme="dark"] .ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-pivot-toolpanel-header,
.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-panel-title-bar,
html.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-panel-title-bar,
[data-theme="dark"] .ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-panel-title-bar,
.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-list-item,
html.dark .ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-list-item,
[data-theme="dark"] .ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-list-item {
  color: #fff !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-grid-table-pivot-section-resizable,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop.ag-grid-table-pivot-section-resizable,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-vertical.ag-grid-table-pivot-section-resizable,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-horizontal.ag-grid-table-pivot-section-resizable {
  overflow-x: hidden !important;
  overflow-y: auto !important;
  min-height: 74px !important;
  max-height: 260px !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-grid-table-pivot-section-resizable.ag-grid-table-pivot-section-user-sized {
  overflow-x: hidden !important;
  overflow-y: auto !important;
  max-height: none !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-grid-table-pivot-section-splitter {
  flex: 0 0 14px !important;
  height: 14px !important;
  min-height: 14px !important;
  margin: 0 10px !important;
  cursor: row-resize !important;
  touch-action: none !important;
  user-select: none !important;
  z-index: 20 !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-grid-table-pivot-section-splitter::before {
  top: 6px !important;
  height: 2px !important;
  background: color-mix(in srgb, var(--ag-border-color, #cbd5e1) 54%, var(--ag-grid-table-theme-accent, var(--accent, #2563eb)) 46%) !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-grid-table-pivot-section-splitter:hover::before,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-grid-table-pivot-section-splitter.is-dragging::before {
  top: 5px !important;
  height: 4px !important;
  background: var(--ag-grid-table-theme-accent, var(--accent, #2563eb)) !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop::-webkit-scrollbar,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-list::-webkit-scrollbar {
  height: 0 !important;
  width: 7px !important;
}



/* =========================================================
   MASTER–DETAIL — stable inset hierarchy table
   ========================================================= */
.ag-grid-table-root .ag-grid-table-detail-expander-header,
.ag-grid-table-root .ag-grid-table-detail-expander-cell {
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  padding: 0 !important;
  border-inline-end: 1px solid color-mix(in srgb, var(--ag-grid-table-theme-border, #e2e8f0) 68%, transparent) !important;
  background: color-mix(in srgb, var(--ag-grid-table-theme-muted-surface, var(--hover-bg, #f8fafc)) 52%, var(--ag-grid-table-theme-surface, var(--card-bg, #ffffff)) 48%) !important;
}

.ag-grid-table-root .ag-grid-table-detail-expander-header .ag-header-cell-comp-wrapper,
.ag-grid-table-root .ag-grid-table-detail-expander-header .ag-header-cell-label,
.ag-grid-table-root .ag-grid-table-detail-expander-cell .ag-cell-wrapper,
.ag-grid-table-root .ag-grid-table-detail-expander-cell .ag-cell-value {
  display: flex !important;
  width: 100% !important;
  height: 100% !important;
  align-items: center !important;
  justify-content: center !important;
  padding: 0 !important;
}

.ag-grid-table-detail-expander-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  padding: 0;
  border: 1px solid color-mix(in srgb, var(--ag-grid-table-theme-border, #e2e8f0) 62%, var(--ag-grid-table-theme-accent, var(--accent, #6366f1)) 38%);
  border-radius: 9px;
  color: var(--ag-grid-table-theme-accent, var(--accent, #6366f1));
  background: color-mix(in srgb, var(--ag-grid-table-theme-surface, var(--card-bg, #ffffff)) 86%, var(--ag-grid-table-theme-accent-soft, rgba(99, 102, 241, 0.10)) 14%);
  box-shadow: 0 3px 10px -8px rgba(15, 23, 42, 0.55);
  cursor: pointer;
  transition: border-color 140ms ease, background-color 140ms ease, color 140ms ease, box-shadow 140ms ease, transform 140ms ease;
}

.ag-grid-table-detail-expander-button svg {
  display: block;
  width: 17px;
  height: 17px;
  stroke-width: 2.4;
  pointer-events: none;
}

.ag-grid-table-detail-expander-button:hover {
  border-color: var(--ag-grid-table-theme-accent, var(--accent, #6366f1));
  background: var(--ag-grid-table-theme-accent-soft, rgba(99, 102, 241, 0.12));
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--ag-grid-table-theme-accent-soft, rgba(99, 102, 241, 0.12)) 78%, transparent);
  transform: translateY(-1px);
}

.ag-grid-table-detail-expander-button:active {
  transform: translateY(0) scale(0.96);
}

.ag-grid-table-detail-expander-button:focus-visible {
  outline: none;
  border-color: var(--ag-grid-table-theme-accent, var(--accent, #6366f1));
  box-shadow: 0 0 0 3px var(--ag-grid-table-theme-accent-soft, rgba(99, 102, 241, 0.14));
}

.ag-grid-table-detail-expander-button.is-expanded {
  color: var(--ag-grid-table-theme-accent-foreground, #ffffff);
  border-color: var(--ag-grid-table-theme-accent, var(--accent, #6366f1));
  background: var(--ag-grid-table-theme-accent, var(--accent, #6366f1));
  box-shadow: 0 8px 18px -12px var(--ag-grid-table-theme-accent, var(--accent, #6366f1));
}

.ag-grid-table-root .ag-row:has(.ag-grid-table-detail-expander-button.is-expanded) {
  background: color-mix(in srgb, var(--ag-grid-table-theme-accent-soft, rgba(99, 102, 241, 0.10)) 42%, var(--ag-grid-table-theme-surface, var(--card-bg, #ffffff)) 58%) !important;
  box-shadow: inset 3px 0 0 var(--ag-grid-table-theme-accent, var(--accent, #6366f1));
}

[dir="rtl"] .ag-grid-table-root .ag-row:has(.ag-grid-table-detail-expander-button.is-expanded) {
  box-shadow: inset -3px 0 0 var(--ag-grid-table-theme-accent, var(--accent, #6366f1));
}

/* Never allow the generic group renderer's hidden icon container to reappear. */
.ag-grid-table-root .ag-group-expanded.ag-hidden,
.ag-grid-table-root .ag-group-contracted.ag-hidden {
  display: none !important;
}

.ag-grid-table-root .ag-row.ag-details-row-auto-height,
.ag-grid-table-root .ag-row.ag-details-row-fixed-height {
  overflow: visible !important;
  border-block: 1px solid color-mix(in srgb, var(--ag-grid-table-theme-border, var(--card-border, #e2e8f0)) 70%, var(--ag-grid-table-theme-accent, var(--accent, #6366f1)) 30%) !important;
  background:
    linear-gradient(90deg, transparent, color-mix(in srgb, var(--ag-grid-table-theme-accent-soft, rgba(99, 102, 241, 0.10)) 54%, transparent), transparent),
    color-mix(in srgb, var(--ag-grid-table-theme-muted-surface, var(--hover-bg, #f8fafc)) 78%, var(--ag-grid-table-theme-surface, var(--card-bg, #ffffff)) 22%) !important;
}

.ag-grid-table-root .ag-details-row {
  box-sizing: border-box;
  display: flex !important;
  flex-direction: column;
  gap: 9px;
  width: 100%;
  min-width: 0;
  padding-block: 16px 20px !important;
  padding-inline: clamp(28px, 5vw, 72px) !important;
  background: transparent !important;
  animation: ag-grid-table-detail-enter 170ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
}

@keyframes ag-grid-table-detail-enter {
  from { opacity: 0; transform: translateY(-4px); }
  to { opacity: 1; transform: translateY(0); }
}

.ag-grid-table-root .ag-details-row::before {
  content: "جزئیات مرتبط";
  display: inline-flex;
  align-items: center;
  align-self: flex-start;
  min-height: 28px;
  padding: 4px 11px;
  border: 1px solid color-mix(in srgb, var(--ag-grid-table-theme-accent, var(--accent, #6366f1)) 28%, var(--ag-grid-table-theme-border, #e2e8f0));
  border-radius: 999px;
  color: var(--ag-grid-table-theme-accent, var(--accent, #6366f1));
  background: color-mix(in srgb, var(--ag-grid-table-theme-surface, var(--card-bg, #ffffff)) 86%, var(--ag-grid-table-theme-accent-soft, rgba(99, 102, 241, 0.10)) 14%);
  font-size: var(--app-font-size-xs);
  font-weight: 850;
  line-height: 1.4;
  box-shadow: 0 7px 18px -16px rgba(15, 23, 42, 0.55);
}

.ag-grid-table-root-en .ag-details-row::before {
  content: "Related details";
}

.ag-grid-table-root .ag-details-grid {
  position: relative;
  box-sizing: border-box;
  width: 100% !important;
  min-width: 0;
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--ag-grid-table-theme-border, var(--card-border, #e2e8f0)) 66%, var(--ag-grid-table-theme-accent, var(--accent, #6366f1)) 34%);
  border-radius: 16px;
  background: var(--ag-grid-table-theme-surface, var(--card-bg, #ffffff));
  box-shadow:
    0 1px 2px rgba(15, 23, 42, 0.04),
    0 18px 42px -32px rgba(15, 23, 42, 0.42);
}

.ag-grid-table-root .ag-details-grid::before {
  content: "";
  position: absolute;
  z-index: 4;
  inset-block: 0;
  inset-inline-start: 0;
  width: 4px;
  pointer-events: none;
  background: linear-gradient(180deg, var(--ag-grid-table-theme-accent, var(--accent, #6366f1)), color-mix(in srgb, var(--ag-grid-table-theme-accent, var(--accent, #6366f1)) 26%, transparent));
}

.ag-grid-table-root .ag-details-grid .ag-root-wrapper {
  overflow: hidden;
  border: 0 !important;
  border-radius: 15px !important;
  background: var(--ag-grid-table-theme-surface, var(--card-bg, #ffffff)) !important;
  box-shadow: none !important;
}

.ag-grid-table-root .ag-details-grid .ag-header {
  min-height: 40px !important;
  border-bottom: 1px solid color-mix(in srgb, var(--ag-grid-table-theme-border, #e2e8f0) 62%, var(--ag-grid-table-theme-accent, var(--accent, #6366f1)) 38%) !important;
  background:
    linear-gradient(135deg, color-mix(in srgb, var(--ag-grid-table-theme-accent-soft, rgba(99, 102, 241, 0.10)) 74%, transparent), transparent 68%),
    color-mix(in srgb, var(--ag-grid-table-theme-muted-surface, var(--hover-bg, #f8fafc)) 54%, var(--ag-grid-table-theme-surface, var(--card-bg, #ffffff)) 46%) !important;
}

.ag-grid-table-root .ag-details-grid .ag-header-cell {
  padding-inline: 11px !important;
  border-inline-end-color: color-mix(in srgb, var(--ag-grid-table-theme-border, #e2e8f0) 58%, transparent) !important;
}

.ag-grid-table-root .ag-details-grid .ag-header-cell-text {
  color: var(--ag-grid-table-theme-text, var(--foreground, #0f172a)) !important;
  font-size: var(--app-font-size-sm) !important;
  font-weight: 850 !important;
}

.ag-grid-table-root .ag-details-grid .ag-row {
  border-bottom-color: color-mix(in srgb, var(--ag-grid-table-theme-border, #e2e8f0) 54%, transparent) !important;
  background: var(--ag-grid-table-theme-surface, var(--card-bg, #ffffff)) !important;
  transition: background-color 120ms ease, box-shadow 120ms ease;
}

.ag-grid-table-root .ag-details-grid .ag-row-odd {
  background: color-mix(in srgb, var(--ag-grid-table-theme-muted-surface, var(--hover-bg, #f8fafc)) 38%, var(--ag-grid-table-theme-surface, var(--card-bg, #ffffff)) 62%) !important;
}

.ag-grid-table-root .ag-details-grid .ag-row-hover {
  background: color-mix(in srgb, var(--ag-grid-table-theme-accent-soft, rgba(99, 102, 241, 0.10)) 58%, var(--ag-grid-table-theme-surface, var(--card-bg, #ffffff)) 42%) !important;
  box-shadow: inset 3px 0 0 var(--ag-grid-table-theme-accent, var(--accent, #6366f1));
}

[dir="rtl"] .ag-grid-table-root .ag-details-grid .ag-row-hover {
  box-shadow: inset -3px 0 0 var(--ag-grid-table-theme-accent, var(--accent, #6366f1));
}

.ag-grid-table-root .ag-details-grid .ag-cell {
  display: flex;
  align-items: center;
  padding-inline: 11px !important;
  border-inline-end-color: color-mix(in srgb, var(--ag-grid-table-theme-border, #e2e8f0) 50%, transparent) !important;
  color: var(--ag-grid-table-theme-text, var(--foreground, #0f172a)) !important;
  font-size: var(--app-font-size-sm) !important;
  font-weight: 560;
}

.ag-grid-table-root .ag-details-grid .ag-overlay {
  background: color-mix(in srgb, var(--ag-grid-table-theme-surface, var(--card-bg, #ffffff)) 94%, transparent);
}

.ag-grid-table-detail-empty-message {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 70px;
  padding: 16px 24px;
  color: var(--ag-grid-table-theme-muted-text, var(--text-secondary, #64748b));
  font-size: var(--app-font-size-sm);
  font-weight: 700;
  text-align: center;
}

.dark .ag-grid-table-root .ag-details-grid,
html.dark .ag-grid-table-root .ag-details-grid,
body.dark .ag-grid-table-root .ag-details-grid,
[data-theme="dark"] .ag-grid-table-root .ag-details-grid {
  box-shadow:
    0 1px 0 rgba(255, 255, 255, 0.03),
    0 20px 48px -34px rgba(0, 0, 0, 0.88);
}

@media (max-width: 760px) {
  .ag-grid-table-root .ag-details-row {
    gap: 7px;
    padding-block: 10px 14px !important;
    padding-inline: 10px !important;
  }

  .ag-grid-table-root .ag-details-row::before {
    min-height: 25px;
    padding: 3px 9px;
    font-size: var(--app-font-size-sm);
  }

  .ag-grid-table-root .ag-details-grid {
    border-radius: 13px;
  }

  .ag-grid-table-root .ag-details-grid .ag-root-wrapper {
    border-radius: 12px !important;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ag-grid-table-root .ag-details-row,
  .ag-grid-table-detail-expander-button {
    animation: none !important;
    transition: none !important;
  }
}


/*
 * Main row-group drop zone: AG Grid renders an icon-only horizontal title bar
 * before the functional drop list. Keep the drop list and grouping behavior,
 * but remove that redundant title-bar row so the grid recovers its height.
 * The semantic rowgroup class keeps Pivot and sidebar drop-zone titles intact.
 */
.ag-grid-table-root .ag-theme-alpine-custom
  .ag-column-drop-horizontal-rowgroup
  > .ag-column-drop-horizontal-title-bar,
.ag-grid-table-root .ag-theme-alpine-custom
  .ag-column-drop-horizontal-rowgroup
  > .ag-column-drop-title-bar {
  display: none !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-column-drop-horizontal-rowgroup {
  align-items: center !important;
  align-content: center !important;
}


/* Production responsive toolbar override: keep the existing control order, wrap instead of scrolling. */
.ag-grid-table-root,
.ag-grid-table-root .ag-grid-table-container,
.ag-grid-table-root .ag-grid-table-wrapper {
  min-width: 0 !important;
  max-width: 100% !important;
}

.ag-grid-table-root .ag-grid-table-toolbar {
  width: 100% !important;
  max-width: 100% !important;
  min-width: 0 !important;
  display: flex !important;
  flex-wrap: wrap !important;
  align-items: center !important;
  align-content: flex-start !important;
  overflow-x: hidden !important;
  overflow-y: visible !important;
  white-space: normal !important;
  scrollbar-width: none !important;
}

.ag-grid-table-root .ag-grid-table-toolbar::-webkit-scrollbar {
  display: none !important;
}

.ag-grid-table-root .ag-grid-table-toolbar > *,
.ag-grid-table-root .ag-grid-table-toolbar > div:last-child,
.ag-grid-table-root .ag-grid-table-toolbar .ag-grid-table-toolbar-search-controls,
.ag-grid-table-root .ag-grid-table-toolbar .ag-grid-table-search-controls,
.ag-grid-table-root .ag-grid-table-font-controls,
.ag-grid-table-root .ag-grid-table-saved-views {
  min-width: 0 !important;
  max-width: 100% !important;
  flex-shrink: 1 !important;
  flex-wrap: wrap !important;
  white-space: normal !important;
}

.ag-grid-table-root .ag-grid-table-toolbar > div:last-child {
  flex: 1 1 520px !important;
  justify-content: flex-end !important;
}

.ag-grid-table-root .ag-grid-table-toolbar .ag-grid-table-toolbar-search-controls,
.ag-grid-table-root .ag-grid-table-toolbar .ag-grid-table-search-controls {
  display: flex !important;
  flex: 1 1 420px !important;
  width: auto !important;
  overflow: visible !important;
  align-items: center !important;
  justify-content: flex-start !important;
}

.ag-grid-table-root .ag-grid-table-toolbar .ag-grid-table-quick-search,
.ag-grid-table-root .ag-grid-table-toolbar .ag-grid-table-column-search-inline,
.ag-grid-table-root .ag-grid-table-toolbar-search-controls .ag-grid-table-quick-search,
.ag-grid-table-root .ag-grid-table-toolbar-search-controls .ag-grid-table-column-search-inline {
  width: auto !important;
  min-width: min(100%, 150px) !important;
  max-width: 100% !important;
  flex: 1 1 180px !important;
}

.ag-grid-table-root .ag-grid-table-toolbar .ag-grid-table-column-search-inline,
.ag-grid-table-root .ag-grid-table-toolbar-search-controls .ag-grid-table-column-search-inline {
  flex-basis: 260px !important;
}

.ag-grid-table-root .ag-grid-table-toolbar button,
.ag-grid-table-root .ag-grid-table-toolbar input,
.ag-grid-table-root .ag-grid-table-toolbar select {
  max-width: 100% !important;
}

.ag-grid-table-root .ag-grid-table-saved-views input,
.ag-grid-table-root .ag-grid-table-saved-views select {
  width: auto !important;
  min-width: min(100%, 130px) !important;
  max-width: 100% !important;
  flex: 1 1 140px !important;
}

@media (max-width: 760px) {
  .ag-grid-table-root .ag-grid-table-toolbar,
  .ag-grid-table-root .ag-grid-table-toolbar > div:last-child,
  .ag-grid-table-root .ag-grid-table-toolbar .ag-grid-table-toolbar-search-controls,
  .ag-grid-table-root .ag-grid-table-toolbar .ag-grid-table-search-controls {
    gap: 6px !important;
  }

  .ag-grid-table-root .ag-grid-table-toolbar > div:last-child,
  .ag-grid-table-root .ag-grid-table-toolbar .ag-grid-table-toolbar-search-controls,
  .ag-grid-table-root .ag-grid-table-toolbar .ag-grid-table-search-controls {
    flex-basis: 100% !important;
    width: 100% !important;
  }
}

`;
