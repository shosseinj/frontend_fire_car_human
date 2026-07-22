'use strict';

var chunkXQTJHNP5_cjs = require('./chunk-XQTJHNP5.cjs');
var React2 = require('react');
var agGridReact = require('ag-grid-react');
var lucideReact = require('lucide-react');
require('ag-grid-community/styles/ag-grid.css');
require('ag-grid-community/styles/ag-theme-alpine.css');
var jsxRuntime = require('react/jsx-runtime');
var agGridCommunity = require('ag-grid-community');
var agGridEnterprise = require('ag-grid-enterprise');
var agChartsEnterprise = require('ag-charts-enterprise');

function _interopDefault (e) { return e && e.__esModule ? e : { default: e }; }

var React2__default = /*#__PURE__*/_interopDefault(React2);

// gridActions.ts
function nowIso() {
  return (/* @__PURE__ */ new Date()).toISOString();
}
function createActionResult(action, ok, message) {
  return { action, ok, message, timestamp: nowIso() };
}
function createAGGridTableActionBus(options = {}) {
  const maxHistory = Math.max(0, options.maxHistory ?? 50);
  const handlers = /* @__PURE__ */ new Set();
  const listeners = /* @__PURE__ */ new Set();
  const history = [];
  const publishResult = (result) => {
    if (maxHistory > 0) {
      history.unshift(result);
      history.splice(maxHistory);
    }
    listeners.forEach((listener) => listener(result));
    return result;
  };
  return {
    async dispatch(action) {
      if (handlers.size === 0) {
        return publishResult(createActionResult(action, false, "No AGGridTable instance is subscribed to the action bus."));
      }
      let finalResult = null;
      for (const handler of Array.from(handlers)) {
        try {
          const result = await handler(action);
          if (result && typeof result === "object" && "ok" in result) {
            finalResult = result;
          } else {
            finalResult = createActionResult(action, true);
          }
        } catch (error) {
          finalResult = createActionResult(
            action,
            false,
            error instanceof Error ? error.message : "Action failed."
          );
        }
      }
      return publishResult(finalResult ?? createActionResult(action, true));
    },
    subscribe(handler) {
      handlers.add(handler);
      return () => {
        handlers.delete(handler);
      };
    },
    onResult(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getHistory() {
      return [...history];
    },
    clearHistory() {
      history.splice(0);
    }
  };
}

// styles.ts
var GRID_STYLES = (rowHeight, headerHeight) => `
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
  \u{1F3A8} AG-GRID CUSTOM THEME \u2014 \u0647\u0645\u0627\u0647\u0646\u06AF \u0628\u0627 Design System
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
  \u{1F524} \u0627\u0639\u0645\u0627\u0644 \u0641\u0648\u0646\u062A \u0648\u0632\u06CC\u0631\u0645\u062A\u0646 \u0628\u0647 \u0635\u0648\u0631\u062A \u0642\u0637\u0639\u06CC + \u062D\u0641\u0638 \u0641\u0648\u0646\u062A \u0622\u06CC\u06A9\u0648\u0646\u200C\u0647\u0627
  ========================================================= */
.ag-theme-alpine-custom,
.ag-theme-alpine-custom *:not(.ag-icon):not(.ag-icon-wrapper) {
  font-family: var(--ag-font-family) !important;
}

/* \u0627\u0639\u0645\u0627\u0644 \u0641\u0648\u0646\u062A \u0631\u0648\u06CC \u06A9\u0631\u0648\u0645 \u0627\u0635\u0644\u06CC\u060C Pivot \u0633\u0641\u0627\u0631\u0634\u06CC \u0648 Chart wrapper \u0628\u062F\u0648\u0646 \u062E\u0631\u0627\u0628\u200C\u06A9\u0631\u062F\u0646 \u0622\u06CC\u06A9\u0648\u0646\u200C\u0647\u0627 */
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

/* \u0628\u0627\u0632\u06AF\u0631\u062F\u0627\u0646\u062F\u0646 \u0641\u0648\u0646\u062A \u0648 \u0633\u0627\u06CC\u0632 \u0627\u0635\u0644\u06CC \u0622\u06CC\u06A9\u0648\u0646\u200C\u0647\u0627\u06CC AG Grid */
.ag-theme-alpine-custom .ag-icon,
.ag-theme-alpine-custom .ag-icon::before,
.ag-theme-alpine-custom .ag-icon::after {
  font-family: var(--ag-icon-font-family, "agFont") !important;
  font-size: var(--ag-icon-size, 16px) !important;
  line-height: 1 !important;
}

/* \u0627\u0639\u0645\u0627\u0644 \u0642\u0637\u0639\u06CC \u0641\u0648\u0646\u062A \u0648 \u0633\u0627\u06CC\u0632 \u0628\u0647 \u0628\u062F\u0646\u0647 \u062C\u062F\u0648\u0644 \u0648 \u0633\u0644\u0648\u0644\u200C\u0647\u0627 */
.ag-theme-alpine-custom .ag-cell,
.ag-theme-alpine-custom .ag-cell-value,
.ag-theme-alpine-custom .ag-row,
.ag-theme-alpine-custom .ag-body-viewport,
.ag-theme-alpine-custom .ag-center-cols-viewport {
  font-family: var(--ag-font-family) !important;
  font-size: var(--ag-font-size) !important;
}

/* =========================================================
  \u{1F319} / \u2600\uFE0F HOST THEME MODE BRIDGE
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
  \u{1F5B1}\uFE0F \u062E\u0648\u0627\u0646\u0627\u06CC\u06CC \u0648 \u062A\u0639\u0627\u0645\u0644\u0627\u062A \u062C\u062F\u0648\u0644: hover / click / focus / selected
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
  \u{1F9ED} Pivot \u0633\u0641\u0627\u0631\u0634\u06CC \u0628\u0627\u0632\u0637\u0631\u0627\u062D\u06CC\u200C\u0634\u062F\u0647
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
  font-size: 14.5px;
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
  font-size: 12px;
  font-weight: 800;
}

.ag-grid-table-pivot-step-help {
  min-height: 38px;
  margin-bottom: 12px;
  font-size: 12.5px;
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
  \u2705 Senior enterprise refinements: dynamic text, grouping and icons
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
  font-size: 20px !important;
  width: 20px !important;
  height: 20px !important;
}

.ag-theme-alpine-custom .ag-icon-menu-alt:empty::before {
  content: '\u2630' !important;
  font-family: Arial, sans-serif !important;
  font-size: 16px !important;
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
  --pivot-control-font-size: 16px;
  --pivot-chip-font-size: 15px;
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

.ag-grid-table-pivot-step-title { font-size: 16px !important; }
.ag-grid-table-pivot-step-help { font-size: 14.5px !important; min-height: auto !important; }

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
  font-size: 16px !important;
}

.ag-grid-table-detail-grid-shell .ag-header-cell-text,
.ag-grid-table-pivot-grid-shell .ag-header-cell-text {
  font-size: 17px !important;
}

@media print {
  body * { visibility: hidden !important; }
  .ag-grid-table-pivot-print-area,
  .ag-grid-table-pivot-print-area * { visibility: visible !important; }
  .ag-grid-table-pivot-print-area { position: fixed !important; inset: 0 !important; background: white !important; color: #111827 !important; }
}

/* =========================================================
  \u{1F4D0} RESPONSIVE TABLE SCALE \u2014 grid first, chrome second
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
    font-size: 0.78rem !important;
    border-radius: 0.65rem !important;
  }

  .ag-grid-table-root .ag-grid-table-quick-search {
    width: min(100%, 320px);
  }
}

/* =========================================================
  \u{1F9F1} ROOT, ROW, CELL, HEADER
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

/* ---------- \u0627\u0633\u062A\u0631\u06CC\u067E \u0633\u0637\u0631\u0647\u0627 ---------- */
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

/* ---------- \u0633\u0644\u0648\u0644\u200C\u0647\u0627 ---------- */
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

/* ---------- \u0647\u062F\u0631 ---------- */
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
  \u{1F3AF} HEADER ACTION ICONS (\u062A\u0631\u0645\u06CC\u0645 \u0634\u062F\u0647 - \u0628\u062F\u0648\u0646 \u062A\u063A\u06CC\u06CC\u0631 \u0633\u0627\u06CC\u0632)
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

/* ---------- \u0641\u0648\u062A\u0631 (Pagination + Status Bar) \u0647\u0645\u200C\u0631\u0646\u06AF \u0628\u062F\u0646\u0647 ---------- */
.ag-theme-alpine-custom .ag-paging-panel,
.ag-theme-alpine-custom .ag-status-bar {
  background-color: var(--ag-background-color);
  color: var(--ag-foreground-color);
  border-color: var(--ag-border-color);
}

/* =========================================================
  \u{1F3AF}  \u0641\u06CC\u0644\u062A\u0631 \u0634\u0646\u0627\u0648\u0631 (Floating Filter) \u2013 \u06A9\u0627\u0645\u0644\u0627\u064B \u0647\u0645\u200C\u0631\u0646\u06AF \u0628\u0627 \u0647\u062F\u0631
  ========================================================= */
.ag-theme-alpine-custom .ag-floating-filter,
.ag-theme-alpine-custom .ag-floating-filter-body,
.ag-theme-alpine-custom .ag-floating-filter-input {
  background-color: var(--ag-header-background-color) !important;
  color: var(--ag-header-foreground-color) !important;
  border-color: var(--ag-border-color) !important;
}

/* \u062E\u0648\u062F input \u062F\u0627\u062E\u0644 \u0641\u06CC\u0644\u062A\u0631 \u2013 \u0634\u0641\u0627\u0641 \u0628\u0627 border \u0645\u0644\u0627\u06CC\u0645 */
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

/* \u062D\u0630\u0641 \u0647\u0631\u06AF\u0648\u0646\u0647 \u067E\u0633\u200C\u0632\u0645\u06CC\u0646\u0647\u200C\u06CC \u0627\u0636\u0627\u0641\u06CC */
.ag-theme-alpine-custom .ag-floating-filter-input .ag-wrapper,
.ag-theme-alpine-custom .ag-floating-filter-input .ag-input-wrapper {
  background-color: transparent !important;
}

/* =========================================================
  \u{1F4E6} GROUP PANEL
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
  \u2611\uFE0F CHECKBOX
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
  \u{1F4C4} PAGINATION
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
  \u{1F4CA} STATUS BAR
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
  \u{1F5C2}\uFE0F TOOL PANEL (Side Bar)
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
  font-size: 13px;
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
  font-size: 11px;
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
  \u{1F9EE} CUSTOM PIVOT ENTERPRISE GRID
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
  font-size: 13px;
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
  \u{1F3AF} PIVOT MODE PANEL & DROP ZONES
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
  font-size: 14px !important;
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
  font-size: 13px;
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
  font-size: 14px;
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
  font-size: 14px;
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
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s ease;
}

.ag-theme-alpine-custom .ag-column-drop-cell .ag-pill-select:hover {
  background: var(--ag-grid-table-theme-accent);
  color: #ffffff;
}

/* =========================================================
  \u{1F3AF} CONTEXT MENU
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
  font-size: 14px;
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
  font-size: 14px;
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
  font-size: 12px;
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
  font-size: 12px;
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
  \u{1F3AF} COLUMN MENU (Filter / Sort popup)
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
  font-size: 14px !important;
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
  font-size: 14px !important;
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
  font-size: 14px;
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
  font-size: 14px;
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
  font-size: 14px;
}

.ag-theme-alpine-custom .ag-tab:hover {
  color: var(--ag-grid-table-theme-accent) !important;
}

.ag-theme-alpine-custom .ag-tab-selected {
  color: var(--ag-grid-table-theme-accent) !important;
  border-bottom-color: var(--ag-grid-table-theme-accent) !important;
}

/* =========================================================
  \u{1F4DC} SCROLLBAR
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
  \u{1F5C2}\uFE0F GROUP ROWS & FOOTER
  ========================================================= */
.ag-theme-alpine-custom .ag-row-group {
  font-weight: 600 !important;
  background-color: var(--ag-row-hover-color) !important;
  color: var(--ag-foreground-color);
  font-size: 14px;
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
  font-size: 14px;
}

.ag-theme-alpine-custom .ag-grand-total-row {
  font-weight: 800 !important;
  background-color: var(--ag-grid-table-theme-accent-soft) !important;
  border-top: 2px solid var(--ag-grid-table-theme-accent) !important;
  color: var(--ag-foreground-color);
  font-size: 14px;
}

/* =========================================================
  \u{1F3AF} LOADING OVERLAY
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
  font-size: 14px;
}

.ag-theme-alpine-custom .ag-overlay-loading-center .ag-loading-icon {
  color: var(--ag-grid-table-theme-accent);
}

.ag-theme-alpine-custom .ag-overlay-loading-center .ag-loading-text {
  color: var(--ctx-fg);
  font-weight: 500;
  font-size: 14px;
}

/* =========================================================
  \u{1F3AF} EMPTY STATE
  ========================================================= */
.ag-theme-alpine-custom .ag-overlay-no-rows-wrapper {
  background-color: var(--ag-background-color) !important;
  color: var(--ctx-fg-muted) !important;
  font-size: 14px;
}

/* =========================================================
  \u{1F3AF} TOOLTIP
  ========================================================= */
.ag-theme-alpine-custom .ag-tooltip-custom,
.ag-theme-alpine-custom .ag-popup .ag-tooltip {
  background-color: var(--ctx-bg) !important;
  color: var(--ctx-fg) !important;
  border: 1px solid var(--ctx-border) !important;
  border-radius: 8px !important;
  padding: 6px 10px !important;
  font-size: 13px !important;
  box-shadow: var(--ctx-shadow) !important;
  backdrop-filter: blur(12px);
}

/* =========================================================
  \u{1F3AF} RICH SELECT / DROPDOWN
  ========================================================= */
.ag-theme-alpine-custom .ag-select .ag-picker-field-wrapper {
  background-color: var(--ag-background-color) !important;
  color: var(--ctx-fg) !important;
  border: 1px solid var(--ctx-border) !important;
  border-radius: 8px !important;
  padding: 6px 10px !important;
  font-size: 14px;
}

.ag-theme-alpine-custom .ag-select .ag-picker-field-wrapper:focus {
  border-color: var(--ag-grid-table-theme-accent) !important;
  box-shadow: 0 0 0 3px var(--ag-grid-table-theme-accent-soft) !important;
}

/* =========================================================
  \u{1F3AF} CELL EDITORS
  ========================================================= */
.ag-theme-alpine-custom .ag-cell-edit-input {
  background-color: var(--ag-background-color) !important;
  color: var(--ctx-fg) !important;
  border: 2px solid var(--ag-grid-table-theme-accent) !important;
  border-radius: 6px !important;
  padding: 4px 8px !important;
  font-family: var(--ag-font-family);
  font-size: 14px;
}

.ag-theme-alpine-custom .ag-cell-edit-input:focus {
  outline: none !important;
  box-shadow: 0 0 0 3px var(--ag-grid-table-theme-accent-soft) !important;
}

/* =========================================================
  \u{1F3AF} FILTER BUILDER (Advanced Filter)
  ========================================================= */
.ag-theme-alpine-custom .ag-advanced-filter-builder {
  background-color: var(--ctx-bg) !important;
  color: var(--ctx-fg) !important;
  padding: 12px !important;
  font-size: 14px;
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
  font-size: 13px;
}

/* =========================================================
  \u{1F3AF} RICH SELECT DROPDOWN LIST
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
  font-size: 14px;
}

/* =========================================================
  \u{1F3AF} HEADER FILTER ICON & SORT ICON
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
  \u{1F3AF} FOCUS STATES
  ========================================================= */
.ag-theme-alpine-custom *:focus-visible {
  outline: 2px solid var(--ag-grid-table-theme-accent) !important;
  outline-offset: 2px;
  border-radius: 4px;
}

/* =========================================================
  \u{1F3AF} SELECTION HIGHLIGHT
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
  \u{1F3AF} RESPONSIVE \u2014 \u0645\u0648\u0628\u0627\u06CC\u0644
  ========================================================= */
@media (max-width: 768px) {
  .ag-theme-alpine-custom {
    --ag-font-size: 13px;
    --ag-cell-horizontal-padding: 7px;
    --ag-grid-size: 3px;
  }

  .ag-theme-alpine-custom .ag-header-cell {
    font-size: 14px;
    padding: 0 7px;
  }

  .ag-theme-alpine-custom .ag-column-drop-cell {
    font-size: 13px;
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
  \u{1F9E9} DESIGN-SYSTEM DENSITY / VARIANT / DIRECTION CLASSES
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
  \u{1F9EE} CUSTOM PIVOT \u2014 responsive enterprise workspace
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
  .ag-grid-table-pivot-workspace .pivot-subtitle { font-size: 0.72rem !important; }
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
  font-size: 14px !important;
  overflow: hidden !important;
}

.ag-theme-alpine-custom .ag-drag-ghost * {
  background: transparent !important;
  color: inherit !important;
  font-family: var(--ag-font-family, 'Vazir', Tahoma, sans-serif) !important;
}

.ag-grid-table-pivot-workspace {
  font-family: var(--ag-font-family, 'Vazir', 'Vazirmatn', Tahoma, sans-serif) !important;
  font-size: 16px !important;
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
  font-size: 16.5px !important;
  line-height: 1.45 !important;
  white-space: normal !important;
  overflow: visible !important;
  text-overflow: clip !important;
}
.ag-grid-table-pivot-workspace .ag-cell,
.ag-grid-table-detail-grid-shell .ag-cell {
  font-size: 16px !important;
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
  font-size: 16px !important;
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
  font-size: 54px;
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
  font-size: 12.5px !important;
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
  Final stable repair patch \u2014 site theme bridge + compact search spacing.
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
  font-size: 12px !important;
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
  \u{1F9E9} FINAL UX COMPACT TOOLBAR + SEARCH ATTACHMENT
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
  font-size: 12.5px !important;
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
  font-size: 12.5px !important;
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
  FINAL TARGETED FIXES \u2014 scoped to AG Grid internals only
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
  FINAL ENTERPRISE UI/UX POLISH \u2014 theme-native + hr_react-inspired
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
  font-size: 13px !important;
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
    font-size: 12px !important;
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
    font-size: 12px !important;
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
  font-size: 11.5px !important;
  line-height: 1.2 !important;
}

.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-cell-text,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-column-item .ag-column-drop-cell-text {
  max-width: 120px !important;
  line-height: 1.35 !important;
  font-size: 11.5px !important;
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
  font-size: 12px !important;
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
  font-size: 11px !important;
  line-height: 1.2 !important;
}
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-cell-text,
.ag-grid-table-root .ag-theme-alpine-custom .ag-tool-panel-wrapper .ag-column-drop-column-item .ag-column-drop-cell-text {
  min-width: 0 !important;
  max-width: clamp(68px, 10vw, 108px) !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
  font-size: 11px !important;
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
  font-size: 11px;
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
  content: "\u0628\u0631\u0627\u06CC \u0645\u0634\u0627\u0647\u062F\u0647 \u0622\u06CC\u062A\u0645\u200C\u0647\u0627\u06CC \u0628\u06CC\u0634\u062A\u0631\u060C \u067E\u0646\u0644 \u0631\u0627 \u0628\u0632\u0631\u06AF\u200C\u062A\u0631 \u06A9\u0646\u06CC\u062F";
  display: block;
  flex: 1 0 100%;
  margin-top: 3px;
  font-size: 10.5px;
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
   MASTER\u2013DETAIL \u2014 stable inset hierarchy table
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
  content: "\u062C\u0632\u0626\u06CC\u0627\u062A \u0645\u0631\u062A\u0628\u0637";
  display: inline-flex;
  align-items: center;
  align-self: flex-start;
  min-height: 28px;
  padding: 4px 11px;
  border: 1px solid color-mix(in srgb, var(--ag-grid-table-theme-accent, var(--accent, #6366f1)) 28%, var(--ag-grid-table-theme-border, #e2e8f0));
  border-radius: 999px;
  color: var(--ag-grid-table-theme-accent, var(--accent, #6366f1));
  background: color-mix(in srgb, var(--ag-grid-table-theme-surface, var(--card-bg, #ffffff)) 86%, var(--ag-grid-table-theme-accent-soft, rgba(99, 102, 241, 0.10)) 14%);
  font-size: 11px;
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
  font-size: 11.5px !important;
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
  font-size: 12px !important;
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
  font-size: 12px;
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
    font-size: 10px;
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

`;
function useDebouncedValue(value, delayMs) {
  const [debouncedValue, setDebouncedValue] = React2.useState(value);
  React2.useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedValue(value), Math.max(0, delayMs));
    return () => window.clearTimeout(timeout);
  }, [value, delayMs]);
  return debouncedValue;
}
function getBrowserStorage() {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
var AGGridErrorBoundary = class extends React2__default.default.Component {
  constructor() {
    super(...arguments);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, errorInfo) {
    this.props.onError?.(error, errorInfo);
  }
  componentDidUpdate(prevProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false, error: void 0 });
    }
  }
  render() {
    if (!this.state.hasError) return this.props.children;
    return /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex h-full min-h-[320px] items-center justify-center rounded-xl border p-6 text-center", style: { borderColor: "var(--danger, #ef4444)", backgroundColor: "rgba(239, 68, 68, 0.08)" }, children: /* @__PURE__ */ jsxRuntime.jsxs("div", { children: [
      /* @__PURE__ */ jsxRuntime.jsx(lucideReact.X, { className: "mx-auto mb-3 h-9 w-9", style: { color: "var(--danger, #ef4444)" } }),
      /* @__PURE__ */ jsxRuntime.jsx("h3", { className: "mb-1 font-bold", style: { color: "var(--danger, #ef4444)" }, children: this.props.fallbackTitle || "\u062E\u0637\u0627 \u062F\u0631 \u0646\u0645\u0627\u06CC\u0634 \u062C\u062F\u0648\u0644" }),
      /* @__PURE__ */ jsxRuntime.jsx("p", { className: "max-w-xl text-sm", style: { color: "var(--danger, #ef4444)" }, children: this.props.fallbackDescription || "\u062F\u0631 \u0632\u0645\u0627\u0646 \u0646\u0645\u0627\u06CC\u0634 \u062C\u062F\u0648\u0644 \u062E\u0637\u0627\u06CC\u06CC \u0631\u062E \u062F\u0627\u062F. \u0644\u0637\u0641\u0627\u064B \u062F\u0648\u0628\u0627\u0631\u0647 \u062A\u0644\u0627\u0634 \u06A9\u0646\u06CC\u062F." })
    ] }) });
  }
};

// exportUtils.ts
function sanitizeExportFileName(value, fallback = "export") {
  const base = (value || fallback).trim() || fallback;
  return base.replace(/[\\/:*?"<>|]+/g, "-").replace(/\s+/g, " ").slice(0, 120);
}
function createDatedExportFileName(value, extension) {
  const date = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
  return `${sanitizeExportFileName(value)}-${date}.${extension}`;
}

// gridPersistence.ts
var hasRequiredShape = (value) => {
  if (!value || typeof value !== "object") return false;
  const candidate = value;
  return Array.isArray(candidate.columnState);
};
var createGridStateStorageKey = (storageKey, title) => `ag-grid-state-${storageKey || title || "default"}`;
function createGridStateSnapshot(api, quickFilter) {
  if (!api) return null;
  return {
    version: 4,
    savedAt: (/* @__PURE__ */ new Date()).toISOString(),
    columnState: api.getColumnState(),
    filterModel: api.getFilterModel?.() ?? {},
    quickFilter: quickFilter || void 0
  };
}
function normalizeStoredGridState(value) {
  if (Array.isArray(value)) {
    return {
      version: 4,
      savedAt: (/* @__PURE__ */ new Date()).toISOString(),
      columnState: value,
      filterModel: {}
    };
  }
  if (!hasRequiredShape(value)) {
    throw new Error("Invalid grid state shape");
  }
  const parsed = value;
  return {
    version: 4,
    savedAt: typeof parsed.savedAt === "string" ? parsed.savedAt : (/* @__PURE__ */ new Date()).toISOString(),
    columnState: parsed.columnState ?? [],
    filterModel: parsed.filterModel && typeof parsed.filterModel === "object" ? parsed.filterModel : {},
    quickFilter: typeof parsed.quickFilter === "string" ? parsed.quickFilter : void 0
  };
}
function readStoredGridState(storage, key) {
  if (!storage) return null;
  const saved = storage.getItem(key);
  if (!saved) return null;
  return normalizeStoredGridState(JSON.parse(saved));
}
function applyGridStateSnapshot(api, state, options = {}) {
  if (!api) return { restored: false, clearedCorruptState: false, message: "Grid API is unavailable" };
  try {
    const normalizedState = normalizeStoredGridState(state);
    api.applyColumnState({ state: normalizedState.columnState, applyOrder: true });
    api.setFilterModel(normalizedState.filterModel ?? {});
    if (typeof normalizedState.quickFilter === "string" && options.restoreQuickFilter) {
      options.restoreQuickFilter(normalizedState.quickFilter);
    }
    return { restored: true, clearedCorruptState: false };
  } catch (error) {
    return {
      restored: false,
      clearedCorruptState: true,
      message: error instanceof Error ? error.message : "Invalid saved state"
    };
  }
}
function saveGridState(api, storage, key, quickFilter) {
  if (!storage) return false;
  const state = createGridStateSnapshot(api, quickFilter);
  if (!state) return false;
  storage.setItem(key, JSON.stringify(state));
  return true;
}
function restoreGridState(api, storage, key, options = {}) {
  if (!api || !storage) return { restored: false, clearedCorruptState: false, message: "Grid API or storage is unavailable" };
  try {
    const state = readStoredGridState(storage, key);
    if (!state) return { restored: false, clearedCorruptState: false, message: "No saved state" };
    return applyGridStateSnapshot(api, state, options);
  } catch (error) {
    storage.removeItem(key);
    return {
      restored: false,
      clearedCorruptState: true,
      message: error instanceof Error ? error.message : "Invalid saved state"
    };
  }
}
function clearGridState(storage, key) {
  if (!storage) return false;
  storage.removeItem(key);
  return true;
}
function resetGridRuntimeState(api) {
  if (!api) return;
  const gridApi = api;
  try {
    gridApi.setFilterModel?.(null);
  } catch {
  }
  try {
    gridApi.resetColumnState?.();
  } catch {
  }
  try {
    gridApi.setGridOption?.("quickFilterText", "");
  } catch {
  }
  try {
    gridApi.deselectAll?.();
  } catch {
  }
  try {
    gridApi.clearFocusedCell?.();
  } catch {
  }
  try {
    if (typeof gridApi.clearCellSelection === "function") gridApi.clearCellSelection();
    else gridApi.clearRangeSelection?.();
  } catch {
  }
  try {
    gridApi.collapseAll?.();
  } catch {
  }
  try {
    gridApi.setGridOption?.("pivotMode", false);
  } catch {
  }
  try {
    gridApi.closeToolPanel?.();
  } catch {
  }
}

// gridViews.ts
var VIEW_NAME_MAX_LENGTH = 80;
var fallbackViewIdCounter = 0;
var createGridViewsStorageKey = (baseKey) => `${baseKey}-named-views`;
function nowIso2() {
  return (/* @__PURE__ */ new Date()).toISOString();
}
function createViewId() {
  const cryptoApi = typeof globalThis !== "undefined" ? globalThis.crypto : void 0;
  if (cryptoApi && "randomUUID" in cryptoApi && typeof cryptoApi.randomUUID === "function") {
    return cryptoApi.randomUUID();
  }
  fallbackViewIdCounter += 1;
  return `view-${Date.now()}-${fallbackViewIdCounter}`;
}
function normalizeViewName(name) {
  return name.trim().replace(/\s+/g, " ").slice(0, VIEW_NAME_MAX_LENGTH);
}
function parseViewsEnvelope(raw) {
  if (!raw) {
    return { version: 1, updatedAt: nowIso2(), views: [] };
  }
  const parsed = JSON.parse(raw);
  const candidateViews = Array.isArray(parsed) ? parsed : Array.isArray(parsed.views) ? parsed.views : [];
  const views = candidateViews.filter((view) => Boolean(view && typeof view === "object" && typeof view.name === "string" && view.state)).map((view) => {
    const createdAt = typeof view.createdAt === "string" ? view.createdAt : nowIso2();
    const updatedAt = typeof view.updatedAt === "string" ? view.updatedAt : createdAt;
    return {
      id: typeof view.id === "string" && view.id ? view.id : createViewId(),
      name: normalizeViewName(view.name) || "Untitled view",
      createdAt,
      updatedAt,
      state: normalizeStoredGridState(view.state)
    };
  }).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return {
    version: 1,
    updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : nowIso2(),
    views
  };
}
function writeViewsEnvelope(storage, key, views) {
  const envelope = {
    version: 1,
    updatedAt: nowIso2(),
    views: views.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  };
  storage.setItem(key, JSON.stringify(envelope));
  return envelope.views;
}
function listGridViews(storage, key) {
  if (!storage) return [];
  try {
    return parseViewsEnvelope(storage.getItem(key)).views;
  } catch {
    storage.removeItem(key);
    return [];
  }
}
function upsertGridView(storage, key, name, state, maxViews = 20) {
  if (!storage) return null;
  const normalizedName = normalizeViewName(name);
  if (!normalizedName) return null;
  const views = listGridViews(storage, key);
  const existingIndex = views.findIndex((view) => view.name.localeCompare(normalizedName, void 0, { sensitivity: "base" }) === 0);
  const timestamp = nowIso2();
  let savedView;
  if (existingIndex >= 0) {
    savedView = {
      ...views[existingIndex],
      name: normalizedName,
      updatedAt: timestamp,
      state: { ...state, savedAt: timestamp }
    };
    views[existingIndex] = savedView;
  } else {
    savedView = {
      id: createViewId(),
      name: normalizedName,
      createdAt: timestamp,
      updatedAt: timestamp,
      state: { ...state, savedAt: timestamp }
    };
    views.unshift(savedView);
  }
  writeViewsEnvelope(storage, key, views.slice(0, Math.max(1, maxViews)));
  return savedView;
}
function deleteGridView(storage, key, id) {
  if (!storage || !id) return false;
  const views = listGridViews(storage, key);
  const nextViews = views.filter((view) => view.id !== id);
  if (nextViews.length === views.length) return false;
  writeViewsEnvelope(storage, key, nextViews);
  return true;
}
function renameGridView(storage, key, id, name) {
  if (!storage || !id) return null;
  const normalizedName = normalizeViewName(name);
  if (!normalizedName) return null;
  const views = listGridViews(storage, key);
  const index = views.findIndex((view) => view.id === id);
  if (index < 0) return null;
  const timestamp = nowIso2();
  const updatedView = { ...views[index], name: normalizedName, updatedAt: timestamp };
  views[index] = updatedView;
  writeViewsEnvelope(storage, key, views);
  return updatedView;
}
function exportGridViews(storage, key) {
  if (!storage) return null;
  return JSON.stringify(parseViewsEnvelope(storage.getItem(key)), null, 2);
}
function replaceGridViews(storage, key, views, maxViews = 20) {
  if (!storage) return [];
  const normalizedViews = parseViewsEnvelope(JSON.stringify({ views })).views;
  return writeViewsEnvelope(storage, key, normalizedViews.slice(0, Math.max(1, maxViews)));
}
function mergeGridViews(storage, key, incomingViews, maxViews = 20) {
  if (!storage) return [];
  const existingViews = listGridViews(storage, key);
  const incomingNormalized = parseViewsEnvelope(JSON.stringify({ views: incomingViews })).views;
  const byName = /* @__PURE__ */ new Map();
  [...existingViews, ...incomingNormalized].forEach((view) => {
    const mapKey = view.name.toLowerCase();
    const previous = byName.get(mapKey);
    if (!previous || view.updatedAt.localeCompare(previous.updatedAt) >= 0) {
      byName.set(mapKey, view);
    }
  });
  return writeViewsEnvelope(
    storage,
    key,
    Array.from(byName.values()).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, Math.max(1, maxViews))
  );
}
function importGridViews(storage, key, json, mode = "merge", maxViews = 20) {
  if (!storage) return [];
  const incoming = parseViewsEnvelope(json).views;
  const existing = mode === "merge" ? listGridViews(storage, key) : [];
  const byName = /* @__PURE__ */ new Map();
  [...existing, ...incoming].forEach((view) => {
    byName.set(view.name.toLowerCase(), { ...view, id: view.id || createViewId(), updatedAt: view.updatedAt || nowIso2() });
  });
  return writeViewsEnvelope(storage, key, Array.from(byName.values()).slice(0, Math.max(1, maxViews)));
}

// gridValidation.ts
var DEFAULT_LARGE_DATASET_THRESHOLD = 5e3;
function toFieldName(field) {
  return String(field ?? "").trim();
}
function sampleHasStableId(rows) {
  return rows.slice(0, 25).some((row) => {
    if (!row || typeof row !== "object") return false;
    const id = row.id;
    return id !== void 0 && id !== null && String(id).trim() !== "";
  });
}
function pushUnique(warnings, warning) {
  const key = `${warning.code}:${warning.field ?? ""}:${warning.message}`;
  if (!warnings.some((item) => `${item.code}:${item.field ?? ""}:${item.message}` === key)) {
    warnings.push(warning);
  }
}
function validateAGGridConfig(input) {
  const warnings = [];
  const columns = input.columns ?? [];
  const data = input.data ?? [];
  const maxRenderedRowsWarningThreshold = input.maxRenderedRowsWarningThreshold ?? DEFAULT_LARGE_DATASET_THRESHOLD;
  if (!Array.isArray(columns) || columns.length === 0) {
    pushUnique(warnings, {
      code: "NO_COLUMNS",
      severity: "error",
      message: "No columns were provided to AGGridTable.",
      suggestion: "Pass at least one column definition with field and headerName."
    });
    return warnings;
  }
  const fieldCounts = /* @__PURE__ */ new Map();
  const headerCounts = /* @__PURE__ */ new Map();
  const fieldSet = /* @__PURE__ */ new Set();
  for (const column of columns) {
    const field = toFieldName(column.field);
    if (!field) {
      pushUnique(warnings, {
        code: "EMPTY_FIELD",
        severity: "error",
        message: "A column has an empty field value.",
        suggestion: "Every column should have a stable field name."
      });
      continue;
    }
    fieldSet.add(field);
    fieldCounts.set(field, (fieldCounts.get(field) ?? 0) + 1);
    const header = String(column.headerName ?? "").trim();
    if (!header) {
      pushUnique(warnings, {
        code: "EMPTY_HEADER",
        severity: "warning",
        field,
        message: `Column "${field}" does not have a headerName.`,
        suggestion: "Set a readable headerName so saved views, exports and accessibility labels stay understandable."
      });
    } else {
      headerCounts.set(header.toLowerCase(), (headerCounts.get(header.toLowerCase()) ?? 0) + 1);
    }
    if ((column.fieldType === "date" || column.fieldType === "jalaliDate" || column.filter === "jalaliDate") && column.filterParams?.comparator) {
      pushUnique(warnings, {
        code: "CUSTOM_DATE_COMPARATOR",
        severity: "info",
        field,
        message: `Column "${field}" uses date filtering with a custom comparator.`,
        suggestion: "Verify the comparator accepts the same calendar/value format used by the data source."
      });
    }
    if (column.cellRenderer && typeof column.cellRenderer !== "string" && column.valueFormatter) {
      pushUnique(warnings, {
        code: "RENDERER_WITH_FORMATTER",
        severity: "info",
        field,
        message: `Column "${field}" has both cellRenderer and valueFormatter.`,
        suggestion: "AGGridTable suppresses the default valueFormatter when a custom renderer is present; format inside the renderer if needed."
      });
    }
  }
  for (const [field, count] of fieldCounts.entries()) {
    if (count > 1) {
      pushUnique(warnings, {
        code: "DUPLICATE_FIELD",
        severity: "error",
        field,
        message: `Column field "${field}" is defined ${count} times.`,
        suggestion: "Use unique field names; duplicate fields break column state, saved views and filters."
      });
    }
  }
  for (const [header, count] of headerCounts.entries()) {
    if (count > 1) {
      pushUnique(warnings, {
        code: "DUPLICATE_HEADER",
        severity: "info",
        message: `Header "${header}" is used by ${count} columns.`,
        suggestion: "Duplicate headers are allowed, but unique labels make exports and saved views easier to understand."
      });
    }
  }
  if (input.dynamicFilterColumn && !fieldSet.has(input.dynamicFilterColumn)) {
    pushUnique(warnings, {
      code: "UNKNOWN_DYNAMIC_FILTER_COLUMN",
      severity: "warning",
      field: input.dynamicFilterColumn,
      message: `dynamicFilterColumn "${input.dynamicFilterColumn}" does not match any configured column field.`,
      suggestion: "Set dynamicFilterColumn to one of the column field values or remove the prop."
    });
  }
  if (input.maxDynamicFilterOptions !== void 0 && input.maxDynamicFilterOptions < 0) {
    pushUnique(warnings, {
      code: "INVALID_DYNAMIC_FILTER_LIMIT",
      severity: "warning",
      message: "maxDynamicFilterOptions is negative.",
      suggestion: "Use 0 for unlimited options or a positive number for a visible limit."
    });
  }
  if (input.pageSizeOptions?.length && input.pageSize && !input.pageSizeOptions.includes(input.pageSize)) {
    pushUnique(warnings, {
      code: "PAGE_SIZE_NOT_IN_SELECTOR",
      severity: "info",
      message: `pageSize ${input.pageSize} is not included in pageSizeOptions.`,
      suggestion: "Add the current pageSize to pageSizeOptions so the pagination selector reflects the active size."
    });
  }
  if (data.length > maxRenderedRowsWarningThreshold) {
    pushUnique(warnings, {
      code: "LARGE_CLIENT_SIDE_DATASET",
      severity: "warning",
      message: `AGGridTable received ${data.length.toLocaleString("en-US")} rows in client-side mode.`,
      suggestion: "For large datasets, prefer server-side pagination/filtering or AG Grid Server-Side Row Model."
    });
  }
  if (data.length > 1e3 && !input.getRowIdProvided && !sampleHasStableId(data)) {
    pushUnique(warnings, {
      code: "MISSING_STABLE_ROW_ID",
      severity: "warning",
      message: "Large data is rendered without a stable getRowId prop or id field.",
      suggestion: "Provide getRowId to keep selection, updates, animations and saved state stable across refreshes."
    });
  }
  if (input.withSavedViews && !input.storageKey && !input.title) {
    pushUnique(warnings, {
      code: "IMPLICIT_STORAGE_KEY",
      severity: "warning",
      message: "Saved views are enabled without an explicit storageKey or title.",
      suggestion: "Set storageKey to a stable application-level key so different tables do not share browser storage accidentally."
    });
  }
  if ((input.withExcelExport || input.withPivot || input.withGrouping) && !process.env.NEXT_PUBLIC_AG_GRID_LICENSE_KEY) {
    pushUnique(warnings, {
      code: "ENTERPRISE_LICENSE_ENV_MISSING",
      severity: "info",
      message: "Enterprise features are enabled but NEXT_PUBLIC_AG_GRID_LICENSE_KEY is not available at build time.",
      suggestion: "Set the environment variable in production builds to avoid AG Grid Enterprise license warnings."
    });
  }
  return warnings;
}
function getHighestValidationSeverity(warnings) {
  if (warnings.some((warning) => warning.severity === "error")) return "error";
  if (warnings.some((warning) => warning.severity === "warning")) return "warning";
  if (warnings.some((warning) => warning.severity === "info")) return "info";
  return null;
}
function formatValidationWarnings(warnings) {
  return warnings.map((warning) => {
    const fieldSuffix = warning.field ? ` [${warning.field}]` : "";
    return `${warning.severity.toUpperCase()} ${warning.code}${fieldSuffix}: ${warning.message}${warning.suggestion ? ` Suggestion: ${warning.suggestion}` : ""}`;
  });
}

// gridTelemetry.ts
var DEFAULT_AG_GRID_PERFORMANCE_BUDGET = {
  maxRows: 5e3,
  maxColumns: 40,
  maxCells: 2e5,
  maxInitialRenderMs: 1500
};
function clampSampleRate(value) {
  if (value === void 0 || Number.isNaN(value)) return 1;
  return Math.min(1, Math.max(0, value));
}
function shouldEmit(sampleRate) {
  if (sampleRate >= 1) return true;
  if (sampleRate <= 0) return false;
  return Math.random() <= sampleRate;
}
function createAGGridTelemetryEmitter(options) {
  const sampleRate = clampSampleRate(options.sampleRate);
  return (name, payload = {}, meta = {}) => {
    if (options.enabled === false || !shouldEmit(sampleRate)) return null;
    const event = {
      name,
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      source: "AGGridTable",
      tableId: options.tableId,
      rowCount: options.rowCount,
      columnCount: options.columnCount,
      cellCount: options.rowCount * options.columnCount,
      dataVersion: options.dataVersion,
      severity: meta.severity ?? (name.endsWith(".failed") || name === "grid.error" ? "error" : "info"),
      durationMs: meta.durationMs,
      payload,
      context: options.context
    };
    try {
      options.onEvent?.(event);
      const result = options.adapter?.emit(event);
      if (result && typeof result.catch === "function") {
        void result.catch((error) => {
          if (!options.silentErrors) {
            console.warn("[AGGridTable telemetry] adapter emit failed", error);
          }
        });
      }
    } catch (error) {
      if (!options.silentErrors) {
        console.warn("[AGGridTable telemetry] emit failed", error);
      }
    }
    return event;
  };
}
function evaluateAGGridPerformanceBudget(snapshot, budget = {}) {
  const effectiveBudget = { ...DEFAULT_AG_GRID_PERFORMANCE_BUDGET, ...budget };
  const warnings = [];
  if (snapshot.rowCount > effectiveBudget.maxRows) {
    warnings.push({
      code: "ROW_BUDGET_EXCEEDED",
      severity: "warning",
      message: `Row count ${snapshot.rowCount.toLocaleString("en-US")} exceeds budget ${effectiveBudget.maxRows.toLocaleString("en-US")}.`,
      actual: snapshot.rowCount,
      budget: effectiveBudget.maxRows,
      suggestion: "Use server-side row model, pagination from backend, virtualization-friendly renderers, or a stricter default filter."
    });
  }
  if (snapshot.columnCount > effectiveBudget.maxColumns) {
    warnings.push({
      code: "COLUMN_BUDGET_EXCEEDED",
      severity: "warning",
      message: `Column count ${snapshot.columnCount.toLocaleString("en-US")} exceeds budget ${effectiveBudget.maxColumns.toLocaleString("en-US")}.`,
      actual: snapshot.columnCount,
      budget: effectiveBudget.maxColumns,
      suggestion: "Hide low-value columns by default, use saved views, or split the table into focused tabs."
    });
  }
  if (snapshot.cellCount > effectiveBudget.maxCells) {
    warnings.push({
      code: "CELL_BUDGET_EXCEEDED",
      severity: "warning",
      message: `Rendered cell budget ${snapshot.cellCount.toLocaleString("en-US")} exceeds ${effectiveBudget.maxCells.toLocaleString("en-US")}.`,
      actual: snapshot.cellCount,
      budget: effectiveBudget.maxCells,
      suggestion: "Avoid heavy cell renderers and prefer backend filtering/sorting for large datasets."
    });
  }
  if (typeof snapshot.initialRenderMs === "number" && snapshot.initialRenderMs > effectiveBudget.maxInitialRenderMs) {
    warnings.push({
      code: "INITIAL_RENDER_BUDGET_EXCEEDED",
      severity: "warning",
      message: `Initial grid readiness ${Math.round(snapshot.initialRenderMs).toLocaleString("en-US")}ms exceeds ${effectiveBudget.maxInitialRenderMs.toLocaleString("en-US")}ms.`,
      actual: Math.round(snapshot.initialRenderMs),
      budget: effectiveBudget.maxInitialRenderMs,
      suggestion: "Profile custom renderers, reduce default visible columns, and lazy-load enterprise features where possible."
    });
  }
  return warnings;
}
function createTelemetryTableId(storageKey, title) {
  const value = storageKey || title || "ag-grid-table";
  return String(value).trim().toLowerCase().replace(/[^a-z0-9_\-:.]+/gi, "-").replace(/-{2,}/g, "-").replace(/^-|-$/g, "") || "ag-grid-table";
}
var modulesRegistered = false;
function getRuntimeNow() {
  if (typeof performance !== "undefined" && typeof performance.now === "function") {
    return performance.now();
  }
  return Date.now();
}
function isBrowserRuntime() {
  return typeof window !== "undefined" && typeof document !== "undefined";
}
function hasResizeObserverSupport() {
  return typeof ResizeObserver !== "undefined";
}
function scheduleAGGridAnimationFrame(callback) {
  if (typeof requestAnimationFrame === "function" && typeof cancelAnimationFrame === "function") {
    const frame = requestAnimationFrame(callback);
    return () => cancelAnimationFrame(frame);
  }
  if (typeof window !== "undefined" && typeof window.setTimeout === "function") {
    const timeout2 = window.setTimeout(callback, 0);
    return () => window.clearTimeout(timeout2);
  }
  const timeout = setTimeout(callback, 0);
  return () => clearTimeout(timeout);
}
function registerAGGridTableModules(registry, createModules) {
  if (modulesRegistered) return false;
  try {
    agGridCommunity.ModuleRegistry.registerModules([
      agGridCommunity.AllCommunityModule,
      agGridEnterprise.RowGroupingModule,
      agGridEnterprise.RowGroupingPanelModule,
      agGridEnterprise.PivotModule,
      agGridEnterprise.ClipboardModule,
      agGridEnterprise.RangeSelectionModule,
      agGridEnterprise.SetFilterModule,
      agGridEnterprise.ColumnsToolPanelModule,
      agGridEnterprise.FiltersToolPanelModule,
      agGridEnterprise.MenuModule,
      agGridEnterprise.ExcelExportModule,
      agGridEnterprise.IntegratedChartsModule.with(agChartsEnterprise.AgChartsEnterpriseModule),
      agGridEnterprise.StatusBarModule,
      agGridEnterprise.ServerSideRowModelModule,
      agGridEnterprise.MasterDetailModule
    ]);
    modulesRegistered = true;
    return true;
  } catch (error) {
    console.warn("[AGGridTable] Module registration warning:", error);
    modulesRegistered = true;
    return true;
  }
}
function pushIssue(issues, issue) {
  const key = `${issue.code}:${issue.message}`;
  if (!issues.some((item) => `${item.code}:${item.message}` === key)) issues.push(issue);
}
function getHighestRuntimeIntegrationSeverity(issues) {
  if (issues.some((issue) => issue.severity === "error")) return "error";
  if (issues.some((issue) => issue.severity === "warning")) return "warning";
  if (issues.some((issue) => issue.severity === "info")) return "info";
  return null;
}
function validateAGGridRuntimeIntegration(input = {}) {
  const issues = [];
  const isBrowser = input.isBrowser ?? isBrowserRuntime();
  const hasWindow = input.hasWindow ?? typeof window !== "undefined";
  const hasDocument = input.hasDocument ?? typeof document !== "undefined";
  const hasResizeObserver = input.hasResizeObserver ?? hasResizeObserverSupport();
  const enterpriseFeaturesEnabled = Boolean(
    input.enterpriseFeaturesEnabled ?? input.withExcelExport ?? input.withPivot ?? input.withGrouping ?? input.withSidebar
  );
  if (!isBrowser || !hasWindow || !hasDocument) {
    pushIssue(issues, {
      code: "BROWSER_RUNTIME_REQUIRED",
      severity: "error",
      message: "AGGridTable requires a browser DOM at render time.",
      suggestion: "Use it in a client component, lazy-load it on the client, or disable SSR for the host wrapper."
    });
  }
  if (input.autoResizeOnContainer && !hasResizeObserver) {
    pushIssue(issues, {
      code: "RESIZE_OBSERVER_UNAVAILABLE",
      severity: "warning",
      message: "Container auto-resize was requested but ResizeObserver is unavailable.",
      suggestion: "Provide a ResizeObserver polyfill or disable autoResizeOnContainer in older browsers/test environments."
    });
  }
  if (enterpriseFeaturesEnabled && input.enterpriseLicenseConfigured === false) {
    pushIssue(issues, {
      code: "ENTERPRISE_LICENSE_NOT_CONFIGURED_AT_RUNTIME",
      severity: "warning",
      message: "Enterprise AG Grid features are enabled, but no runtime license key was detected.",
      suggestion: "Set NEXT_PUBLIC_AG_GRID_LICENSE_KEY for licensed environments or disable Enterprise-only features in this table."
    });
  }
  if ((input.dataLength ?? 0) > 2e3 && (input.columnCount ?? 0) > 20 && !input.hasStableRowId) {
    pushIssue(issues, {
      code: "LARGE_GRID_WITHOUT_STABLE_ROW_ID",
      severity: "warning",
      message: "A large client-side grid is rendered without an explicit getRowId callback.",
      suggestion: "Provide getRowId so AG Grid can preserve row identity during refresh, selection and transactions."
    });
  }
  if (input.withSavedViews && !hasWindow) {
    pushIssue(issues, {
      code: "SAVED_VIEWS_NEED_BROWSER_STORAGE",
      severity: "warning",
      message: "Saved views rely on browser storage or a sync adapter, but window is unavailable.",
      suggestion: "Mount saved views only in the browser or provide a backend sync adapter from the host app."
    });
  }
  const highestSeverity = getHighestRuntimeIntegrationSeverity(issues);
  return {
    ok: highestSeverity !== "error",
    highestSeverity,
    issues
  };
}
function formatRuntimeIntegrationIssues(issues) {
  return issues.map((issue) => {
    const suggestion = issue.suggestion ? ` Suggestion: ${issue.suggestion}` : "";
    return `[${issue.severity.toUpperCase()}] ${issue.code}: ${issue.message}${suggestion}`;
  });
}

// serverSideData.ts
var DEFAULT_PAGE_SIZE = 100;
var DEFAULT_MIN_PAGE_SIZE = 1;
var DEFAULT_MAX_PAGE_SIZE = 1e3;
var DEFAULT_LARGE_DATASET_THRESHOLD2 = 5e3;
var DEFAULT_VERY_LARGE_DATASET_THRESHOLD = 5e4;
function clampNumber(value, min, max) {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.floor(value)));
}
function normalizeSortModel(sortModel) {
  if (!Array.isArray(sortModel)) return [];
  return sortModel.map((item) => {
    const colId = String(item.colId ?? "");
    const sort = item.sort;
    if (!colId || sort !== "asc" && sort !== "desc") return null;
    return { colId, sort };
  }).filter((item) => Boolean(item));
}
function normalizeFilterModel(filterModel) {
  if (!filterModel || typeof filterModel !== "object" || Array.isArray(filterModel)) return {};
  return filterModel;
}
function normalizeAGGridServerSideRequest(params, options = {}) {
  const request = params.request ?? {};
  const startRow = clampNumber(Number(request.startRow ?? 0), 0, Number.MAX_SAFE_INTEGER);
  const fallbackEndRow = startRow + (options.pageSize ?? DEFAULT_PAGE_SIZE);
  const endRow = clampNumber(Number(request.endRow ?? fallbackEndRow), startRow + 1, Number.MAX_SAFE_INTEGER);
  const pageSize = clampNumber(
    endRow - startRow,
    options.minPageSize ?? DEFAULT_MIN_PAGE_SIZE,
    options.maxPageSize ?? DEFAULT_MAX_PAGE_SIZE
  );
  const offset = startRow;
  const page = Math.floor(offset / pageSize) + 1;
  return {
    startRow,
    endRow: startRow + pageSize,
    page,
    pageSize,
    offset,
    sortModel: normalizeSortModel(request.sortModel),
    filterModel: normalizeFilterModel(request.filterModel),
    quickFilter: options.quickFilter,
    groupKeys: Array.isArray(request.groupKeys) ? request.groupKeys.map(String) : [],
    rowGroupCols: Array.isArray(request.rowGroupCols) ? request.rowGroupCols : [],
    valueCols: Array.isArray(request.valueCols) ? request.valueCols : [],
    pivotCols: Array.isArray(request.pivotCols) ? request.pivotCols : [],
    pivotMode: Boolean(request.pivotMode),
    ...options.getExtraRequestContext?.()
  };
}
function createOffsetPaginationQuery(request) {
  return {
    limit: request.pageSize,
    offset: request.offset,
    page: request.page,
    pageSize: request.pageSize,
    sort: request.sortModel,
    filters: request.filterModel,
    q: request.quickFilter
  };
}
function createAGGridServerSideDatasource(fetchRows, options = {}) {
  return {
    async getRows(params) {
      const request = normalizeAGGridServerSideRequest(params, options);
      options.onRequest?.(request);
      try {
        const response = await fetchRows(request);
        options.onResponse?.(request, response);
        params.success({
          rowData: response.rows,
          rowCount: response.totalRows
        });
      } catch (error) {
        const normalizedError = error instanceof Error ? error : new Error("Server-side row request failed");
        options.onError?.(normalizedError, request);
        params.fail();
      }
    }
  };
}
function getHighestLargeDataReadinessSeverity(issues) {
  if (issues.some((issue) => issue.severity === "error")) return "error";
  if (issues.some((issue) => issue.severity === "warning")) return "warning";
  if (issues.some((issue) => issue.severity === "info")) return "info";
  return null;
}
function evaluateAGGridLargeDataReadiness(input) {
  const issues = [];
  const rowModelType = input.rowModelType ?? "clientSide";
  const effectiveRowCount = input.estimatedRowCount ?? input.dataLength ?? 0;
  const largeThreshold = input.largeDatasetThreshold ?? DEFAULT_LARGE_DATASET_THRESHOLD2;
  const veryLargeThreshold = input.veryLargeDatasetThreshold ?? DEFAULT_VERY_LARGE_DATASET_THRESHOLD;
  const hasServerSideContract = Boolean(input.hasServerSideDatasource || input.hasServerSideFetch);
  if (rowModelType === "serverSide" && !hasServerSideContract) {
    issues.push({
      code: "SERVER_SIDE_CONTRACT_MISSING",
      severity: "error",
      message: "rowModelType is serverSide but no server-side datasource or fetch adapter was provided.",
      suggestion: "Provide serverSideDatasource or serverSideFetch so AG Grid can request blocks from the backend."
    });
  }
  if (rowModelType === "clientSide" && effectiveRowCount >= veryLargeThreshold) {
    issues.push({
      code: "VERY_LARGE_CLIENT_SIDE_DATASET",
      severity: "error",
      message: `The table is expected to render about ${effectiveRowCount.toLocaleString("en-US")} rows in client-side mode.`,
      suggestion: "Move this dataset to serverSide row model, backend pagination, or virtualized block loading."
    });
  } else if (rowModelType === "clientSide" && effectiveRowCount >= largeThreshold) {
    issues.push({
      code: "LARGE_CLIENT_SIDE_DATASET",
      severity: "warning",
      message: `The table is expected to render about ${effectiveRowCount.toLocaleString("en-US")} rows in client-side mode.`,
      suggestion: "Consider serverSide row model before adding more rows, columns, grouping, pivoting or charts."
    });
  }
  if (effectiveRowCount >= largeThreshold && !input.hasStableRowId) {
    issues.push({
      code: "LARGE_DATASET_WITHOUT_STABLE_ROW_ID",
      severity: rowModelType === "serverSide" ? "error" : "warning",
      message: "Large datasets need stable row ids for selection, refresh, cache and update consistency.",
      suggestion: "Provide getRowId or include a stable id field on every row."
    });
  }
  if (rowModelType === "serverSide" && input.pageSize && input.cacheBlockSize && input.pageSize !== input.cacheBlockSize) {
    issues.push({
      code: "PAGE_SIZE_CACHE_BLOCK_MISMATCH",
      severity: "info",
      message: `pageSize (${input.pageSize}) and cacheBlockSize (${input.cacheBlockSize}) are different.`,
      suggestion: "Keep them aligned unless the backend intentionally serves blocks that differ from visible pages."
    });
  }
  if (rowModelType === "serverSide" && input.maxBlocksInCache !== void 0 && input.maxBlocksInCache < 2) {
    issues.push({
      code: "SERVER_SIDE_CACHE_TOO_SMALL",
      severity: "warning",
      message: "maxBlocksInCache is lower than 2, which can cause repeated backend requests while scrolling.",
      suggestion: "Use at least 2-5 blocks for balanced memory and scrolling performance."
    });
  }
  if (rowModelType === "serverSide" && input.withPagination === false) {
    issues.push({
      code: "SERVER_SIDE_WITHOUT_PAGINATION",
      severity: "info",
      message: "Server-side mode is enabled without pagination.",
      suggestion: "This is valid for infinite scrolling, but confirm this UX with product/design before release."
    });
  }
  const highestSeverity = getHighestLargeDataReadinessSeverity(issues);
  return { ok: highestSeverity !== "error", highestSeverity, issues };
}
function formatLargeDataReadinessIssues(issues) {
  return issues.map((issue) => {
    const suffix = issue.suggestion ? ` Suggestion: ${issue.suggestion}` : "";
    return `[${issue.severity.toUpperCase()}] ${issue.code}: ${issue.message}${suffix}`;
  });
}
var licenseConfigured = false;
var runtimeLicenseKeyPresent = false;
function configureAGGridEnterpriseLicense() {
  if (licenseConfigured) return runtimeLicenseKeyPresent;
  const key = process.env.NEXT_PUBLIC_AG_GRID_LICENSE_KEY?.trim();
  runtimeLicenseKeyPresent = Boolean(key);
  if (key) {
    agGridEnterprise.LicenseManager.setLicenseKey(key);
  }
  licenseConfigured = true;
  return runtimeLicenseKeyPresent;
}
function isAGGridEnterpriseLicenseConfigured() {
  return runtimeLicenseKeyPresent;
}

// designSystem.ts
var AG_GRID_TABLE_DEFAULT_DESIGN_TOKENS = {
  // Host-theme first. These fallbacks keep the package usable outside the Nikan app.
  accentColor: "#6366f1",
  accentForegroundColor: "var(--accent-foreground, #ffffff)",
  successColor: "var(--success, #10b981)",
  warningColor: "var(--warning, #f59e0b)",
  dangerColor: "var(--danger, #ef4444)",
  infoColor: "var(--info, #0ea5e9)",
  fontFamily: '"Vazir Light UI", "Vazir", "Vazirmatn", Tahoma, Arial, system-ui, sans-serif',
  fontSizePx: 16,
  borderRadiusPx: 14,
  cellHorizontalPaddingPx: 16,
  gridSizePx: 6,
  lightSurfaceColor: "var(--card-bg, #ffffff)",
  lightMutedSurfaceColor: "var(--hover-bg, #f8fafc)",
  lightTextColor: "var(--foreground, #334155)",
  lightMutedTextColor: "var(--text-secondary, #64748b)",
  lightBorderColor: "var(--card-border, #e2e8f0)",
  lightRowHoverColor: "var(--hover-bg, #f1f5f9)",
  lightSelectedRowColor: "var(--accent-soft, rgba(99, 102, 241, 0.12))",
  darkSurfaceColor: "var(--card-bg, #0f172a)",
  darkMutedSurfaceColor: "var(--hover-bg, #1e293b)",
  darkTextColor: "var(--foreground, #e2e8f0)",
  darkMutedTextColor: "var(--text-secondary, #94a3b8)",
  darkBorderColor: "var(--card-border, #334155)",
  darkRowHoverColor: "var(--hover-bg, #1e293b)",
  darkSelectedRowColor: "var(--accent-soft, rgba(99, 102, 241, 0.2))",
  focusRingColor: "var(--accent-glow, rgba(99, 102, 241, 0.35))",
  shadow: "var(--shadow-lg, 0 18px 45px -24px rgba(15, 23, 42, 0.55))"
};
var AG_GRID_TABLE_DENSITY_PRESETS = {
  compact: {
    rowHeight: 46,
    headerHeight: 46,
    fontSizePx: 15.5,
    cellHorizontalPaddingPx: 10,
    gridSizePx: 4
  },
  comfortable: {
    rowHeight: 58,
    headerHeight: 50,
    fontSizePx: 16,
    cellHorizontalPaddingPx: 14,
    gridSizePx: 5
  },
  spacious: {
    rowHeight: 72,
    headerHeight: 54,
    fontSizePx: 16,
    cellHorizontalPaddingPx: 16,
    gridSizePx: 6
  }
};
var SAFE_CSS_COLOR_RE = /^(#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})|rgba?\([^)]+\)|hsla?\([^)]+\)|var\(--[a-z0-9-_]+(?:,[^)]+)?\)|[a-z]+)$/i;
var SAFE_FONT_RE = /^[\w\s,.'"()\-:]+$/;
function sanitizeCssColor(value, fallback) {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 120) return fallback;
  return SAFE_CSS_COLOR_RE.test(trimmed) ? trimmed : fallback;
}
function sanitizeCssFont(value, fallback) {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 180) return fallback;
  return SAFE_FONT_RE.test(trimmed) ? trimmed : fallback;
}
function sanitizePositiveNumber(value, fallback, min, max) {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}
function resolveAGGridTableDesignOptions(input = {}) {
  const visualDensity = input.visualDensity && input.visualDensity in AG_GRID_TABLE_DENSITY_PRESETS ? input.visualDensity : "spacious";
  const baseDensity = AG_GRID_TABLE_DENSITY_PRESETS[visualDensity];
  const rawTokens = input.designTokens ?? {};
  const defaults = AG_GRID_TABLE_DEFAULT_DESIGN_TOKENS;
  const tokens = {
    ...defaults,
    accentColor: sanitizeCssColor(rawTokens.accentColor, defaults.accentColor),
    accentForegroundColor: sanitizeCssColor(rawTokens.accentForegroundColor, defaults.accentForegroundColor),
    successColor: sanitizeCssColor(rawTokens.successColor, defaults.successColor),
    warningColor: sanitizeCssColor(rawTokens.warningColor, defaults.warningColor),
    dangerColor: sanitizeCssColor(rawTokens.dangerColor, defaults.dangerColor),
    infoColor: sanitizeCssColor(rawTokens.infoColor, defaults.infoColor),
    fontFamily: sanitizeCssFont(rawTokens.fontFamily, defaults.fontFamily),
    fontSizePx: sanitizePositiveNumber(rawTokens.fontSizePx, baseDensity.fontSizePx, 11, 20),
    borderRadiusPx: sanitizePositiveNumber(rawTokens.borderRadiusPx, defaults.borderRadiusPx, 0, 28),
    cellHorizontalPaddingPx: sanitizePositiveNumber(rawTokens.cellHorizontalPaddingPx, baseDensity.cellHorizontalPaddingPx, 6, 28),
    gridSizePx: sanitizePositiveNumber(rawTokens.gridSizePx, baseDensity.gridSizePx, 3, 12),
    lightSurfaceColor: sanitizeCssColor(rawTokens.lightSurfaceColor, defaults.lightSurfaceColor),
    lightMutedSurfaceColor: sanitizeCssColor(rawTokens.lightMutedSurfaceColor, defaults.lightMutedSurfaceColor),
    lightTextColor: sanitizeCssColor(rawTokens.lightTextColor, defaults.lightTextColor),
    lightMutedTextColor: sanitizeCssColor(rawTokens.lightMutedTextColor, defaults.lightMutedTextColor),
    lightBorderColor: sanitizeCssColor(rawTokens.lightBorderColor, defaults.lightBorderColor),
    lightRowHoverColor: sanitizeCssColor(rawTokens.lightRowHoverColor, defaults.lightRowHoverColor),
    lightSelectedRowColor: sanitizeCssColor(rawTokens.lightSelectedRowColor, defaults.lightSelectedRowColor),
    darkSurfaceColor: sanitizeCssColor(rawTokens.darkSurfaceColor, defaults.darkSurfaceColor),
    darkMutedSurfaceColor: sanitizeCssColor(rawTokens.darkMutedSurfaceColor, defaults.darkMutedSurfaceColor),
    darkTextColor: sanitizeCssColor(rawTokens.darkTextColor, defaults.darkTextColor),
    darkMutedTextColor: sanitizeCssColor(rawTokens.darkMutedTextColor, defaults.darkMutedTextColor),
    darkBorderColor: sanitizeCssColor(rawTokens.darkBorderColor, defaults.darkBorderColor),
    darkRowHoverColor: sanitizeCssColor(rawTokens.darkRowHoverColor, defaults.darkRowHoverColor),
    darkSelectedRowColor: sanitizeCssColor(rawTokens.darkSelectedRowColor, defaults.darkSelectedRowColor),
    focusRingColor: sanitizeCssColor(rawTokens.focusRingColor, defaults.focusRingColor),
    shadow: typeof rawTokens.shadow === "string" && rawTokens.shadow.trim().length <= 160 ? rawTokens.shadow.trim() : defaults.shadow
  };
  return {
    themeMode: input.themeMode === "light" || input.themeMode === "dark" ? input.themeMode : "system",
    visualDensity,
    designVariant: input.designVariant === "minimal" || input.designVariant === "bordered" || input.designVariant === "elevated" ? input.designVariant : "default",
    highContrast: Boolean(input.highContrast),
    tokens,
    density: {
      ...baseDensity,
      fontSizePx: tokens.fontSizePx,
      cellHorizontalPaddingPx: tokens.cellHorizontalPaddingPx,
      gridSizePx: tokens.gridSizePx
    }
  };
}
function createAGGridTableCSSVariables(options) {
  const tokens = options.tokens;
  return {
    "--ag-grid-table-accent": tokens.accentColor,
    "--ag-grid-table-accent-foreground": tokens.accentForegroundColor,
    "--ag-grid-table-success": tokens.successColor,
    "--ag-grid-table-warning": tokens.warningColor,
    "--ag-grid-table-danger": tokens.dangerColor,
    "--ag-grid-table-info": tokens.infoColor,
    "--ag-grid-table-font-family": tokens.fontFamily,
    "--ag-grid-table-font-size": `${tokens.fontSizePx}px`,
    "--ag-grid-table-radius": `${tokens.borderRadiusPx}px`,
    "--ag-grid-table-cell-horizontal-padding": `${tokens.cellHorizontalPaddingPx}px`,
    "--ag-grid-table-grid-size": `${tokens.gridSizePx}px`,
    "--ag-grid-table-light-surface": tokens.lightSurfaceColor,
    "--ag-grid-table-light-muted-surface": tokens.lightMutedSurfaceColor,
    "--ag-grid-table-light-text": tokens.lightTextColor,
    "--ag-grid-table-light-muted-text": tokens.lightMutedTextColor,
    "--ag-grid-table-light-border": tokens.lightBorderColor,
    "--ag-grid-table-light-row-hover": tokens.lightRowHoverColor,
    "--ag-grid-table-light-selected-row": tokens.lightSelectedRowColor,
    "--ag-grid-table-dark-surface": tokens.darkSurfaceColor,
    "--ag-grid-table-dark-muted-surface": tokens.darkMutedSurfaceColor,
    "--ag-grid-table-dark-text": tokens.darkTextColor,
    "--ag-grid-table-dark-muted-text": tokens.darkMutedTextColor,
    "--ag-grid-table-dark-border": tokens.darkBorderColor,
    "--ag-grid-table-dark-row-hover": tokens.darkRowHoverColor,
    "--ag-grid-table-dark-selected-row": tokens.darkSelectedRowColor,
    "--ag-grid-table-focus-ring": tokens.focusRingColor,
    "--ag-grid-table-shadow": tokens.shadow
  };
}
function getAGGridTableThemeClassName(options, systemIsDark, isRtl) {
  const dark = options.themeMode === "dark" || options.themeMode === "system" && systemIsDark;
  return [
    dark ? "dark-grid" : "light-grid",
    `ag-grid-table-density-${options.visualDensity}`,
    `ag-grid-table-variant-${options.designVariant}`,
    options.highContrast ? "ag-grid-table-high-contrast" : "",
    isRtl ? "ag-grid-table-rtl" : "ag-grid-table-ltr"
  ].filter(Boolean).join(" ");
}
function getHighestDesignSeverity(issues) {
  if (issues.some((issue) => issue.severity === "error")) return "error";
  if (issues.some((issue) => issue.severity === "warning")) return "warning";
  if (issues.some((issue) => issue.severity === "info")) return "info";
  return null;
}
function evaluateAGGridTableDesignReadiness(input = {}) {
  const issues = [];
  const resolved = resolveAGGridTableDesignOptions(input);
  const rowHeight = input.rowHeight ?? resolved.density.rowHeight;
  const headerHeight = input.headerHeight ?? resolved.density.headerHeight;
  if (rowHeight < 36) {
    issues.push({
      code: "ROW_HEIGHT_TOO_SMALL",
      severity: "warning",
      message: "Row height is small and can hurt readability and touch interaction.",
      suggestion: "Use compact density only for dense admin screens and keep rowHeight >= 40px when possible."
    });
  }
  if (headerHeight < 36) {
    issues.push({
      code: "HEADER_HEIGHT_TOO_SMALL",
      severity: "warning",
      message: "Header height is small for sortable/filterable columns.",
      suggestion: "Use headerHeight >= 40px for tables with floating filters or column menus."
    });
  }
  if (resolved.highContrast && resolved.designVariant === "minimal") {
    issues.push({
      code: "HIGH_CONTRAST_MINIMAL_VARIANT",
      severity: "info",
      message: "High contrast mode is more effective with bordered or default variants.",
      suggestion: 'Prefer designVariant="bordered" when highContrast is enabled.'
    });
  }
  const accent = resolved.tokens.accentColor.toLowerCase();
  if (accent === "#ffffff" || accent === "white" || accent === "#fff") {
    issues.push({
      code: "LOW_VISIBILITY_ACCENT",
      severity: "warning",
      message: "Accent color is too close to a white surface.",
      suggestion: "Use a visible brand color for focus rings, selected rows and action states."
    });
  }
  if (input.isRtl && input.customThemeClassName?.includes("ltr")) {
    issues.push({
      code: "RTL_THEME_CLASS_MISMATCH",
      severity: "warning",
      message: "RTL table appears to be combined with an LTR-specific custom class.",
      suggestion: "Keep direction-specific styling behind AGGridTable direction classes."
    });
  }
  const highestSeverity = getHighestDesignSeverity(issues);
  return {
    ok: !issues.some((issue) => issue.severity === "error"),
    highestSeverity,
    issues
  };
}
function formatDesignReadinessIssues(issues) {
  return issues.map((issue) => {
    const suffix = issue.suggestion ? ` Suggestion: ${issue.suggestion}` : "";
    return `[${issue.severity.toUpperCase()}] ${issue.code}: ${issue.message}${suffix}`;
  });
}

// backendIntegration.ts
function trimSlash(value) {
  return value.replace(/\/+$/, "");
}
function ensureLeadingSlash(value) {
  return value.startsWith("/") ? value : `/${value}`;
}
function joinUrl(baseUrl, path) {
  return `${trimSlash(baseUrl)}${ensureLeadingSlash(path)}`;
}
async function resolveHeaders(options) {
  const headers = typeof options.headers === "function" ? await options.headers() : options.headers ?? {};
  const token = await options.getAuthToken?.();
  return {
    "Content-Type": "application/json",
    ...headers,
    ...token ? { Authorization: `Bearer ${token}` } : {}
  };
}
function createFetchAGGridBackendHttpClient(options) {
  return {
    async request(config) {
      if (typeof fetch !== "function") {
        throw new Error("fetch is not available in this runtime. Provide a custom AGGridBackendHttpClient.");
      }
      const response = await fetch(joinUrl(options.baseUrl, config.path), {
        method: config.method,
        headers: {
          ...await resolveHeaders(options),
          ...config.headers ?? {}
        },
        credentials: options.credentials,
        signal: config.signal,
        body: config.body === void 0 ? void 0 : JSON.stringify(config.body)
      });
      const text = await response.text();
      const payload = text ? JSON.parse(text) : void 0;
      if (!response.ok) {
        const message = payload && typeof payload === "object" && "message" in payload ? String(payload.message) : `Backend request failed with HTTP ${response.status}`;
        throw new Error(message);
      }
      return payload;
    }
  };
}
function normalizeBackendGridViewsResponse(value) {
  if (Array.isArray(value)) return value;
  if (value && typeof value === "object") {
    const candidate = value;
    if (Array.isArray(candidate.views)) return candidate.views;
    if (Array.isArray(candidate.items)) return candidate.items;
    if (Array.isArray(candidate.data)) return candidate.data;
  }
  return [];
}
function normalizeBackendPreferenceResponse(value) {
  if (!value || typeof value !== "object") return null;
  const candidate = value;
  if (candidate.state) return candidate.state;
  if (candidate.preference && typeof candidate.preference === "object" && "state" in candidate.preference) {
    return candidate.preference.state;
  }
  if (candidate.data && typeof candidate.data === "object" && "state" in candidate.data) {
    return candidate.data.state;
  }
  return value;
}
function createBackendSavedViewsSyncAdapter(options) {
  const { httpClient, endpoint, context } = options;
  const query = `?tableId=${encodeURIComponent(context.tableId)}`;
  return {
    list: async () => normalizeBackendGridViewsResponse(await httpClient.request({ method: "GET", path: `${endpoint}${query}` })),
    upsert: async (view) => {
      const response = await httpClient.request({
        method: "PUT",
        path: `${endpoint}/${encodeURIComponent(view.id)}`,
        body: { view, context }
      });
      return response && typeof response === "object" && "view" in response ? response.view : response;
    },
    delete: async (viewId) => {
      await httpClient.request({ method: "DELETE", path: `${endpoint}/${encodeURIComponent(viewId)}${query}` });
    }
  };
}
function createBackendPreferencesAdapter(options) {
  const { httpClient, endpoint } = options;
  return {
    async load(context) {
      const response = await httpClient.request({ method: "GET", path: `${endpoint}?tableId=${encodeURIComponent(context.tableId)}` });
      return normalizeBackendPreferenceResponse(response);
    },
    async save(state, context) {
      const payload = {
        version: 1,
        tableId: context.tableId,
        savedAt: (/* @__PURE__ */ new Date()).toISOString(),
        state,
        context
      };
      await httpClient.request({ method: "PUT", path: `${endpoint}/${encodeURIComponent(context.tableId)}`, body: payload });
    },
    async delete(context) {
      await httpClient.request({ method: "DELETE", path: `${endpoint}/${encodeURIComponent(context.tableId)}` });
    }
  };
}
function createBackendTelemetryAdapter(options) {
  const batch = [];
  const batchSize = Math.max(1, options.batchSize ?? 20);
  let timer;
  const clearTimer = () => {
    if (timer) clearTimeout(timer);
    timer = void 0;
  };
  const flush = async () => {
    clearTimer();
    if (batch.length === 0) return;
    const events = batch.splice(0, batch.length);
    try {
      await options.httpClient.request({
        method: "POST",
        path: options.endpoint,
        body: { events, context: options.context, sentAt: (/* @__PURE__ */ new Date()).toISOString() }
      });
    } catch (error) {
      const normalizedError = error instanceof Error ? error : new Error("Telemetry flush failed");
      options.onError?.(normalizedError);
    }
  };
  const scheduleFlush = () => {
    if (!options.flushIntervalMs || timer) return;
    timer = setTimeout(() => {
      void flush();
    }, options.flushIntervalMs);
  };
  return {
    emit(event) {
      batch.push(event);
      if (batch.length >= batchSize) return flush();
      scheduleFlush();
    },
    flush
  };
}
function createBackendIntegrationContext(tableId, context = {}) {
  return { ...context, tableId: context.tableId || tableId };
}
function severityRank(severity) {
  if (severity === "error") return 3;
  if (severity === "warning") return 2;
  if (severity === "info") return 1;
  return 0;
}
function getHighest(issues) {
  return issues.reduce((highest, issue) => severityRank(issue.severity) > severityRank(highest) ? issue.severity : highest, "none");
}
function evaluateAGGridBackendIntegrationReadiness(input) {
  const issues = [];
  const enabled = input.enabled ?? Boolean(input.hasHttpClient);
  if (!enabled) return { issues, highestSeverity: "none" };
  if (!input.hasHttpClient) {
    issues.push({
      code: "BACKEND_ENABLED_WITHOUT_HTTP_CLIENT",
      severity: "error",
      message: "Backend integration is enabled but no HTTP client is configured.",
      suggestion: "Pass backendIntegration.httpClient or create one with createFetchAGGridBackendHttpClient."
    });
  }
  if (!input.tableId) {
    issues.push({
      code: "TABLE_ID_MISSING_FOR_BACKEND",
      severity: "warning",
      message: "Backend integration works best with a stable tableId.",
      suggestion: "Set tableId to a stable product/module identifier, not a translated title."
    });
  }
  if ((input.withSavedViews || input.syncSavedViewsOnMount) && !input.endpoints?.savedViews) {
    issues.push({
      code: "SAVED_VIEWS_ENDPOINT_MISSING",
      severity: "warning",
      message: "Saved Views backend sync is requested but no savedViews endpoint is configured.",
      suggestion: "Set backendIntegration.endpoints.savedViews or continue using the explicit savedViewsSyncAdapter prop."
    });
  }
  if ((input.syncPreferencesOnMount || input.autoSavePreferences) && !input.endpoints?.preferences) {
    issues.push({
      code: "PREFERENCES_ENDPOINT_MISSING",
      severity: "warning",
      message: "Grid preference sync is requested but no preferences endpoint is configured.",
      suggestion: "Set backendIntegration.endpoints.preferences to persist layout snapshots per user/table."
    });
  }
  if (input.telemetryEnabled && !input.endpoints?.telemetry) {
    issues.push({
      code: "TELEMETRY_ENDPOINT_MISSING",
      severity: "info",
      message: "Telemetry is enabled without a backend telemetry endpoint.",
      suggestion: "Provide telemetryAdapter directly or set backendIntegration.endpoints.telemetry."
    });
  }
  if (input.telemetryBatchSize && input.telemetryBatchSize > 100) {
    issues.push({
      code: "TELEMETRY_BATCH_TOO_LARGE",
      severity: "warning",
      message: `Telemetry batch size ${input.telemetryBatchSize} may delay operational feedback.`,
      suggestion: "Use a batch size between 10 and 50 for UI telemetry."
    });
  }
  if (input.telemetryFlushIntervalMs && input.telemetryFlushIntervalMs < 1e3) {
    issues.push({
      code: "TELEMETRY_FLUSH_TOO_FAST",
      severity: "warning",
      message: "Telemetry flush interval is very low and may create unnecessary backend load.",
      suggestion: "Use 5000ms or higher unless debugging locally."
    });
  }
  return { issues, highestSeverity: getHighest(issues) };
}
function formatBackendIntegrationIssues(issues) {
  return issues.map((issue) => {
    const suggestion = issue.suggestion ? ` Suggestion: ${issue.suggestion}` : "";
    return `[${issue.severity.toUpperCase()}] ${issue.code}: ${issue.message}${suggestion}`;
  });
}
function getHighestBackendIntegrationSeverity(issues) {
  return getHighest(issues);
}

// qualityGates.ts
var DEFAULT_REQUIRED_PEER_DEPENDENCIES = [
  "react",
  "react-dom",
  "ag-grid-react",
  "ag-grid-community",
  "ag-grid-enterprise",
  "ag-charts-enterprise"
];
var DEFAULT_REQUIRED_SCRIPTS = [
  "build",
  "typecheck",
  "test",
  "quality:package",
  "quality:api",
  "quality:release",
  "quality:docs",
  "quality:a11y",
  "quality:security",
  "quality:runtime",
  "test:runtime",
  "quality:large-data",
  "test:large-data",
  "test:design",
  "quality:design",
  "quality:backend",
  "test:backend",
  "quality:performance",
  "test:performance",
  "quality:rc",
  "test:rc",
  "quality:final-release",
  "test:final-release",
  "release:final-dry-run",
  "release:promotion-plan",
  "test:a11y",
  "test:e2e",
  "security:sbom",
  "security:audit",
  "audit:prod",
  "quality",
  "release:dry-run",
  "publish:dry-run",
  "prepack",
  "prepublishOnly"
];
var DEFAULT_REQUIRED_FILES = [
  "dist",
  "README.md",
  "CHANGELOG.md",
  "COMPATIBILITY.md",
  "QUALITY-CHECKLIST.md",
  "RELEASE-CHECKLIST.md",
  "README-STAGE-10.md",
  "README-STAGE-11.md",
  "README-STAGE-12.md",
  "DOCS-PREVIEW-CHECKLIST.md",
  "README-STAGE-13.md",
  "ACCESSIBILITY-CHECKLIST.md",
  "TEST-AUTOMATION.md",
  "README-STAGE-14.md",
  "README-STAGE-15.md",
  "RUNTIME-INTEGRATION.md",
  "README-STAGE-16.md",
  "SERVER-SIDE-LARGE-DATA.md",
  "DESIGN-SYSTEM-THEMING.md",
  "README-STAGE-17.md",
  "README-STAGE-18.md",
  "BACKEND-INTEGRATION.md",
  "README-STAGE-19.md",
  "PERFORMANCE-BENCHMARKS.md",
  "README-STAGE-20.md",
  "RELEASE-NOTES-1.0.0-rc.1.md",
  "MIGRATION-1.0.0-rc.1.md",
  "RC-ACCEPTANCE-CHECKLIST.md",
  "API-STABILITY.md",
  "POST-RELEASE-MAINTENANCE.md",
  "FINAL-RELEASE-CHECKLIST.md",
  "MIGRATION-1.0.0.md",
  "RELEASE-NOTES-1.0.0.md",
  "RELEASE-MANIFEST-1.0.0.json",
  "README-STAGE-21.md",
  "DEPENDENCY-POLICY.md",
  "LICENSE-COMPLIANCE.md",
  "SUPPLY-CHAIN-SECURITY.md",
  "SECURITY-AUDIT-CHECKLIST.md",
  "RELEASE-PROFILE.md",
  "API-SURFACE.md",
  "SECURITY.md",
  "SUPPORT.md",
  "CONTRIBUTING.md"
];
var DEFAULT_REQUIRED_PUBLIC_EXPORTS = [
  "AGGridTable",
  "useAGGridData",
  "validateAGGridConfig",
  "validateAGGridTablePackageQuality",
  "getAGGridTablePackageInfo",
  "validateAGGridTableDocsQuality",
  "validateAGGridTableAccessibilityQuality",
  "validateAGGridTableSecurityQuality",
  "validateAGGridRuntimeIntegration",
  "evaluateAGGridLargeDataReadiness",
  "createAGGridServerSideDatasource",
  "evaluateAGGridTableDesignReadiness",
  "resolveAGGridTableDesignOptions",
  "evaluateAGGridBackendIntegrationReadiness",
  "createFetchAGGridBackendHttpClient",
  "evaluateAGGridBenchmarkScenario",
  "runAGGridBenchmarkSuite",
  "validateAGGridTableReleaseCandidate",
  "formatReleaseCandidateIssues",
  "formatFinalReleaseIssues",
  "validateAGGridTableFinalReleaseReadiness"
];
function pushIssue2(issues, issue) {
  const key = `${issue.code}:${issue.message}`;
  if (!issues.some((item) => `${item.code}:${item.message}` === key)) issues.push(issue);
}
function isScopedPackageName(packageName) {
  return /^@[a-z0-9][a-z0-9._-]*\/[a-z0-9][a-z0-9._-]*$/i.test(packageName);
}
function getPackageScope(packageName) {
  const match = packageName.match(/^(@[^/]+)\//);
  return match?.[1] ?? null;
}
function getHighestPackageQualitySeverity(issues) {
  if (issues.some((issue) => issue.severity === "error")) return "error";
  if (issues.some((issue) => issue.severity === "warning")) return "warning";
  if (issues.some((issue) => issue.severity === "info")) return "info";
  return null;
}
function validateAGGridTablePackageQuality(input) {
  const issues = [];
  const packageJson = input.packageJson ?? {};
  const scripts = packageJson.scripts ?? {};
  const peerDependencies = packageJson.peerDependencies ?? {};
  const files = packageJson.files ?? [];
  const exportsMap = packageJson.exports ?? {};
  const publishConfig = packageJson.publishConfig ?? {};
  const engines = packageJson.engines ?? {};
  if (!packageJson.name) {
    pushIssue2(issues, {
      code: "PACKAGE_NAME_MISSING",
      severity: "error",
      message: "package.json does not define a package name.",
      suggestion: "Set a stable internal name such as @nikan/ag-grid-table before publishing."
    });
  } else {
    if (!isScopedPackageName(packageJson.name)) {
      pushIssue2(issues, {
        code: "PACKAGE_NAME_NOT_SCOPED",
        severity: "error",
        message: `Package name "${packageJson.name}" is not a scoped package name.`,
        suggestion: "Use a private registry scope such as @nikan/ag-grid-table."
      });
    }
    if (!input.allowPlaceholderPackageName && packageJson.name.includes("your-org")) {
      pushIssue2(issues, {
        code: "PLACEHOLDER_PACKAGE_NAME",
        severity: "error",
        message: `Package name "${packageJson.name}" still contains the placeholder organization name.`,
        suggestion: "Rename the package to the real private registry scope before release."
      });
    }
    const expectedScope = input.expectedPackageScope;
    const actualScope = getPackageScope(packageJson.name);
    if (expectedScope && actualScope && actualScope !== expectedScope) {
      pushIssue2(issues, {
        code: "PACKAGE_SCOPE_MISMATCH",
        severity: "error",
        message: `Package scope "${actualScope}" does not match expected scope "${expectedScope}".`,
        suggestion: "Keep package.json, .npmrc and release documentation aligned on one registry scope."
      });
    }
  }
  if (packageJson.private === true && !input.allowPrivatePackage) {
    pushIssue2(issues, {
      code: "PRIVATE_PACKAGE_BLOCKS_PUBLISH",
      severity: "error",
      message: "package.json has private=true, which blocks npm publish.",
      suggestion: 'Use publishConfig.access="restricted" for private registry publishing instead of private=true.'
    });
  }
  if (!packageJson.license) {
    pushIssue2(issues, {
      code: "LICENSE_MISSING",
      severity: "warning",
      message: "package.json does not define a license.",
      suggestion: "Use UNLICENSED for closed internal packages or provide a real license file for redistributable packages."
    });
  }
  if (!packageJson.version) {
    pushIssue2(issues, {
      code: "PACKAGE_VERSION_MISSING",
      severity: "error",
      message: "package.json does not define a version.",
      suggestion: "Keep package.json and version.ts aligned."
    });
  } else if (input.sourceVersion && packageJson.version !== input.sourceVersion) {
    pushIssue2(issues, {
      code: "VERSION_MISMATCH",
      severity: "error",
      message: `package.json version "${packageJson.version}" does not match source version "${input.sourceVersion}".`,
      suggestion: "Update AG_GRID_TABLE_VERSION and package.json together in the same release commit."
    });
  }
  if (packageJson.type !== "module") {
    pushIssue2(issues, {
      code: "PACKAGE_TYPE_NOT_MODULE",
      severity: "warning",
      message: "package.json type is not set to module.",
      suggestion: 'Keep type="module" for predictable ESM output, while tsup still emits CJS for require consumers.'
    });
  }
  ["main", "module", "types"].forEach((field) => {
    if (!packageJson[field]) {
      pushIssue2(issues, {
        code: "ENTRY_FIELD_MISSING",
        severity: "error",
        message: `package.json is missing the "${field}" entry field.`,
        suggestion: "Expose dist/index.cjs, dist/index.js and dist/index.d.ts for package consumers."
      });
    }
  });
  if (!exportsMap["."]) {
    pushIssue2(issues, {
      code: "ROOT_EXPORT_MISSING",
      severity: "error",
      message: "package.json exports map does not expose the root entrypoint.",
      suggestion: 'Add exports["."] with types/import/require targets.'
    });
  }
  if (!exportsMap["./public-api"]) {
    pushIssue2(issues, {
      code: "PUBLIC_API_EXPORT_MISSING",
      severity: "warning",
      message: "package.json exports map does not expose ./public-api.",
      suggestion: "Expose ./public-api as the stable import surface for host applications."
    });
  }
  for (const scriptName of input.requiredScripts ?? DEFAULT_REQUIRED_SCRIPTS) {
    if (!scripts[scriptName]) {
      pushIssue2(issues, {
        code: "SCRIPT_MISSING",
        severity: ["prepack", "prepublishOnly"].includes(scriptName) ? "error" : "warning",
        message: `package.json is missing script "${scriptName}".`,
        suggestion: "Wire typecheck, tests, package quality checks, dry-runs and build into the release workflow."
      });
    }
  }
  for (const dependencyName of input.requiredPeerDependencies ?? DEFAULT_REQUIRED_PEER_DEPENDENCIES) {
    if (!peerDependencies[dependencyName]) {
      pushIssue2(issues, {
        code: "PEER_DEPENDENCY_MISSING",
        severity: "error",
        message: `Required peer dependency "${dependencyName}" is missing.`,
        suggestion: "Declare React and AG Grid packages as peer dependencies to avoid duplicate runtime bundles."
      });
    }
  }
  for (const fileName of input.requiredFiles ?? DEFAULT_REQUIRED_FILES) {
    if (!files.includes(fileName)) {
      pushIssue2(issues, {
        code: "PACKAGE_FILE_MISSING",
        severity: "warning",
        message: `package.json files does not include "${fileName}".`,
        suggestion: "Include essential documentation and dist outputs in the package allow-list."
      });
    }
  }
  for (const exportName of input.requiredPublicExports ?? DEFAULT_REQUIRED_PUBLIC_EXPORTS) {
    if (!exportName) continue;
  }
  if (!Array.isArray(packageJson.sideEffects) || packageJson.sideEffects.length === 0) {
    pushIssue2(issues, {
      code: "SIDE_EFFECTS_NOT_DECLARED",
      severity: "warning",
      message: "package.json sideEffects is not explicitly configured.",
      suggestion: "Declare CSS imports and AG Grid module/license setup as side effects so bundlers do not tree-shake them away."
    });
  }
  if (publishConfig.access !== "restricted") {
    pushIssue2(issues, {
      code: "PUBLISH_ACCESS_NOT_RESTRICTED",
      severity: "warning",
      message: "publishConfig.access is not set to restricted.",
      suggestion: "For internal packages, publish with restricted access unless the package is intentionally public."
    });
  }
  if (publishConfig.provenance !== true) {
    pushIssue2(issues, {
      code: "PUBLISH_PROVENANCE_DISABLED",
      severity: "info",
      message: "publishConfig.provenance is not enabled.",
      suggestion: "Enable npm provenance when publishing from supported CI environments."
    });
  }
  if (!engines.node) {
    pushIssue2(issues, {
      code: "NODE_ENGINE_MISSING",
      severity: "warning",
      message: "package.json engines.node is not declared.",
      suggestion: "Declare the Node.js runtime used by CI and release scripts, for example >=20."
    });
  }
  if (!engines.npm) {
    pushIssue2(issues, {
      code: "NPM_ENGINE_MISSING",
      severity: "info",
      message: "package.json engines.npm is not declared.",
      suggestion: "Declare npm >=10 for reproducible lockfile and publish behavior."
    });
  }
  const highestSeverity = getHighestPackageQualitySeverity(issues);
  return {
    ok: highestSeverity !== "error",
    highestSeverity,
    issues
  };
}
function formatPackageQualityIssues(issues) {
  return issues.map((issue) => {
    const suffix = issue.suggestion ? ` Suggestion: ${issue.suggestion}` : "";
    return `${issue.severity.toUpperCase()} ${issue.code}: ${issue.message}${suffix}`;
  });
}

// docsQuality.ts
var DEFAULT_REQUIRED_FILES2 = [
  ".storybook/main.ts",
  ".storybook/preview.ts",
  "stories/AGGridTable.stories.tsx",
  "stories/storyData.ts",
  "stories/README.md",
  "README-STAGE-12.md",
  "DOCS-PREVIEW-CHECKLIST.md"
];
var DEFAULT_REQUIRED_SCRIPTS2 = ["storybook", "build:storybook", "quality:docs"];
var DEFAULT_REQUIRED_DEV_DEPENDENCIES = [
  "storybook",
  "@storybook/react-vite",
  "@storybook/addon-essentials",
  "@storybook/addon-a11y",
  "@storybook/addon-interactions",
  "@vitejs/plugin-react",
  "vite"
];
function pushIssue3(issues, issue) {
  const key = `${issue.code}:${issue.message}`;
  if (!issues.some((item) => `${item.code}:${item.message}` === key)) issues.push(issue);
}
function getHighestDocsQualitySeverity(issues) {
  if (issues.some((issue) => issue.severity === "error")) return "error";
  if (issues.some((issue) => issue.severity === "warning")) return "warning";
  if (issues.some((issue) => issue.severity === "info")) return "info";
  return null;
}
function validateAGGridTableDocsQuality(input) {
  const issues = [];
  const fileSet = new Set(input.files);
  const scripts = input.packageScripts ?? {};
  const devDependencies = input.devDependencies ?? {};
  for (const file of input.requiredFiles ?? DEFAULT_REQUIRED_FILES2) {
    if (!fileSet.has(file)) {
      pushIssue3(issues, {
        code: "DOCS_FILE_MISSING",
        severity: "error",
        message: `Required documentation/demo file is missing: ${file}.`,
        suggestion: "Keep Storybook configuration, stories and release docs together with the package source."
      });
    }
  }
  for (const script of input.requiredScripts ?? DEFAULT_REQUIRED_SCRIPTS2) {
    if (!scripts[script]) {
      pushIssue3(issues, {
        code: "DOCS_SCRIPT_MISSING",
        severity: "warning",
        message: `package.json is missing docs script "${script}".`,
        suggestion: "Expose storybook, build:storybook and quality:docs scripts for developer onboarding and CI checks."
      });
    }
  }
  for (const dependency of input.requiredDevDependencies ?? DEFAULT_REQUIRED_DEV_DEPENDENCIES) {
    if (!devDependencies[dependency]) {
      pushIssue3(issues, {
        code: "DOCS_DEV_DEPENDENCY_MISSING",
        severity: dependency === "@storybook/addon-a11y" ? "error" : "warning",
        message: `package.json is missing documentation dev dependency "${dependency}".`,
        suggestion: "Declare Storybook/Vite dependencies explicitly so the package docs build is reproducible."
      });
    }
  }
  const storyFile = Array.from(fileSet).find((file) => file.endsWith("AGGridTable.stories.tsx"));
  if (!storyFile) {
    pushIssue3(issues, {
      code: "PRIMARY_STORY_MISSING",
      severity: "error",
      message: "No primary AGGridTable Storybook story was found.",
      suggestion: "Add stories/AGGridTable.stories.tsx with default, empty, error and observability examples."
    });
  }
  const highestSeverity = getHighestDocsQualitySeverity(issues);
  return {
    ok: highestSeverity !== "error",
    highestSeverity,
    issues
  };
}
function formatDocsQualityIssues(issues) {
  return issues.map((issue) => {
    const suffix = issue.suggestion ? ` Suggestion: ${issue.suggestion}` : "";
    return `${issue.severity.toUpperCase()} ${issue.code}: ${issue.message}${suffix}`;
  });
}

// accessibilityQuality.ts
var DEFAULT_REQUIRED_FILES3 = [
  ".storybook/preview.ts",
  "stories/AGGridTable.stories.tsx",
  "ACCESSIBILITY-CHECKLIST.md",
  "TEST-AUTOMATION.md",
  "README-STAGE-13.md",
  "playwright.config.ts",
  "tests/e2e/ag-grid-table.a11y.spec.ts"
];
var DEFAULT_REQUIRED_SCRIPTS3 = ["test:e2e", "test:a11y", "quality:a11y"];
var DEFAULT_REQUIRED_DEV_DEPENDENCIES2 = ["@playwright/test", "@axe-core/playwright", "@storybook/addon-a11y"];
function pushIssue4(issues, issue) {
  const key = `${issue.code}:${issue.message}`;
  if (!issues.some((item) => `${item.code}:${item.message}` === key)) issues.push(issue);
}
function getHighestAccessibilityQualitySeverity(issues) {
  if (issues.some((issue) => issue.severity === "error")) return "error";
  if (issues.some((issue) => issue.severity === "warning")) return "warning";
  if (issues.some((issue) => issue.severity === "info")) return "info";
  return null;
}
function validateAGGridTableAccessibilityQuality(input) {
  const issues = [];
  const fileSet = new Set(input.files);
  const scripts = input.packageScripts ?? {};
  const devDependencies = input.devDependencies ?? {};
  for (const file of input.requiredFiles ?? DEFAULT_REQUIRED_FILES3) {
    if (!fileSet.has(file)) {
      pushIssue4(issues, {
        code: "A11Y_FILE_MISSING",
        severity: "error",
        message: `Required accessibility/test automation file is missing: ${file}.`,
        suggestion: "Keep the accessibility checklist, Playwright config and axe smoke spec versioned with the package."
      });
    }
  }
  for (const script of input.requiredScripts ?? DEFAULT_REQUIRED_SCRIPTS3) {
    if (!scripts[script]) {
      pushIssue4(issues, {
        code: "A11Y_SCRIPT_MISSING",
        severity: "error",
        message: `package.json is missing accessibility script "${script}".`,
        suggestion: "Expose repeatable scripts for local QA and CI, such as quality:a11y and test:a11y."
      });
    }
  }
  for (const dependency of input.requiredDevDependencies ?? DEFAULT_REQUIRED_DEV_DEPENDENCIES2) {
    if (!devDependencies[dependency]) {
      pushIssue4(issues, {
        code: "A11Y_DEV_DEPENDENCY_MISSING",
        severity: "error",
        message: `package.json is missing accessibility dev dependency "${dependency}".`,
        suggestion: "Declare Playwright, axe and Storybook a11y dependencies explicitly for reproducible test runs."
      });
    }
  }
  if (input.storybookPreviewSource && !input.storybookPreviewSource.includes("@storybook/addon-a11y") && !input.storybookPreviewSource.includes("a11y")) {
    pushIssue4(issues, {
      code: "STORYBOOK_A11Y_NOT_CONFIGURED",
      severity: "error",
      message: "Storybook preview does not appear to configure accessibility checks.",
      suggestion: "Keep the Storybook a11y addon enabled and configure axe rules at the preview level."
    });
  }
  if (input.storySource) {
    for (const storyName of ["Default", "EnglishRuntimeQuality", "KeyboardAndA11yReview"]) {
      if (!input.storySource.includes(`export const ${storyName}`)) {
        pushIssue4(issues, {
          code: "A11Y_STORY_MISSING",
          severity: storyName === "KeyboardAndA11yReview" ? "error" : "warning",
          message: `Storybook is missing the ${storyName} story required for accessibility review.`,
          suggestion: "Add a dedicated KeyboardAndA11yReview story with controls, selection and layout actions enabled."
        });
      }
    }
    for (const token of ["aria-label", "showLayoutControls", "withSavedViews", "getRowId"]) {
      if (!input.storySource.includes(token)) {
        pushIssue4(issues, {
          code: "A11Y_STORY_COVERAGE_GAP",
          severity: "warning",
          message: `Storybook accessibility coverage does not demonstrate "${token}".`,
          suggestion: "Make the review story exercise keyboard-visible controls, stable row ids, saved views and layout actions."
        });
      }
    }
  }
  if (input.checklistSource) {
    for (const token of ["Keyboard", "Screen reader", "RTL", "Focus", "axe"]) {
      if (!input.checklistSource.includes(token)) {
        pushIssue4(issues, {
          code: "A11Y_CHECKLIST_TOPIC_MISSING",
          severity: "warning",
          message: `Accessibility checklist is missing review topic: ${token}.`,
          suggestion: "Keep manual QA topics explicit so product teams do not rely only on automated axe checks."
        });
      }
    }
  }
  const highestSeverity = getHighestAccessibilityQualitySeverity(issues);
  return {
    ok: highestSeverity !== "error",
    highestSeverity,
    issues
  };
}
function formatAccessibilityQualityIssues(issues) {
  return issues.map((issue) => {
    const suffix = issue.suggestion ? ` Suggestion: ${issue.suggestion}` : "";
    return `${issue.severity.toUpperCase()} ${issue.code}: ${issue.message}${suffix}`;
  });
}

// version.ts
var AG_GRID_TABLE_VERSION = "1.0.0-rc.9";
var AG_GRID_TABLE_STAGE = "stable-release-candidate";
var AG_GRID_TABLE_COMPATIBILITY = {
  react: ">=18",
  agGridCommunity: ">=32",
  agGridReact: ">=32",
  agGridEnterprise: ">=32",
  agChartsEnterprise: ">=10",
  typescript: ">=5.2",
  playwright: ">=1.45",
  axeCorePlaywright: ">=4.10",
  node: ">=20",
  npm: ">=10",
  npmProvenance: true,
  resizeObserver: "recommended",
  runtimeQualityGate: true,
  serverSideRowModel: true,
  largeDataQualityGate: true,
  designSystemQualityGate: true,
  themingTokens: true,
  rtlThemeHardening: true,
  backendIntegrationQualityGate: true,
  savedViewsBackendSync: true,
  preferencesBackendSync: true,
  telemetryBackendBatching: true,
  performanceBenchmarking: true,
  benchmarkQualityGate: true,
  benchmarkReportFormatting: true,
  stableReleaseCandidate: true,
  apiStabilityPolicy: true,
  migrationGuideFinalized: true,
  releaseCandidateQualityGate: true,
  finalReleaseReadiness: true,
  finalReleasePromotionManifest: true,
  pivotAnalyticsReady: true,
  pivotAccumulatorEngine: true,
  pivotDrillDownIndex: true,
  pivotJsonExport: true,
  pivotAsyncWorkerReady: true,
  pivotWorkerFallback: true,
  pivotCancellableCompute: true,
  pivotComputeStatus: true,
  pivotServerSideReady: true,
  pivotBackendQueryContract: true,
  pivotServerSideFetchAdapter: true,
  pivotServerSideResultValidation: true,
  themeAwareGridChrome: true,
  themeAwarePivotToolPanel: true,
  fullscreenCustomPivotByDefault: true,
  rtlLeftSidePivotActions: true,
  persianNativeSideBarLabels: true,
  customPivotEnterpriseFullscreen: true,
  customPivotAgGridMatrix: true,
  professionalPivotDrillDownGrid: true,
  customPivotShortcutUiRemoved: true,
  pivotHeatmapInitializationFixed: true,
  smartAutoFitColumnsAfterActions: true,
  autoSizeHeadersOnLoad: true,
  stableNonJumpyAutoFit: true,
  persianAutoSizeMenuLabels: true,
  customPivotStableEnterpriseUx: true,
  stableResponsiveNonJumpyLayout: true,
  conservativeAutoFitByDefault: true,
  persianColumnChooserMenuLabel: true,
  containerAwareResponsiveScale: true,
  responsiveExplicitHeights: true,
  responsiveColumnWidthScaling: true
};
function getAGGridTablePackageInfo() {
  return {
    name: "@nikan/ag-grid-table",
    version: AG_GRID_TABLE_VERSION,
    stage: AG_GRID_TABLE_STAGE,
    compatibility: AG_GRID_TABLE_COMPATIBILITY,
    build: {
      format: ["esm", "cjs"],
      declarations: true,
      sideEffects: [
        "ag-grid-community/styles/ag-grid.css",
        "ag-grid-community/styles/ag-theme-alpine.css",
        "AG Grid module registration",
        "AG Grid Enterprise license configuration"
      ]
    }
  };
}

// securityQuality.ts
var DEFAULT_REQUIRED_FILES4 = [
  "SECURITY.md",
  "DEPENDENCY-POLICY.md",
  "LICENSE-COMPLIANCE.md",
  "SUPPLY-CHAIN-SECURITY.md",
  "SECURITY-AUDIT-CHECKLIST.md",
  "README-STAGE-14.md",
  "scripts/check-security.mjs",
  "scripts/generate-sbom.mjs",
  ".github/workflows/ag-grid-table-ci.yml",
  ".github/workflows/ag-grid-table-publish.yml",
  ".npmrc.example",
  ".github/dependabot.yml"
];
var DEFAULT_REQUIRED_SCRIPTS4 = [
  "quality:security",
  "security:sbom",
  "security:audit",
  "audit:prod"
];
var FORBIDDEN_DEPENDENCY_RANGES = ["*", "latest", "next"];
function pushIssue5(issues, issue) {
  const key = `${issue.code}:${issue.message}`;
  if (!issues.some((item) => `${item.code}:${item.message}` === key)) issues.push(issue);
}
function isRiskyDependencyRange(range) {
  if (!range) return true;
  const normalized = range.trim().toLowerCase();
  if (FORBIDDEN_DEPENDENCY_RANGES.includes(normalized)) return true;
  if (normalized.includes("file:") || normalized.includes("git+") || normalized.includes("github:")) return true;
  return false;
}
function checkDependencyMap(issues, dependencies, dependencyKind) {
  for (const [name, range] of Object.entries(dependencies ?? {})) {
    if (isRiskyDependencyRange(range)) {
      pushIssue5(issues, {
        code: "RISKY_DEPENDENCY_RANGE",
        severity: "error",
        message: `${dependencyKind} "${name}" uses risky range "${range}".`,
        suggestion: "Use explicit semver ranges and avoid latest, wildcard, file and git dependencies in publishable packages."
      });
    }
  }
}
function getHighestSecurityQualitySeverity(issues) {
  if (issues.some((issue) => issue.severity === "error")) return "error";
  if (issues.some((issue) => issue.severity === "warning")) return "warning";
  if (issues.some((issue) => issue.severity === "info")) return "info";
  return null;
}
function validateAGGridTableSecurityQuality(input) {
  const issues = [];
  const fileSet = new Set(input.files);
  const packageJson = input.packageJson ?? {};
  const scripts = packageJson.scripts ?? {};
  for (const file of input.requiredFiles ?? DEFAULT_REQUIRED_FILES4) {
    if (!fileSet.has(file)) {
      pushIssue5(issues, {
        code: "SECURITY_FILE_MISSING",
        severity: "error",
        message: `Required security/supply-chain file is missing: ${file}.`,
        suggestion: "Keep security policy, dependency policy, license compliance and audit checklist versioned with the package."
      });
    }
  }
  for (const script of input.requiredScripts ?? DEFAULT_REQUIRED_SCRIPTS4) {
    if (!scripts[script]) {
      pushIssue5(issues, {
        code: "SECURITY_SCRIPT_MISSING",
        severity: "error",
        message: `package.json is missing security script "${script}".`,
        suggestion: "Expose repeatable security checks for local development and CI."
      });
    }
  }
  if (packageJson.private === true) {
    pushIssue5(issues, {
      code: "PRIVATE_PACKAGE_NOT_PUBLISHABLE",
      severity: "error",
      message: "package.json private=true blocks controlled internal publishing.",
      suggestion: 'Use private=false with publishConfig.access="restricted" for private registry packages.'
    });
  }
  if (packageJson.publishConfig?.access !== "restricted") {
    pushIssue5(issues, {
      code: "RESTRICTED_PUBLISHING_NOT_CONFIGURED",
      severity: "error",
      message: "publishConfig.access is not set to restricted.",
      suggestion: "Keep internal packages restricted unless the security review explicitly approves public distribution."
    });
  }
  if (packageJson.publishConfig?.provenance !== true) {
    pushIssue5(issues, {
      code: "NPM_PROVENANCE_DISABLED",
      severity: "error",
      message: "publishConfig.provenance is not enabled.",
      suggestion: "Enable npm provenance and publish through an OIDC-capable CI workflow."
    });
  }
  if (packageJson.license !== "UNLICENSED") {
    pushIssue5(issues, {
      code: "LICENSE_NOT_INTERNAL_ONLY",
      severity: "warning",
      message: `package.json license is "${packageJson.license ?? "missing"}" instead of UNLICENSED.`,
      suggestion: "Use UNLICENSED for closed internal packages or attach a reviewed redistributable license."
    });
  }
  if (!packageJson.engines?.node?.includes("20")) {
    pushIssue5(issues, {
      code: "NODE_ENGINE_POLICY_GAP",
      severity: "warning",
      message: "package.json engines.node does not clearly require Node.js 20 or newer.",
      suggestion: "Keep Node.js 20+ as the minimum supported runtime for CI and release tooling."
    });
  }
  if (!packageJson.engines?.npm?.includes("10")) {
    pushIssue5(issues, {
      code: "NPM_ENGINE_POLICY_GAP",
      severity: "warning",
      message: "package.json engines.npm does not clearly require npm 10 or newer.",
      suggestion: "Keep npm 10+ as the minimum supported release client for provenance-aware publishing."
    });
  }
  checkDependencyMap(issues, packageJson.dependencies, "dependency");
  checkDependencyMap(issues, packageJson.devDependencies, "devDependency");
  checkDependencyMap(issues, packageJson.peerDependencies, "peerDependency");
  checkDependencyMap(issues, packageJson.optionalDependencies, "optionalDependency");
  for (const sourceFile of input.sourceFiles ?? []) {
    const source = sourceFile.source;
    if (/LicenseManager\.setLicenseKey\([`'"][^)]{20,}/.test(source) && !sourceFile.path.endsWith("agGridLicense.ts")) {
      pushIssue5(issues, {
        code: "HARDCODED_AG_GRID_LICENSE",
        severity: "error",
        message: `Potential hardcoded AG Grid Enterprise license key found in ${sourceFile.path}.`,
        suggestion: "Read the license key from NEXT_PUBLIC_AG_GRID_LICENSE_KEY through agGridLicense.ts only."
      });
    }
    if (/dangerouslySetInnerHTML\s*=/.test(source)) {
      pushIssue5(issues, {
        code: "UNSAFE_HTML_RENDERING",
        severity: "error",
        message: `dangerouslySetInnerHTML is used in ${sourceFile.path}.`,
        suggestion: "Prefer ReactNode renderers; sanitize trusted HTML with a dedicated reviewed helper only when unavoidable."
      });
    }
    if (/\beval\s*\(/.test(source) || /new\s+Function\s*\(/.test(source)) {
      pushIssue5(issues, {
        code: "DYNAMIC_CODE_EXECUTION",
        severity: "error",
        message: `Dynamic code execution pattern found in ${sourceFile.path}.`,
        suggestion: "Avoid eval and Function constructors in UI packages."
      });
    }
  }
  if (input.ciWorkflowSource && !input.ciWorkflowSource.includes("quality:security")) {
    pushIssue5(issues, {
      code: "CI_SECURITY_GATE_MISSING",
      severity: "error",
      message: "CI workflow does not run quality:security.",
      suggestion: "Run the security quality gate on pull requests and release branches."
    });
  }
  if (input.publishWorkflowSource) {
    for (const token of ["id-token: write", "--provenance", "NPM_TOKEN"]) {
      if (!input.publishWorkflowSource.includes(token)) {
        pushIssue5(issues, {
          code: "PUBLISH_WORKFLOW_HARDENING_GAP",
          severity: token === "--provenance" ? "error" : "warning",
          message: `Publish workflow is missing hardening token: ${token}.`,
          suggestion: "Keep OIDC/provenance and scoped npm token configuration explicit in the release workflow."
        });
      }
    }
  }
  if (input.npmrcExampleSource && !input.npmrcExampleSource.includes("@nikan:registry=")) {
    pushIssue5(issues, {
      code: "NPMRC_SCOPE_MISSING",
      severity: "error",
      message: ".npmrc.example does not document the @nikan registry scope.",
      suggestion: "Document registry scope setup for consumers and publishers."
    });
  }
  if (input.securitySource) {
    for (const token of ["Supported versions", "Reporting", "AG Grid Enterprise license"]) {
      if (!input.securitySource.includes(token)) {
        pushIssue5(issues, {
          code: "SECURITY_POLICY_TOPIC_MISSING",
          severity: "warning",
          message: `SECURITY.md is missing topic: ${token}.`,
          suggestion: "Keep vulnerability reporting, support window and license handling documented."
        });
      }
    }
  }
  if (input.dependencyPolicySource) {
    for (const token of ["No latest", "peerDependencies", "npm audit", "Dependabot"]) {
      if (!input.dependencyPolicySource.includes(token)) {
        pushIssue5(issues, {
          code: "DEPENDENCY_POLICY_TOPIC_MISSING",
          severity: "warning",
          message: `DEPENDENCY-POLICY.md is missing topic: ${token}.`,
          suggestion: "Document version range rules, audit cadence and dependency ownership."
        });
      }
    }
  }
  if (input.licenseComplianceSource) {
    for (const token of ["UNLICENSED", "AG Grid Enterprise", "third-party"]) {
      if (!input.licenseComplianceSource.includes(token)) {
        pushIssue5(issues, {
          code: "LICENSE_COMPLIANCE_TOPIC_MISSING",
          severity: "warning",
          message: `LICENSE-COMPLIANCE.md is missing topic: ${token}.`,
          suggestion: "Document package license, commercial AG Grid requirements and third-party license review."
        });
      }
    }
  }
  if (input.supplyChainSecuritySource) {
    for (const token of ["provenance", "npm pack --dry-run", "SBOM", "rollback"]) {
      if (!input.supplyChainSecuritySource.includes(token)) {
        pushIssue5(issues, {
          code: "SUPPLY_CHAIN_TOPIC_MISSING",
          severity: "warning",
          message: `SUPPLY-CHAIN-SECURITY.md is missing topic: ${token}.`,
          suggestion: "Document artifact verification, SBOM generation, provenance and rollback guidance."
        });
      }
    }
  }
  const highestSeverity = getHighestSecurityQualitySeverity(issues);
  return {
    ok: highestSeverity !== "error",
    highestSeverity,
    issues
  };
}
function formatSecurityQualityIssues(issues) {
  return issues.map((issue) => {
    const suffix = issue.suggestion ? ` Suggestion: ${issue.suggestion}` : "";
    return `${issue.severity.toUpperCase()} ${issue.code}: ${issue.message}${suffix}`;
  });
}

// performanceBenchmark.ts
var DEFAULT_VISIBLE_COLUMNS = 24;
var BYTES_PER_CELL_ESTIMATE = 72;
var BASE_RENDER_MS = 180;
var ROW_RENDER_FACTOR_MS = 0.018;
var CELL_RENDER_FACTOR_MS = 35e-4;
var CUSTOM_RENDERER_FACTOR_MS = 0.09;
var LARGE_CLIENT_ROW_THRESHOLD = 5e3;
var VERY_LARGE_CLIENT_ROW_THRESHOLD = 5e4;
var MEMORY_WARNING_MB = 128;
var MEMORY_ERROR_MB = 512;
function finiteNumber(value, fallback) {
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : fallback;
}
function clampPositiveInteger(value, fallback) {
  return Math.max(0, Math.floor(finiteNumber(value, fallback)));
}
function getProfile(rowCount, rowModelType) {
  if (rowModelType === "serverSide") return "server-side";
  if (rowCount >= VERY_LARGE_CLIENT_ROW_THRESHOLD) return "very-large";
  if (rowCount >= LARGE_CLIENT_ROW_THRESHOLD) return "large";
  if (rowCount >= 1e3) return "medium";
  return "small";
}
function getHighestBenchmarkSeverity(issues) {
  if (issues.some((issue) => issue.severity === "error")) return "error";
  if (issues.some((issue) => issue.severity === "warning")) return "warning";
  if (issues.some((issue) => issue.severity === "info")) return "info";
  return null;
}
function estimateAGGridInitialRenderMs(scenario) {
  if (typeof scenario.estimatedInitialRenderMs === "number") return Math.max(0, Math.round(scenario.estimatedInitialRenderMs));
  const rowCount = clampPositiveInteger(scenario.rowCount, 0);
  const columnCount = clampPositiveInteger(scenario.visibleColumnCount ?? scenario.columnCount, DEFAULT_VISIBLE_COLUMNS);
  const rendererColumnCount = clampPositiveInteger(scenario.customRendererColumnCount, 0);
  const rendererCost = Math.max(0, finiteNumber(scenario.averageCellRendererCostMs, 0));
  const visibleCellCount = rowCount * Math.max(1, Math.min(columnCount, scenario.columnCount || columnCount));
  return Math.round(
    BASE_RENDER_MS + rowCount * ROW_RENDER_FACTOR_MS + visibleCellCount * CELL_RENDER_FACTOR_MS + rowCount * rendererColumnCount * (CUSTOM_RENDERER_FACTOR_MS + rendererCost)
  );
}
function estimateAGGridClientMemoryMb(rowCount, columnCount) {
  const cellCount = clampPositiveInteger(rowCount, 0) * clampPositiveInteger(columnCount, 0);
  return Math.round(cellCount * BYTES_PER_CELL_ESTIMATE / (1024 * 1024));
}
function evaluateAGGridBenchmarkScenario(scenario) {
  const rowCount = clampPositiveInteger(scenario.rowCount, 0);
  const columnCount = clampPositiveInteger(scenario.columnCount, 0);
  const rowModelType = scenario.rowModelType ?? "clientSide";
  const visibleColumnCount = Math.max(1, Math.min(
    columnCount || DEFAULT_VISIBLE_COLUMNS,
    clampPositiveInteger(scenario.visibleColumnCount, Math.min(columnCount || DEFAULT_VISIBLE_COLUMNS, DEFAULT_VISIBLE_COLUMNS))
  ));
  const cellCount = rowCount * columnCount;
  const visibleCellCount = rowCount * visibleColumnCount;
  const estimatedInitialRenderMs = estimateAGGridInitialRenderMs({ ...scenario, visibleColumnCount });
  const estimatedClientMemoryMb = estimateAGGridClientMemoryMb(rowCount, columnCount);
  const customRendererColumnCount = clampPositiveInteger(scenario.customRendererColumnCount, 0);
  const rendererCostScore = Math.round(rowCount * customRendererColumnCount * Math.max(1e-3, finiteNumber(scenario.averageCellRendererCostMs, 0.02)));
  const recommendedRowModelType = rowCount >= LARGE_CLIENT_ROW_THRESHOLD ? "serverSide" : "clientSide";
  const issues = [];
  for (const budgetWarning of evaluateAGGridPerformanceBudget({
    rowCount,
    columnCount,
    cellCount,
    initialRenderMs: estimatedInitialRenderMs
  }, scenario.performanceBudget)) {
    issues.push({
      code: budgetWarning.code,
      severity: "warning",
      message: budgetWarning.message,
      suggestion: budgetWarning.suggestion,
      actual: budgetWarning.actual,
      budget: budgetWarning.budget
    });
  }
  if (rowModelType === "clientSide" && rowCount >= VERY_LARGE_CLIENT_ROW_THRESHOLD) {
    issues.push({
      code: "CLIENT_SIDE_VERY_LARGE_DATASET",
      severity: "error",
      message: `Client-side mode is not recommended for ${rowCount.toLocaleString("en-US")} rows.`,
      suggestion: "Use server-side row model with backend pagination/block loading before release.",
      actual: rowCount,
      budget: VERY_LARGE_CLIENT_ROW_THRESHOLD
    });
  } else if (rowModelType === "clientSide" && rowCount >= LARGE_CLIENT_ROW_THRESHOLD) {
    issues.push({
      code: "CLIENT_SIDE_LARGE_DATASET",
      severity: "warning",
      message: `Client-side mode may become expensive for ${rowCount.toLocaleString("en-US")} rows.`,
      suggestion: "Benchmark real renderers and consider server-side row model for this scenario.",
      actual: rowCount,
      budget: LARGE_CLIENT_ROW_THRESHOLD
    });
  }
  if (estimatedClientMemoryMb >= MEMORY_ERROR_MB) {
    issues.push({
      code: "CLIENT_MEMORY_ERROR_BUDGET_EXCEEDED",
      severity: rowModelType === "clientSide" ? "error" : "warning",
      message: `Estimated client memory footprint is about ${estimatedClientMemoryMb}MB.`,
      suggestion: "Reduce default visible columns, avoid keeping full datasets in React state, and use server-side blocks.",
      actual: estimatedClientMemoryMb,
      budget: MEMORY_ERROR_MB
    });
  } else if (estimatedClientMemoryMb >= MEMORY_WARNING_MB) {
    issues.push({
      code: "CLIENT_MEMORY_WARNING_BUDGET_EXCEEDED",
      severity: "warning",
      message: `Estimated client memory footprint is about ${estimatedClientMemoryMb}MB.`,
      suggestion: "Validate this scenario on low-memory devices and consider server-side mode.",
      actual: estimatedClientMemoryMb,
      budget: MEMORY_WARNING_MB
    });
  }
  if ((scenario.deviceMemoryGb ?? 8) <= 4 && estimatedClientMemoryMb >= 96) {
    issues.push({
      code: "LOW_MEMORY_DEVICE_RISK",
      severity: "warning",
      message: "This benchmark scenario may be risky on devices with 4GB RAM or less.",
      suggestion: "Use a smaller default page/block size and avoid heavy cell renderers on low-memory devices.",
      actual: scenario.deviceMemoryGb,
      budget: 4
    });
  }
  if (customRendererColumnCount >= 6 && rowModelType === "clientSide") {
    issues.push({
      code: "HEAVY_RENDERER_SURFACE",
      severity: "warning",
      message: `${customRendererColumnCount} custom-renderer columns are enabled in a client-side scenario.`,
      suggestion: "Memoize renderers, avoid inline functions, and keep renderer output lightweight.",
      actual: customRendererColumnCount,
      budget: 5
    });
  }
  const highestSeverity = getHighestBenchmarkSeverity(issues);
  return {
    name: scenario.name,
    profile: getProfile(rowCount, rowModelType),
    rowModelType,
    rowCount,
    columnCount,
    visibleColumnCount,
    cellCount,
    visibleCellCount,
    estimatedInitialRenderMs,
    estimatedClientMemoryMb,
    rendererCostScore,
    recommendedRowModelType,
    highestSeverity,
    ok: highestSeverity !== "error",
    issues
  };
}
function runAGGridBenchmarkSuite(scenarios) {
  const results = scenarios.map(evaluateAGGridBenchmarkScenario);
  const highestSeverity = getHighestBenchmarkSeverity(results.flatMap((result) => result.issues));
  const heaviest = [...results].sort((a, b) => b.estimatedInitialRenderMs - a.estimatedInitialRenderMs)[0];
  return {
    ok: highestSeverity !== "error",
    highestSeverity,
    results,
    summary: {
      totalScenarios: results.length,
      errorCount: results.reduce((count, result) => count + result.issues.filter((issue) => issue.severity === "error").length, 0),
      warningCount: results.reduce((count, result) => count + result.issues.filter((issue) => issue.severity === "warning").length, 0),
      maxEstimatedInitialRenderMs: Math.max(0, ...results.map((result) => result.estimatedInitialRenderMs)),
      maxEstimatedClientMemoryMb: Math.max(0, ...results.map((result) => result.estimatedClientMemoryMb)),
      heaviestScenarioName: heaviest?.name
    }
  };
}
function formatAGGridBenchmarkResult(result) {
  const header = `${result.name}: ${result.rowCount.toLocaleString("en-US")} rows \xD7 ${result.columnCount.toLocaleString("en-US")} columns, estimated ${result.estimatedInitialRenderMs}ms initial readiness, ~${result.estimatedClientMemoryMb}MB client memory.`;
  const issueLines = result.issues.map((issue) => {
    const suggestion = issue.suggestion ? ` Suggestion: ${issue.suggestion}` : "";
    return `${issue.severity.toUpperCase()} ${issue.code}: ${issue.message}${suggestion}`;
  });
  return [header, ...issueLines];
}
function formatAGGridBenchmarkSuite(result) {
  return [
    `Benchmark suite: ${result.summary.totalScenarios} scenarios, ${result.summary.errorCount} errors, ${result.summary.warningCount} warnings.`,
    `Heaviest scenario: ${result.summary.heaviestScenarioName ?? "n/a"} (${result.summary.maxEstimatedInitialRenderMs}ms, ~${result.summary.maxEstimatedClientMemoryMb}MB).`,
    ...result.results.flatMap((scenario) => formatAGGridBenchmarkResult(scenario))
  ];
}
function createStandardAGGridBenchmarkScenarios(overrides = {}) {
  return [
    { name: "Small interactive table", rowCount: 250, columnCount: 12, visibleColumnCount: 12, ...overrides },
    { name: "Medium operational dashboard", rowCount: 2500, columnCount: 24, visibleColumnCount: 18, ...overrides },
    { name: "Large client-side stress scenario", rowCount: 1e4, columnCount: 36, visibleColumnCount: 24, customRendererColumnCount: 4, ...overrides },
    { name: "Very large server-side scenario", rowCount: 1e5, columnCount: 48, visibleColumnCount: 24, rowModelType: "serverSide", ...overrides }
  ];
}

// releaseCandidateQuality.ts
var DEFAULT_REQUIRED_DOCS = [
  "README-STAGE-20.md",
  "RELEASE-NOTES-1.0.0-rc.4.md",
  "MIGRATION-1.0.0-rc.4.md",
  "RC-ACCEPTANCE-CHECKLIST.md",
  "API-STABILITY.md"
];
var DEFAULT_REQUIRED_QUALITY_SCRIPTS = [
  "quality:package",
  "quality:api",
  "quality:docs",
  "quality:a11y",
  "quality:security",
  "quality:runtime",
  "quality:large-data",
  "quality:design",
  "quality:backend",
  "quality:performance",
  "quality:rc"
];
var DEFAULT_PUBLIC_API_TOKENS = [
  "AGGridTable",
  "useAGGridData",
  "validateAGGridConfig",
  "validateAGGridRuntimeIntegration",
  "evaluateAGGridLargeDataReadiness",
  "resolveAGGridTableDesignOptions",
  "evaluateAGGridBackendIntegrationReadiness",
  "evaluateAGGridBenchmarkScenario",
  "validateAGGridTableReleaseCandidate"
];
function pushIssue6(issues, issue) {
  const key = `${issue.code}:${issue.message}`;
  if (!issues.some((existing) => `${existing.code}:${existing.message}` === key)) issues.push(issue);
}
function getReleaseCandidateVersionChannel(version) {
  if (!version) return "unknown";
  if (/^\d+\.\d+\.\d+$/.test(version)) return "stable";
  if (/^\d+\.\d+\.\d+-rc\.\d+$/.test(version)) return "rc";
  if (/^\d+\.\d+\.\d+-stage\.\d+$/.test(version)) return "stage";
  return "unknown";
}
function getHighestReleaseCandidateSeverity(issues) {
  if (issues.some((issue) => issue.severity === "error")) return "error";
  if (issues.some((issue) => issue.severity === "warning")) return "warning";
  if (issues.some((issue) => issue.severity === "info")) return "info";
  return null;
}
function textIncludesAll(text, tokens) {
  if (!text) return false;
  return tokens.every((token) => text.includes(token));
}
function validateAGGridTableReleaseCandidate(input) {
  const issues = [];
  const packageJson = input.packageJson ?? {};
  const version = packageJson.version;
  const channel = getReleaseCandidateVersionChannel(version);
  const expectedVersion = input.expectedVersion ?? "1.0.0-rc.4";
  const expectedStage = input.expectedStage ?? "stable-release-candidate";
  const files = packageJson.files ?? [];
  const scripts = packageJson.scripts ?? {};
  if (packageJson.name !== "@nikan/ag-grid-table") {
    pushIssue6(issues, {
      code: "RC_PACKAGE_NAME_NOT_LOCKED",
      severity: "error",
      message: `Release candidate package name must be @nikan/ag-grid-table; got ${packageJson.name ?? "missing"}.`,
      suggestion: "Do not rename the package between RC validation and internal publish."
    });
  }
  if (version !== expectedVersion) {
    pushIssue6(issues, {
      code: "RC_VERSION_NOT_LOCKED",
      severity: "error",
      message: `Release candidate version must be ${expectedVersion}; got ${version ?? "missing"}.`,
      suggestion: "Update package.json and version.ts together before cutting the RC artifact."
    });
  }
  if (input.sourceVersion && input.sourceVersion !== version) {
    pushIssue6(issues, {
      code: "RC_SOURCE_VERSION_MISMATCH",
      severity: "error",
      message: `version.ts source version ${input.sourceVersion} does not match package.json ${version ?? "missing"}.`,
      suggestion: "Keep AG_GRID_TABLE_VERSION synchronized with package.json."
    });
  }
  if (input.sourceStage !== expectedStage) {
    pushIssue6(issues, {
      code: "RC_STAGE_NOT_LOCKED",
      severity: "error",
      message: `Release candidate stage must be ${expectedStage}; got ${input.sourceStage ?? "missing"}.`,
      suggestion: "Set AG_GRID_TABLE_STAGE to stable-release-candidate."
    });
  }
  if (channel !== "rc") {
    pushIssue6(issues, {
      code: "RC_VERSION_CHANNEL_INVALID",
      severity: "error",
      message: `Version ${version ?? "missing"} is not an rc semver channel.`,
      suggestion: "Use a version such as 1.0.0-rc.4 before the final stable tag."
    });
  }
  if (packageJson.publishConfig?.access !== "restricted") {
    pushIssue6(issues, {
      code: "RC_PUBLISH_ACCESS_NOT_RESTRICTED",
      severity: "error",
      message: "Release candidate publishConfig.access must be restricted.",
      suggestion: "Keep internal distribution controlled through the private registry."
    });
  }
  if (packageJson.publishConfig?.provenance !== true) {
    pushIssue6(issues, {
      code: "RC_PUBLISH_PROVENANCE_DISABLED",
      severity: "warning",
      message: "Release candidate publishConfig.provenance is not enabled.",
      suggestion: "Enable provenance for traceable CI publishing."
    });
  }
  for (const scriptName of input.requiredQualityScripts ?? DEFAULT_REQUIRED_QUALITY_SCRIPTS) {
    if (!scripts[scriptName]) {
      pushIssue6(issues, {
        code: "RC_QUALITY_SCRIPT_MISSING",
        severity: "error",
        message: `Release candidate is missing quality script ${scriptName}.`,
        suggestion: "All quality gates must remain runnable before promotion to stable."
      });
    }
  }
  if (!scripts["quality:release"]?.includes("quality:rc")) {
    pushIssue6(issues, {
      code: "RC_GATE_NOT_WIRED",
      severity: "error",
      message: "quality:release does not include quality:rc.",
      suggestion: "Wire the RC quality gate into the aggregate release script."
    });
  }
  for (const docName of input.requiredDocs ?? DEFAULT_REQUIRED_DOCS) {
    if (!files.includes(docName)) {
      pushIssue6(issues, {
        code: "RC_DOC_NOT_PACKAGED",
        severity: "warning",
        message: `Release candidate documentation is not included in package files: ${docName}.`,
        suggestion: "Include RC release notes, migration and acceptance documentation in package.json files."
      });
    }
  }
  if (!textIncludesAll(input.changelog, ["1.0.0-rc.4", "Stable Release Candidate"])) {
    pushIssue6(issues, {
      code: "RC_CHANGELOG_NOT_FINALIZED",
      severity: "warning",
      message: "CHANGELOG.md does not include the RC entry with a stable release-candidate heading.",
      suggestion: "Document final RC scope and validation status at the top of CHANGELOG.md."
    });
  }
  if (!textIncludesAll(input.releaseNotes, ["Release notes", "Known limitations", "Promotion criteria"])) {
    pushIssue6(issues, {
      code: "RC_RELEASE_NOTES_INCOMPLETE",
      severity: "warning",
      message: "RC release notes are missing required sections.",
      suggestion: "Include release notes, known limitations and promotion criteria for release managers."
    });
  }
  if (!textIncludesAll(input.migrationGuide, ["Migration", "Breaking changes", "Upgrade checklist"])) {
    pushIssue6(issues, {
      code: "RC_MIGRATION_GUIDE_INCOMPLETE",
      severity: "warning",
      message: "RC migration guide is missing required sections.",
      suggestion: "Document breaking-change expectations and upgrade checklist before adoption."
    });
  }
  if (!textIncludesAll(input.acceptanceChecklist, ["Build", "Runtime", "Accessibility", "Security", "Performance"])) {
    pushIssue6(issues, {
      code: "RC_ACCEPTANCE_CHECKLIST_INCOMPLETE",
      severity: "warning",
      message: "RC acceptance checklist does not cover all required validation areas.",
      suggestion: "Cover build, runtime, accessibility, security and performance acceptance criteria."
    });
  }
  if (!textIncludesAll(input.apiStabilityGuide, ["Stable public API", "Deprecated", "Internal"])) {
    pushIssue6(issues, {
      code: "RC_API_STABILITY_GUIDE_INCOMPLETE",
      severity: "warning",
      message: "API stability guide is missing stable/deprecated/internal policy language.",
      suggestion: "Define which exports are stable and which internals must not be consumed."
    });
  }
  for (const token of DEFAULT_PUBLIC_API_TOKENS) {
    if (!input.publicApiSource?.includes(token)) {
      pushIssue6(issues, {
        code: "RC_PUBLIC_API_TOKEN_MISSING",
        severity: "error",
        message: `Public API is missing required stable token ${token}.`,
        suggestion: "Keep public-api.ts aligned with the RC API surface."
      });
    }
  }
  if (!input.ciWorkflow?.includes("quality:release")) {
    pushIssue6(issues, {
      code: "RC_CI_RELEASE_GATE_MISSING",
      severity: "warning",
      message: "CI workflow does not run quality:release.",
      suggestion: "Run the aggregate release quality gate in CI before packaging."
    });
  }
  const highestSeverity = getHighestReleaseCandidateSeverity(issues);
  return {
    ok: highestSeverity !== "error",
    channel,
    highestSeverity,
    issues
  };
}
function formatReleaseCandidateIssues(issues) {
  return issues.map((issue) => {
    const suggestion = issue.suggestion ? ` Suggestion: ${issue.suggestion}` : "";
    return `${issue.severity.toUpperCase()} ${issue.code}: ${issue.message}${suggestion}`;
  });
}

// finalReleaseQuality.ts
var DEFAULT_REQUIRED_DOCS2 = [
  "README-STAGE-21.md",
  "RELEASE-MANIFEST-1.0.0.json",
  "RELEASE-NOTES-1.0.0.md",
  "MIGRATION-1.0.0.md",
  "FINAL-RELEASE-CHECKLIST.md",
  "POST-RELEASE-MAINTENANCE.md"
];
var DEFAULT_REQUIRED_SCRIPTS5 = [
  "quality:release",
  "quality:final-release",
  "release:final-dry-run",
  "release:promotion-plan"
];
var DEFAULT_REQUIRED_QUALITY_GATES = [
  "quality:package",
  "quality:api",
  "quality:docs",
  "quality:a11y",
  "quality:security",
  "quality:runtime",
  "quality:large-data",
  "quality:design",
  "quality:backend",
  "quality:performance",
  "quality:rc",
  "quality:final-release"
];
var DEFAULT_REQUIRED_SIGNOFFS = [
  "frontend-owner",
  "qa-owner",
  "security-owner",
  "release-manager"
];
function pushIssue7(issues, issue) {
  const key = `${issue.code}:${issue.message}`;
  if (!issues.some((existing) => `${existing.code}:${existing.message}` === key)) issues.push(issue);
}
function includesAll(text, tokens) {
  if (!text) return false;
  return tokens.every((token) => text.includes(token));
}
function hasAll(actual, required) {
  const set = new Set(actual ?? []);
  return required.every((item) => set.has(item));
}
function getHighestFinalReleaseSeverity(issues) {
  if (issues.some((issue) => issue.severity === "error")) return "error";
  if (issues.some((issue) => issue.severity === "warning")) return "warning";
  if (issues.some((issue) => issue.severity === "info")) return "info";
  return null;
}
function getFinalReleaseDecision(issues) {
  const highestSeverity = getHighestFinalReleaseSeverity(issues);
  if (highestSeverity === "error") return "hold";
  if (highestSeverity === "warning") return "needs-manual-validation";
  return "promote";
}
function validateAGGridTableFinalReleaseReadiness(input) {
  const issues = [];
  const packageJson = input.packageJson ?? {};
  const files = packageJson.files ?? [];
  const scripts = packageJson.scripts ?? {};
  const manifest = input.manifest ?? {};
  const expectedRcVersion = input.expectedRcVersion ?? "1.0.0-rc.4";
  const targetVersion = input.targetVersion ?? "1.0.0";
  if (packageJson.name !== "@nikan/ag-grid-table") {
    pushIssue7(issues, {
      code: "FINAL_PACKAGE_NAME_INVALID",
      severity: "error",
      message: `Final release package name must be @nikan/ag-grid-table; got ${packageJson.name ?? "missing"}.`,
      suggestion: "Keep the internal package name stable during promotion."
    });
  }
  if (packageJson.version !== expectedRcVersion) {
    pushIssue7(issues, {
      code: "FINAL_RC_VERSION_CHANGED",
      severity: "warning",
      message: `Final readiness package should be based on ${expectedRcVersion}; got ${packageJson.version ?? "missing"}.`,
      suggestion: "Cut a new RC first if code changes after this readiness package."
    });
  }
  if (input.sourceVersion && input.sourceVersion !== packageJson.version) {
    pushIssue7(issues, {
      code: "FINAL_SOURCE_VERSION_MISMATCH",
      severity: "error",
      message: `version.ts source version ${input.sourceVersion} does not match package.json ${packageJson.version ?? "missing"}.`,
      suggestion: "Synchronize AG_GRID_TABLE_VERSION and package.json before release."
    });
  }
  if (input.sourceStage !== "stable-release-candidate") {
    pushIssue7(issues, {
      code: "FINAL_SOURCE_STAGE_UNEXPECTED",
      severity: "warning",
      message: `Expected source stage stable-release-candidate before final promotion; got ${input.sourceStage ?? "missing"}.`,
      suggestion: "Final readiness should promote a stable RC, not a staged development build."
    });
  }
  if (packageJson.publishConfig?.access !== "restricted") {
    pushIssue7(issues, {
      code: "FINAL_PUBLISH_ACCESS_INVALID",
      severity: "error",
      message: "Final release publishConfig.access must remain restricted.",
      suggestion: "Use private/internal registry distribution for the first stable release."
    });
  }
  if (packageJson.publishConfig?.provenance !== true) {
    pushIssue7(issues, {
      code: "FINAL_PROVENANCE_DISABLED",
      severity: "warning",
      message: "Final release package provenance is not enabled.",
      suggestion: "Enable npm provenance for traceable publish events."
    });
  }
  for (const scriptName of input.requiredScripts ?? DEFAULT_REQUIRED_SCRIPTS5) {
    if (!scripts[scriptName]) {
      pushIssue7(issues, {
        code: "FINAL_SCRIPT_MISSING",
        severity: "error",
        message: `Final release readiness is missing script ${scriptName}.`,
        suggestion: "Wire final release scripts into package.json before sign-off."
      });
    }
  }
  if (!scripts["quality:release"]?.includes("quality:final-release")) {
    pushIssue7(issues, {
      code: "FINAL_GATE_NOT_WIRED",
      severity: "error",
      message: "quality:release does not include quality:final-release.",
      suggestion: "The final readiness gate must run with the aggregate release quality gate."
    });
  }
  for (const docName of input.requiredDocs ?? DEFAULT_REQUIRED_DOCS2) {
    if (!files.includes(docName)) {
      pushIssue7(issues, {
        code: "FINAL_DOC_NOT_PACKAGED",
        severity: "warning",
        message: `Final release documentation is not included in package files: ${docName}.`,
        suggestion: "Include final release docs in the package allow-list so release managers can review them from the artifact."
      });
    }
  }
  if (manifest.packageName !== "@nikan/ag-grid-table") {
    pushIssue7(issues, {
      code: "FINAL_MANIFEST_PACKAGE_INVALID",
      severity: "error",
      message: "Release manifest packageName is missing or invalid.",
      suggestion: "Set packageName to @nikan/ag-grid-table in RELEASE-MANIFEST-1.0.0.json."
    });
  }
  if (manifest.rcVersion !== expectedRcVersion || manifest.targetVersion !== targetVersion) {
    pushIssue7(issues, {
      code: "FINAL_MANIFEST_VERSION_INVALID",
      severity: "error",
      message: `Release manifest must map ${expectedRcVersion} to ${targetVersion}.`,
      suggestion: "Review rcVersion and targetVersion in the release manifest."
    });
  }
  if (!hasAll(manifest.requiredQualityGates, DEFAULT_REQUIRED_QUALITY_GATES)) {
    pushIssue7(issues, {
      code: "FINAL_MANIFEST_QUALITY_GATES_INCOMPLETE",
      severity: "warning",
      message: "Release manifest does not list all required quality gates.",
      suggestion: "Record every quality gate that must pass before stable promotion."
    });
  }
  if (!hasAll(manifest.requiredManualSignoffs, DEFAULT_REQUIRED_SIGNOFFS)) {
    pushIssue7(issues, {
      code: "FINAL_MANIFEST_SIGNOFFS_INCOMPLETE",
      severity: "warning",
      message: "Release manifest does not list all required manual sign-offs.",
      suggestion: "Require frontend, QA, security and release-manager approval before publishing stable."
    });
  }
  if (!manifest.rollbackPlan?.includes("rollback")) {
    pushIssue7(issues, {
      code: "FINAL_ROLLBACK_PLAN_MISSING",
      severity: "warning",
      message: "Release manifest does not include a clear rollback plan.",
      suggestion: "Document the rollback command and adoption rollback procedure."
    });
  }
  if (!includesAll(input.releaseNotes, ["Release notes", "Promotion policy", "Manual validation", "Rollback plan"])) {
    pushIssue7(issues, {
      code: "FINAL_RELEASE_NOTES_INCOMPLETE",
      severity: "warning",
      message: "Final release notes are missing required release management sections.",
      suggestion: "Document release notes, promotion policy, manual validation and rollback plan."
    });
  }
  if (!includesAll(input.migrationGuide, ["Migration", "Breaking changes", "Upgrade checklist", "Rollback"])) {
    pushIssue7(issues, {
      code: "FINAL_MIGRATION_GUIDE_INCOMPLETE",
      severity: "warning",
      message: "Final migration guide is missing required upgrade/rollback sections.",
      suggestion: "Document exact upgrade and rollback steps for consuming projects."
    });
  }
  if (!includesAll(input.finalChecklist, ["Build", "Runtime", "Accessibility", "Security", "Performance", "Sign-off"])) {
    pushIssue7(issues, {
      code: "FINAL_CHECKLIST_INCOMPLETE",
      severity: "warning",
      message: "Final release checklist does not cover all required validation areas.",
      suggestion: "Cover build, runtime, accessibility, security, performance and sign-off criteria."
    });
  }
  if (!includesAll(input.maintenanceGuide, ["Patch policy", "Deprecation policy", "Incident response"])) {
    pushIssue7(issues, {
      code: "FINAL_MAINTENANCE_GUIDE_INCOMPLETE",
      severity: "warning",
      message: "Post-release maintenance guide is missing required policy sections.",
      suggestion: "Define patch, deprecation and incident-response policy before stable adoption."
    });
  }
  if (!input.ciWorkflow?.includes("quality:release")) {
    pushIssue7(issues, {
      code: "FINAL_CI_GATE_MISSING",
      severity: "warning",
      message: "CI workflow does not run quality:release.",
      suggestion: "CI must execute aggregate quality before packaging or publishing."
    });
  }
  if (!input.publicApiSource?.includes("validateAGGridTableFinalReleaseReadiness")) {
    pushIssue7(issues, {
      code: "FINAL_PUBLIC_API_MISSING",
      severity: "error",
      message: "Public API does not export final release readiness helpers.",
      suggestion: "Export the final release quality helpers from index.tsx and public-api.ts."
    });
  }
  const highestSeverity = getHighestFinalReleaseSeverity(issues);
  return {
    ok: highestSeverity !== "error",
    decision: getFinalReleaseDecision(issues),
    highestSeverity,
    issues
  };
}
function formatFinalReleaseIssues(issues) {
  return issues.map((issue) => {
    const suggestion = issue.suggestion ? ` Suggestion: ${issue.suggestion}` : "";
    return `${issue.severity.toUpperCase()} ${issue.code}: ${issue.message}${suggestion}`;
  });
}
var AG_GRID_TABLE_FONT_FAMILIES = [
  {
    value: "vazirLightUi",
    labelFa: "Vazir Light UI",
    labelEn: "Vazir Light UI",
    stack: '"Vazir Light UI", "Vazir", "Vazirmatn", Tahoma, Arial, system-ui, sans-serif'
  },
  {
    value: "vazir",
    labelFa: "Vazir",
    labelEn: "Vazir",
    stack: '"Vazir", "Vazirmatn", Tahoma, Arial, system-ui, sans-serif'
  },
  {
    value: "vazirmatn",
    labelFa: "Vazirmatn",
    labelEn: "Vazirmatn",
    stack: '"Vazirmatn", "Vazir", Tahoma, Arial, system-ui, sans-serif'
  },
  {
    value: "tahoma",
    labelFa: "Tahoma",
    labelEn: "Tahoma",
    stack: "Tahoma, Arial, system-ui, sans-serif"
  },
  {
    value: "system",
    labelFa: "System UI",
    labelEn: "System UI",
    stack: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif'
  },
  {
    value: "iransans",
    labelFa: "IRANSans",
    labelEn: "IRANSans",
    stack: 'IRANSans, "Vazir Light UI", "Vazir", Tahoma, Arial, sans-serif'
  },
  {
    value: "estedad",
    labelFa: "Estedad",
    labelEn: "Estedad",
    stack: 'Estedad, "Vazir Light UI", "Vazir", Tahoma, Arial, sans-serif'
  },
  {
    value: "shabnam",
    labelFa: "Shabnam",
    labelEn: "Shabnam",
    stack: 'Shabnam, "Vazir Light UI", "Vazir", Tahoma, Arial, sans-serif'
  },
  {
    value: "samim",
    labelFa: "Samim",
    labelEn: "Samim",
    stack: 'Samim, "Vazir Light UI", "Vazir", Tahoma, Arial, sans-serif'
  }
];
var AG_GRID_TABLE_FONT_SIZE_PRESETS = [
  { value: "small", labelFa: "\u06A9\u0648\u0686\u06A9", labelEn: "Small", px: 14 },
  { value: "standard", labelFa: "\u0627\u0633\u062A\u0627\u0646\u062F\u0627\u0631\u062F", labelEn: "Standard", px: 16 },
  { value: "large", labelFa: "\u0628\u0632\u0631\u06AF", labelEn: "Large", px: 17 },
  { value: "extraLarge", labelFa: "\u062E\u06CC\u0644\u06CC \u0628\u0632\u0631\u06AF", labelEn: "Extra large", px: 18 }
];
var normalizeFontFamily = (value) => {
  if (!value) return "vazirLightUi";
  const match = AG_GRID_TABLE_FONT_FAMILIES.find(
    (font) => font.value === value
  );
  return match?.value ?? value;
};
var resolveFontStack = (value) => {
  const normalized = normalizeFontFamily(value);
  const match = AG_GRID_TABLE_FONT_FAMILIES.find(
    (font) => font.value === normalized
  );
  if (match) return match.stack;
  const raw = String(normalized).trim();
  return raw.includes(",") ? raw : `${raw}, "Vazir Light UI", "Vazir", Tahoma, Arial, system-ui, sans-serif`;
};
var normalizeFontSize = (value) => {
  if (value === null || value === void 0 || value === "") return "standard";
  if (typeof value === "number") return Math.min(22, Math.max(12, value));
  const preset = AG_GRID_TABLE_FONT_SIZE_PRESETS.find(
    (item) => item.value === value
  );
  if (preset) return preset.value;
  const numeric = Number.parseFloat(String(value).replace("px", "").trim());
  if (Number.isFinite(numeric)) return Math.min(22, Math.max(12, numeric));
  return "standard";
};
var resolveFontSizePx = (value) => {
  const normalized = normalizeFontSize(value);
  if (typeof normalized === "number") return normalized;
  const preset = AG_GRID_TABLE_FONT_SIZE_PRESETS.find(
    (item) => item.value === normalized
  );
  return preset?.px ?? 16;
};
var mapGridErrorMessage = (message, isFa) => {
  if (!isFa) return message || "Unable to render table";
  const raw = message || "";
  const normalized = raw.toLowerCase();
  if (normalized.includes("failed to fetch") || normalized.includes("network") || normalized.includes("fetch")) {
    return "\u062E\u0637\u0627 \u062F\u0631 \u062F\u0631\u06CC\u0627\u0641\u062A \u0627\u0637\u0644\u0627\u0639\u0627\u062A. \u0644\u0637\u0641\u0627\u064B \u0627\u062A\u0635\u0627\u0644 \u0627\u06CC\u0646\u062A\u0631\u0646\u062A \u06CC\u0627 \u0648\u0636\u0639\u06CC\u062A \u0633\u0631\u0648\u0631 \u0631\u0627 \u0628\u0631\u0631\u0633\u06CC \u06A9\u0646\u06CC\u062F \u0648 \u062F\u0648\u0628\u0627\u0631\u0647 \u062A\u0644\u0627\u0634 \u06A9\u0646\u06CC\u062F.";
  }
  if (normalized.includes("timeout") || normalized.includes("aborted")) {
    return "\u0632\u0645\u0627\u0646 \u062F\u0631\u06CC\u0627\u0641\u062A \u0627\u0637\u0644\u0627\u0639\u0627\u062A \u0628\u0647 \u067E\u0627\u06CC\u0627\u0646 \u0631\u0633\u06CC\u062F. \u0644\u0637\u0641\u0627\u064B \u062F\u0648\u0628\u0627\u0631\u0647 \u062A\u0644\u0627\u0634 \u06A9\u0646\u06CC\u062F.";
  }
  if (normalized.includes("401"))
    return "\u0628\u0631\u0627\u06CC \u0645\u0634\u0627\u0647\u062F\u0647 \u0627\u06CC\u0646 \u0627\u0637\u0644\u0627\u0639\u0627\u062A \u0628\u0627\u06CC\u062F \u0648\u0627\u0631\u062F \u062D\u0633\u0627\u0628 \u06A9\u0627\u0631\u0628\u0631\u06CC \u0634\u0648\u06CC\u062F.";
  if (normalized.includes("403"))
    return "\u0634\u0645\u0627 \u062F\u0633\u062A\u0631\u0633\u06CC \u06A9\u0627\u0641\u06CC \u0628\u0631\u0627\u06CC \u0645\u0634\u0627\u0647\u062F\u0647 \u0627\u06CC\u0646 \u0627\u0637\u0644\u0627\u0639\u0627\u062A \u0646\u062F\u0627\u0631\u06CC\u062F.";
  if (normalized.includes("404")) return "\u0627\u0637\u0644\u0627\u0639\u0627\u062A \u062F\u0631\u062E\u0648\u0627\u0633\u062A\u06CC \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F.";
  if (/\b5\d\d\b/.test(normalized))
    return "\u062E\u0637\u0627\u06CC \u062F\u0627\u062E\u0644\u06CC \u0633\u0631\u0648\u0631 \u0631\u062E \u062F\u0627\u062F\u0647 \u0627\u0633\u062A. \u0644\u0637\u0641\u0627\u064B \u06A9\u0645\u06CC \u0628\u0639\u062F \u062F\u0648\u0628\u0627\u0631\u0647 \u062A\u0644\u0627\u0634 \u06A9\u0646\u06CC\u062F.";
  if (!raw || /[A-Za-z]{3,}/.test(raw))
    return "\u062F\u0631 \u0646\u0645\u0627\u06CC\u0634 \u0627\u0637\u0644\u0627\u0639\u0627\u062A \u062E\u0637\u0627\u06CC\u06CC \u0631\u062E \u062F\u0627\u062F. \u0644\u0637\u0641\u0627\u064B \u062F\u0648\u0628\u0627\u0631\u0647 \u062A\u0644\u0627\u0634 \u06A9\u0646\u06CC\u062F.";
  return raw;
};
var LazyPivotView = React2__default.default.lazy(async () => {
  const module = await import('./components-ZBNX73NG.cjs');
  return {
    default: module.PivotView
  };
});
configureAGGridEnterpriseLicense();
registerAGGridTableModules();
function normalizeColumnSearchText(value) {
  return String(value ?? "").toLowerCase().replace(/[ي]/g, "\u06CC").replace(/[ك]/g, "\u06A9").replace(/[أإآ]/g, "\u0627").replace(/[ًٌٍَُِّْ]/g, "").trim();
}
function getColumnSearchTokens(query) {
  return Array.from(
    new Set(
      normalizeColumnSearchText(query).split(/[\s،,;؛|/\\]+/g).map((term) => term.trim()).filter(Boolean)
    )
  );
}
function sameStringArray(left, right) {
  if (left === right) return true;
  if (left.length !== right.length) return false;
  return left.every((value, index) => value === right[index]);
}
function resolveAGColumn(api, candidate) {
  const key = String(candidate ?? "");
  if (!api || !key) return null;
  const direct = api.getColumn?.(key);
  if (direct) return direct;
  const normalizedKey = normalizeColumnSearchText(key);
  const columns = api.getColumns?.() ?? [];
  return columns.find((column) => {
    const colDef = column?.getColDef?.() ?? {};
    const colId = String(column?.getColId?.() ?? colDef.colId ?? "");
    const field = String(colDef.field ?? "");
    const headerName = String(colDef.headerName ?? "");
    return colId === key || field === key || String(colDef.colId ?? "") === key || normalizeColumnSearchText(colId) === normalizedKey || normalizeColumnSearchText(field) === normalizedKey || normalizeColumnSearchText(headerName) === normalizedKey;
  }) ?? null;
}
function getAGColumnId(column) {
  if (!column) return null;
  return String(
    column.getColId?.() ?? column.getColDef?.()?.colId ?? column.getColDef?.()?.field ?? ""
  ) || null;
}
function resolveStableColumnId(columns, column, index) {
  const raw = column;
  const explicitColId = raw.colId;
  if (explicitColId !== void 0 && explicitColId !== null && String(explicitColId).trim()) {
    return String(explicitColId);
  }
  const field = String(column.field ?? `column_${index}`);
  const duplicateCount = columns.filter(
    (candidate) => String(candidate.field ?? "") === field
  ).length;
  if (duplicateCount <= 1) return field;
  const occurrenceIndex = columns.slice(0, index + 1).filter((candidate) => String(candidate.field ?? "") === field).length - 1;
  return occurrenceIndex === 0 ? field : `${field}__${occurrenceIndex + 1}`;
}
function findColumnSearchColumn(api, option) {
  if (!api || !option) return null;
  return resolveAGColumn(api, option.colId) ?? resolveAGColumn(api, option.field) ?? resolveAGColumn(api, option.label);
}
function isActionColumnDefinition(column) {
  const raw = column;
  const header = normalizeColumnSearchText(raw.headerName);
  const field = normalizeColumnSearchText(raw.field);
  const colId = normalizeColumnSearchText(raw.colId);
  const type = Array.isArray(raw.type) ? raw.type.map(normalizeColumnSearchText).join(" ") : normalizeColumnSearchText(raw.type);
  const hasRenderer = Boolean(raw.cellRenderer);
  const valueSignals = [field, colId, header, type].join(" ");
  const actionTerms = [
    "action",
    "actions",
    "operation",
    "operations",
    "button",
    "buttons",
    "\u0639\u0645\u0644\u06CC\u0627\u062A",
    "\u0627\u06A9\u0634\u0646",
    "\u062F\u06A9\u0645\u0647",
    "\u062C\u0632\u0626\u06CC\u0627\u062A",
    "detail",
    "details",
    "tools",
    "tool"
  ];
  if (raw.isActionColumn === true || raw.actionColumn === true || raw.excludeFromPivot === true)
    return true;
  if (type.split(/\s+/).some(
    (part) => [
      "action",
      "actions",
      "operation",
      "operations",
      "button",
      "buttons"
    ].includes(part)
  ))
    return true;
  if (actionTerms.some(
    (term) => valueSignals.includes(normalizeColumnSearchText(term))
  ))
    return true;
  if (hasRenderer && !raw.valueGetter && !raw.aggFunc && (field === "" || actionTerms.some(
    (term) => header.includes(normalizeColumnSearchText(term))
  )))
    return true;
  return false;
}
function getSampleValue(rows, field) {
  for (const row of rows) {
    const value = row[String(field)];
    if (value !== null && value !== void 0 && value !== "") return value;
  }
  return void 0;
}
function getColumnFieldType(column, rows) {
  if (column.fieldType) return column.fieldType;
  if (column.isDateField || column.filter === "jalaliDate") return "jalaliDate";
  const sample = getSampleValue(rows, column.field);
  if (sample instanceof Date) return "date";
  if (typeof sample === "number") return "number";
  if (typeof sample === "boolean") return "boolean";
  return "text";
}
function RowGroupCellRenderer({
  node,
  value,
  valueFormatted,
  isFa = true
}) {
  const [expanded, setExpanded] = React2.useState(Boolean(node.expanded));
  React2.useEffect(() => {
    const syncExpandedState = () => setExpanded(Boolean(node.expanded));
    node.addEventListener("expandedChanged", syncExpandedState);
    syncExpandedState();
    return () => {
      node.removeEventListener("expandedChanged", syncExpandedState);
    };
  }, [node]);
  if (!node.group) return null;
  const level = Math.max(0, node.level ?? 0);
  const rawLabel = valueFormatted ?? value ?? node.key ?? "";
  const label = String(rawLabel || (isFa ? "\u0628\u062F\u0648\u0646 \u0639\u0646\u0648\u0627\u0646" : "Untitled"));
  const childCount = typeof node.allChildrenCount === "number" ? node.allChildrenCount : node.childrenAfterFilter?.length ?? 0;
  const actionLabel = expanded ? isFa ? `\u0628\u0633\u062A\u0646 \u06AF\u0631\u0648\u0647 ${label}` : `Collapse group ${label}` : isFa ? `\u0628\u0627\u0632 \u06A9\u0631\u062F\u0646 \u06AF\u0631\u0648\u0647 ${label}` : `Expand group ${label}`;
  const groupStyle = {
    "--ag-grid-table-group-level": String(level)
  };
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "div",
    {
      className: "ag-grid-table-group-row-content",
      "data-group-level": level,
      style: groupStyle,
      children: [
        /* @__PURE__ */ jsxRuntime.jsx(
          "button",
          {
            type: "button",
            className: `ag-grid-table-group-toggle${expanded ? " is-expanded" : ""}`,
            "aria-label": actionLabel,
            "aria-expanded": expanded,
            title: actionLabel,
            onClick: (event) => {
              event.preventDefault();
              event.stopPropagation();
              const nextExpanded = !node.expanded;
              setExpanded(nextExpanded);
              node.setExpanded(nextExpanded);
            },
            onDoubleClick: (event) => {
              event.preventDefault();
              event.stopPropagation();
            },
            onKeyDown: (event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.stopPropagation();
              }
            },
            children: expanded ? /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ChevronDown, { "aria-hidden": "true" }) : isFa ? /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ChevronLeft, { "aria-hidden": "true" }) : /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ChevronRight, { "aria-hidden": "true" })
          }
        ),
        /* @__PURE__ */ jsxRuntime.jsx("span", { className: "ag-grid-table-group-label", title: label, children: label }),
        /* @__PURE__ */ jsxRuntime.jsx(
          "span",
          {
            className: "ag-grid-table-group-count",
            "aria-label": isFa ? `${childCount} \u0631\u06A9\u0648\u0631\u062F` : `${childCount} records`,
            children: isFa ? chunkXQTJHNP5_cjs.toPersianDigits(childCount) : childCount
          }
        )
      ]
    }
  );
}
function MasterDetailExpandCellRenderer({
  node,
  isFa = true
}) {
  const [expanded, setExpanded] = React2.useState(Boolean(node.expanded));
  React2.useEffect(() => {
    const syncExpandedState = () => setExpanded(Boolean(node.expanded));
    node.addEventListener("expandedChanged", syncExpandedState);
    syncExpandedState();
    return () => {
      node.removeEventListener("expandedChanged", syncExpandedState);
    };
  }, [node]);
  const isMasterRow = Boolean(node.master);
  if (!isMasterRow) return null;
  const label = expanded ? isFa ? "\u0628\u0633\u062A\u0646 \u062C\u0632\u0626\u06CC\u0627\u062A" : "Collapse details" : isFa ? "\u0646\u0645\u0627\u06CC\u0634 \u062C\u0632\u0626\u06CC\u0627\u062A" : "Expand details";
  return /* @__PURE__ */ jsxRuntime.jsx(
    "button",
    {
      type: "button",
      className: `ag-grid-table-detail-expander-button${expanded ? " is-expanded" : ""}`,
      "aria-label": label,
      "aria-expanded": expanded,
      title: label,
      onClick: (event) => {
        event.preventDefault();
        event.stopPropagation();
        const nextExpanded = !node.expanded;
        setExpanded(nextExpanded);
        node.setExpanded(nextExpanded);
      },
      onDoubleClick: (event) => {
        event.preventDefault();
        event.stopPropagation();
      },
      children: expanded ? /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ChevronDown, { "aria-hidden": "true" }) : isFa ? /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ChevronLeft, { "aria-hidden": "true" }) : /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ChevronRight, { "aria-hidden": "true" })
    }
  );
}
function createDetailColumnDefs(columns, isFa) {
  return columns.map((column, index) => {
    const field = String(column.field);
    const isDate = column.fieldType === "date" || column.fieldType === "jalaliDate" || column.isDateField;
    const valueFormatter = column.cellRenderer ? void 0 : (params) => {
      const value = params.value;
      if (value === null || value === void 0 || value === "") return "\u2014";
      if (column.valueFormatter) return column.valueFormatter(params);
      if (typeof value === "boolean") {
        return isFa ? value ? "\u0641\u0639\u0627\u0644" : "\u063A\u06CC\u0631\u0641\u0639\u0627\u0644" : value ? "Active" : "Inactive";
      }
      if (isDate) {
        return chunkXQTJHNP5_cjs.formatBrowserLocalDateTime(value, {
          locale: isFa ? "fa-IR" : "en-US",
          placeholder: "\u2014"
        });
      }
      if (typeof value === "object") return "\u2014";
      return String(value);
    };
    const safeValueGetter = column.valueGetter ? (params) => {
      try {
        return column.valueGetter?.(params);
      } catch {
        return "\u2014";
      }
    } : void 0;
    return {
      field,
      colId: `${field}-${index}`,
      headerName: column.headerName,
      headerTooltip: column.headerName,
      width: column.width,
      minWidth: column.minWidth ?? 90,
      maxWidth: column.maxWidth,
      flex: column.flex ?? (column.width ? void 0 : 1),
      sortable: column.sortable !== false,
      comparator: isDate ? chunkXQTJHNP5_cjs.compareDateTimeValues : void 0,
      resizable: column.resizable !== false,
      filter: column.filter === false ? false : column.filter || true,
      editable: column.editable ?? false,
      pinned: column.pinned,
      hide: column.hide,
      cellRenderer: column.cellRenderer,
      cellRendererParams: column.cellRendererParams,
      cellStyle: column.cellStyle,
      cellClass: column.cellClass,
      valueFormatter,
      valueGetter: safeValueGetter,
      tooltipField: column.tooltipField ? String(column.tooltipField) : field,
      tooltipValueGetter: column.tooltipValueGetter,
      wrapText: column.wrapText,
      autoHeight: column.autoHeight,
      filterParams: column.filterParams,
      suppressHeaderMenuButton: false
    };
  });
}
function AGGridTable({
  data,
  columns,
  title,
  description,
  withStats = true,
  withSearch = true,
  withPivot = true,
  withExcelExport = true,
  withCsvExport = true,
  withRefresh = true,
  withColumnFit = true,
  withSidebar = true,
  withSelection = true,
  enableRowSelection,
  rowSelectionMode,
  withGrouping = true,
  withPagination = true,
  pageSize = 20,
  pageSizeOptions = [10, 20, 50, 100],
  rowHeight,
  headerHeight,
  className = "",
  lang = "fa",
  onSelectionChange,
  onSelectionChanged: onSelectionChangedProp,
  onRowClick,
  onRefresh,
  customActions,
  customStats,
  loading = false,
  dynamicFilterColumn,
  showFilterCounts = true,
  error = null,
  emptyState,
  showGridWhenEmpty = false,
  loadingState,
  quickFilterDebounceMs = 250,
  maxDynamicFilterOptions = 12,
  dataVersion,
  storageKey,
  autoPersistColumnState = false,
  autoRestoreColumnState = false,
  onGridReady: onExternalGridReady,
  exportFileName,
  getRowId: getRowIdProp,
  minGridHeight = 400,
  persistQuickFilter = false,
  showLayoutControls = true,
  masterDetail,
  withSavedViews = true,
  maxSavedViews = 20,
  savedViewsStorageKey,
  onSavedViewsChange,
  onSavedViewApplied,
  allowSavedViewsImportExport = true,
  savedViewsImportMode = "merge",
  savedViewsSyncAdapter,
  syncSavedViewsOnMount = false,
  onSavedViewsSyncError,
  showDiagnostics = false,
  strictValidation = false,
  onValidationWarnings,
  maxRenderedRowsWarningThreshold = 5e3,
  telemetryEnabled,
  telemetryAdapter,
  onTelemetryEvent,
  telemetryContext,
  telemetrySampleRate = 1,
  tableId,
  performanceBudget,
  onPerformanceWarnings,
  showPerformanceWarnings = false,
  controllerRef,
  onControllerReady,
  actionBus,
  onActionResult,
  runtimeCompatibilityMode = "warn",
  onRuntimeWarnings,
  showRuntimeWarnings = false,
  autoResizeOnContainer = true,
  resizeDebounceMs = 120,
  rowModelType = "clientSide",
  serverSideDatasource,
  serverSideFetch,
  serverSideOptions,
  estimatedRowCount,
  cacheBlockSize,
  maxBlocksInCache,
  blockLoadDebounceMs = 80,
  showLargeDataWarnings = false,
  onLargeDataWarnings,
  fontFamily = "vazirLightUi",
  fontSize = "standard",
  showFontControls = true,
  onFontSettingsChange,
  themeMode = "system",
  visualDensity = "spacious",
  designVariant = "elevated",
  designTokens,
  highContrast = false,
  showDesignWarnings = false,
  onDesignWarnings,
  backendIntegration,
  preferencesAdapter,
  syncPreferencesOnMount = false,
  autoSavePreferences = false,
  showBackendIntegrationWarnings = false,
  onBackendIntegrationWarnings,
  onPreferencesSyncError,
  pivotComputeMode = "auto",
  pivotAsyncThresholdRows = 5e3,
  pivotAsyncThresholdCells = 25e3,
  pivotWorkerFactory,
  showPivotAsyncWarnings = true,
  onPivotAsyncWarnings,
  onPivotComputeStatusChange,
  pivotServerSideMode = "off",
  pivotServerSideAdapter,
  pivotServerSideThresholdRows = 1e5,
  pivotServerSideThresholdCells = 25e4,
  showPivotServerSideWarnings = true,
  onPivotServerSideWarnings
}) {
  const gridRef = React2.useRef(null);
  const rootRef = React2.useRef(null);
  const gridContainerRef = React2.useRef(null);
  const lastObservedContainerWidthRef = React2.useRef(0);
  const savedViewsImportInputRef = React2.useRef(null);
  const columnSearchInputRef = React2.useRef(null);
  const fallbackRowIdMapRef = React2.useRef(/* @__PURE__ */ new WeakMap());
  const fallbackRowIdCounterRef = React2.useRef(0);
  const mountedAtRef = React2.useRef(getRuntimeNow());
  const initialReadyReportedRef = React2.useRef(false);
  const [gridApi, setGridApi] = React2.useState(null);
  const [selectedRows, setSelectedRows] = React2.useState([]);
  const [quickFilter, setQuickFilter] = React2.useState("");
  const debouncedQuickFilter = useDebouncedValue(
    quickFilter,
    quickFilterDebounceMs
  );
  const [columnSearch, setColumnSearch] = React2.useState("");
  const debouncedColumnSearch = useDebouncedValue(columnSearch, 180);
  const [, setColumnSearchMatchFields] = React2.useState([]);
  const [columnSearchActiveField, setColumnSearchActiveField] = React2.useState(null);
  const columnSearchMatchFieldsRef = React2.useRef(/* @__PURE__ */ new Set());
  const columnSearchActiveFieldRef = React2.useRef(null);
  const columnSearchTemporarilyVisibleRef = React2.useRef(
    /* @__PURE__ */ new Map()
  );
  const columnSearchLastJumpedFieldRef = React2.useRef(null);
  const hasAutoSizedInitialColumnsRef = React2.useRef(false);
  const initialAutoSizeScheduledRef = React2.useRef(false);
  const isInitialAutoSizingRef = React2.useRef(false);
  const initialAutoSizeGenerationRef = React2.useRef(0);
  const initialColumnSignatureRef = React2.useRef("");
  const manuallyResizedColumnIdsRef = React2.useRef(/* @__PURE__ */ new Set());
  const savedLayoutAppliedRef = React2.useRef(false);
  const [localDensity, setLocalDensity] = React2.useState(null);
  const [localFontFamily, setLocalFontFamily] = React2.useState(null);
  const [localFontSize, setLocalFontSize] = React2.useState(null);
  const [showPivot, setShowPivot] = React2.useState(false);
  const [isRefreshing, setIsRefreshing] = React2.useState(false);
  const [groupColumns, setGroupColumns] = React2.useState([]);
  const [isDarkMode, setIsDarkMode] = React2.useState(false);
  const [isPivotMode, setIsPivotMode] = React2.useState(false);
  const [selectionMetrics, setSelectionMetrics] = React2.useState({
    totalCells: 0,
    numericCount: 0,
    sum: null,
    avg: null,
    min: null,
    max: null
  });
  const [formulaModal, setFormulaModal] = React2.useState(null);
  const [activeDynamicFilter, setActiveDynamicFilter] = React2.useState("all");
  const [filterOptions, setFilterOptions] = React2.useState([]);
  const [hiddenFilterOptionsCount, setHiddenFilterOptionsCount] = React2.useState(0);
  const [statusMessage, setStatusMessage] = React2.useState(null);
  const [savedViews, setSavedViews] = React2.useState([]);
  const [performanceWarnings, setPerformanceWarnings] = React2.useState([]);
  const [runtimeWarnings, setRuntimeWarnings] = React2.useState([]);
  const [largeDataWarnings, setLargeDataWarnings] = React2.useState([]);
  const [designWarnings, setDesignWarnings] = React2.useState([]);
  const [backendWarnings, setBackendWarnings] = React2.useState([]);
  const [selectedSavedViewId, setSelectedSavedViewId] = React2.useState("");
  const [newSavedViewName, setNewSavedViewName] = React2.useState("");
  const [viewportWidth, setViewportWidth] = React2.useState(1440);
  const [tableViewport, setTableViewport] = React2.useState({
    width: 1440,
    height: 760
  });
  const isFa = lang === "fa";
  const selectionEnabled = enableRowSelection !== false && withSelection !== false && rowSelectionMode !== "none";
  const resolvedRowSelectionMode = !selectionEnabled ? "none" : rowSelectionMode === "single" ? "single" : "multiple";
  const isServerSideMode = rowModelType === "serverSide";
  const effectiveRowCountForDiagnostics = estimatedRowCount ?? data.length;
  const effectiveCacheBlockSize = cacheBlockSize ?? serverSideOptions?.pageSize ?? pageSize;
  React2.useEffect(() => {
    if (typeof window === "undefined") return;
    let frame;
    const updateViewportWidth = () => {
      if (frame !== void 0) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(
        () => setViewportWidth(window.innerWidth || 1440)
      );
    };
    updateViewportWidth();
    window.addEventListener("resize", updateViewportWidth, { passive: true });
    return () => {
      window.removeEventListener("resize", updateViewportWidth);
      if (frame !== void 0) cancelAnimationFrame(frame);
    };
  }, []);
  React2.useEffect(() => {
    if (typeof ResizeObserver === "undefined" || !rootRef.current) return;
    let frame;
    const update = (width, height) => {
      if (frame !== void 0) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        setTableViewport((prev) => {
          const nextWidth = Math.max(320, Math.round(width));
          const nextHeight = Math.max(360, Math.round(height));
          if (Math.abs(prev.width - nextWidth) < 24 && Math.abs(prev.height - nextHeight) < 24)
            return prev;
          return { width: nextWidth, height: nextHeight };
        });
      });
    };
    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect) return;
      update(rect.width, rect.height);
    });
    observer.observe(rootRef.current);
    update(
      rootRef.current.clientWidth || viewportWidth,
      rootRef.current.clientHeight || 760
    );
    return () => {
      observer.disconnect();
      if (frame !== void 0) cancelAnimationFrame(frame);
    };
  }, [viewportWidth]);
  const responsiveScale = React2.useMemo(() => {
    const effectiveWidth = Math.min(
      viewportWidth || 1440,
      tableViewport.width || viewportWidth || 1440
    );
    const effectiveHeight = tableViewport.height || (typeof window !== "undefined" ? window.innerHeight : 760);
    const widthScale = effectiveWidth < 820 ? 0.76 : effectiveWidth < 980 ? 0.8 : effectiveWidth < 1180 ? 0.86 : effectiveWidth < 1360 ? 0.9 : effectiveWidth < 1540 ? 0.94 : effectiveWidth < 1760 ? 0.97 : 1;
    const heightScale = effectiveHeight < 560 ? 0.78 : effectiveHeight < 660 ? 0.84 : effectiveHeight < 760 ? 0.9 : effectiveHeight < 860 ? 0.95 : 1;
    return Math.max(0.74, Math.min(widthScale, heightScale));
  }, [tableViewport.height, tableViewport.width, viewportWidth]);
  const effectiveVisualDensity = React2.useMemo(() => {
    const selectedDensity = localDensity ?? visualDensity;
    if (selectedDensity === "compact") return "compact";
    if (responsiveScale < 0.86) return "compact";
    if (responsiveScale < 0.96 && selectedDensity === "spacious")
      return "comfortable";
    return selectedDensity;
  }, [responsiveScale, visualDensity, localDensity]);
  const effectiveFontFamily = React2.useMemo(
    () => normalizeFontFamily(localFontFamily ?? fontFamily),
    [fontFamily, localFontFamily]
  );
  const effectiveFontSizePreference = React2.useMemo(
    () => normalizeFontSize(localFontSize ?? fontSize),
    [fontSize, localFontSize]
  );
  const effectiveFontStack = React2.useMemo(
    () => resolveFontStack(effectiveFontFamily),
    [effectiveFontFamily]
  );
  const effectiveFontSizePx = React2.useMemo(
    () => resolveFontSizePx(effectiveFontSizePreference),
    [effectiveFontSizePreference]
  );
  const responsiveDesignOptions = React2.useMemo(
    () => resolveAGGridTableDesignOptions({
      themeMode,
      visualDensity: effectiveVisualDensity,
      designVariant,
      designTokens,
      highContrast
    }),
    [
      designTokens,
      designVariant,
      effectiveVisualDensity,
      highContrast,
      themeMode
    ]
  );
  const fontHeightBoost = Math.max(0, effectiveFontSizePx - 16) * 2;
  const resolvedRowHeight = Math.max(
    34,
    Math.round(
      (rowHeight ?? responsiveDesignOptions.density.rowHeight + fontHeightBoost) * responsiveScale
    )
  );
  const resolvedHeaderHeight = Math.max(
    36,
    Math.round(
      (headerHeight ?? responsiveDesignOptions.density.headerHeight + fontHeightBoost) * Math.max(0.86, responsiveScale)
    )
  );
  const designStyleVariables = React2.useMemo(
    () => ({
      ...createAGGridTableCSSVariables(responsiveDesignOptions),
      "--ag-grid-table-responsive-scale": String(responsiveScale),
      "--ag-grid-table-font-family": effectiveFontStack,
      "--ag-grid-table-base-font-size": `${effectiveFontSizePx}px`,
      "--ag-grid-table-font-size": `clamp(13px, ${Math.max(13, Number((effectiveFontSizePx * responsiveScale).toFixed(2)))}px, ${Math.min(22, effectiveFontSizePx + 0.5)}px)`,
      "--ag-grid-table-header-font-size": `clamp(14px, ${Math.max(14, Number(((effectiveFontSizePx + 1) * Math.max(0.86, responsiveScale)).toFixed(2)))}px, ${Math.min(23, effectiveFontSizePx + 1.5)}px)`,
      "--ag-grid-table-cell-horizontal-padding": `clamp(10px, ${Math.max(10, 15 * responsiveScale)}px, 16px)`,
      "--ag-grid-table-header-horizontal-padding": `clamp(10px, ${Math.max(10, 14 * responsiveScale)}px, 16px)`,
      "--ag-grid-table-grid-size": `clamp(3px, ${Math.max(3, 5 * responsiveScale)}px, 5px)`
    }),
    [
      effectiveFontSizePx,
      effectiveFontStack,
      responsiveDesignOptions,
      responsiveScale
    ]
  );
  const validationWarnings = React2.useMemo(
    () => validateAGGridConfig({
      columns,
      data,
      dynamicFilterColumn,
      getRowIdProvided: Boolean(getRowIdProp),
      maxDynamicFilterOptions,
      maxRenderedRowsWarningThreshold,
      pageSize,
      pageSizeOptions,
      storageKey,
      title,
      withExcelExport,
      withGrouping,
      withPivot,
      withSavedViews}),
    [
      columns,
      data,
      dynamicFilterColumn,
      getRowIdProp,
      maxDynamicFilterOptions,
      maxRenderedRowsWarningThreshold,
      pageSize,
      pageSizeOptions,
      storageKey,
      title,
      withExcelExport,
      withGrouping,
      withPivot,
      withSavedViews,
      withSelection
    ]
  );
  const validationErrors = React2.useMemo(
    () => validationWarnings.filter((warning) => warning.severity === "error"),
    [validationWarnings]
  );
  const runtimeIntegrationResult = React2.useMemo(
    () => validateAGGridRuntimeIntegration({
      isBrowser: isBrowserRuntime(),
      hasWindow: typeof window !== "undefined",
      hasDocument: typeof document !== "undefined",
      hasResizeObserver: hasResizeObserverSupport(),
      enterpriseLicenseConfigured: isAGGridEnterpriseLicenseConfigured(),
      withExcelExport,
      withPivot,
      withGrouping,
      withSidebar,
      withSavedViews,
      autoResizeOnContainer,
      dataLength: effectiveRowCountForDiagnostics,
      columnCount: columns.length,
      hasStableRowId: Boolean(
        getRowIdProp || data.some(
          (row) => row?.id !== void 0
        )
      )
    }),
    [
      autoResizeOnContainer,
      columns.length,
      data,
      effectiveRowCountForDiagnostics,
      getRowIdProp,
      withExcelExport,
      withGrouping,
      withPivot,
      withSavedViews,
      withSelection,
      withSidebar
    ]
  );
  const runtimeErrors = React2.useMemo(
    () => runtimeIntegrationResult.issues.filter(
      (issue) => issue.severity === "error"
    ),
    [runtimeIntegrationResult.issues]
  );
  const resolvedTableId = React2.useMemo(
    () => tableId || createTelemetryTableId(storageKey, title),
    [storageKey, tableId, title]
  );
  const backendContext = React2.useMemo(
    () => createBackendIntegrationContext(
      resolvedTableId,
      backendIntegration?.context
    ),
    [backendIntegration?.context, resolvedTableId]
  );
  const resolvedPreferencesAdapter = React2.useMemo(() => {
    if (preferencesAdapter) return preferencesAdapter;
    if (!backendIntegration?.httpClient || !backendIntegration.endpoints?.preferences)
      return void 0;
    return createBackendPreferencesAdapter({
      httpClient: backendIntegration.httpClient,
      endpoint: backendIntegration.endpoints.preferences
    });
  }, [backendIntegration, preferencesAdapter]);
  const telemetryIsEnabled = telemetryEnabled ?? Boolean(
    telemetryAdapter || onTelemetryEvent || backendIntegration?.endpoints?.telemetry
  );
  const emitTelemetry = React2.useMemo(
    () => createAGGridTelemetryEmitter({
      enabled: telemetryIsEnabled,
      adapter: telemetryAdapter,
      onEvent: onTelemetryEvent,
      tableId: resolvedTableId,
      rowCount: effectiveRowCountForDiagnostics,
      columnCount: columns.length,
      dataVersion,
      context: telemetryContext,
      sampleRate: telemetrySampleRate
    }),
    [
      columns.length,
      dataVersion,
      effectiveRowCountForDiagnostics,
      onTelemetryEvent,
      resolvedTableId,
      telemetryAdapter,
      telemetryContext,
      telemetryIsEnabled,
      telemetrySampleRate
    ]
  );
  const backendIntegrationReadinessResult = React2.useMemo(
    () => evaluateAGGridBackendIntegrationReadiness({
      enabled: backendIntegration?.enabled ?? Boolean(backendIntegration?.httpClient || resolvedPreferencesAdapter),
      hasHttpClient: Boolean(backendIntegration?.httpClient),
      tableId: resolvedTableId,
      withSavedViews,
      syncSavedViewsOnMount: backendIntegration?.syncSavedViewsOnMount ?? syncSavedViewsOnMount,
      syncPreferencesOnMount: backendIntegration?.syncPreferencesOnMount ?? syncPreferencesOnMount,
      autoSavePreferences: backendIntegration?.autoSavePreferences ?? autoSavePreferences,
      telemetryEnabled: telemetryIsEnabled,
      endpoints: backendIntegration?.endpoints,
      telemetryBatchSize: backendIntegration?.telemetryBatchSize,
      telemetryFlushIntervalMs: backendIntegration?.telemetryFlushIntervalMs
    }),
    [
      autoSavePreferences,
      backendIntegration,
      resolvedPreferencesAdapter,
      resolvedTableId,
      syncPreferencesOnMount,
      syncSavedViewsOnMount,
      telemetryIsEnabled,
      withSavedViews
    ]
  );
  React2.useEffect(() => {
    setBackendWarnings(backendIntegrationReadinessResult.issues);
    onBackendIntegrationWarnings?.(backendIntegrationReadinessResult.issues);
    if (backendIntegrationReadinessResult.issues.length > 0) {
      emitTelemetry(
        "grid.backend.warning",
        {
          count: backendIntegrationReadinessResult.issues.length,
          highestSeverity: backendIntegrationReadinessResult.highestSeverity,
          warnings: backendIntegrationReadinessResult.issues.slice(0, 10)
        },
        {
          severity: backendIntegrationReadinessResult.highestSeverity === "error" ? "error" : "warning"
        }
      );
    }
    if (showBackendIntegrationWarnings && backendIntegrationReadinessResult.issues.length > 0 && process.env.NODE_ENV !== "production") {
      console.warn(
        "[AGGridTable backend]\n" + formatBackendIntegrationIssues(
          backendIntegrationReadinessResult.issues
        ).join("\n")
      );
    }
  }, [
    backendIntegrationReadinessResult,
    emitTelemetry,
    onBackendIntegrationWarnings,
    showBackendIntegrationWarnings
  ]);
  React2.useEffect(() => {
    onValidationWarnings?.(validationWarnings);
    if (validationWarnings.length > 0) {
      emitTelemetry(
        "grid.validation.warning",
        {
          count: validationWarnings.length,
          highestSeverity: validationErrors.length > 0 ? "error" : "warning",
          warnings: validationWarnings.slice(0, 10)
        },
        { severity: validationErrors.length > 0 ? "error" : "warning" }
      );
    }
  }, [
    emitTelemetry,
    onValidationWarnings,
    validationErrors.length,
    validationWarnings
  ]);
  React2.useEffect(() => {
    if (!showDiagnostics && process.env.NODE_ENV !== "production" && validationWarnings.length > 0) {
      console.warn(
        "[AGGridTable diagnostics]\n" + formatValidationWarnings(validationWarnings).join("\n")
      );
    }
  }, [showDiagnostics, validationWarnings]);
  React2.useEffect(() => {
    setRuntimeWarnings(runtimeIntegrationResult.issues);
    onRuntimeWarnings?.(runtimeIntegrationResult.issues);
    if (runtimeCompatibilityMode !== "off" && runtimeIntegrationResult.issues.length > 0) {
      emitTelemetry(
        "grid.runtime.warning",
        {
          count: runtimeIntegrationResult.issues.length,
          highestSeverity: runtimeIntegrationResult.highestSeverity,
          warnings: runtimeIntegrationResult.issues.slice(0, 10)
        },
        {
          severity: runtimeIntegrationResult.highestSeverity === "error" ? "error" : "warning"
        }
      );
    }
    if (runtimeCompatibilityMode !== "off" && runtimeIntegrationResult.issues.length > 0 && process.env.NODE_ENV !== "production") {
      console.warn(
        "[AGGridTable runtime]\n" + formatRuntimeIntegrationIssues(runtimeIntegrationResult.issues).join(
          "\n"
        )
      );
    }
  }, [
    emitTelemetry,
    onRuntimeWarnings,
    runtimeCompatibilityMode,
    runtimeIntegrationResult
  ]);
  React2.useEffect(() => {
    const result = evaluateAGGridTableDesignReadiness({
      themeMode,
      visualDensity: effectiveVisualDensity,
      designVariant,
      designTokens,
      highContrast,
      rowHeight: resolvedRowHeight,
      headerHeight: resolvedHeaderHeight,
      isRtl: isFa,
      customThemeClassName: className
    });
    setDesignWarnings(result.issues);
    onDesignWarnings?.(result.issues);
    if (result.issues.length > 0) {
      emitTelemetry(
        "grid.design.warning",
        {
          count: result.issues.length,
          highestSeverity: result.highestSeverity,
          warnings: result.issues.slice(0, 10)
        },
        { severity: result.highestSeverity === "error" ? "error" : "warning" }
      );
    }
    if (showDesignWarnings && result.issues.length > 0 && process.env.NODE_ENV !== "production") {
      console.warn(
        "[AGGridTable design]\n" + formatDesignReadinessIssues(result.issues).join("\n")
      );
    }
  }, [
    className,
    designTokens,
    designVariant,
    emitTelemetry,
    highContrast,
    isFa,
    onDesignWarnings,
    resolvedHeaderHeight,
    resolvedRowHeight,
    showDesignWarnings,
    themeMode,
    visualDensity
  ]);
  React2.useEffect(() => {
    const warnings = evaluateAGGridPerformanceBudget(
      {
        rowCount: effectiveRowCountForDiagnostics,
        columnCount: columns.length,
        cellCount: effectiveRowCountForDiagnostics * columns.length
      },
      performanceBudget
    );
    setPerformanceWarnings(warnings);
    onPerformanceWarnings?.(warnings);
    if (warnings.length > 0) {
      emitTelemetry(
        "grid.render.performance_warning",
        {
          phase: "data_change",
          warnings
        },
        { severity: "warning" }
      );
    }
  }, [
    columns.length,
    effectiveRowCountForDiagnostics,
    emitTelemetry,
    onPerformanceWarnings,
    performanceBudget
  ]);
  const columnStateStorageKey = React2.useMemo(
    () => createGridStateStorageKey(storageKey, title),
    [storageKey, title]
  );
  const exportBaseName = React2.useMemo(
    () => sanitizeExportFileName(exportFileName || title || "export"),
    [exportFileName, title]
  );
  const namedViewsStorageKey = React2.useMemo(
    () => createGridViewsStorageKey(savedViewsStorageKey || columnStateStorageKey),
    [savedViewsStorageKey, columnStateStorageKey]
  );
  const densityStorageKey = React2.useMemo(
    () => `${columnStateStorageKey}:density`,
    [columnStateStorageKey]
  );
  const fontFamilyStorageKey = React2.useMemo(
    () => `${columnStateStorageKey}:font-family`,
    [columnStateStorageKey]
  );
  const fontSizeStorageKey = React2.useMemo(
    () => `${columnStateStorageKey}:font-size`,
    [columnStateStorageKey]
  );
  const columnVisibilityStorageKey = React2.useMemo(
    () => `${columnStateStorageKey}:column-search-visibility`,
    [columnStateStorageKey]
  );
  const allColumnSearchOptions = React2.useMemo(
    () => columns.map((col, columnIndex) => {
      const raw = col;
      const actualField = String(col.field);
      const colId = resolveStableColumnId(columns, col, columnIndex);
      const label = col.headerName || actualField;
      const aliases = [
        label,
        actualField,
        colId,
        raw.tooltipField,
        raw.headerTooltip,
        ...Array.isArray(raw.searchAliases) ? raw.searchAliases : []
      ];
      return {
        field: colId,
        actualField,
        colId,
        label,
        searchText: normalizeColumnSearchText(
          aliases.filter(Boolean).join(" ")
        )
      };
    }),
    [columns]
  );
  React2.useMemo(() => {
    const tokens = getColumnSearchTokens(debouncedColumnSearch);
    if (tokens.length === 0) return allColumnSearchOptions;
    return allColumnSearchOptions.filter(
      (item) => tokens.some((term) => item.searchText.includes(term))
    );
  }, [allColumnSearchOptions, debouncedColumnSearch]);
  React2.useEffect(() => {
    const storage = getBrowserStorage();
    const savedDensity = storage?.getItem(densityStorageKey);
    if (savedDensity === "compact" || savedDensity === "comfortable" || savedDensity === "spacious") {
      setLocalDensity(savedDensity);
    }
  }, [densityStorageKey]);
  React2.useEffect(() => {
    const storage = getBrowserStorage();
    const savedFontFamily = storage?.getItem(fontFamilyStorageKey);
    const savedFontSize = storage?.getItem(fontSizeStorageKey);
    if (savedFontFamily)
      setLocalFontFamily(normalizeFontFamily(savedFontFamily));
    if (savedFontSize) setLocalFontSize(normalizeFontSize(savedFontSize));
  }, [fontFamilyStorageKey, fontSizeStorageKey]);
  const applyColumnSearchHeaderDomClasses = React2.useCallback(
    (matches, activeField) => {
      const root = rootRef.current;
      if (!root) return;
      const headerCells = root.querySelectorAll(
        ".ag-header-cell, .ag-header-group-cell"
      );
      headerCells.forEach((cell) => {
        const colId = cell.getAttribute("col-id") ?? cell.getAttribute("colid") ?? "";
        cell.classList.remove(
          "ag-column-search-match-header",
          "ag-column-search-active-header"
        );
        if (!colId) return;
        if (matches.has(colId))
          cell.classList.add("ag-column-search-match-header");
        if (activeField && colId === activeField)
          cell.classList.add("ag-column-search-active-header");
      });
    },
    []
  );
  const clearColumnSearchHeaderDomClasses = React2.useCallback(() => {
    const root = rootRef.current;
    if (!root) return;
    root.querySelectorAll(
      ".ag-column-search-match-header, .ag-column-search-active-header"
    ).forEach((cell) => {
      cell.classList.remove(
        "ag-column-search-match-header",
        "ag-column-search-active-header"
      );
    });
  }, []);
  React2.useEffect(() => {
    const api = gridApi ?? gridRef.current?.api;
    if (!api) return;
    const restoreTemporarilyShownColumns = () => {
      const entries = Array.from(
        columnSearchTemporarilyVisibleRef.current.entries()
      );
      if (entries.length === 0) return;
      const columnsToHideAgain = entries.filter(([, wasVisible]) => wasVisible === false).map(([colKey]) => colKey);
      try {
        if (columnsToHideAgain.length > 0) {
          api.setColumnsVisible?.(columnsToHideAgain, false);
          if (!api.setColumnsVisible) {
            columnsToHideAgain.forEach(
              (colKey) => api.setColumnVisible?.(colKey, false)
            );
          }
        }
      } catch {
      }
      columnSearchTemporarilyVisibleRef.current.clear();
    };
    const clearColumnSearchState = () => {
      restoreTemporarilyShownColumns();
      columnSearchMatchFieldsRef.current = /* @__PURE__ */ new Set();
      columnSearchActiveFieldRef.current = null;
      columnSearchLastJumpedFieldRef.current = null;
      setColumnSearchMatchFields((prev) => prev.length === 0 ? prev : []);
      setColumnSearchActiveField((prev) => prev === null ? prev : null);
      clearColumnSearchHeaderDomClasses();
      try {
        api.refreshCells?.({ force: false });
      } catch {
      }
    };
    const query = debouncedColumnSearch.trim();
    if (!query) {
      clearColumnSearchState();
      return;
    }
    const terms = getColumnSearchTokens(query);
    if (terms.length === 0) {
      clearColumnSearchState();
      return;
    }
    const matchedOptions = allColumnSearchOptions.filter(
      (item) => terms.some((term) => item.searchText.includes(term))
    );
    const matches = matchedOptions.map((item) => item.field);
    const activeOption = matchedOptions[0];
    const activeField = activeOption?.field ?? null;
    columnSearchMatchFieldsRef.current = new Set(matches);
    columnSearchActiveFieldRef.current = activeField;
    setColumnSearchMatchFields(
      (prev) => sameStringArray(prev, matches) ? prev : matches
    );
    setColumnSearchActiveField(
      (prev) => prev === activeField ? prev : activeField
    );
    try {
      const matchedColumns = matchedOptions.map((option) => ({
        option,
        column: findColumnSearchColumn(api, option)
      })).filter((entry) => Boolean(entry.column));
      const matchedColumnKeys = matchedColumns.map((entry) => getAGColumnId(entry.column)).filter(Boolean);
      const hiddenColumnKeys = matchedColumns.filter(
        (entry) => typeof entry.column?.isVisible === "function" && !entry.column.isVisible()
      ).map((entry) => getAGColumnId(entry.column)).filter(Boolean);
      hiddenColumnKeys.forEach((colKey) => {
        if (!columnSearchTemporarilyVisibleRef.current.has(colKey)) {
          columnSearchTemporarilyVisibleRef.current.set(colKey, false);
        }
      });
      if (hiddenColumnKeys.length > 0) {
        api.setColumnsVisible?.(hiddenColumnKeys, true);
        if (!api.setColumnsVisible) {
          hiddenColumnKeys.forEach(
            (colKey) => api.setColumnVisible?.(colKey, true)
          );
        }
      }
      const restoreColumnSearchFocus = () => {
        const input = columnSearchInputRef.current;
        if (!input) return;
        try {
          input.focus({ preventScroll: true });
        } catch {
          input.focus();
        }
      };
      const jumpToActiveColumn = (force = false) => {
        if (!activeOption) return;
        const activeColumn = findColumnSearchColumn(api, activeOption);
        const activeColKey = getAGColumnId(activeColumn) ?? activeOption.colId ?? activeOption.field;
        if (!activeColKey) return;
        if (!force && columnSearchLastJumpedFieldRef.current === activeColKey) {
          restoreColumnSearchFocus();
          return;
        }
        columnSearchLastJumpedFieldRef.current = activeColKey;
        try {
          api.ensureColumnVisible?.(activeColKey, "middle");
          api.flashCells?.({
            columns: [activeColKey],
            flashDuration: 500,
            fadeDuration: 300
          });
        } catch {
        }
        restoreColumnSearchFocus();
      };
      applyColumnSearchHeaderDomClasses(new Set(matches), activeField);
      api.refreshCells?.({
        force: false,
        columns: matchedColumnKeys.length > 0 ? matchedColumnKeys : void 0
      });
      jumpToActiveColumn();
      if (typeof requestAnimationFrame !== "undefined") {
        requestAnimationFrame(() => {
          applyColumnSearchHeaderDomClasses(new Set(matches), activeField);
          jumpToActiveColumn(true);
        });
      } else {
        setTimeout(() => {
          applyColumnSearchHeaderDomClasses(new Set(matches), activeField);
          jumpToActiveColumn(true);
        }, 0);
      }
    } catch {
    }
  }, [
    allColumnSearchOptions,
    applyColumnSearchHeaderDomClasses,
    clearColumnSearchHeaderDomClasses,
    debouncedColumnSearch,
    gridApi
  ]);
  const resolvedServerSideDatasource = React2.useMemo(() => {
    if (!isServerSideMode) return void 0;
    if (serverSideDatasource) return serverSideDatasource;
    if (!serverSideFetch) return void 0;
    return createAGGridServerSideDatasource(serverSideFetch, {
      pageSize: effectiveCacheBlockSize,
      quickFilter: debouncedQuickFilter,
      ...serverSideOptions,
      onRequest: (request) => {
        serverSideOptions?.onRequest?.(request);
        emitTelemetry(
          "grid.server_side.requested",
          {
            startRow: request.startRow,
            endRow: request.endRow,
            page: request.page,
            pageSize: request.pageSize,
            sortCount: request.sortModel.length,
            filterCount: Object.keys(request.filterModel).length
          },
          { severity: "debug" }
        );
      },
      onResponse: (request, response) => {
        serverSideOptions?.onResponse?.(request, response);
        emitTelemetry(
          "grid.server_side.responded",
          {
            page: request.page,
            rows: response.rows.length,
            totalRows: response.totalRows
          },
          { severity: "debug" }
        );
      },
      onError: (error2, request) => {
        serverSideOptions?.onError?.(error2, request);
        emitTelemetry(
          "grid.server_side.failed",
          {
            page: request.page,
            message: error2.message
          },
          { severity: "error" }
        );
      }
    });
  }, [
    debouncedQuickFilter,
    effectiveCacheBlockSize,
    emitTelemetry,
    isServerSideMode,
    serverSideDatasource,
    serverSideFetch,
    serverSideOptions
  ]);
  const largeDataReadinessResult = React2.useMemo(
    () => evaluateAGGridLargeDataReadiness({
      rowModelType,
      dataLength: data.length,
      estimatedRowCount,
      columnCount: columns.length,
      hasServerSideDatasource: Boolean(
        serverSideDatasource || resolvedServerSideDatasource
      ),
      hasServerSideFetch: Boolean(serverSideFetch),
      hasStableRowId: Boolean(
        getRowIdProp || data.some(
          (row) => row?.id !== void 0
        )
      ),
      withPagination,
      pageSize,
      cacheBlockSize: effectiveCacheBlockSize,
      maxBlocksInCache
    }),
    [
      columns.length,
      data,
      effectiveCacheBlockSize,
      estimatedRowCount,
      getRowIdProp,
      maxBlocksInCache,
      pageSize,
      resolvedServerSideDatasource,
      rowModelType,
      serverSideDatasource,
      serverSideFetch,
      withPagination
    ]
  );
  React2.useEffect(() => {
    setLargeDataWarnings(largeDataReadinessResult.issues);
    onLargeDataWarnings?.(largeDataReadinessResult.issues);
    if (largeDataReadinessResult.issues.length > 0) {
      emitTelemetry(
        "grid.large_data.warning",
        {
          count: largeDataReadinessResult.issues.length,
          highestSeverity: largeDataReadinessResult.highestSeverity,
          warnings: largeDataReadinessResult.issues.slice(0, 10)
        },
        {
          severity: largeDataReadinessResult.highestSeverity === "error" ? "error" : "warning"
        }
      );
    }
    if (showLargeDataWarnings && largeDataReadinessResult.issues.length > 0 && process.env.NODE_ENV !== "production") {
      console.warn(
        "[AGGridTable large-data]\n" + formatLargeDataReadinessIssues(largeDataReadinessResult.issues).join(
          "\n"
        )
      );
    }
  }, [
    emitTelemetry,
    largeDataReadinessResult,
    onLargeDataWarnings,
    showLargeDataWarnings
  ]);
  const showStatus = React2.useCallback((message) => {
    setStatusMessage(message);
    if (typeof window !== "undefined") {
      window.setTimeout(() => setStatusMessage(null), 2600);
    }
  }, []);
  const refreshSavedViews = React2.useCallback(() => {
    if (!withSavedViews) {
      setSavedViews([]);
      onSavedViewsChange?.([]);
      return;
    }
    const views = listGridViews(getBrowserStorage(), namedViewsStorageKey);
    setSavedViews(views);
    onSavedViewsChange?.(views);
  }, [namedViewsStorageKey, onSavedViewsChange, withSavedViews]);
  const syncSavedViewsFromRemote = React2.useCallback(
    async (showSuccessMessage = false) => {
      if (!withSavedViews || !savedViewsSyncAdapter?.list) return;
      try {
        const remoteViews = await savedViewsSyncAdapter.list();
        const mergedViews = mergeGridViews(
          getBrowserStorage(),
          namedViewsStorageKey,
          remoteViews,
          maxSavedViews
        );
        setSavedViews(mergedViews);
        onSavedViewsChange?.(mergedViews);
        emitTelemetry("grid.saved_view.sync_succeeded", {
          count: mergedViews.length
        });
        if (showSuccessMessage) {
          showStatus(
            isFa ? "\u06AF\u0632\u0627\u0631\u0634\u200C\u0647\u0627 \u0628\u0627 \u0633\u0631\u0648\u0631 \u0647\u0645\u06AF\u0627\u0645 \u0634\u062F" : "Saved views synced with server"
          );
        }
      } catch (error2) {
        const normalizedError = error2 instanceof Error ? error2 : new Error("Failed to sync saved views");
        emitTelemetry(
          "grid.saved_view.sync_failed",
          { message: normalizedError.message },
          { severity: "error" }
        );
        onSavedViewsSyncError?.(normalizedError);
        if (showSuccessMessage) {
          showStatus(
            isFa ? "\u0647\u0645\u06AF\u0627\u0645\u200C\u0633\u0627\u0632\u06CC \u06AF\u0632\u0627\u0631\u0634\u200C\u0647\u0627 \u0646\u0627\u0645\u0648\u0641\u0642 \u0628\u0648\u062F" : "Failed to sync saved views"
          );
        }
      }
    },
    [
      emitTelemetry,
      isFa,
      maxSavedViews,
      namedViewsStorageKey,
      onSavedViewsChange,
      onSavedViewsSyncError,
      savedViewsSyncAdapter,
      showStatus,
      withSavedViews
    ]
  );
  React2.useEffect(() => {
    refreshSavedViews();
  }, [refreshSavedViews]);
  React2.useEffect(() => {
    if (!(syncSavedViewsOnMount || backendIntegration?.syncSavedViewsOnMount))
      return;
    void syncSavedViewsFromRemote(false);
  }, [
    backendIntegration?.syncSavedViewsOnMount,
    syncSavedViewsOnMount,
    syncSavedViewsFromRemote
  ]);
  React2.useEffect(() => {
    const styleId = "ag-grid-custom-styles";
    let styleEl = document.getElementById(styleId);
    if (!styleEl) {
      styleEl = document.createElement("style");
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }
    const pivotFilterStyles = `
      /* Pivot tool panel \u2014 clearer backgrounds and readable text */
      .ag-theme-alpine .ag-column-panel,
      .ag-theme-alpine-custom .ag-column-panel {
        background: var(--card-bg, var(--ag-grid-table-theme-surface, #fff)) !important;
        color: var(--foreground, var(--ag-grid-table-theme-text, #111)) !important;
      }
      .ag-theme-alpine .ag-pivot-mode-panel,
      .ag-theme-alpine-custom .ag-pivot-mode-panel {
        background: var(--card-bg, var(--ag-grid-table-theme-surface, #fff)) !important;
        border-bottom: 1px solid var(--card-border, var(--ag-grid-table-theme-border, #e5e7eb)) !important;
        padding: 8px 12px !important;
      }
      .ag-theme-alpine .ag-pivot-mode-panel .ag-checkbox-label,
      .ag-theme-alpine-custom .ag-pivot-mode-panel .ag-checkbox-label {
        font-weight: 700 !important;
        font-size: 13px !important;
        color: var(--foreground, var(--ag-grid-table-theme-text, #111)) !important;
      }
      .ag-theme-alpine .ag-column-tool-panel-column-group,
      .ag-theme-alpine-custom .ag-column-tool-panel-column-group {
        background: var(--hover-bg, var(--ag-grid-table-theme-row-hover, #f5f5f5)) !important;
        border-radius: 6px !important;
        margin: 2px 4px !important;
        font-weight: 600 !important;
        color: var(--foreground, var(--ag-grid-table-theme-text, #111)) !important;
      }
      .ag-theme-alpine .ag-column-drop-title-bar,
      .ag-theme-alpine-custom .ag-column-drop-title-bar {
        background: var(--accent-soft, rgba(var(--accent-rgb, 79, 70, 229), 0.08)) !important;
        color: var(--foreground, var(--ag-grid-table-theme-text, #111)) !important;
        font-weight: 700 !important;
        font-size: 12px !important;
        text-transform: uppercase !important;
        letter-spacing: 0.05em !important;
        padding: 6px 10px !important;
        border-radius: 6px 6px 0 0 !important;
      }
      .ag-theme-alpine .ag-column-drop-cell,
      .ag-theme-alpine-custom .ag-column-drop-cell {
        background: var(--card-bg, var(--ag-grid-table-theme-surface, #fff)) !important;
        color: var(--foreground, var(--ag-grid-table-theme-text, #111)) !important;
        border: 1px solid var(--card-border, var(--ag-grid-table-theme-border, #e5e7eb)) !important;
        border-radius: 6px !important;
        font-size: 12px !important;
        font-weight: 800 !important;
        padding: 4px 10px !important;
        margin: 2px !important;
      }
      .ag-theme-alpine .ag-column-drop-cell:hover,
      .ag-theme-alpine-custom .ag-column-drop-cell:hover {
        background: var(--hover-bg, var(--ag-grid-table-theme-row-hover, #f5f5f5)) !important;
        border-color: var(--accent, var(--ag-grid-table-accent, #4f46e5)) !important;
      }
      .ag-theme-alpine .ag-filter-toolpanel-instance,
      .ag-theme-alpine-custom .ag-filter-toolpanel-instance {
        border-bottom: 1px solid var(--card-border, var(--ag-grid-table-theme-border, #e5e7eb)) !important;
      }
      .ag-theme-alpine .ag-filter-toolpanel-header,
      .ag-theme-alpine-custom .ag-filter-toolpanel-header {
        background: var(--hover-bg, var(--ag-grid-table-theme-row-hover, #f9fafb)) !important;
        color: var(--foreground, var(--ag-grid-table-theme-text, #111)) !important;
        font-weight: 600 !important;
        font-size: 13px !important;
      }
      .ag-theme-alpine .ag-header-cell-filter-button,
      .ag-theme-alpine-custom .ag-header-cell-filter-button {
        opacity: 0.6;
        transition: opacity 0.15s;
      }
      .ag-theme-alpine .ag-header-cell-filter-button:hover,
      .ag-theme-alpine-custom .ag-header-cell-filter-button:hover,
      .ag-theme-alpine .ag-header-cell-filtered .ag-header-cell-filter-button,
      .ag-theme-alpine-custom .ag-header-cell-filtered .ag-header-cell-filter-button {
        opacity: 1;
        color: var(--foreground, var(--ag-grid-table-theme-text, #111)) !important;
      }
      .ag-theme-alpine .ag-header-cell-filtered,
      .ag-theme-alpine-custom .ag-header-cell-filtered {
        background: var(--accent-soft, rgba(var(--accent-rgb, 79, 70, 229), 0.08)) !important;
      }
    `;
    styleEl.textContent = GRID_STYLES(resolvedRowHeight, resolvedHeaderHeight) + pivotFilterStyles;
  }, [resolvedRowHeight, resolvedHeaderHeight]);
  const onRangeSelectionChanged = React2.useCallback(() => {
    const api = gridRef.current?.api;
    if (!api) return;
    setSelectionMetrics(chunkXQTJHNP5_cjs.computeSelectionMetrics(api));
  }, []);
  React2.useEffect(() => {
    if (!dynamicFilterColumn || !data.length) {
      setFilterOptions([]);
      setHiddenFilterOptionsCount(0);
      return;
    }
    const counts = /* @__PURE__ */ new Map();
    data.forEach((row) => {
      const value = row[dynamicFilterColumn];
      if (value != null && value !== "") {
        const strValue = String(value);
        counts.set(strValue, (counts.get(strValue) || 0) + 1);
      }
    });
    const options = Array.from(counts.entries()).map(([value, count]) => ({ label: value, value, count })).sort(
      (a, b) => b.count - a.count || a.label.localeCompare(b.label, isFa ? "fa" : "en")
    );
    const limit = Math.max(0, maxDynamicFilterOptions);
    setFilterOptions(limit > 0 ? options.slice(0, limit) : options);
    setHiddenFilterOptionsCount(
      limit > 0 ? Math.max(0, options.length - limit) : 0
    );
    setActiveDynamicFilter("all");
  }, [data, dynamicFilterColumn, isFa, maxDynamicFilterOptions]);
  React2.useEffect(() => {
    if (!gridApi || !dynamicFilterColumn) return;
    const currentFilterModel = { ...gridApi.getFilterModel() ?? {} };
    if (activeDynamicFilter === "all") {
      delete currentFilterModel[dynamicFilterColumn];
    } else {
      currentFilterModel[dynamicFilterColumn] = {
        type: "equals",
        filter: activeDynamicFilter
      };
    }
    gridApi.setFilterModel(currentFilterModel);
    emitTelemetry("grid.dynamic_filter.changed", {
      column: dynamicFilterColumn,
      value: activeDynamicFilter
    });
  }, [activeDynamicFilter, emitTelemetry, gridApi, dynamicFilterColumn]);
  React2.useEffect(() => {
    gridApi?.setGridOption("quickFilterText", debouncedQuickFilter);
    if (debouncedQuickFilter) {
      emitTelemetry("grid.quick_filter.changed", {
        length: debouncedQuickFilter.length
      });
    }
  }, [debouncedQuickFilter, emitTelemetry, gridApi]);
  React2.useEffect(() => {
  }, [columnVisibilityStorageKey, gridApi]);
  React2.useEffect(() => {
    if (themeMode === "light") {
      setIsDarkMode(false);
      return;
    }
    if (themeMode === "dark") {
      setIsDarkMode(true);
      return;
    }
    if (typeof document === "undefined" || typeof MutationObserver === "undefined")
      return;
    const check = () => setIsDarkMode(document.documentElement.classList.contains("dark"));
    check();
    const obs = new MutationObserver(check);
    obs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"]
    });
    return () => obs.disconnect();
  }, [themeMode]);
  const localeText = React2.useMemo(
    () => isFa ? chunkXQTJHNP5_cjs.getPersianLocaleText() : void 0,
    [isFa]
  );
  const JalaliFilter = React2.useMemo(() => chunkXQTJHNP5_cjs.createJalaliDateFilter(), []);
  const stats = React2.useMemo(() => {
    if (!withStats || data.length === 0) return null;
    const numericField = columns.find(
      (col) => getColumnFieldType(col, data) === "number"
    )?.field;
    const total = data.length;
    const sum = numericField ? data.reduce((acc, row) => acc + (Number(row[numericField]) || 0), 0) : 0;
    const avg = numericField && total > 0 ? Math.round(sum / total) : 0;
    return { total, sum, avg };
  }, [data, columns, withStats]);
  const masterDetailEnabled = Boolean(masterDetail?.enabled ?? masterDetail);
  const columnDefs = React2.useMemo(() => {
    const detailExpandColumn = masterDetailEnabled ? {
      colId: "__ag_master_detail_expander__",
      headerName: "",
      width: 52,
      minWidth: 52,
      maxWidth: 52,
      pinned: isFa ? "right" : "left",
      lockPinned: true,
      lockPosition: true,
      suppressMovable: true,
      suppressHeaderMenuButton: true,
      sortable: false,
      resizable: false,
      suppressSizeToFit: true,
      filter: false,
      floatingFilter: false,
      valueGetter: () => "",
      cellRenderer: MasterDetailExpandCellRenderer,
      cellRendererParams: { isFa },
      enablePivot: false,
      enableRowGroup: false,
      enableValue: false,
      allowedAggFuncs: [],
      suppressColumnsToolPanel: true,
      suppressFiltersToolPanel: true,
      headerClass: "ag-grid-table-detail-expander-header",
      cellClass: "ag-grid-table-detail-expander-cell"
    } : null;
    const useDedicatedSelectionColumn = selectionEnabled && resolvedRowSelectionMode === "multiple";
    const selectionColumn = useDedicatedSelectionColumn ? {
      colId: "__ag_row_selection__",
      headerName: "",
      width: 48,
      minWidth: 48,
      maxWidth: 52,
      pinned: isFa ? "right" : "left",
      lockPinned: true,
      suppressMovable: true,
      suppressHeaderMenuButton: true,
      sortable: false,
      resizable: false,
      suppressSizeToFit: true,
      filter: false,
      floatingFilter: false,
      valueGetter: () => "",
      cellRenderer: void 0,
      checkboxSelection: true,
      headerCheckboxSelection: true,
      headerCheckboxSelectionFilteredOnly: false,
      enablePivot: false,
      enableRowGroup: false,
      enableValue: false,
      allowedAggFuncs: [],
      suppressColumnsToolPanel: true,
      suppressFiltersToolPanel: true,
      headerClass: "ag-grid-table-selection-column-header",
      cellClass: "ag-grid-table-selection-column-cell"
    } : null;
    const dataColumnDefs = columns.map((col, columnIndex) => {
      const field = String(col.field);
      const stableColId = resolveStableColumnId(columns, col, columnIndex);
      const isActionColumn = isActionColumnDefinition(col);
      const getColumnSearchHeaderClass = () => {
        const classes = ["ag-center-header"];
        const isMatch = columnSearchMatchFieldsRef.current.has(stableColId);
        const isActive = columnSearchActiveFieldRef.current === stableColId;
        if (isMatch) classes.push("ag-column-search-match-header");
        if (isActive) classes.push("ag-column-search-active-header");
        return classes.join(" ");
      };
      const fieldType = getColumnFieldType(col, data);
      const isDate = fieldType === "date" || fieldType === "jalaliDate";
      const isString = fieldType === "text" || fieldType === "enum";
      const useSetFilter = col.filter === "agSetColumnFilter" || isString && col.filter !== false;
      const isNumeric = fieldType === "number";
      const headerLength = String(col.headerName ?? col.field ?? "").length;
      const effectiveGridWidth = Math.min(
        viewportWidth || 1440,
        tableViewport.width || viewportWidth || 1440
      );
      const columnWidthScale = effectiveGridWidth < 900 ? 0.76 : effectiveGridWidth < 1100 ? 0.82 : effectiveGridWidth < 1320 ? 0.88 : effectiveGridWidth < 1540 ? 0.94 : 1;
      const headerBaseWidth = headerLength * (isFa ? 7.2 : 6.6) + 38;
      const responsiveHeaderMinWidth = Math.max(
        72,
        Math.min(
          effectiveGridWidth < 1180 ? 128 : 188,
          Math.round(headerBaseWidth * Math.max(0.86, columnWidthScale))
        )
      );
      const responsiveWidth = typeof col.width === "number" ? Math.max(
        responsiveHeaderMinWidth,
        Math.round(col.width * columnWidthScale)
      ) : void 0;
      const responsiveMaxWidth = typeof col.maxWidth === "number" ? Math.max(
        responsiveHeaderMinWidth,
        Math.round(col.maxWidth * Math.max(0.9, columnWidthScale))
      ) : col.maxWidth;
      const firstSelectionIndex = resolvedRowSelectionMode === "multiple" ? Math.max(
        0,
        columns.findIndex(
          (candidate) => !isActionColumnDefinition(candidate)
        )
      ) : -1;
      const shouldRenderSelectionCheckbox = !useDedicatedSelectionColumn && selectionEnabled && resolvedRowSelectionMode === "multiple" && columnIndex === firstSelectionIndex && !isActionColumn;
      const explicitColumnCheckbox = col.checkboxSelection === true && !isActionColumn && !useDedicatedSelectionColumn;
      const explicitHeaderCheckbox = col.headerCheckboxSelection === true && !isActionColumn && !useDedicatedSelectionColumn;
      const valueFormatter = col.cellRenderer ? void 0 : (params) => {
        const value = params.value;
        if (value === null || value === void 0) return "-";
        if (typeof value === "boolean") {
          if (isFa) return value ? "\u0641\u0639\u0627\u0644" : "\u063A\u06CC\u0631\u0641\u0639\u0627\u0644";
          return value ? "Active" : "Inactive";
        }
        if (col.valueFormatter) return col.valueFormatter(params);
        if (isDate) {
          const date = chunkXQTJHNP5_cjs.parseDateTimeValue(value);
          return date ? chunkXQTJHNP5_cjs.formatJalali(date) : "-";
        }
        if (typeof value === "number") {
          const rounded = Math.round(value);
          return isFa ? chunkXQTJHNP5_cjs.toPersianDigits(rounded.toLocaleString("en-US")) : rounded.toLocaleString("en-US");
        }
        return String(value);
      };
      const safeValueGetter = col.valueGetter ? (params) => {
        try {
          return col.valueGetter(params);
        } catch {
          return "-";
        }
      } : void 0;
      const resolvedMinWidth = Math.max(
        64,
        Math.min(
          col.minWidth ?? responsiveHeaderMinWidth,
          responsiveWidth ?? Number.POSITIVE_INFINITY
        )
      );
      const def = {
        field,
        colId: stableColId,
        headerName: col.headerName,
        headerTooltip: String(col.headerName ?? field),
        width: responsiveWidth,
        minWidth: resolvedMinWidth,
        maxWidth: responsiveMaxWidth,
        flex: col.flex ?? (responsiveWidth ? void 0 : 1),
        sortable: col.sortable !== false,
        comparator: isDate ? chunkXQTJHNP5_cjs.compareDateTimeValues : void 0,
        resizable: col.resizable !== false,
        suppressSizeToFit: Boolean(
          isActionColumn || col.suppressSizeToFit
        ),
        filter: isDate ? JalaliFilter : useSetFilter ? "agSetColumnFilter" : col.filter !== false ? col.filter || true : false,
        floatingFilter: false,
        enableRowGroup: !isActionColumn && col.enableRowGroup !== false && withGrouping,
        enablePivot: !isActionColumn && col.enablePivot !== false,
        enableValue: !isActionColumn && col.enableValue !== false,
        editable: col.editable || false,
        pinned: col.pinned,
        hide: Boolean(col.hide),
        cellStyle: col.cellStyle,
        cellClass: col.cellClass,
        cellRendererParams: col.cellRendererParams,
        tooltipField: col.tooltipField ? String(col.tooltipField) : field,
        tooltipValueGetter: col.tooltipValueGetter,
        wrapText: col.wrapText,
        autoHeight: col.autoHeight,
        valueFormatter,
        valueGetter: safeValueGetter,
        aggFunc: isActionColumn ? void 0 : col.aggFunc || (isNumeric ? "sum" : void 0),
        allowedAggFuncs: isActionColumn ? [] : void 0,
        // Action/button columns stay visible and manageable in the main Columns panel,
        // but are excluded from pivot, row-group and aggregation targets above.
        suppressColumnsToolPanel: col.suppressColumnsToolPanel,
        suppressFiltersToolPanel: col.suppressFiltersToolPanel,
        lockVisible: col.lockVisible,
        // Selection is rendered in one place only: the dedicated selection column when enabled.
        // Action/button columns never receive row-selection checkboxes.
        checkboxSelection: explicitColumnCheckbox || shouldRenderSelectionCheckbox,
        headerCheckboxSelection: explicitHeaderCheckbox || shouldRenderSelectionCheckbox,
        headerCheckboxSelectionFilteredOnly: col.headerCheckboxSelectionFilteredOnly ?? false,
        headerClass: getColumnSearchHeaderClass,
        cellClassRules: {
          "ag-column-search-match": () => columnSearchMatchFieldsRef.current.has(stableColId),
          "ag-column-search-active": () => columnSearchActiveFieldRef.current === stableColId
        },
        filterParams: {
          buttons: ["reset", "apply"],
          closeOnApply: true,
          debounceMs: 300,
          ...useSetFilter ? { suppressMiniFilter: false, selectAllOnMiniFilter: true } : {},
          ...col.filterParams
        }
      };
      const isLegacyMasterDetailRenderer = masterDetailEnabled && col.cellRenderer === "agGroupCellRenderer";
      if (col.cellRenderer && !isLegacyMasterDetailRenderer) {
        if (typeof col.cellRenderer === "string") {
          def.cellRenderer = col.cellRenderer;
        } else {
          const originalRenderer = col.cellRenderer;
          def.cellRenderer = (params) => {
            const isGroupRow = params.node?.group === true;
            if (isGroupRow) {
              const value = params.value;
              if (value === void 0 || value === null) return "";
              if (value instanceof Date) return chunkXQTJHNP5_cjs.formatJalali(value);
              return String(value);
            }
            try {
              const result = originalRenderer(params);
              if (result === null || result === void 0) return null;
              if (React2__default.default.isValidElement(result)) return result;
              if (Array.isArray(result)) return /* @__PURE__ */ jsxRuntime.jsx(jsxRuntime.Fragment, { children: result });
              return /* @__PURE__ */ jsxRuntime.jsx(
                "span",
                {
                  style: {
                    display: "flex",
                    alignItems: "center",
                    width: "100%",
                    height: "100%"
                  },
                  children: String(result)
                }
              );
            } catch (error2) {
              console.error("Error in cellRenderer:", error2);
              return /* @__PURE__ */ jsxRuntime.jsx("span", { style: { color: "var(--danger)" }, children: "\u274C" });
            }
          };
        }
      }
      return def;
    });
    return [detailExpandColumn, selectionColumn, ...dataColumnDefs].filter(
      (column) => Boolean(column)
    );
  }, [
    columns,
    masterDetailEnabled,
    resolvedRowSelectionMode,
    selectionEnabled,
    withGrouping,
    JalaliFilter,
    data,
    isFa,
    tableViewport.width,
    viewportWidth
  ]);
  const initialColumnSignature = React2.useMemo(
    () => JSON.stringify({
      masterDetail: masterDetailEnabled,
      selectionMode: resolvedRowSelectionMode,
      columns: columns.map((column, index) => ({
        id: resolveStableColumnId(columns, column, index),
        field: String(column.field ?? ""),
        headerName: String(column.headerName ?? ""),
        width: column.width ?? null,
        minWidth: column.minWidth ?? null,
        maxWidth: column.maxWidth ?? null,
        flex: column.flex ?? null,
        pinned: column.pinned ?? null,
        hidden: Boolean(column.hide),
        resizable: column.resizable !== false,
        suppressSizeToFit: Boolean(column.suppressSizeToFit)
      }))
    }),
    [columns, masterDetailEnabled, resolvedRowSelectionMode]
  );
  const detailColumnDefs = React2.useMemo(
    () => masterDetail ? createDetailColumnDefs(masterDetail.detailColumns, isFa) : [],
    [masterDetail, isFa]
  );
  const resolvedDetailCellRendererParams = React2.useMemo(() => {
    if (!masterDetailEnabled || !masterDetail) return void 0;
    const sharedDetailOptions = {
      theme: "legacy",
      columnDefs: detailColumnDefs,
      defaultColDef: {
        sortable: true,
        resizable: true,
        filter: true,
        minWidth: 110,
        flex: 1
      },
      enableRtl: isFa,
      localeText: isFa ? chunkXQTJHNP5_cjs.getPersianLocaleText() : void 0,
      rowHeight: 40,
      headerHeight: 40,
      tooltipShowDelay: 250,
      animateRows: false,
      suppressCellFocus: false,
      overlayNoRowsTemplate: isFa ? '<span class="ag-grid-table-detail-empty-message">\u0627\u0637\u0644\u0627\u0639\u0627\u062A \u0645\u0631\u062A\u0628\u0637\u06CC \u062B\u0628\u062A \u0646\u0634\u062F\u0647 \u0627\u0633\u062A</span>' : '<span class="ag-grid-table-detail-empty-message">No related records</span>',
      getRowId: masterDetail.getDetailRowId ? (params) => String(masterDetail.getDetailRowId?.(params.data)) : void 0,
      ...masterDetail.detailGridOptions
    };
    return {
      detailGridOptions: sharedDetailOptions,
      refreshStrategy: "rows",
      getDetailRowData: (params) => {
        let result;
        try {
          result = masterDetail.getDetailRows(params.data);
        } catch (error2) {
          masterDetail.onDetailError?.(error2, params.data);
          params.successCallback([]);
          return;
        }
        Promise.resolve(result).then((rows) => {
          params.successCallback(Array.isArray(rows) ? rows : []);
        }).catch((error2) => {
          masterDetail.onDetailError?.(error2, params.data);
          params.successCallback([]);
        });
      }
    };
  }, [
    detailColumnDefs,
    isFa,
    masterDetail,
    masterDetailEnabled
  ]);
  const defaultColDef = React2.useMemo(
    () => ({
      sortable: true,
      resizable: true,
      filter: true,
      floatingFilter: false,
      suppressHeaderFilterButton: false,
      enableRowGroup: true,
      enableValue: true,
      enablePivot: true,
      minWidth: 96,
      flex: 1,
      wrapHeaderText: false,
      autoHeaderHeight: false,
      suppressSizeToFit: false,
      headerClass: "ag-center-header",
      cellStyle: {
        fontSize: "var(--ag-grid-table-font-size, 16px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center"
      },
      filterParams: {
        buttons: ["reset", "apply"],
        closeOnApply: true,
        debounceMs: 300
      }
    }),
    [withGrouping]
  );
  const autoGroupColumnDef = React2.useMemo(
    () => ({
      headerName: isFa ? "\u06AF\u0631\u0648\u0647" : "Group",
      minWidth: 220,
      width: 260,
      maxWidth: 420,
      resizable: true,
      sortable: true,
      suppressSizeToFit: true,
      headerClass: "ag-center-header ag-grid-table-auto-group-header",
      cellClass: "ag-grid-table-auto-group-cell",
      cellRenderer: RowGroupCellRenderer,
      cellRendererParams: {
        isFa,
        suppressCount: true
      }
    }),
    [isFa]
  );
  const sideBar = React2.useMemo(() => {
    if (!withSidebar) return void 0;
    return {
      toolPanels: [
        {
          id: "columns",
          labelDefault: isFa ? "\u0627\u0646\u062A\u062E\u0627\u0628 \u0633\u062A\u0648\u0646\u200C\u0647\u0627" : "Columns",
          labelKey: "columns",
          iconKey: "columns",
          toolPanel: "agColumnsToolPanel",
          toolPanelParams: {
            suppressRowGroups: false,
            suppressValues: false,
            suppressPivots: false,
            suppressPivotMode: false,
            suppressColumnFilter: false,
            suppressColumnSelectAll: false,
            suppressColumnExpandAll: false
          }
        },
        {
          id: "filters",
          labelDefault: isFa ? "\u0641\u06CC\u0644\u062A\u0631\u0647\u0627" : "Filters",
          labelKey: "filters",
          iconKey: "filter",
          toolPanel: "agFiltersToolPanel"
        },
        ...withPivot ? [
          {
            id: "pivots",
            labelDefault: isFa ? "\u0628\u0631\u0686\u0633\u0628\u200C\u0647\u0627\u06CC \u0633\u062A\u0648\u0646" : "Column Labels",
            labelKey: "pivots",
            iconKey: "menu",
            toolPanel: "agPivotToolPanel",
            toolPanelParams: {
              suppressRowGroups: false,
              suppressValues: false,
              suppressPivots: false,
              suppressPivotMode: false,
              suppressColumnFilter: false,
              suppressColumnSelectAll: false,
              suppressColumnExpandAll: false
            }
          }
        ] : []
      ],
      position: isFa ? "left" : "right"
    };
  }, [withSidebar, withPivot, isFa]);
  const statusBarDef = React2.useMemo(
    () => ({
      statusPanels: [
        {
          statusPanel: "agTotalAndFilteredRowCountComponent",
          align: isFa ? "right" : "left"
        },
        {
          statusPanel: "agTotalRowCountComponent",
          align: isFa ? "right" : "left"
        },
        {
          statusPanel: "agFilteredRowCountComponent",
          align: isFa ? "right" : "left"
        },
        {
          statusPanel: "agSelectedRowCountComponent",
          align: isFa ? "left" : "right"
        },
        {
          statusPanel: "agAggregationComponent",
          align: isFa ? "left" : "right"
        }
      ]
    }),
    [isFa]
  );
  const rowSelectionConfig = React2.useMemo(() => {
    if (resolvedRowSelectionMode === "none") return void 0;
    return resolvedRowSelectionMode === "single" ? "single" : "multiple";
  }, [resolvedRowSelectionMode]);
  const selectionColumnDef = React2.useMemo(() => void 0, []);
  const processCellForClipboard = React2.useCallback(
    (params) => {
      const { value } = params;
      if (value == null) return "";
      if (value instanceof Date)
        return isFa ? chunkXQTJHNP5_cjs.formatJalali(value) : value.toLocaleDateString();
      return String(value);
    },
    [isFa]
  );
  const fitVisibleColumns = React2.useCallback(
    (delayMs = 160, reason = "layout", force = false) => {
      const api = gridApi ?? gridRef.current?.api;
      return chunkXQTJHNP5_cjs.scheduleAutoFitGridColumns(api, {
        container: gridContainerRef.current,
        delayMs,
        minColumnWidth: 96,
        reason,
        force,
        measureContent: force && reason === "manual" || reason === "initial",
        stretchToFill: true,
        protectedColumnIds: manuallyResizedColumnIdsRef.current
      });
    },
    [gridApi]
  );
  const resetTransientGridStateForFreshMount = React2.useCallback(
    (api, updateReactState = true) => {
      if (!api) return;
      const agApi = api;
      try {
        clearGridState(getBrowserStorage(), columnStateStorageKey);
      } catch {
      }
      resetGridRuntimeState(agApi);
      manuallyResizedColumnIdsRef.current.clear();
      savedLayoutAppliedRef.current = false;
      hasAutoSizedInitialColumnsRef.current = false;
      initialAutoSizeScheduledRef.current = false;
      initialAutoSizeGenerationRef.current += 1;
      isInitialAutoSizingRef.current = false;
      if (updateReactState) {
        setQuickFilter((prev) => prev === "" ? prev : "");
        setSelectedRows((prev) => prev.length === 0 ? prev : []);
        setActiveDynamicFilter((prev) => prev === "all" ? prev : "all");
        setGroupColumns((prev) => prev.length === 0 ? prev : []);
        setIsPivotMode((prev) => prev === false ? prev : false);
      }
    },
    [columnStateStorageKey]
  );
  const autoSizeInitialColumnsOnce = React2.useCallback(
    (api) => {
      if (!api || hasAutoSizedInitialColumnsRef.current || initialAutoSizeScheduledRef.current || savedLayoutAppliedRef.current)
        return;
      initialAutoSizeScheduledRef.current = true;
      isInitialAutoSizingRef.current = true;
      const generation = initialAutoSizeGenerationRef.current;
      const runInitialAutoSize = () => {
        if (generation !== initialAutoSizeGenerationRef.current || savedLayoutAppliedRef.current || hasAutoSizedInitialColumnsRef.current) {
          if (generation === initialAutoSizeGenerationRef.current) {
            initialAutoSizeScheduledRef.current = false;
            isInitialAutoSizingRef.current = false;
          }
          return;
        }
        chunkXQTJHNP5_cjs.scheduleAutoFitGridColumns(api, {
          container: gridContainerRef.current,
          minColumnWidth: 96,
          reason: "initial",
          force: true,
          measureContent: true,
          stretchToFill: true,
          protectedColumnIds: manuallyResizedColumnIdsRef.current,
          onComplete: (completed) => {
            if (generation !== initialAutoSizeGenerationRef.current) return;
            hasAutoSizedInitialColumnsRef.current = completed;
            initialAutoSizeScheduledRef.current = false;
            isInitialAutoSizingRef.current = false;
          }
        });
      };
      const scheduleAfterFonts = () => {
        if (generation !== initialAutoSizeGenerationRef.current) return;
        scheduleAGGridAnimationFrame(runInitialAutoSize);
      };
      const fontSet = typeof document !== "undefined" ? document.fonts : void 0;
      if (fontSet && fontSet.status !== "loaded") {
        fontSet.ready.then(scheduleAfterFonts, scheduleAfterFonts);
      } else {
        scheduleAfterFonts();
      }
    },
    []
  );
  React2.useEffect(() => {
    if (!gridApi) return;
    if (initialColumnSignatureRef.current !== initialColumnSignature) {
      initialColumnSignatureRef.current = initialColumnSignature;
      initialAutoSizeGenerationRef.current += 1;
      hasAutoSizedInitialColumnsRef.current = false;
      initialAutoSizeScheduledRef.current = false;
      isInitialAutoSizingRef.current = false;
    }
    autoSizeInitialColumnsOnce(gridApi);
  }, [
    autoSizeInitialColumnsOnce,
    data.length,
    gridApi,
    initialColumnSignature
  ]);
  React2.useEffect(() => {
    if (!gridApi || !withPivot || typeof document === "undefined") return;
    const root = rootRef.current;
    if (!root) return;
    const cleanups = [];
    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
    const installSplitters = () => {
      const wrapper = root.querySelector(
        ".ag-theme-alpine-custom .ag-tool-panel-wrapper"
      );
      if (!wrapper) return;
      const dropSections = Array.from(
        wrapper.querySelectorAll(".ag-column-drop")
      ).filter(
        (section) => section.closest(".ag-tool-panel-wrapper") === wrapper || Boolean(section.closest(".ag-column-panel"))
      );
      dropSections.forEach((section, index) => {
        section.classList.add("ag-grid-table-pivot-section-resizable");
        if (index >= dropSections.length - 1) return;
        if (section.nextElementSibling?.classList.contains(
          "ag-grid-table-pivot-section-splitter"
        ))
          return;
        const splitter = document.createElement("div");
        splitter.className = "ag-grid-table-pivot-section-splitter";
        splitter.setAttribute("role", "separator");
        splitter.setAttribute("aria-orientation", "horizontal");
        splitter.setAttribute(
          "title",
          isFa ? "\u0628\u0631\u0627\u06CC \u062A\u063A\u06CC\u06CC\u0631 \u0627\u0631\u062A\u0641\u0627\u0639 \u0628\u06A9\u0634\u06CC\u062F" : "Drag to resize this section"
        );
        section.insertAdjacentElement("afterend", splitter);
        let frame = 0;
        let lastClientY = 0;
        const onPointerDown = (event) => {
          if (event.button !== 0) return;
          event.preventDefault();
          event.stopPropagation();
          const startY = event.clientY;
          const startHeight = section.getBoundingClientRect().height || 96;
          const panelHeight = wrapper.getBoundingClientRect().height || 520;
          const maxHeight = clamp(panelHeight - 112, 150, 360);
          lastClientY = startY;
          root.classList.add("ag-grid-table-pivot-section-resizing");
          splitter.classList.add("is-dragging");
          const applyHeight = () => {
            frame = 0;
            const delta = lastClientY - startY;
            const nextHeight = clamp(
              Math.round(startHeight + delta),
              72,
              maxHeight
            );
            section.style.setProperty("height", `${nextHeight}px`, "important");
            section.style.setProperty(
              "max-height",
              `${Math.max(nextHeight, 72)}px`,
              "important"
            );
            section.style.setProperty("overflow-y", "auto", "important");
            section.classList.add("ag-grid-table-pivot-section-user-sized");
          };
          const onPointerMove = (moveEvent) => {
            moveEvent.preventDefault();
            lastClientY = moveEvent.clientY;
            if (!frame) frame = window.requestAnimationFrame(applyHeight);
          };
          const onPointerUp = () => {
            if (frame) {
              window.cancelAnimationFrame(frame);
              frame = 0;
              applyHeight();
            }
            root.classList.remove("ag-grid-table-pivot-section-resizing");
            splitter.classList.remove("is-dragging");
            document.removeEventListener("pointermove", onPointerMove);
            document.removeEventListener("pointerup", onPointerUp);
            document.removeEventListener("pointercancel", onPointerUp);
          };
          document.addEventListener("pointermove", onPointerMove, {
            passive: false
          });
          document.addEventListener("pointerup", onPointerUp);
          document.addEventListener("pointercancel", onPointerUp);
        };
        splitter.addEventListener("pointerdown", onPointerDown);
        cleanups.push(() => {
          splitter.removeEventListener("pointerdown", onPointerDown);
          splitter.remove();
        });
      });
    };
    const observer = new MutationObserver(() => installSplitters());
    observer.observe(root, { childList: true, subtree: true });
    installSplitters();
    return () => {
      observer.disconnect();
      cleanups.splice(0).forEach((cleanup) => cleanup());
      root.classList.remove("ag-grid-table-pivot-section-resizing");
    };
  }, [gridApi, isFa, withPivot]);
  const onGridReady = React2.useCallback(
    (params) => {
      setGridApi(params.api);
      if (isServerSideMode && resolvedServerSideDatasource) {
        params.api.setGridOption(
          "serverSideDatasource",
          resolvedServerSideDatasource
        );
      }
      resetTransientGridStateForFreshMount(params.api);
      const readyAt = getRuntimeNow();
      const initialRenderMs = Math.max(0, readyAt - mountedAtRef.current);
      if (!initialReadyReportedRef.current) {
        initialReadyReportedRef.current = true;
        const initialWarnings = evaluateAGGridPerformanceBudget(
          {
            rowCount: effectiveRowCountForDiagnostics,
            columnCount: columns.length,
            cellCount: effectiveRowCountForDiagnostics * columns.length,
            initialRenderMs
          },
          performanceBudget
        );
        setPerformanceWarnings(initialWarnings);
        onPerformanceWarnings?.(initialWarnings);
        emitTelemetry(
          "grid.ready",
          {
            initialRenderMs: Math.round(initialRenderMs),
            warningCount: initialWarnings.length
          },
          {
            durationMs: Math.round(initialRenderMs),
            severity: initialWarnings.length > 0 ? "warning" : "info"
          }
        );
        if (initialWarnings.length > 0) {
          emitTelemetry(
            "grid.render.performance_warning",
            {
              phase: "initial_ready",
              warnings: initialWarnings
            },
            { severity: "warning", durationMs: Math.round(initialRenderMs) }
          );
        }
      }
      params.api.setGridOption("pivotMode", isPivotMode);
      if (isPivotMode) {
        params.api.openToolPanel("pivot");
      } else {
        params.api.closeToolPanel();
      }
      if (!isPivotMode) {
        params.api.closeToolPanel();
      }
      onExternalGridReady?.(params);
    },
    [
      columns.length,
      effectiveRowCountForDiagnostics,
      emitTelemetry,
      isServerSideMode,
      onExternalGridReady,
      onPerformanceWarnings,
      performanceBudget,
      resetTransientGridStateForFreshMount,
      resolvedServerSideDatasource,
      isPivotMode
    ]
  );
  React2.useEffect(() => {
    if (!gridApi || !isServerSideMode || !resolvedServerSideDatasource) return;
    gridApi.setGridOption("serverSideDatasource", resolvedServerSideDatasource);
    gridApi.refreshServerSide({ purge: true });
  }, [gridApi, isServerSideMode, resolvedServerSideDatasource]);
  const syncGroupColumns = React2.useCallback(() => {
    try {
      setGroupColumns(
        gridApi?.getRowGroupColumns().map((c) => c.getColId()) || []
      );
    } catch {
    }
  }, [gridApi]);
  const onSelectionChanged = React2.useCallback(() => {
    const selected = gridRef.current?.api.getSelectedRows() || [];
    setSelectedRows(selected);
    onSelectionChange?.(selected);
    onSelectionChangedProp?.(selected);
    emitTelemetry(
      "grid.selection.changed",
      { selectedCount: selected.length },
      { severity: "debug" }
    );
  }, [emitTelemetry, onSelectionChange, onSelectionChangedProp]);
  const onRowClicked = React2.useCallback(
    (event) => {
      if (event.data) {
        emitTelemetry(
          "grid.row.clicked",
          { rowId: event.node?.id ?? event.data?.id },
          { severity: "debug" }
        );
        if (onRowClick) onRowClick(event.data);
      }
    },
    [emitTelemetry, onRowClick]
  );
  const handleRefresh = React2.useCallback(async () => {
    setIsRefreshing(true);
    const startedAt = getRuntimeNow();
    emitTelemetry("grid.refresh.started");
    try {
      if (onRefresh) await onRefresh();
      setTimeout(() => {
        gridApi?.refreshCells({ force: false });
      }, 100);
      const durationMs = Math.round(getRuntimeNow() - startedAt);
      emitTelemetry("grid.refresh.succeeded", {}, { durationMs });
    } catch (error2) {
      const normalizedError = error2 instanceof Error ? error2 : new Error("Refresh failed");
      emitTelemetry(
        "grid.refresh.failed",
        { message: normalizedError.message },
        { severity: "error" }
      );
      throw error2;
    } finally {
      setIsRefreshing(false);
    }
  }, [emitTelemetry, onRefresh, gridApi, fitVisibleColumns]);
  const exportToCsv = React2.useCallback(() => {
    const fileName = createDatedExportFileName(exportBaseName, "csv");
    gridRef.current?.api.exportDataAsCsv({
      fileName,
      allColumns: true,
      processCellCallback: processCellForClipboard
    });
    emitTelemetry("grid.export.csv", { fileName });
  }, [emitTelemetry, exportBaseName, processCellForClipboard]);
  const exportToExcel = React2.useCallback(() => {
    const fileName = createDatedExportFileName(exportBaseName, "xlsx");
    try {
      gridRef.current?.api.exportDataAsExcel({
        fileName,
        sheetName: exportBaseName.slice(0, 31) || "Sheet1"
      });
      emitTelemetry("grid.export.excel", { fileName });
    } catch (error2) {
      const normalizedError = error2 instanceof Error ? error2 : new Error("Excel export is not available");
      emitTelemetry(
        "grid.error",
        { area: "excel_export", message: normalizedError.message },
        { severity: "error" }
      );
      showStatus(
        isFa ? "\u062E\u0631\u0648\u062C\u06CC Excel \u062F\u0631 \u0627\u06CC\u0646 \u0646\u0633\u062E\u0647 AG Grid \u0641\u0639\u0627\u0644 \u0646\u06CC\u0633\u062A" : "Excel export is not available in this AG Grid build"
      );
    }
  }, [emitTelemetry, exportBaseName, isFa, showStatus]);
  const clearGrouping = React2.useCallback(() => {
    gridApi?.setRowGroupColumns([]);
    setGroupColumns([]);
    fitVisibleColumns(180, "visibility");
  }, [gridApi, fitVisibleColumns]);
  React2.useEffect(() => {
    if (!autoResizeOnContainer || !gridApi || !gridContainerRef.current || typeof ResizeObserver === "undefined")
      return;
    let timeout;
    const observer = new ResizeObserver((entries) => {
      const nextWidth = Math.round(
        entries[0]?.contentRect?.width ?? gridContainerRef.current?.clientWidth ?? 0
      );
      if (nextWidth > 0 && Math.abs(nextWidth - lastObservedContainerWidthRef.current) < 64)
        return;
      lastObservedContainerWidthRef.current = nextWidth;
      if (nextWidth > 0 && !hasAutoSizedInitialColumnsRef.current && !initialAutoSizeScheduledRef.current && !savedLayoutAppliedRef.current) {
        autoSizeInitialColumnsOnce(gridApi);
        return;
      }
      if (timeout) clearTimeout(timeout);
      timeout = setTimeout(
        () => {
          try {
            fitVisibleColumns(220, "resize");
            emitTelemetry(
              "grid.runtime.container_resized",
              {},
              { severity: "debug" }
            );
          } catch (error2) {
            const normalizedError = error2 instanceof Error ? error2 : new Error("Container resize handling failed");
            emitTelemetry(
              "grid.runtime.resize_failed",
              { message: normalizedError.message },
              { severity: "warning" }
            );
          }
        },
        Math.max(220, resizeDebounceMs)
      );
    });
    observer.observe(gridContainerRef.current);
    return () => {
      if (timeout) clearTimeout(timeout);
      observer.disconnect();
    };
  }, [
    autoResizeOnContainer,
    emitTelemetry,
    gridApi,
    resizeDebounceMs,
    fitVisibleColumns,
    autoSizeInitialColumnsOnce
  ]);
  const getRowId = React2.useCallback(
    (params) => {
      if (getRowIdProp && params.data)
        return String(getRowIdProp(params.data, params.node?.rowIndex));
      const id = params.data?.id;
      if (id !== void 0 && id !== null) return String(id);
      if (params.data && typeof params.data === "object") {
        const rowObject = params.data;
        const existingId = fallbackRowIdMapRef.current.get(rowObject);
        if (existingId) return existingId;
        const generatedId = `row-${fallbackRowIdCounterRef.current++}`;
        fallbackRowIdMapRef.current.set(rowObject, generatedId);
        return generatedId;
      }
      return String(params.node?.id ?? params.node?.rowIndex ?? "row");
    },
    [getRowIdProp]
  );
  const saveColumnState = React2.useCallback(
    (silent = false) => {
      try {
        const ok = saveGridState(
          gridApi,
          getBrowserStorage(),
          columnStateStorageKey,
          persistQuickFilter ? quickFilter : void 0
        );
        emitTelemetry("grid.layout.saved", { ok, silent });
        const shouldSaveBackendPreference = Boolean(
          resolvedPreferencesAdapter && (autoSavePreferences || backendIntegration?.autoSavePreferences)
        );
        if (shouldSaveBackendPreference) {
          const snapshot = createGridStateSnapshot(
            gridApi,
            persistQuickFilter ? quickFilter : void 0
          );
          if (snapshot) {
            void resolvedPreferencesAdapter.save(snapshot, backendContext).then(
              () => emitTelemetry("grid.backend.preferences_saved", {
                silent
              })
            ).catch((error2) => {
              const normalizedError = error2 instanceof Error ? error2 : new Error("Failed to save grid preferences to backend");
              emitTelemetry(
                "grid.backend.preferences_failed",
                { area: "save", message: normalizedError.message },
                { severity: "error" }
              );
              onPreferencesSyncError?.(normalizedError);
            });
          }
        }
        if (!silent)
          showStatus(
            ok ? isFa ? "\u0686\u06CC\u062F\u0645\u0627\u0646 \u062C\u062F\u0648\u0644 \u0630\u062E\u06CC\u0631\u0647 \u0634\u062F" : "Grid layout saved" : isFa ? "\u0630\u062E\u06CC\u0631\u0647\u200C\u0633\u0627\u0632\u06CC \u062F\u0631 \u0645\u0631\u0648\u0631\u06AF\u0631 \u062F\u0631 \u062F\u0633\u062A\u0631\u0633 \u0646\u06CC\u0633\u062A" : "Browser storage is unavailable"
          );
      } catch (error2) {
        const normalizedError = error2 instanceof Error ? error2 : new Error("Failed to save grid layout");
        emitTelemetry(
          "grid.error",
          { area: "layout_save", message: normalizedError.message },
          { severity: "error" }
        );
        if (!silent)
          showStatus(
            isFa ? "\u0630\u062E\u06CC\u0631\u0647 \u0686\u06CC\u062F\u0645\u0627\u0646 \u062C\u062F\u0648\u0644 \u0646\u0627\u0645\u0648\u0641\u0642 \u0628\u0648\u062F" : "Failed to save grid layout"
          );
      }
    },
    [
      autoSavePreferences,
      backendContext,
      backendIntegration?.autoSavePreferences,
      emitTelemetry,
      gridApi,
      columnStateStorageKey,
      onPreferencesSyncError,
      persistQuickFilter,
      quickFilter,
      resolvedPreferencesAdapter,
      showStatus,
      isFa
    ]
  );
  const restoreColumnState = React2.useCallback(() => {
    const result = restoreGridState(
      gridApi,
      getBrowserStorage(),
      columnStateStorageKey,
      {
        restoreQuickFilter: persistQuickFilter ? setQuickFilter : void 0
      }
    );
    emitTelemetry(
      "grid.layout.restored",
      result
    );
    if (result.restored) {
      savedLayoutAppliedRef.current = true;
      hasAutoSizedInitialColumnsRef.current = true;
      showStatus(isFa ? "\u0686\u06CC\u062F\u0645\u0627\u0646 \u062C\u062F\u0648\u0644 \u0628\u0627\u0632\u06CC\u0627\u0628\u06CC \u0634\u062F" : "Grid layout restored");
    } else if (result.clearedCorruptState)
      showStatus(
        isFa ? "\u0686\u06CC\u062F\u0645\u0627\u0646 \u0630\u062E\u06CC\u0631\u0647\u200C\u0634\u062F\u0647 \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0628\u0648\u062F \u0648 \u067E\u0627\u06A9 \u0634\u062F" : "Invalid saved layout was cleared"
      );
    else
      showStatus(
        isFa ? "\u0686\u06CC\u062F\u0645\u0627\u0646 \u0630\u062E\u06CC\u0631\u0647\u200C\u0634\u062F\u0647\u200C\u0627\u06CC \u06CC\u0627\u0641\u062A \u0646\u0634\u062F" : "No saved layout found"
      );
  }, [
    emitTelemetry,
    gridApi,
    columnStateStorageKey,
    persistQuickFilter,
    showStatus,
    isFa
  ]);
  const resetColumnState = React2.useCallback(() => {
    clearGridState(getBrowserStorage(), columnStateStorageKey);
    manuallyResizedColumnIdsRef.current.clear();
    gridApi?.resetColumnState();
    gridApi?.setFilterModel(null);
    setQuickFilter("");
    fitVisibleColumns(0, "layout");
    emitTelemetry("grid.layout.reset");
    showStatus(isFa ? "\u0686\u06CC\u062F\u0645\u0627\u0646 \u062C\u062F\u0648\u0644 \u0628\u0627\u0632\u0646\u0634\u0627\u0646\u06CC \u0634\u062F" : "Grid layout reset");
  }, [
    emitTelemetry,
    fitVisibleColumns,
    gridApi,
    columnStateStorageKey,
    showStatus,
    isFa
  ]);
  const removeDecimalsFromDisplayedNumbers = React2.useCallback(() => {
    const api = gridRef.current?.api;
    if (!api) return;
    const updates = [];
    const displayedColumns = api.getAllDisplayedColumns?.() ?? [];
    const numericFields = /* @__PURE__ */ new Set();
    displayedColumns.forEach((column) => {
      const colDef = column.getColDef?.() ?? {};
      const field = colDef.field;
      if (!field) return;
      const sourceColumn = columns.find(
        (item) => String(item.field) === String(field)
      );
      const sourceType = sourceColumn ? getColumnFieldType(sourceColumn, data) : void 0;
      if (sourceType === "number" || colDef.aggFunc || colDef.type === "number")
        numericFields.add(String(field));
    });
    api.forEachNodeAfterFilterAndSort((node) => {
      if (!node?.data || node.group) return;
      let changed = false;
      const nextRow = { ...node.data };
      numericFields.forEach((field) => {
        const raw = nextRow[field];
        const numeric = typeof raw === "number" ? raw : typeof raw === "string" && raw.trim() !== "" ? Number(raw.replace(/,/g, "")) : NaN;
        if (Number.isFinite(numeric) && !Number.isInteger(numeric)) {
          nextRow[field] = Math.trunc(numeric);
          changed = true;
        }
      });
      if (changed) updates.push(nextRow);
    });
    if (updates.length === 0) {
      showStatus(
        isFa ? "\u0639\u062F\u062F \u0627\u0639\u0634\u0627\u0631\u06CC \u0628\u0631\u0627\u06CC \u0627\u0635\u0644\u0627\u062D \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F" : "No decimal numbers found"
      );
      return;
    }
    api.applyTransaction({ update: updates });
    showStatus(
      isFa ? `\u0627\u0639\u0634\u0627\u0631 \u0627\u0632 ${chunkXQTJHNP5_cjs.toPersianDigits(updates.length)} \u0631\u062F\u06CC\u0641 \u062D\u0630\u0641 \u0634\u062F` : `Decimals removed from ${updates.length} rows`
    );
  }, [columns, data, isFa, showStatus]);
  const getMainMenuItems = React2.useCallback(
    (params) => {
      const defaultItems = params.defaultItems || [];
      if (!isFa) return defaultItems;
      return defaultItems.map((item) => {
        if (item === "columnChooser" || item === "chooseColumns") {
          return {
            name: "\u0627\u0646\u062A\u062E\u0627\u0628 \u0633\u062A\u0648\u0646\u200C\u0647\u0627",
            action: () => {
              try {
                if (typeof params.api?.showColumnChooser === "function") {
                  params.api.showColumnChooser({ column: params.column });
                } else {
                  params.api?.openToolPanel?.("columns");
                }
              } catch {
                try {
                  params.api?.openToolPanel?.("columns");
                } catch {
                }
              }
            }
          };
        }
        if (item === "autoSizeThis" || item === "autosizeThis" || item === "autosizeThisColumn")
          return "autoSizeThis";
        if (item === "autoSizeAll" || item === "autosizeAll" || item === "autosizeAllColumns")
          return "autoSizeAll";
        return item;
      });
    },
    [isFa]
  );
  const parseFormulaNumber = React2.useCallback((value) => {
    if (typeof value === "number") return Number.isFinite(value) ? value : null;
    if (value == null) return null;
    const normalized = String(value).trim().replace(/[۰-۹]/g, (d) => String("\u06F0\u06F1\u06F2\u06F3\u06F4\u06F5\u06F6\u06F7\u06F8\u06F9".indexOf(d))).replace(/[٠-٩]/g, (d) => String("\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669".indexOf(d))).replace(/[٬,\s]/g, "").replace(/٫/g, ".").replace(/[^0-9.+-]/g, "");
    if (!normalized || normalized === "-" || normalized === "+" || normalized === ".")
      return null;
    const numeric = Number(normalized);
    return Number.isFinite(numeric) ? numeric : null;
  }, []);
  const calculateFormulaResult = React2.useCallback(
    (values, formula) => {
      const numericValues = values.filter(Number.isFinite);
      if (formula === "count") return numericValues.length;
      if (numericValues.length === 0) return null;
      if (formula === "sum")
        return numericValues.reduce((acc, value) => acc + value, 0);
      if (formula === "avg")
        return numericValues.reduce((acc, value) => acc + value, 0) / numericValues.length;
      if (formula === "min") return Math.min(...numericValues);
      if (formula === "max") return Math.max(...numericValues);
      return null;
    },
    []
  );
  const openFormulaModal = React2.useCallback(
    (formula) => {
      const api = gridRef.current?.api ?? gridApi;
      if (!api) return;
      const ranges = api.getCellRanges?.() ?? [];
      const values = [];
      const columnsInRange = /* @__PURE__ */ new Set();
      let ignoredCount = 0;
      let totalCells = 0;
      for (const range of ranges) {
        const startIndex = Math.min(
          range.startRow?.rowIndex ?? 0,
          range.endRow?.rowIndex ?? range.startRow?.rowIndex ?? 0
        );
        const endIndex = Math.max(
          range.startRow?.rowIndex ?? 0,
          range.endRow?.rowIndex ?? range.startRow?.rowIndex ?? 0
        );
        const rangeColumns = range.columns ?? [];
        for (const column of rangeColumns) {
          const colDef = column.getColDef?.() ?? {};
          columnsInRange.add(String(colDef.headerName ?? column.getColId()));
        }
        for (let rowIndex = startIndex; rowIndex <= endIndex; rowIndex += 1) {
          const rowNode = api.getDisplayedRowAtIndex(rowIndex);
          if (!rowNode) continue;
          for (const column of rangeColumns) {
            totalCells += 1;
            let rawValue = void 0;
            try {
              rawValue = api.getValue?.(column, rowNode);
            } catch {
            }
            if (rawValue == null) {
              const colDef = column.getColDef?.() ?? {};
              const field = typeof colDef.field === "string" ? colDef.field : column.getColId?.();
              rawValue = field && rowNode.data ? rowNode.data[field] : void 0;
            }
            const numeric = parseFormulaNumber(rawValue);
            if (numeric != null) values.push(numeric);
            else ignoredCount += 1;
          }
        }
      }
      if (totalCells === 0) {
        const focusedCell = api.getFocusedCell?.();
        if (focusedCell) {
          const rowNode = api.getDisplayedRowAtIndex(focusedCell.rowIndex);
          const column = focusedCell.column;
          let rawValue = void 0;
          try {
            rawValue = api.getValue?.(column, rowNode);
          } catch {
          }
          if (rawValue == null) {
            const colDef = column?.getColDef?.() ?? {};
            const field = typeof colDef.field === "string" ? colDef.field : column?.getColId?.();
            rawValue = field && rowNode?.data ? rowNode.data[field] : void 0;
            columnsInRange.add(String(colDef.headerName ?? field ?? ""));
          }
          totalCells = 1;
          const numeric = parseFormulaNumber(rawValue);
          if (numeric != null) values.push(numeric);
          else ignoredCount = 1;
        }
      }
      if (totalCells === 0) {
        showStatus(
          isFa ? "\u0627\u0628\u062A\u062F\u0627 \u0686\u0646\u062F \u0633\u0644\u0648\u0644 \u0631\u0627 \u0627\u0646\u062A\u062E\u0627\u0628 \u06A9\u0646\u06CC\u062F" : "Select cells first"
        );
        return;
      }
      setFormulaModal({
        formula,
        columns: Array.from(columnsInRange),
        values,
        ignoredCount,
        totalCells
      });
    },
    [gridApi, isFa, parseFormulaNumber, showStatus]
  );
  const getContextMenuItems = React2.useCallback(
    (params) => {
      const api = params.api || gridRef.current?.api;
      if (!api) return params.defaultItems || [];
      const hasRange = () => {
        const r = api.getCellRanges();
        return r && r.length > 0;
      };
      const items = [];
      items.push({
        name: isFa ? "\u{1F4CB} \u06A9\u067E\u06CC" : "\u{1F4CB} Copy",
        subMenu: [
          {
            name: isFa ? "\u06A9\u067E\u06CC \u0645\u0639\u0645\u0648\u0644" : "Default Copy",
            action: () => {
              try {
                api.copySelectedRangeToClipboard({ includeHeaders: false });
              } catch {
              }
            }
          },
          {
            name: isFa ? "\u06A9\u067E\u06CC \u0628\u0627 \u0647\u062F\u0631" : "Copy with Headers",
            action: () => {
              try {
                api.copySelectedRangeToClipboard({ includeHeaders: true });
              } catch {
              }
            }
          },
          {
            name: isFa ? "\u06A9\u067E\u06CC \u0628\u0627 \u06AF\u0631\u0648\u0647\u200C\u0628\u0646\u062F\u06CC" : "Copy with Grouping",
            action: () => {
              try {
                const rows = [];
                const cols = api.getAllDisplayedColumns();
                const headers = cols.map(
                  (c) => c.getColDef().headerName ?? c.getColId()
                );
                rows.push(headers);
                api.forEachNodeAfterFilterAndSort((node) => {
                  if (node.group) {
                    const label = node.key ?? "";
                    rows.push([
                      label,
                      ...Array(Math.max(0, cols.length - 1)).fill("")
                    ]);
                  } else if (node.data) {
                    const row = cols.map((c) => {
                      const field = c.getColDef().field;
                      const val = field ? node.data[field] : "";
                      return val != null ? String(val) : "";
                    });
                    rows.push(row);
                  }
                });
                const tsv = rows.map((r) => r.join("	")).join("\n");
                navigator.clipboard.writeText(tsv).catch(() => {
                });
              } catch {
              }
            }
          }
        ]
      });
      items.push("separator");
      const exportSubMenu = [];
      if (withExcelExport) {
        exportSubMenu.push({
          name: isFa ? "\u{1F4D7} \u062E\u0631\u0648\u062C\u06CC Excel" : "\u{1F4D7} Export to Excel",
          action: () => {
            try {
              api.exportDataAsExcel({
                fileName: createDatedExportFileName(exportBaseName, "xlsx"),
                sheetName: exportBaseName.slice(0, 31) || "Sheet1"
              });
            } catch {
              showStatus(
                isFa ? "\u062E\u0631\u0648\u062C\u06CC Excel \u062F\u0631 \u0627\u06CC\u0646 \u0646\u0633\u062E\u0647 AG Grid \u0641\u0639\u0627\u0644 \u0646\u06CC\u0633\u062A" : "Excel export is not available in this AG Grid build"
              );
            }
          }
        });
      }
      if (withCsvExport) {
        exportSubMenu.push({
          name: isFa ? "\u{1F4C4} \u062E\u0631\u0648\u062C\u06CC CSV" : "\u{1F4C4} Export to CSV",
          action: () => {
            try {
              exportToCsv();
            } catch {
            }
          }
        });
      }
      if (exportSubMenu.length > 0) {
        items.push({
          name: isFa ? "\u{1F4BE} \u062E\u0631\u0648\u062C\u06CC" : "\u{1F4BE} Export",
          subMenu: exportSubMenu
        });
        items.push("separator");
      }
      if (withRefresh) {
        items.push({
          name: isFa ? "\u{1F504} \u0628\u0631\u0648\u0632\u0631\u0633\u0627\u0646\u06CC" : "\u{1F504} Refresh",
          action: () => {
            void handleRefresh();
          }
        });
      }
      if (withColumnFit) {
        items.push({
          name: isFa ? "\u2194 \u062A\u0646\u0638\u06CC\u0645 \u0639\u0631\u0636 \u0633\u062A\u0648\u0646\u200C\u0647\u0627" : "\u2194 Fit Columns",
          action: () => {
            try {
              chunkXQTJHNP5_cjs.scheduleAutoFitGridColumns(api, {
                container: gridContainerRef.current,
                delayMs: 0,
                reason: "manual",
                force: true,
                measureContent: true,
                stretchToFill: true
              });
            } catch {
            }
          }
        });
      }
      if (showLayoutControls) {
        items.push({
          name: isFa ? "\u21BA \u0628\u0627\u0632\u0646\u0634\u0627\u0646\u06CC \u0686\u06CC\u062F\u0645\u0627\u0646" : "\u21BA Reset Layout",
          action: () => {
            resetColumnState();
          }
        });
      }
      items.push("separator");
      items.push({
        name: isFa ? "\u{1F9F9} \u067E\u0627\u06A9 \u06A9\u0631\u062F\u0646 \u0641\u06CC\u0644\u062A\u0631\u0647\u0627" : "\u{1F9F9} Clear filters",
        action: () => {
          try {
            api.setFilterModel(null);
            setQuickFilter("");
            api.setGridOption("quickFilterText", "");
          } catch {
          }
        }
      });
      items.push({
        name: isFa ? "\u2797 \u062D\u0630\u0641 \u0627\u0639\u0634\u0627\u0631 \u0627\u0632 \u0627\u0639\u062F\u0627\u062F \u0646\u0645\u0627\u06CC\u0634\u06CC" : "\u2797 Remove displayed decimals",
        action: () => {
          try {
            removeDecimalsFromDisplayedNumbers();
          } catch {
          }
        }
      });
      if (withGrouping && params.column) {
        items.push("separator");
        items.push({
          name: isFa ? `\u{1F4CA} \u06AF\u0631\u0648\u0647\u200C\u0628\u0646\u062F\u06CC \u0628\u0631 \u0627\u0633\u0627\u0633 "${params.column.getColDef().headerName}"` : `\u{1F4CA} Group by "${params.column.getColDef().headerName}"`,
          action: () => {
            try {
              api.addRowGroupColumns([params.column]);
            } catch {
            }
          }
        });
      }
      if (hasRange()) {
        items.push("separator");
        items.push({
          name: isFa ? "\u{1F4C8} \u0633\u0627\u062E\u062A \u0646\u0645\u0648\u062F\u0627\u0631 \u0627\u0632 \u0645\u062D\u062F\u0648\u062F\u0647" : "\u{1F4C8} Chart Range",
          subMenu: [
            {
              name: isFa ? "\u0633\u062A\u0648\u0646\u06CC" : "Column",
              action: () => {
                try {
                  const r = api.getCellRanges()[0];
                  api.createRangeChart({
                    chartType: "groupedColumn",
                    cellRange: {
                      rowStartIndex: Math.min(
                        r.startRow.rowIndex,
                        r.endRow.rowIndex
                      ),
                      rowEndIndex: Math.max(
                        r.startRow.rowIndex,
                        r.endRow.rowIndex
                      ),
                      columns: r.columns.map((c) => c.getColId())
                    }
                  });
                } catch {
                }
              }
            },
            {
              name: isFa ? "\u062E\u0637\u06CC" : "Line",
              action: () => {
                try {
                  const r = api.getCellRanges()[0];
                  api.createRangeChart({
                    chartType: "line",
                    cellRange: {
                      rowStartIndex: Math.min(
                        r.startRow.rowIndex,
                        r.endRow.rowIndex
                      ),
                      rowEndIndex: Math.max(
                        r.startRow.rowIndex,
                        r.endRow.rowIndex
                      ),
                      columns: r.columns.map((c) => c.getColId())
                    }
                  });
                } catch {
                }
              }
            },
            {
              name: isFa ? "\u062F\u0627\u06CC\u0631\u0647\u200C\u0627\u06CC" : "Pie",
              action: () => {
                try {
                  const r = api.getCellRanges()[0];
                  api.createRangeChart({
                    chartType: "pie",
                    cellRange: {
                      rowStartIndex: Math.min(
                        r.startRow.rowIndex,
                        r.endRow.rowIndex
                      ),
                      rowEndIndex: Math.max(
                        r.startRow.rowIndex,
                        r.endRow.rowIndex
                      ),
                      columns: r.columns.map((c) => c.getColId())
                    }
                  });
                } catch {
                }
              }
            }
          ]
        });
        const fLabels = {
          sum: ["\u062C\u0645\u0639", "Sum"],
          avg: ["\u0645\u06CC\u0627\u0646\u06AF\u06CC\u0646", "Average"],
          min: ["\u06A9\u0645\u06CC\u0646\u0647", "Min"],
          max: ["\u0628\u06CC\u0634\u06CC\u0646\u0647", "Max"],
          count: ["\u062A\u0639\u062F\u0627\u062F", "Count"]
        };
        items.push({
          name: isFa ? "\u{1F4D0} \u0641\u0631\u0645\u0648\u0644\u200C\u0647\u0627" : "\u{1F4D0} Formulas",
          subMenu: Object.keys(fLabels).map((f) => ({
            name: isFa ? fLabels[f][0] : fLabels[f][1],
            action: () => {
              openFormulaModal(
                f === "avg" ? "avg" : f === "min" ? "min" : f === "max" ? "max" : f === "count" ? "count" : "sum"
              );
            }
          }))
        });
      }
      return items;
    },
    [
      isFa,
      withGrouping,
      withExcelExport,
      withCsvExport,
      withRefresh,
      withColumnFit,
      showLayoutControls,
      exportBaseName,
      showStatus,
      handleRefresh,
      exportToCsv,
      resetColumnState,
      openFormulaModal,
      removeDecimalsFromDisplayedNumbers
    ]
  );
  const saveNamedView = React2.useCallback(
    async (explicitName) => {
      const fallbackName = isFa ? `\u06AF\u0632\u0627\u0631\u0634 ${savedViews.length + 1}` : `Report ${savedViews.length + 1}`;
      const requestedName = typeof explicitName === "string" ? explicitName : newSavedViewName;
      const name = requestedName.trim() || fallbackName;
      const snapshot = createGridStateSnapshot(gridApi, quickFilter);
      if (!snapshot) {
        showStatus(
          isFa ? "\u062C\u062F\u0648\u0644 \u0647\u0646\u0648\u0632 \u0622\u0645\u0627\u062F\u0647 \u0630\u062E\u06CC\u0631\u0647 \u06AF\u0632\u0627\u0631\u0634 \u0646\u06CC\u0633\u062A" : "Grid is not ready to save a report"
        );
        return;
      }
      const savedView = upsertGridView(
        getBrowserStorage(),
        namedViewsStorageKey,
        name,
        snapshot,
        maxSavedViews
      );
      if (!savedView) {
        showStatus(isFa ? "\u0630\u062E\u06CC\u0631\u0647 \u06AF\u0632\u0627\u0631\u0634 \u0646\u0627\u0645\u0648\u0641\u0642 \u0628\u0648\u062F" : "Failed to save report");
        return;
      }
      setNewSavedViewName("");
      setSelectedSavedViewId(savedView.id);
      refreshSavedViews();
      emitTelemetry("grid.saved_view.saved", {
        id: savedView.id,
        name: savedView.name
      });
      showStatus(
        isFa ? `\u06AF\u0632\u0627\u0631\u0634 \xAB${savedView.name}\xBB \u0630\u062E\u06CC\u0631\u0647 \u0634\u062F` : `Report \u201C${savedView.name}\u201D saved`
      );
      if (savedViewsSyncAdapter?.upsert) {
        try {
          const remoteView = await savedViewsSyncAdapter.upsert(savedView);
          if (remoteView) {
            const mergedViews = mergeGridViews(
              getBrowserStorage(),
              namedViewsStorageKey,
              [remoteView],
              maxSavedViews
            );
            setSavedViews(mergedViews);
            onSavedViewsChange?.(mergedViews);
          }
        } catch (error2) {
          const normalizedError = error2 instanceof Error ? error2 : new Error("Failed to persist saved view remotely");
          emitTelemetry(
            "grid.saved_view.sync_failed",
            { area: "upsert", message: normalizedError.message },
            { severity: "error" }
          );
          onSavedViewsSyncError?.(normalizedError);
          showStatus(
            isFa ? "\u06AF\u0632\u0627\u0631\u0634 \u0645\u062D\u0644\u06CC \u0630\u062E\u06CC\u0631\u0647 \u0634\u062F\u060C \u0627\u0645\u0627 \u0647\u0645\u06AF\u0627\u0645\u200C\u0633\u0627\u0632\u06CC \u0633\u0631\u0648\u0631 \u0646\u0627\u0645\u0648\u0641\u0642 \u0628\u0648\u062F" : "Report saved locally, but server sync failed"
          );
        }
      }
    },
    [
      emitTelemetry,
      gridApi,
      isFa,
      maxSavedViews,
      namedViewsStorageKey,
      newSavedViewName,
      onSavedViewsChange,
      onSavedViewsSyncError,
      quickFilter,
      refreshSavedViews,
      savedViews.length,
      savedViewsSyncAdapter,
      showStatus
    ]
  );
  const applyNamedView = React2.useCallback(
    (viewId = selectedSavedViewId) => {
      const view = savedViews.find((item) => item.id === viewId);
      if (!view) {
        showStatus(
          isFa ? "\u0627\u0628\u062A\u062F\u0627 \u06CC\u06A9 \u06AF\u0632\u0627\u0631\u0634 \u0631\u0627 \u0627\u0646\u062A\u062E\u0627\u0628 \u06A9\u0646\u06CC\u062F" : "Select a saved report first"
        );
        return false;
      }
      const result = applyGridStateSnapshot(gridApi, view.state, {
        restoreQuickFilter: setQuickFilter
      });
      if (result.restored) {
        savedLayoutAppliedRef.current = true;
        hasAutoSizedInitialColumnsRef.current = true;
        setSelectedSavedViewId(view.id);
        emitTelemetry("grid.saved_view.applied", {
          id: view.id,
          name: view.name
        });
        onSavedViewApplied?.(view);
        showStatus(
          isFa ? `\u06AF\u0632\u0627\u0631\u0634 \xAB${view.name}\xBB \u0627\u0639\u0645\u0627\u0644 \u0634\u062F` : `Report \u201C${view.name}\u201D applied`
        );
        return true;
      }
      showStatus(isFa ? "\u0627\u0639\u0645\u0627\u0644 \u06AF\u0632\u0627\u0631\u0634 \u0646\u0627\u0645\u0648\u0641\u0642 \u0628\u0648\u062F" : "Failed to apply report");
      return false;
    },
    [
      emitTelemetry,
      gridApi,
      isFa,
      onSavedViewApplied,
      savedViews,
      selectedSavedViewId,
      showStatus
    ]
  );
  const deleteNamedView = React2.useCallback(
    async (viewId = selectedSavedViewId) => {
      if (!viewId) {
        showStatus(
          isFa ? "\u0627\u0628\u062A\u062F\u0627 \u06CC\u06A9 \u06AF\u0632\u0627\u0631\u0634 \u0631\u0627 \u0627\u0646\u062A\u062E\u0627\u0628 \u06A9\u0646\u06CC\u062F" : "Select a saved report first"
        );
        return false;
      }
      const view = savedViews.find((item) => item.id === viewId);
      const deleted = deleteGridView(
        getBrowserStorage(),
        namedViewsStorageKey,
        viewId
      );
      if (!deleted) {
        showStatus(isFa ? "\u062D\u0630\u0641 \u06AF\u0632\u0627\u0631\u0634 \u0646\u0627\u0645\u0648\u0641\u0642 \u0628\u0648\u062F" : "Failed to delete report");
        return false;
      }
      setSelectedSavedViewId("");
      refreshSavedViews();
      emitTelemetry("grid.saved_view.deleted", {
        id: viewId,
        name: view?.name
      });
      showStatus(
        isFa ? `\u06AF\u0632\u0627\u0631\u0634 \xAB${view?.name ?? ""}\xBB \u062D\u0630\u0641 \u0634\u062F` : `Report \u201C${view?.name ?? ""}\u201D deleted`
      );
      if (savedViewsSyncAdapter?.delete && view) {
        try {
          await savedViewsSyncAdapter.delete(view.id, view);
        } catch (error2) {
          const normalizedError = error2 instanceof Error ? error2 : new Error("Failed to delete saved view remotely");
          emitTelemetry(
            "grid.saved_view.sync_failed",
            { area: "delete", message: normalizedError.message },
            { severity: "error" }
          );
          onSavedViewsSyncError?.(normalizedError);
          showStatus(
            isFa ? "\u06AF\u0632\u0627\u0631\u0634 \u0645\u062D\u0644\u06CC \u062D\u0630\u0641 \u0634\u062F\u060C \u0627\u0645\u0627 \u062D\u0630\u0641 \u0627\u0632 \u0633\u0631\u0648\u0631 \u0646\u0627\u0645\u0648\u0641\u0642 \u0628\u0648\u062F" : "Report deleted locally, but server delete failed"
          );
        }
      }
      return true;
    },
    [
      emitTelemetry,
      isFa,
      namedViewsStorageKey,
      onSavedViewsSyncError,
      refreshSavedViews,
      savedViews,
      savedViewsSyncAdapter,
      selectedSavedViewId,
      showStatus
    ]
  );
  const exportNamedViews = React2.useCallback(() => {
    const json = exportGridViews(getBrowserStorage(), namedViewsStorageKey);
    if (!json) {
      showStatus(
        isFa ? "\u06AF\u0632\u0627\u0631\u0634\u06CC \u0628\u0631\u0627\u06CC \u062E\u0631\u0648\u062C\u06CC \u06AF\u0631\u0641\u062A\u0646 \u0648\u062C\u0648\u062F \u0646\u062F\u0627\u0631\u062F" : "There are no saved reports to export"
      );
      return;
    }
    try {
      const blob = new Blob([json], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = createDatedExportFileName(
        `${exportBaseName}-reports`,
        "json"
      );
      anchor.click();
      URL.revokeObjectURL(url);
      emitTelemetry("grid.saved_view.exported", {
        count: savedViews.length
      });
      showStatus(isFa ? "\u06AF\u0632\u0627\u0631\u0634\u200C\u0647\u0627 \u062E\u0631\u0648\u062C\u06CC \u06AF\u0631\u0641\u062A\u0647 \u0634\u062F" : "Saved reports exported");
    } catch (error2) {
      const normalizedError = error2 instanceof Error ? error2 : new Error("Failed to export saved reports");
      emitTelemetry(
        "grid.error",
        { area: "saved_views_export", message: normalizedError.message },
        { severity: "error" }
      );
      onSavedViewsSyncError?.(normalizedError);
      showStatus(
        isFa ? "\u062E\u0631\u0648\u062C\u06CC \u06AF\u0631\u0641\u062A\u0646 \u06AF\u0632\u0627\u0631\u0634\u200C\u0647\u0627 \u0646\u0627\u0645\u0648\u0641\u0642 \u0628\u0648\u062F" : "Failed to export saved reports"
      );
    }
  }, [
    emitTelemetry,
    exportBaseName,
    isFa,
    namedViewsStorageKey,
    onSavedViewsSyncError,
    savedViews.length,
    showStatus
  ]);
  const importNamedViewsFromFile = React2.useCallback(
    async (event) => {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (!file) return;
      try {
        const json = await file.text();
        const importedViews = importGridViews(
          getBrowserStorage(),
          namedViewsStorageKey,
          json,
          savedViewsImportMode,
          maxSavedViews
        );
        setSavedViews(importedViews);
        emitTelemetry("grid.saved_view.imported", {
          count: importedViews.length,
          mode: savedViewsImportMode
        });
        onSavedViewsChange?.(importedViews);
        showStatus(
          isFa ? "\u06AF\u0632\u0627\u0631\u0634\u200C\u0647\u0627 \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u0648\u0627\u0631\u062F \u0634\u062F" : "Saved reports imported"
        );
      } catch (error2) {
        const normalizedError = error2 instanceof Error ? error2 : new Error("Failed to import saved reports");
        emitTelemetry(
          "grid.error",
          { area: "saved_views_import", message: normalizedError.message },
          { severity: "error" }
        );
        onSavedViewsSyncError?.(normalizedError);
        showStatus(
          isFa ? "\u0648\u0631\u0648\u062F \u0641\u0627\u06CC\u0644 \u06AF\u0632\u0627\u0631\u0634\u200C\u0647\u0627 \u0646\u0627\u0645\u0648\u0641\u0642 \u0628\u0648\u062F" : "Failed to import saved reports"
        );
      }
    },
    [
      emitTelemetry,
      isFa,
      maxSavedViews,
      namedViewsStorageKey,
      onSavedViewsChange,
      onSavedViewsSyncError,
      savedViewsImportMode,
      showStatus
    ]
  );
  const persistColumnStateIfNeeded = React2.useCallback(
    (event) => {
      if (event && typeof event.finished === "boolean" && !event.finished)
        return;
    },
    []
  );
  React2.useCallback(
    (density) => {
      setLocalDensity(density);
      getBrowserStorage()?.setItem(densityStorageKey, density);
      showStatus(isFa ? "\u062A\u0631\u0627\u06A9\u0645 \u062C\u062F\u0648\u0644 \u062A\u063A\u06CC\u06CC\u0631 \u06A9\u0631\u062F" : "Table density updated");
      fitVisibleColumns(220, "layout");
    },
    [densityStorageKey, fitVisibleColumns, isFa, showStatus]
  );
  const updateFontFamily = React2.useCallback(
    (nextFontFamily) => {
      const normalizedFontFamily = normalizeFontFamily(nextFontFamily);
      setLocalFontFamily(normalizedFontFamily);
      getBrowserStorage()?.setItem(
        fontFamilyStorageKey,
        String(normalizedFontFamily)
      );
      const settings = {
        fontFamily: normalizedFontFamily,
        fontSize: effectiveFontSizePreference
      };
      onFontSettingsChange?.(settings);
      showStatus(isFa ? "\u0641\u0648\u0646\u062A \u062C\u062F\u0648\u0644 \u062A\u063A\u06CC\u06CC\u0631 \u06A9\u0631\u062F" : "Table font updated");
      fitVisibleColumns(220, "layout");
    },
    [
      effectiveFontSizePreference,
      fitVisibleColumns,
      fontFamilyStorageKey,
      isFa,
      onFontSettingsChange,
      showStatus
    ]
  );
  const updateFontSize = React2.useCallback(
    (nextFontSize) => {
      const normalizedFontSize = normalizeFontSize(nextFontSize);
      setLocalFontSize(normalizedFontSize);
      getBrowserStorage()?.setItem(
        fontSizeStorageKey,
        String(normalizedFontSize)
      );
      const settings = {
        fontFamily: effectiveFontFamily,
        fontSize: normalizedFontSize
      };
      onFontSettingsChange?.(settings);
      showStatus(
        isFa ? "\u0627\u0646\u062F\u0627\u0632\u0647 \u0641\u0648\u0646\u062A \u062C\u062F\u0648\u0644 \u062A\u063A\u06CC\u06CC\u0631 \u06A9\u0631\u062F" : "Table font size updated"
      );
      fitVisibleColumns(220, "layout");
    },
    [
      effectiveFontFamily,
      fitVisibleColumns,
      fontSizeStorageKey,
      isFa,
      onFontSettingsChange,
      showStatus
    ]
  );
  const openCustomPivot = React2.useCallback(() => {
    setShowPivot(true);
    if (typeof window !== "undefined" && window.location.hash !== "#custom-pivot") {
      window.history.pushState(null, "", "#custom-pivot");
    }
  }, []);
  const closeCustomPivot = React2.useCallback(() => {
    setShowPivot(false);
    if (typeof window !== "undefined" && window.location.hash === "#custom-pivot") {
      window.history.pushState(
        null,
        "",
        window.location.pathname + window.location.search
      );
    }
  }, []);
  React2.useEffect(() => {
    if (typeof window === "undefined") return;
    const syncPivotRoute = () => setShowPivot(window.location.hash === "#custom-pivot");
    syncPivotRoute();
    window.addEventListener("hashchange", syncPivotRoute);
    window.addEventListener("popstate", syncPivotRoute);
    return () => {
      window.removeEventListener("hashchange", syncPivotRoute);
      window.removeEventListener("popstate", syncPivotRoute);
    };
  }, []);
  React2.useCallback(
    (field) => {
      const api = gridApi ?? gridRef.current?.api;
      if (!api) return;
      const column = api.getColumn(field);
      if (!column) return;
      const isVisible = column.isVisible();
      api.setColumnsVisible([field], !isVisible);
      fitVisibleColumns(220, "visibility");
    },
    [fitVisibleColumns, gridApi]
  );
  React2.useCallback(() => {
    const api = gridApi ?? gridRef.current?.api;
    if (!api) return;
    api.setColumnsVisible(
      allColumnSearchOptions.map((item) => item.colId),
      true
    );
    fitVisibleColumns(220, "visibility");
    showStatus(isFa ? "\u0646\u0645\u0627\u06CC\u0634 \u0633\u062A\u0648\u0646\u200C\u0647\u0627 \u0628\u0627\u0632\u0646\u0634\u0627\u0646\u06CC \u0634\u062F" : "Column visibility reset");
  }, [allColumnSearchOptions, fitVisibleColumns, gridApi, isFa, showStatus]);
  const syncPivotModeState = React2.useCallback(
    (event) => {
      const api = event?.api ?? gridRef.current?.api;
      if (!api) return;
      const nextPivotMode = typeof api.isPivotMode === "function" ? Boolean(api.isPivotMode()) : Boolean(api.getGridOption?.("pivotMode"));
      setIsPivotMode(nextPivotMode);
      persistColumnStateIfNeeded(event);
      emitTelemetry("grid.pivot.mode_changed", {
        enabled: nextPivotMode
      });
    },
    [emitTelemetry, persistColumnStateIfNeeded]
  );
  const dispatchTableAction = React2.useCallback(
    async (action) => {
      emitTelemetry(
        "grid.action.dispatched",
        { actionType: action.type },
        { severity: "debug" }
      );
      try {
        let ok = true;
        let message;
        const gridRequiredActions = /* @__PURE__ */ new Set([
          "fitColumns",
          "refreshCells",
          "deselectAll",
          "exportCsv",
          "exportExcel",
          "saveLayout",
          "restoreLayout",
          "resetLayout",
          "setFilterModel",
          "clearFilters",
          "saveView",
          "applyView",
          "applySnapshot"
        ]);
        if (gridRequiredActions.has(action.type) && !gridApi) {
          const result2 = createActionResult(
            action,
            false,
            "Grid API is not ready yet."
          );
          onActionResult?.(result2);
          emitTelemetry(
            "grid.action.failed",
            { actionType: action.type, message: result2.message },
            { severity: "warning" }
          );
          return result2;
        }
        switch (action.type) {
          case "refresh":
            await handleRefresh();
            break;
          case "fitColumns":
            fitVisibleColumns(0, "manual", true);
            break;
          case "refreshCells":
            gridApi?.refreshCells({ force: action.force ?? true });
            break;
          case "deselectAll":
            gridApi?.deselectAll();
            break;
          case "exportCsv":
            exportToCsv();
            break;
          case "exportExcel":
            exportToExcel();
            break;
          case "saveLayout":
            saveColumnState(action.silent ?? false);
            break;
          case "restoreLayout":
            restoreColumnState();
            break;
          case "resetLayout":
            resetColumnState();
            break;
          case "setQuickFilter":
            setQuickFilter(action.value);
            break;
          case "clearQuickFilter":
            setQuickFilter("");
            break;
          case "setFilterModel":
            gridApi?.setFilterModel(action.model ?? {});
            break;
          case "clearFilters":
            gridApi?.setFilterModel(null);
            setActiveDynamicFilter("all");
            break;
          case "saveView":
            await saveNamedView(action.name);
            ok = true;
            break;
          case "applyView":
            ok = applyNamedView(action.viewId);
            break;
          case "deleteView":
            ok = await deleteNamedView(action.viewId);
            break;
          case "syncSavedViews":
            await syncSavedViewsFromRemote(true);
            break;
          case "applySnapshot":
            ok = applyGridStateSnapshot(gridApi, action.state, {
              restoreQuickFilter: setQuickFilter
            }).restored;
            break;
          default:
            ok = false;
            message = "Unsupported AGGridTable action.";
        }
        if (ok && gridApi && [
          "restoreLayout",
          "resetLayout",
          "applyView",
          "applySnapshot"
        ].includes(action.type)) {
          fitVisibleColumns(320, "layout");
        }
        const result = createActionResult(action, ok, message);
        onActionResult?.(result);
        emitTelemetry(
          ok ? "grid.action.succeeded" : "grid.action.failed",
          { actionType: action.type, message },
          { severity: ok ? "debug" : "warning" }
        );
        return result;
      } catch (error2) {
        const message = error2 instanceof Error ? error2.message : "Action failed.";
        const result = createActionResult(action, false, message);
        onActionResult?.(result);
        emitTelemetry(
          "grid.action.failed",
          { actionType: action.type, message },
          { severity: "error" }
        );
        return result;
      }
    },
    [
      applyNamedView,
      deleteNamedView,
      emitTelemetry,
      exportToCsv,
      exportToExcel,
      fitVisibleColumns,
      gridApi,
      handleRefresh,
      onActionResult,
      resetColumnState,
      restoreColumnState,
      saveColumnState,
      saveNamedView,
      syncSavedViewsFromRemote
    ]
  );
  const controller = React2.useMemo(
    () => ({
      tableId: resolvedTableId,
      isReady: () => Boolean(gridApi),
      getGridApi: () => gridApi,
      getSelectedRows: () => gridRef.current?.api.getSelectedRows() ?? selectedRows,
      getSnapshot: () => createGridStateSnapshot(gridApi, quickFilter),
      applySnapshot: (state) => applyGridStateSnapshot(gridApi, state, {
        restoreQuickFilter: setQuickFilter
      }).restored,
      setQuickFilter,
      clearQuickFilter: () => setQuickFilter(""),
      setFilterModel: (model) => gridApi?.setFilterModel(model ?? {}),
      clearFilters: () => {
        gridApi?.setFilterModel(null);
        setActiveDynamicFilter("all");
      },
      fitColumns: () => fitVisibleColumns(0, "manual", true),
      refreshCells: (force = true) => gridApi?.refreshCells({ force }),
      deselectAll: () => gridApi?.deselectAll(),
      refresh: handleRefresh,
      exportCsv: exportToCsv,
      exportExcel: exportToExcel,
      saveLayout: saveColumnState,
      restoreLayout: restoreColumnState,
      resetLayout: resetColumnState,
      saveView: saveNamedView,
      applyView: applyNamedView,
      deleteView: deleteNamedView,
      syncSavedViews: () => syncSavedViewsFromRemote(true),
      dispatch: dispatchTableAction
    }),
    [
      applyNamedView,
      deleteNamedView,
      dispatchTableAction,
      exportToCsv,
      exportToExcel,
      gridApi,
      handleRefresh,
      quickFilter,
      resetColumnState,
      resolvedTableId,
      restoreColumnState,
      saveColumnState,
      saveNamedView,
      selectedRows,
      syncSavedViewsFromRemote
    ]
  );
  React2.useEffect(() => {
    if (controllerRef) controllerRef.current = controller;
    onControllerReady?.(controller);
    return () => {
      if (controllerRef?.current === controller) controllerRef.current = null;
    };
  }, [controller, controllerRef, onControllerReady]);
  React2.useEffect(() => {
    if (!actionBus) return;
    return actionBus.subscribe((action) => dispatchTableAction(action));
  }, [actionBus, dispatchTableAction]);
  if (runtimeCompatibilityMode === "strict" && runtimeErrors.length > 0) {
    return /* @__PURE__ */ jsxRuntime.jsx(
      "div",
      {
        className: `ag-grid-table-error-overlay flex h-64 items-center justify-center rounded-xl border p-6 text-center ${className}`,
        style: {
          borderColor: "var(--danger)",
          backgroundColor: "rgba(239, 68, 68, 0.08)"
        },
        children: /* @__PURE__ */ jsxRuntime.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntime.jsx(
            lucideReact.AlertTriangle,
            {
              className: "mx-auto mb-3 h-9 w-9",
              style: { color: "var(--danger)" }
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsx("h3", { className: "mb-1 font-bold", style: { color: "var(--danger)" }, children: isFa ? "\u0645\u062D\u06CC\u0637 \u0627\u062C\u0631\u0627\u06CC \u062C\u062F\u0648\u0644 \u0622\u0645\u0627\u062F\u0647 \u0646\u06CC\u0633\u062A" : "Grid runtime is not ready" }),
          /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mb-3 text-sm", style: { color: "var(--danger)" }, children: isFa ? "\u0628\u0631\u0627\u06CC \u062C\u0644\u0648\u06AF\u06CC\u0631\u06CC \u0627\u0632 \u062E\u0637\u0627\u06CC runtime\u060C \u062C\u062F\u0648\u0644 \u062F\u0631 \u062D\u0627\u0644\u062A strict \u0646\u0645\u0627\u06CC\u0634 \u062F\u0627\u062F\u0647 \u0646\u0634\u062F." : "The grid was not rendered because runtimeCompatibilityMode is strict." }),
          /* @__PURE__ */ jsxRuntime.jsx(
            "ul",
            {
              className: "mx-auto max-w-xl list-disc text-start text-xs",
              style: { color: "var(--danger)" },
              children: runtimeErrors.map((issue) => /* @__PURE__ */ jsxRuntime.jsxs("li", { children: [
                /* @__PURE__ */ jsxRuntime.jsx("strong", { children: issue.code }),
                ": ",
                issue.message
              ] }, `${issue.code}-${issue.message}`))
            }
          )
        ] })
      }
    );
  }
  if (strictValidation && validationErrors.length > 0) {
    return /* @__PURE__ */ jsxRuntime.jsx(
      "div",
      {
        className: `ag-grid-table-error-overlay flex h-64 items-center justify-center rounded-xl border p-6 text-center ${className}`,
        style: {
          borderColor: "var(--danger)",
          backgroundColor: "rgba(239, 68, 68, 0.08)"
        },
        children: /* @__PURE__ */ jsxRuntime.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntime.jsx(
            lucideReact.AlertTriangle,
            {
              className: "mx-auto mb-3 h-9 w-9",
              style: { color: "var(--danger)" }
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsx("h3", { className: "mb-1 font-bold", style: { color: "var(--danger)" }, children: isFa ? "\u062A\u0646\u0638\u06CC\u0645\u0627\u062A \u062C\u062F\u0648\u0644 \u0645\u0639\u062A\u0628\u0631 \u0646\u06CC\u0633\u062A" : "Invalid grid configuration" }),
          /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mb-3 text-sm", style: { color: "var(--danger)" }, children: isFa ? "\u0628\u0631\u0627\u06CC \u062C\u0644\u0648\u06AF\u06CC\u0631\u06CC \u0627\u0632 \u0631\u0641\u062A\u0627\u0631 \u0646\u0627\u067E\u0627\u06CC\u062F\u0627\u0631\u060C \u062C\u062F\u0648\u0644 \u062F\u0631 \u062D\u0627\u0644\u062A strictValidation \u0646\u0645\u0627\u06CC\u0634 \u062F\u0627\u062F\u0647 \u0646\u0634\u062F." : "The grid was not rendered because strictValidation is enabled." }),
          /* @__PURE__ */ jsxRuntime.jsx(
            "ul",
            {
              className: "mx-auto max-w-xl list-disc text-start text-xs",
              style: { color: "var(--danger)" },
              children: validationErrors.map((warning) => /* @__PURE__ */ jsxRuntime.jsxs("li", { children: [
                /* @__PURE__ */ jsxRuntime.jsx("strong", { children: warning.code }),
                warning.field ? ` / ${warning.field}` : "",
                ": ",
                warning.message
              ] }, `${warning.code}-${warning.field ?? warning.message}`))
            }
          )
        ] })
      }
    );
  }
  if (loading) {
    if (loadingState) return /* @__PURE__ */ jsxRuntime.jsx(jsxRuntime.Fragment, { children: loadingState });
    return /* @__PURE__ */ jsxRuntime.jsx(
      "div",
      {
        className: "flex items-center justify-center h-64 rounded-xl border",
        style: {
          borderColor: "var(--card-border)",
          backgroundColor: "var(--card-bg)"
        },
        children: /* @__PURE__ */ jsxRuntime.jsxs(
          "div",
          {
            className: "flex flex-col items-center gap-3",
            style: { color: "var(--text-secondary)" },
            children: [
              /* @__PURE__ */ jsxRuntime.jsx(
                "div",
                {
                  className: "w-8 h-8 border-4 border-t-transparent rounded-full animate-spin",
                  style: {
                    borderColor: "var(--accent)",
                    borderTopColor: "transparent"
                  }
                }
              ),
              /* @__PURE__ */ jsxRuntime.jsx("span", { className: "text-sm", children: isFa ? "\u062F\u0631 \u062D\u0627\u0644 \u0628\u0627\u0631\u06AF\u0630\u0627\u0631\u06CC \u062F\u0627\u062F\u0647\u200C\u0647\u0627..." : "Loading data..." })
            ]
          }
        )
      }
    );
  }
  if (error) {
    const rawMessage = typeof error === "string" ? error : error.message;
    const message = mapGridErrorMessage(rawMessage, isFa);
    return /* @__PURE__ */ jsxRuntime.jsx(
      "div",
      {
        className: `ag-grid-table-error-overlay flex h-64 items-center justify-center rounded-xl border p-6 text-center ${className}`,
        style: {
          borderColor: "var(--danger)",
          backgroundColor: "rgba(239, 68, 68, 0.08)"
        },
        children: /* @__PURE__ */ jsxRuntime.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntime.jsx(
            lucideReact.X,
            {
              className: "mx-auto mb-3 h-9 w-9",
              style: { color: "var(--danger)" }
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsx("h3", { className: "mb-1 font-bold", style: { color: "var(--danger)" }, children: isFa ? "\u062E\u0637\u0627 \u062F\u0631 \u0646\u0645\u0627\u06CC\u0634 \u062C\u062F\u0648\u0644" : "Unable to render table" }),
          /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-sm", style: { color: "var(--danger)" }, children: message })
        ] })
      }
    );
  }
  if (!data.length && !showGridWhenEmpty) {
    if (emptyState) return /* @__PURE__ */ jsxRuntime.jsx(jsxRuntime.Fragment, { children: emptyState });
    return /* @__PURE__ */ jsxRuntime.jsx(
      "div",
      {
        className: `ag-grid-table-empty-state flex h-64 items-center justify-center rounded-xl border border-dashed p-6 text-center ${className}`,
        style: {
          borderColor: "var(--card-border)",
          backgroundColor: "var(--card-bg)",
          color: "var(--foreground)"
        },
        children: /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-col items-center gap-2", children: [
          /* @__PURE__ */ jsxRuntime.jsx("span", { className: "ag-grid-table-empty-state-icon", "aria-hidden": "true", children: "\u{1F4ED}" }),
          /* @__PURE__ */ jsxRuntime.jsx("h3", { className: "mb-1 font-bold", style: { color: "var(--foreground)" }, children: isFa ? "\u0647\u06CC\u0686 \u062F\u0627\u062F\u0647\u200C\u0627\u06CC \u0628\u0631\u0627\u06CC \u0646\u0645\u0627\u06CC\u0634 \u0648\u062C\u0648\u062F \u0646\u062F\u0627\u0631\u062F" : "No data to display" }),
          /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-sm", style: { color: "var(--text-secondary)" }, children: isFa ? "\u067E\u0633 \u0627\u0632 \u062F\u0631\u06CC\u0627\u0641\u062A \u062F\u0627\u062F\u0647\u060C \u062C\u062F\u0648\u0644 \u0628\u0647\u200C\u0635\u0648\u0631\u062A \u062E\u0648\u062F\u06A9\u0627\u0631 \u0646\u0645\u0627\u06CC\u0634 \u062F\u0627\u062F\u0647 \u0645\u06CC\u200C\u0634\u0648\u062F." : "The table will appear when data is available." })
        ] })
      }
    );
  }
  const themeClass = `ag-theme-alpine ag-theme-alpine-custom ${getAGGridTableThemeClassName(responsiveDesignOptions, isDarkMode, isFa)}`;
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "div",
    {
      ref: rootRef,
      dir: isFa ? "rtl" : "ltr",
      className: `ag-grid-table-root ${isFa ? "ag-grid-table-root-fa" : "ag-grid-table-root-en"} flex flex-col h-full ${className}`,
      style: designStyleVariables,
      children: [
        showPivot && /* @__PURE__ */ jsxRuntime.jsx(React2__default.default.Suspense, { fallback: null, children: /* @__PURE__ */ jsxRuntime.jsx(
          LazyPivotView,
          {
            data,
            columns,
            isFa,
            title,
            dataVersion,
            pivotComputeMode,
            pivotAsyncThresholdRows,
            pivotAsyncThresholdCells,
            pivotWorkerFactory,
            showPivotAsyncWarnings,
            onPivotAsyncWarnings,
            onPivotComputeStatusChange,
            pivotServerSideMode,
            pivotServerSideAdapter,
            pivotServerSideThresholdRows,
            pivotServerSideThresholdCells,
            showPivotServerSideWarnings,
            onPivotServerSideWarnings,
            onClose: closeCustomPivot
          }
        ) }),
        withStats && stats && !customStats && /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "grid grid-cols-2 md:grid-cols-4 gap-4 shrink-0", children: [
          /* @__PURE__ */ jsxRuntime.jsxs(
            "div",
            {
              className: "rounded-xl p-4 text-white shadow-md",
              style: { background: "var(--accent-gradient, var(--accent))" },
              children: [
                /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center justify-between mb-2", children: [
                  /* @__PURE__ */ jsxRuntime.jsx(lucideReact.BarChart3, { className: "w-5 h-5 opacity-80" }),
                  /* @__PURE__ */ jsxRuntime.jsx("span", { className: "text-[10px] opacity-80 font-medium", children: isFa ? "\u06A9\u0644 \u0631\u06A9\u0648\u0631\u062F\u0647\u0627" : "Total Records" })
                ] }),
                /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-2xl font-bold", children: isFa ? chunkXQTJHNP5_cjs.toPersianDigits(stats.total.toLocaleString()) : stats.total.toLocaleString() })
              ]
            }
          ),
          stats.sum > 0 && /* @__PURE__ */ jsxRuntime.jsxs(
            "div",
            {
              className: "rounded-xl p-4 text-white shadow-md",
              style: {
                background: "linear-gradient(135deg, var(--success), color-mix(in srgb, var(--success) 78%, #000 22%))"
              },
              children: [
                /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center justify-between mb-2", children: [
                  /* @__PURE__ */ jsxRuntime.jsx(lucideReact.TrendingUp, { className: "w-5 h-5 opacity-80" }),
                  /* @__PURE__ */ jsxRuntime.jsx("span", { className: "text-[10px] opacity-80 font-medium", children: isFa ? "\u0645\u062C\u0645\u0648\u0639" : "Sum" })
                ] }),
                /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-2xl font-bold", children: isFa ? chunkXQTJHNP5_cjs.toPersianDigits(stats.sum.toLocaleString()) : stats.sum.toLocaleString() })
              ]
            }
          ),
          stats.avg > 0 && /* @__PURE__ */ jsxRuntime.jsxs(
            "div",
            {
              className: "rounded-xl p-4 text-white shadow-md",
              style: {
                background: "linear-gradient(135deg, var(--warning), color-mix(in srgb, var(--warning) 78%, #000 22%))"
              },
              children: [
                /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center justify-between mb-2", children: [
                  /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Zap, { className: "w-5 h-5 opacity-80" }),
                  /* @__PURE__ */ jsxRuntime.jsx("span", { className: "text-[10px] opacity-80 font-medium", children: isFa ? "\u0645\u06CC\u0627\u0646\u06AF\u06CC\u0646" : "Average" })
                ] }),
                /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-2xl font-bold", children: isFa ? chunkXQTJHNP5_cjs.toPersianDigits(stats.avg.toString()) : stats.avg.toString() })
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsxs(
            "div",
            {
              className: "rounded-xl p-4 text-white shadow-md",
              style: {
                background: "linear-gradient(135deg, var(--accent-2, var(--accent)), var(--accent))"
              },
              children: [
                /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center justify-between mb-2", children: [
                  /* @__PURE__ */ jsxRuntime.jsx(lucideReact.RefreshCw, { className: "w-5 h-5 opacity-80" }),
                  /* @__PURE__ */ jsxRuntime.jsx("span", { className: "text-[10px] opacity-80 font-medium", children: isFa ? "\u0622\u062E\u0631\u06CC\u0646 \u0628\u0631\u0648\u0632\u0631\u0633\u0627\u0646\u06CC" : "Last Update" })
                ] }),
                /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-sm font-medium", children: (/* @__PURE__ */ new Date()).toLocaleTimeString(isFa ? "fa-IR" : "en-US") })
              ]
            }
          )
        ] }),
        customStats,
        formulaModal && /* @__PURE__ */ jsxRuntime.jsx(
          "div",
          {
            className: "fixed inset-0 z-[9999999] flex items-center justify-center p-4",
            style: { backgroundColor: "rgba(0,0,0,0.58)" },
            role: "dialog",
            "aria-modal": "true",
            children: /* @__PURE__ */ jsxRuntime.jsxs(
              "div",
              {
                className: "w-full max-w-lg rounded-[2rem] border p-7 shadow-2xl",
                dir: isFa ? "rtl" : "ltr",
                style: {
                  borderColor: "var(--card-border)",
                  backgroundColor: "var(--card-bg)",
                  color: "var(--foreground)",
                  fontFamily: "var(--ag-font-family, 'Vazir', Tahoma, sans-serif)"
                },
                children: [
                  /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "mb-5 text-center", children: [
                    /* @__PURE__ */ jsxRuntime.jsx(
                      "div",
                      {
                        className: "mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl",
                        style: {
                          backgroundColor: "var(--accent-soft)",
                          color: "var(--accent)"
                        },
                        children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Sigma, { className: "h-6 w-6" })
                      }
                    ),
                    /* @__PURE__ */ jsxRuntime.jsx(
                      "h3",
                      {
                        className: "text-lg font-black",
                        style: { color: "var(--foreground)" },
                        children: isFa ? "\u0646\u062A\u06CC\u062C\u0647 \u0645\u062D\u0627\u0633\u0628\u0647" : "Calculation result"
                      }
                    )
                  ] }),
                  /* @__PURE__ */ jsxRuntime.jsxs(
                    "div",
                    {
                      className: "rounded-3xl border p-5 text-center",
                      style: {
                        borderColor: "var(--card-border)",
                        backgroundColor: "var(--hover-bg)"
                      },
                      children: [
                        /* @__PURE__ */ jsxRuntime.jsx(
                          "div",
                          {
                            className: "mb-2 text-sm font-bold",
                            style: { color: "var(--text-secondary)" },
                            children: (() => {
                              const labels = isFa ? {
                                sum: "\u062C\u0645\u0639",
                                avg: "\u0645\u06CC\u0627\u0646\u06AF\u06CC\u0646",
                                count: "\u062A\u0639\u062F\u0627\u062F",
                                min: "\u062D\u062F\u0627\u0642\u0644",
                                max: "\u062D\u062F\u0627\u06A9\u062B\u0631"
                              } : {
                                sum: "Sum",
                                avg: "Average",
                                count: "Count",
                                min: "Minimum",
                                max: "Maximum"
                              };
                              return labels[formulaModal.formula];
                            })()
                          }
                        ),
                        /* @__PURE__ */ jsxRuntime.jsx(
                          "div",
                          {
                            className: "mb-3 text-xs font-bold",
                            style: { color: "var(--text-tertiary)" },
                            children: isFa ? `${chunkXQTJHNP5_cjs.toPersianDigits(formulaModal.values.length)} \u0633\u0644\u0648\u0644 \u0639\u062F\u062F\u06CC` : `${formulaModal.values.length} numeric cells`
                          }
                        ),
                        /* @__PURE__ */ jsxRuntime.jsx(
                          "div",
                          {
                            className: "text-4xl font-black tabular-nums",
                            style: { color: "var(--accent)" },
                            children: (() => {
                              const result = calculateFormulaResult(
                                formulaModal.values,
                                formulaModal.formula
                              );
                              if (result == null)
                                return isFa ? "\u062F\u0627\u062F\u0647 \u0639\u062F\u062F\u06CC \u0645\u0639\u062A\u0628\u0631 \u0646\u06CC\u0633\u062A" : "No numeric data";
                              const rounded = Math.round(result * 100) / 100;
                              return isFa ? chunkXQTJHNP5_cjs.toPersianDigits(rounded.toLocaleString("en-US")) : rounded.toLocaleString("en-US");
                            })()
                          }
                        )
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "mt-5 grid grid-cols-2 gap-3", children: [
                    /* @__PURE__ */ jsxRuntime.jsx(
                      "button",
                      {
                        type: "button",
                        onClick: () => {
                          const result = calculateFormulaResult(
                            formulaModal.values,
                            formulaModal.formula
                          );
                          if (result != null)
                            void navigator.clipboard?.writeText(String(result));
                          showStatus(isFa ? "\u0646\u062A\u06CC\u062C\u0647 \u06A9\u067E\u06CC \u0634\u062F" : "Result copied");
                        },
                        className: "h-11 rounded-xl px-3 text-sm font-bold text-white transition-opacity hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-[var(--accent)]",
                        style: { backgroundColor: "var(--accent)" },
                        children: isFa ? "\u06A9\u067E\u06CC \u0646\u062A\u06CC\u062C\u0647" : "Copy result"
                      }
                    ),
                    /* @__PURE__ */ jsxRuntime.jsx(
                      "button",
                      {
                        type: "button",
                        onClick: () => setFormulaModal(null),
                        className: "h-11 rounded-xl border px-3 text-sm font-bold transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--accent)]",
                        style: {
                          borderColor: "var(--card-border)",
                          backgroundColor: "var(--card-bg)",
                          color: "var(--foreground)"
                        },
                        children: isFa ? "\u0628\u0633\u062A\u0646" : "Close"
                      }
                    )
                  ] })
                ]
              }
            )
          }
        ),
        statusMessage && /* @__PURE__ */ jsxRuntime.jsx(
          "div",
          {
            role: "status",
            "aria-live": "polite",
            className: "ag-grid-table-toast fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl px-4 py-2 text-xs shadow-lg",
            style: {
              backgroundColor: "var(--card-bg)",
              color: "var(--foreground)"
            },
            children: statusMessage
          }
        ),
        showDiagnostics && validationWarnings.length > 0 && /* @__PURE__ */ jsxRuntime.jsxs(
          "div",
          {
            role: "alert",
            className: "rounded-xl border p-3 text-xs",
            style: {
              borderColor: validationErrors.length > 0 ? "var(--danger)" : "var(--warning)",
              backgroundColor: validationErrors.length > 0 ? "rgba(239, 68, 68, 0.08)" : "rgba(245, 158, 11, 0.08)",
              color: validationErrors.length > 0 ? "var(--danger)" : "var(--warning)"
            },
            children: [
              /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "mb-2 flex items-center gap-2 font-bold", children: [
                /* @__PURE__ */ jsxRuntime.jsx(lucideReact.AlertTriangle, { className: "h-4 w-4" }),
                /* @__PURE__ */ jsxRuntime.jsx("span", { children: isFa ? "Diagnostics \u062C\u062F\u0648\u0644" : "Grid diagnostics" }),
                /* @__PURE__ */ jsxRuntime.jsx(
                  "span",
                  {
                    className: "rounded-full px-2 py-0.5 font-mono text-[10px]",
                    style: {
                      backgroundColor: "var(--card-bg)",
                      color: "var(--text-secondary)"
                    },
                    children: validationWarnings.length
                  }
                )
              ] }),
              /* @__PURE__ */ jsxRuntime.jsxs("ul", { className: "space-y-1", children: [
                validationWarnings.slice(0, 5).map((warning) => /* @__PURE__ */ jsxRuntime.jsxs("li", { children: [
                  /* @__PURE__ */ jsxRuntime.jsxs("strong", { children: [
                    warning.severity.toUpperCase(),
                    " / ",
                    warning.code
                  ] }),
                  warning.field ? ` / ${warning.field}` : "",
                  ": ",
                  warning.message,
                  warning.suggestion ? /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "opacity-80", children: [
                    " \u2014 ",
                    warning.suggestion
                  ] }) : null
                ] }, `${warning.code}-${warning.field ?? warning.message}`)),
                validationWarnings.length > 5 && /* @__PURE__ */ jsxRuntime.jsxs("li", { className: "opacity-80", children: [
                  "+",
                  validationWarnings.length - 5,
                  " ",
                  isFa ? "\u0647\u0634\u062F\u0627\u0631 \u062F\u06CC\u06AF\u0631" : "more diagnostics"
                ] })
              ] })
            ]
          }
        ),
        showRuntimeWarnings && runtimeCompatibilityMode !== "off" && runtimeWarnings.length > 0 && /* @__PURE__ */ jsxRuntime.jsxs(
          "div",
          {
            role: "status",
            "aria-live": "polite",
            className: "rounded-xl border p-3 text-xs",
            style: {
              borderColor: "var(--info)",
              backgroundColor: "rgba(14, 165, 233, 0.08)",
              color: "var(--info)"
            },
            children: [
              /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "mb-2 flex items-center gap-2 font-bold", children: [
                /* @__PURE__ */ jsxRuntime.jsx(lucideReact.AlertTriangle, { className: "h-4 w-4" }),
                /* @__PURE__ */ jsxRuntime.jsx("span", { children: isFa ? "Runtime Integration" : "Runtime integration" }),
                /* @__PURE__ */ jsxRuntime.jsx(
                  "span",
                  {
                    className: "rounded-full px-2 py-0.5 font-mono text-[10px]",
                    style: {
                      backgroundColor: "var(--card-bg)",
                      color: "var(--text-secondary)"
                    },
                    children: runtimeWarnings.length
                  }
                )
              ] }),
              /* @__PURE__ */ jsxRuntime.jsx("ul", { className: "space-y-1", children: runtimeWarnings.slice(0, 4).map((issue) => /* @__PURE__ */ jsxRuntime.jsxs("li", { children: [
                /* @__PURE__ */ jsxRuntime.jsx("strong", { children: issue.code }),
                ": ",
                issue.message,
                issue.suggestion ? /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "opacity-80", children: [
                  " \u2014 ",
                  issue.suggestion
                ] }) : null
              ] }, `${issue.code}-${issue.message}`)) })
            ]
          }
        ),
        showLargeDataWarnings && largeDataWarnings.length > 0 && /* @__PURE__ */ jsxRuntime.jsxs(
          "div",
          {
            role: "status",
            "aria-live": "polite",
            className: "rounded-xl border p-3 text-xs",
            style: {
              borderColor: "var(--accent)",
              backgroundColor: "var(--accent-soft)",
              color: "var(--accent)"
            },
            children: [
              /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "mb-2 flex items-center gap-2 font-bold", children: [
                /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Table2, { className: "h-4 w-4" }),
                /* @__PURE__ */ jsxRuntime.jsx("span", { children: isFa ? "Large Data Readiness" : "Large data readiness" }),
                /* @__PURE__ */ jsxRuntime.jsx(
                  "span",
                  {
                    className: "rounded-full px-2 py-0.5 font-mono text-[10px]",
                    style: {
                      backgroundColor: "var(--card-bg)",
                      color: "var(--text-secondary)"
                    },
                    children: largeDataWarnings.length
                  }
                )
              ] }),
              /* @__PURE__ */ jsxRuntime.jsx("ul", { className: "space-y-1", children: largeDataWarnings.slice(0, 4).map((warning) => /* @__PURE__ */ jsxRuntime.jsxs("li", { children: [
                /* @__PURE__ */ jsxRuntime.jsx("strong", { children: warning.code }),
                ": ",
                warning.message,
                warning.suggestion ? /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "opacity-80", children: [
                  " \u2014 ",
                  warning.suggestion
                ] }) : null
              ] }, `${warning.code}-${warning.message}`)) })
            ]
          }
        ),
        showDesignWarnings && designWarnings.length > 0 && /* @__PURE__ */ jsxRuntime.jsxs(
          "div",
          {
            role: "status",
            "aria-live": "polite",
            className: "rounded-xl border p-3 text-xs",
            style: {
              borderColor: "var(--accent-2, var(--accent))",
              backgroundColor: "rgba(var(--accent-rgb, 99, 102, 241), 0.08)",
              color: "var(--accent-2, var(--accent))"
            },
            children: [
              /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "mb-2 flex items-center gap-2 font-bold", children: [
                /* @__PURE__ */ jsxRuntime.jsx(lucideReact.AlertTriangle, { className: "h-4 w-4" }),
                /* @__PURE__ */ jsxRuntime.jsx("span", { children: isFa ? "Design System" : "Design system" }),
                /* @__PURE__ */ jsxRuntime.jsx(
                  "span",
                  {
                    className: "rounded-full px-2 py-0.5 font-mono text-[10px]",
                    style: {
                      backgroundColor: "var(--card-bg)",
                      color: "var(--text-secondary)"
                    },
                    children: designWarnings.length
                  }
                )
              ] }),
              /* @__PURE__ */ jsxRuntime.jsx("ul", { className: "space-y-1", children: designWarnings.slice(0, 4).map((warning) => /* @__PURE__ */ jsxRuntime.jsxs("li", { children: [
                /* @__PURE__ */ jsxRuntime.jsx("strong", { children: warning.code }),
                ": ",
                warning.message,
                warning.suggestion ? /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "opacity-80", children: [
                  " \u2014 ",
                  warning.suggestion
                ] }) : null
              ] }, `${warning.code}-${warning.message}`)) })
            ]
          }
        ),
        showBackendIntegrationWarnings && backendWarnings.length > 0 && /* @__PURE__ */ jsxRuntime.jsxs(
          "div",
          {
            role: "status",
            "aria-live": "polite",
            className: "rounded-xl border p-3 text-xs",
            style: {
              borderColor: "var(--success)",
              backgroundColor: "rgba(16, 185, 129, 0.08)",
              color: "var(--success)"
            },
            children: [
              /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "mb-2 flex items-center gap-2 font-bold", children: [
                /* @__PURE__ */ jsxRuntime.jsx(lucideReact.AlertTriangle, { className: "h-4 w-4" }),
                /* @__PURE__ */ jsxRuntime.jsx("span", { children: isFa ? "Backend Integration" : "Backend integration" }),
                /* @__PURE__ */ jsxRuntime.jsx(
                  "span",
                  {
                    className: "rounded-full px-2 py-0.5 font-mono text-[10px]",
                    style: {
                      backgroundColor: "var(--card-bg)",
                      color: "var(--text-secondary)"
                    },
                    children: backendWarnings.length
                  }
                )
              ] }),
              /* @__PURE__ */ jsxRuntime.jsx("ul", { className: "space-y-1", children: backendWarnings.slice(0, 4).map((warning) => /* @__PURE__ */ jsxRuntime.jsxs("li", { children: [
                /* @__PURE__ */ jsxRuntime.jsx("strong", { children: warning.code }),
                ": ",
                warning.message,
                warning.suggestion ? /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "opacity-80", children: [
                  " \u2014 ",
                  warning.suggestion
                ] }) : null
              ] }, `${warning.code}-${warning.message}`)) })
            ]
          }
        ),
        showPerformanceWarnings && performanceWarnings.length > 0 && /* @__PURE__ */ jsxRuntime.jsxs(
          "div",
          {
            role: "status",
            "aria-live": "polite",
            className: "rounded-xl border p-3 text-xs",
            style: {
              borderColor: "var(--info)",
              backgroundColor: "rgba(14, 165, 233, 0.08)",
              color: "var(--info)"
            },
            children: [
              /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "mb-2 flex items-center gap-2 font-bold", children: [
                /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Zap, { className: "h-4 w-4" }),
                /* @__PURE__ */ jsxRuntime.jsx("span", { children: isFa ? "Performance Budget" : "Performance budget" }),
                /* @__PURE__ */ jsxRuntime.jsx(
                  "span",
                  {
                    className: "rounded-full px-2 py-0.5 font-mono text-[10px]",
                    style: {
                      backgroundColor: "var(--card-bg)",
                      color: "var(--text-secondary)"
                    },
                    children: performanceWarnings.length
                  }
                )
              ] }),
              /* @__PURE__ */ jsxRuntime.jsx("ul", { className: "space-y-1", children: performanceWarnings.slice(0, 4).map((warning) => /* @__PURE__ */ jsxRuntime.jsxs("li", { children: [
                /* @__PURE__ */ jsxRuntime.jsx("strong", { children: warning.code }),
                ": ",
                warning.message,
                /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "opacity-80", children: [
                  " \u2014 ",
                  warning.suggestion
                ] })
              ] }, warning.code)) })
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "ag-grid-table-toolbar flex flex-wrap items-center justify-between gap-3 shrink-0", children: [
          /* @__PURE__ */ jsxRuntime.jsxs("div", { children: [
            title && /* @__PURE__ */ jsxRuntime.jsx(
              "h1",
              {
                className: "text-xl font-bold",
                style: { color: "var(--foreground)" },
                children: title
              }
            ),
            description && /* @__PURE__ */ jsxRuntime.jsxs("p", { className: "text-sm", style: { color: "var(--text-secondary)" }, children: [
              description,
              selectedRows.length > 0 && /* @__PURE__ */ jsxRuntime.jsxs(
                "span",
                {
                  className: "font-semibold mr-2",
                  style: { color: "var(--accent)" },
                  children: [
                    "\u2022",
                    " ",
                    isFa ? chunkXQTJHNP5_cjs.toPersianDigits(selectedRows.length) : selectedRows.length,
                    " ",
                    isFa ? "\u0627\u0646\u062A\u062E\u0627\u0628 \u0634\u062F\u0647" : "selected"
                  ]
                }
              ),
              groupColumns.length > 0 && /* @__PURE__ */ jsxRuntime.jsxs(
                "span",
                {
                  className: "font-semibold mr-2",
                  style: { color: "var(--warning)" },
                  children: [
                    "\u2022 ",
                    isFa ? "\u06AF\u0631\u0648\u0647\u200C\u0628\u0646\u062F\u06CC:" : "Grouped by:",
                    " ",
                    groupColumns.map(
                      (f) => columns.find((c) => c.field === f)?.headerName || f
                    ).join(", "),
                    /* @__PURE__ */ jsxRuntime.jsx(
                      "button",
                      {
                        onClick: clearGrouping,
                        className: "ml-1",
                        style: { color: "var(--danger)" },
                        onMouseEnter: (e) => e.currentTarget.style.color = "var(--danger)",
                        onMouseLeave: (e) => e.currentTarget.style.color = "var(--danger)",
                        children: "\u2715"
                      }
                    )
                  ]
                }
              )
            ] })
          ] }),
          withPivot && /* @__PURE__ */ jsxRuntime.jsxs(
            "button",
            {
              type: "button",
              onClick: openCustomPivot,
              className: "ag-grid-table-custom-pivot-button h-10 rounded-xl px-3 text-xs font-semibold transition-all hover:-translate-y-0.5 focus:outline-none focus:ring-2 inline-flex items-center gap-2",
              style: {
                marginInlineStart: "auto",
                border: "1px solid rgba(var(--accent-rgb, 99, 102, 241), 0.45)",
                background: "linear-gradient(135deg, rgba(var(--accent-rgb, 99, 102, 241), 0.20), rgba(var(--accent-rgb, 99, 102, 241), 0.09))",
                color: "var(--foreground)",
                boxShadow: "0 10px 28px -18px var(--accent-glow)"
              },
              title: isFa ? "\u0628\u0627\u0632 \u06A9\u0631\u062F\u0646 Pivot \u0633\u0641\u0627\u0631\u0634\u06CC \u062A\u0645\u0627\u0645\u200C\u0635\u0641\u062D\u0647" : "Open fullscreen custom pivot",
              children: [
                /* @__PURE__ */ jsxRuntime.jsx(lucideReact.BarChart3, { className: "h-4 w-4" }),
                /* @__PURE__ */ jsxRuntime.jsx("span", { children: isFa ? "Pivot \u0633\u0641\u0627\u0631\u0634\u06CC" : "Custom Pivot" })
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex gap-3 flex-wrap items-center", children: [
            customActions,
            showFontControls && /* @__PURE__ */ jsxRuntime.jsxs(
              "div",
              {
                className: "ag-grid-table-font-controls flex flex-wrap items-center gap-2 rounded-2xl border px-3 py-2 shadow-sm",
                style: {
                  borderColor: "var(--card-border)",
                  backgroundColor: "var(--card-bg)"
                },
                children: [
                  /* @__PURE__ */ jsxRuntime.jsxs(
                    "span",
                    {
                      className: "text-sm font-semibold hidden md:inline-flex items-center gap-1.5",
                      style: { color: "var(--text-secondary)" },
                      children: [
                        /* @__PURE__ */ jsxRuntime.jsx(lucideReact.SlidersHorizontal, { className: "h-4 w-4" }),
                        isFa ? "\u0638\u0627\u0647\u0631:" : "Appearance:"
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsxRuntime.jsxs(
                    "select",
                    {
                      "aria-label": isFa ? "\u0627\u0646\u062A\u062E\u0627\u0628 \u0641\u0648\u0646\u062A \u062C\u062F\u0648\u0644" : "Select table font",
                      value: String(effectiveFontFamily),
                      onChange: (event) => updateFontFamily(event.target.value),
                      className: "h-10 min-w-[150px] rounded-xl border-2 px-3 text-sm font-medium outline-none focus:ring-2 focus:ring-offset-1 transition-all cursor-pointer",
                      style: {
                        borderColor: "var(--card-border)",
                        backgroundColor: "var(--card-bg)",
                        color: "var(--foreground)"
                      },
                      children: [
                        AG_GRID_TABLE_FONT_FAMILIES.map((font) => /* @__PURE__ */ jsxRuntime.jsx("option", { value: font.value, children: isFa ? font.labelFa : font.labelEn }, font.value)),
                        !AG_GRID_TABLE_FONT_FAMILIES.some(
                          (font) => font.value === effectiveFontFamily
                        ) && /* @__PURE__ */ jsxRuntime.jsx("option", { value: String(effectiveFontFamily), children: String(effectiveFontFamily) })
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsxRuntime.jsxs(
                    "select",
                    {
                      "aria-label": isFa ? "\u0627\u0646\u062A\u062E\u0627\u0628 \u0627\u0646\u062F\u0627\u0632\u0647 \u0641\u0648\u0646\u062A \u062C\u062F\u0648\u0644" : "Select table font size",
                      value: String(effectiveFontSizePreference),
                      onChange: (event) => updateFontSize(event.target.value),
                      className: "h-10 min-w-[120px] rounded-xl border-2 px-3 text-sm font-medium outline-none focus:ring-2 focus:ring-offset-1 transition-all cursor-pointer",
                      style: {
                        borderColor: "var(--card-border)",
                        backgroundColor: "var(--card-bg)",
                        color: "var(--foreground)"
                      },
                      children: [
                        AG_GRID_TABLE_FONT_SIZE_PRESETS.map((size) => /* @__PURE__ */ jsxRuntime.jsxs("option", { value: size.value, children: [
                          isFa ? size.labelFa : size.labelEn,
                          " \xB7",
                          " ",
                          isFa ? chunkXQTJHNP5_cjs.toPersianDigits(size.px) : size.px,
                          "px"
                        ] }, size.value)),
                        !AG_GRID_TABLE_FONT_SIZE_PRESETS.some(
                          (size) => size.value === effectiveFontSizePreference
                        ) && /* @__PURE__ */ jsxRuntime.jsxs("option", { value: String(effectiveFontSizePreference), children: [
                          String(effectiveFontSizePx),
                          "px"
                        ] })
                      ]
                    }
                  )
                ]
              }
            ),
            withSavedViews && /* @__PURE__ */ jsxRuntime.jsxs(
              "div",
              {
                className: "ag-grid-table-saved-views flex flex-1 min-w-[280px] h-auto min-h-12 flex-wrap items-center gap-2 rounded-2xl border px-3 py-2 shadow-sm hover:shadow-md transition-all duration-200",
                style: {
                  borderColor: "var(--card-border)",
                  backgroundColor: "var(--card-bg)"
                },
                children: [
                  /* @__PURE__ */ jsxRuntime.jsxs(
                    "span",
                    {
                      className: "text-sm font-semibold hidden md:inline-flex items-center gap-1.5",
                      style: { color: "var(--text-secondary)" },
                      children: [
                        /* @__PURE__ */ jsxRuntime.jsx("span", { className: "text-base", children: "\u{1F4D1}" }),
                        isFa ? "\u06AF\u0632\u0627\u0631\u0634\u200C\u0647\u0627:" : "Reports:"
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsxRuntime.jsx(
                    "input",
                    {
                      ref: savedViewsImportInputRef,
                      type: "file",
                      accept: "application/json,.json",
                      className: "hidden",
                      onChange: importNamedViewsFromFile
                    }
                  ),
                  /* @__PURE__ */ jsxRuntime.jsx(
                    "input",
                    {
                      "aria-label": isFa ? "\u0646\u0627\u0645 \u06AF\u0632\u0627\u0631\u0634 \u062C\u062F\u06CC\u062F" : "New report name",
                      type: "text",
                      value: newSavedViewName,
                      onChange: (event) => setNewSavedViewName(event.target.value),
                      onKeyDown: (event) => {
                        if (event.key === "Enter") void saveNamedView();
                      },
                      placeholder: isFa ? "\u0646\u0627\u0645 \u06AF\u0632\u0627\u0631\u0634 \u062C\u062F\u06CC\u062F..." : "New report name...",
                      className: "h-10 flex-1 min-w-[120px] rounded-xl border-2 px-3.5 text-sm outline-none focus:ring-2 focus:ring-offset-1 transition-all",
                      style: {
                        borderColor: "var(--card-border)",
                        backgroundColor: "var(--card-bg)",
                        color: "var(--foreground)"
                      }
                    }
                  ),
                  /* @__PURE__ */ jsxRuntime.jsxs(
                    "button",
                    {
                      "aria-label": isFa ? "\u0630\u062E\u06CC\u0631\u0647 \u06AF\u0632\u0627\u0631\u0634" : "Save report",
                      onClick: () => void saveNamedView(),
                      className: "h-10 rounded-xl px-5 text-sm font-semibold text-white transition-all hover:scale-105 hover:shadow-md whitespace-nowrap flex items-center gap-2",
                      style: { backgroundColor: "var(--accent)" },
                      onMouseEnter: (e) => {
                        e.currentTarget.style.opacity = "0.85";
                      },
                      onMouseLeave: (e) => {
                        e.currentTarget.style.opacity = "1";
                      },
                      children: [
                        /* @__PURE__ */ jsxRuntime.jsx(
                          "svg",
                          {
                            className: "w-4 h-4",
                            fill: "none",
                            stroke: "currentColor",
                            viewBox: "0 0 24 24",
                            children: /* @__PURE__ */ jsxRuntime.jsx(
                              "path",
                              {
                                strokeLinecap: "round",
                                strokeLinejoin: "round",
                                strokeWidth: 2,
                                d: "M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4"
                              }
                            )
                          }
                        ),
                        isFa ? "\u0630\u062E\u06CC\u0631\u0647" : "Save"
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsxRuntime.jsx(
                    "div",
                    {
                      className: "w-px h-8",
                      style: { backgroundColor: "var(--card-border)" }
                    }
                  ),
                  /* @__PURE__ */ jsxRuntime.jsxs(
                    "select",
                    {
                      "aria-label": isFa ? "\u06AF\u0632\u0627\u0631\u0634\u200C\u0647\u0627\u06CC \u0630\u062E\u06CC\u0631\u0647\u200C\u0634\u062F\u0647" : "Saved reports",
                      value: selectedSavedViewId,
                      onChange: (event) => {
                        const viewId = event.target.value;
                        setSelectedSavedViewId(viewId);
                        if (viewId) applyNamedView(viewId);
                      },
                      className: "h-10 flex-1 min-w-[150px] rounded-xl border-2 px-3.5 text-sm outline-none focus:ring-2 focus:ring-offset-1 transition-all cursor-pointer",
                      style: {
                        borderColor: "var(--card-border)",
                        backgroundColor: "var(--card-bg)",
                        color: "var(--foreground)"
                      },
                      children: [
                        /* @__PURE__ */ jsxRuntime.jsx("option", { value: "", children: isFa ? "\u2014 \u0627\u0646\u062A\u062E\u0627\u0628 \u06AF\u0632\u0627\u0631\u0634 \u2014" : "\u2014 Select report \u2014" }),
                        savedViews.map((view) => /* @__PURE__ */ jsxRuntime.jsx("option", { value: view.id, children: view.name }, view.id))
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsxRuntime.jsxs(
                    "button",
                    {
                      "aria-label": isFa ? "\u062D\u0630\u0641 \u06AF\u0632\u0627\u0631\u0634 \u0627\u0646\u062A\u062E\u0627\u0628\u200C\u0634\u062F\u0647" : "Delete selected report",
                      onClick: () => void deleteNamedView(),
                      disabled: !selectedSavedViewId,
                      className: "h-10 rounded-xl border-2 px-4 text-sm font-medium transition-all disabled:cursor-not-allowed disabled:opacity-40 hover:scale-105 whitespace-nowrap flex items-center gap-2",
                      style: {
                        borderColor: "var(--danger)",
                        color: "var(--danger)",
                        backgroundColor: "transparent"
                      },
                      onMouseEnter: (e) => {
                        if (!e.currentTarget.disabled) {
                          e.currentTarget.style.backgroundColor = "var(--danger)";
                          e.currentTarget.style.color = "#ffffff";
                        }
                      },
                      onMouseLeave: (e) => {
                        e.currentTarget.style.backgroundColor = "transparent";
                        e.currentTarget.style.color = "var(--danger)";
                      },
                      children: [
                        /* @__PURE__ */ jsxRuntime.jsx(
                          "svg",
                          {
                            className: "w-4 h-4",
                            fill: "none",
                            stroke: "currentColor",
                            viewBox: "0 0 24 24",
                            children: /* @__PURE__ */ jsxRuntime.jsx(
                              "path",
                              {
                                strokeLinecap: "round",
                                strokeLinejoin: "round",
                                strokeWidth: 2,
                                d: "M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                              }
                            )
                          }
                        ),
                        isFa ? "\u062D\u0630\u0641" : "Delete"
                      ]
                    }
                  ),
                  allowSavedViewsImportExport && /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                    /* @__PURE__ */ jsxRuntime.jsx(
                      "div",
                      {
                        className: "w-px h-8",
                        style: { backgroundColor: "var(--card-border)" }
                      }
                    ),
                    /* @__PURE__ */ jsxRuntime.jsxs(
                      "button",
                      {
                        "aria-label": isFa ? "\u062E\u0631\u0648\u062C\u06CC JSON \u06AF\u0632\u0627\u0631\u0634\u200C\u0647\u0627" : "Export saved reports JSON",
                        onClick: exportNamedViews,
                        disabled: savedViews.length === 0,
                        className: "h-10 rounded-xl border-2 px-4 text-sm font-medium transition-all disabled:cursor-not-allowed disabled:opacity-40 flex items-center gap-2 hover:scale-105 whitespace-nowrap",
                        style: {
                          borderColor: "var(--card-border)",
                          color: "var(--text-secondary)",
                          backgroundColor: "transparent"
                        },
                        onMouseEnter: (e) => {
                          if (!e.currentTarget.disabled)
                            e.currentTarget.style.backgroundColor = "var(--hover-bg)";
                        },
                        onMouseLeave: (e) => {
                          e.currentTarget.style.backgroundColor = "transparent";
                        },
                        children: [
                          /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Download, { className: "h-4 w-4" }),
                          " ",
                          isFa ? "\u062E\u0631\u0648\u062C\u06CC" : "Export"
                        ]
                      }
                    ),
                    /* @__PURE__ */ jsxRuntime.jsxs(
                      "button",
                      {
                        "aria-label": isFa ? "\u0648\u0631\u0648\u062F JSON \u06AF\u0632\u0627\u0631\u0634\u200C\u0647\u0627" : "Import saved reports JSON",
                        onClick: () => savedViewsImportInputRef.current?.click(),
                        className: "h-10 rounded-xl border-2 px-4 text-sm font-medium transition-all flex items-center gap-2 hover:scale-105 whitespace-nowrap",
                        style: {
                          borderColor: "var(--card-border)",
                          color: "var(--text-secondary)",
                          backgroundColor: "transparent"
                        },
                        onMouseEnter: (e) => {
                          e.currentTarget.style.backgroundColor = "var(--hover-bg)";
                        },
                        onMouseLeave: (e) => {
                          e.currentTarget.style.backgroundColor = "transparent";
                        },
                        children: [
                          /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Upload, { className: "h-4 w-4" }),
                          " ",
                          isFa ? "\u0648\u0631\u0648\u062F" : "Import"
                        ]
                      }
                    )
                  ] }),
                  savedViewsSyncAdapter?.list && /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                    allowSavedViewsImportExport && /* @__PURE__ */ jsxRuntime.jsx(
                      "div",
                      {
                        className: "w-px h-8",
                        style: { backgroundColor: "var(--card-border)" }
                      }
                    ),
                    /* @__PURE__ */ jsxRuntime.jsxs(
                      "button",
                      {
                        "aria-label": isFa ? "\u0647\u0645\u06AF\u0627\u0645\u200C\u0633\u0627\u0632\u06CC \u06AF\u0632\u0627\u0631\u0634\u200C\u0647\u0627 \u0628\u0627 \u0633\u0631\u0648\u0631" : "Sync saved reports with server",
                        onClick: () => void syncSavedViewsFromRemote(true),
                        className: "h-10 rounded-xl border-2 px-4 text-sm font-semibold transition-all hover:scale-105 whitespace-nowrap flex items-center gap-2",
                        style: {
                          borderColor: "var(--accent)",
                          color: "var(--accent)",
                          backgroundColor: "transparent"
                        },
                        onMouseEnter: (e) => {
                          e.currentTarget.style.backgroundColor = "var(--accent)";
                          e.currentTarget.style.color = "#ffffff";
                        },
                        onMouseLeave: (e) => {
                          e.currentTarget.style.backgroundColor = "transparent";
                          e.currentTarget.style.color = "var(--accent)";
                        },
                        children: [
                          /* @__PURE__ */ jsxRuntime.jsx(
                            "svg",
                            {
                              className: "w-4 h-4",
                              fill: "none",
                              stroke: "currentColor",
                              viewBox: "0 0 24 24",
                              children: /* @__PURE__ */ jsxRuntime.jsx(
                                "path",
                                {
                                  strokeLinecap: "round",
                                  strokeLinejoin: "round",
                                  strokeWidth: 2,
                                  d: "M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                                }
                              )
                            }
                          ),
                          isFa ? "Sync" : "Sync"
                        ]
                      }
                    )
                  ] })
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "ag-grid-table-search-controls ag-grid-table-toolbar-search-controls flex min-w-0 flex-wrap items-center gap-2 shrink-0", children: [
              withSearch && /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "ag-grid-table-quick-search relative min-w-[220px] flex-1", children: [
                /* @__PURE__ */ jsxRuntime.jsx(
                  lucideReact.Search,
                  {
                    className: `pointer-events-none absolute top-1/2 -translate-y-1/2 h-3.5 w-3.5 ${isFa ? "right-2.5" : "left-2.5"}`,
                    style: { color: "var(--text-tertiary)" }
                  }
                ),
                /* @__PURE__ */ jsxRuntime.jsx(
                  "input",
                  {
                    type: "text",
                    placeholder: isFa ? "\u062C\u0633\u062A\u062C\u0648\u06CC \u0633\u0631\u06CC\u0639..." : "Quick search...",
                    value: quickFilter,
                    onChange: (e) => setQuickFilter(e.target.value),
                    className: "ag-grid-table-search-ring w-full rounded-lg border text-xs focus:outline-none",
                    style: {
                      borderColor: "var(--card-border)",
                      backgroundColor: "var(--card-bg)",
                      color: "var(--foreground)",
                      paddingLeft: isFa ? "0.75rem" : "2.15rem",
                      paddingRight: isFa ? "2.15rem" : "0.75rem"
                    },
                    "aria-label": isFa ? "\u062C\u0633\u062A\u062C\u0648\u06CC \u0633\u0631\u06CC\u0639 \u062F\u0631 \u0647\u0645\u0647 \u0633\u062A\u0648\u0646\u200C\u0647\u0627" : "Quick search in all columns"
                  }
                )
              ] }),
              /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "ag-grid-table-column-search-inline flex min-w-[220px] flex-1 items-center gap-1.5", children: [
                /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "relative min-w-0 flex-1", children: [
                  /* @__PURE__ */ jsxRuntime.jsx(
                    lucideReact.Columns3,
                    {
                      className: `pointer-events-none absolute top-1/2 -translate-y-1/2 h-3.5 w-3.5 ${isFa ? "right-2.5" : "left-2.5"}`,
                      style: { color: "var(--text-tertiary)" }
                    }
                  ),
                  /* @__PURE__ */ jsxRuntime.jsx(
                    "input",
                    {
                      ref: columnSearchInputRef,
                      value: columnSearch,
                      onChange: (event) => setColumnSearch(event.target.value),
                      placeholder: isFa ? "\u062C\u0633\u062A\u062C\u0648\u06CC \u0633\u062A\u0648\u0646\u200C\u0647\u0627..." : "Search columns...",
                      className: `ag-grid-table-search-ring w-full rounded-lg border text-xs font-medium outline-none ${isFa ? "pr-8 pl-2.5" : "pl-8 pr-2.5"}`,
                      style: {
                        borderColor: "var(--card-border)",
                        backgroundColor: "var(--card-bg)",
                        color: "var(--foreground)"
                      },
                      "aria-label": isFa ? "\u062C\u0633\u062A\u062C\u0648\u06CC \u0633\u062A\u0648\u0646\u200C\u0647\u0627\u06CC \u062C\u062F\u0648\u0644 \u0627\u0635\u0644\u06CC" : "Search main grid columns"
                    }
                  )
                ] }),
                columnSearch.trim() && /* @__PURE__ */ jsxRuntime.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: () => setColumnSearch(""),
                    className: "ag-grid-table-search-clear rounded-lg border px-2.5 text-xs font-semibold transition-colors",
                    style: {
                      borderColor: "var(--card-border)",
                      color: "var(--accent)",
                      backgroundColor: "var(--card-bg)"
                    },
                    children: isFa ? "\u067E\u0627\u06A9" : "Clear"
                  }
                )
              ] })
            ] })
          ] })
        ] }),
        dynamicFilterColumn && filterOptions.length > 0 && /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-wrap gap-2 shrink-0", children: [
          /* @__PURE__ */ jsxRuntime.jsxs(
            "button",
            {
              onClick: () => setActiveDynamicFilter("all"),
              className: "px-4 py-1.5 rounded-full text-sm font-medium transition-all",
              style: {
                backgroundColor: activeDynamicFilter === "all" ? "var(--accent)" : "transparent",
                color: activeDynamicFilter === "all" ? "#ffffff" : "var(--text-secondary)",
                boxShadow: activeDynamicFilter === "all" ? "var(--shadow-md)" : "none",
                border: activeDynamicFilter === "all" ? "none" : "1px solid var(--card-border)"
              },
              onMouseEnter: (e) => {
                if (activeDynamicFilter !== "all")
                  e.currentTarget.style.backgroundColor = "var(--hover-bg)";
              },
              onMouseLeave: (e) => {
                if (activeDynamicFilter !== "all")
                  e.currentTarget.style.backgroundColor = "transparent";
              },
              children: [
                isFa ? "\u0647\u0645\u0647" : "All",
                showFilterCounts && /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "ml-1.5 text-xs opacity-80", children: [
                  "(",
                  data.length,
                  ")"
                ] })
              ]
            }
          ),
          filterOptions.map((option) => /* @__PURE__ */ jsxRuntime.jsxs(
            "button",
            {
              onClick: () => setActiveDynamicFilter(option.value),
              className: "px-4 py-1.5 rounded-full text-sm font-medium transition-all",
              style: {
                backgroundColor: activeDynamicFilter === option.value ? "var(--accent)" : "transparent",
                color: activeDynamicFilter === option.value ? "#ffffff" : "var(--text-secondary)",
                boxShadow: activeDynamicFilter === option.value ? "var(--shadow-md)" : "none",
                border: activeDynamicFilter === option.value ? "none" : "1px solid var(--card-border)"
              },
              onMouseEnter: (e) => {
                if (activeDynamicFilter !== option.value)
                  e.currentTarget.style.backgroundColor = "var(--hover-bg)";
              },
              onMouseLeave: (e) => {
                if (activeDynamicFilter !== option.value)
                  e.currentTarget.style.backgroundColor = "transparent";
              },
              children: [
                option.label,
                showFilterCounts && /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "ml-1.5 text-xs opacity-80", children: [
                  "(",
                  option.count,
                  ")"
                ] })
              ]
            },
            option.value
          )),
          hiddenFilterOptionsCount > 0 && /* @__PURE__ */ jsxRuntime.jsxs(
            "span",
            {
              className: "px-3 py-1.5 rounded-full text-xs",
              style: {
                color: "var(--text-tertiary)",
                backgroundColor: "var(--hover-bg)"
              },
              children: [
                "+",
                isFa ? chunkXQTJHNP5_cjs.toPersianDigits(hiddenFilterOptionsCount) : hiddenFilterOptionsCount,
                " ",
                isFa ? "\u0645\u0648\u0631\u062F \u062F\u06CC\u06AF\u0631" : "more"
              ]
            }
          )
        ] }),
        withGrouping && /* @__PURE__ */ jsxRuntime.jsx(
          "div",
          {
            className: "rounded-xl p-3 border border-dashed shrink-0",
            style: {
              backgroundColor: "var(--hover-bg)",
              borderColor: "var(--card-border)"
            },
            children: /* @__PURE__ */ jsxRuntime.jsxs(
              "div",
              {
                className: "flex items-center justify-between text-xs",
                style: { color: "var(--text-secondary)" },
                children: [
                  /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center gap-2", children: [
                    /* @__PURE__ */ jsxRuntime.jsx(lucideReact.GripVertical, { className: "w-4 h-4" }),
                    /* @__PURE__ */ jsxRuntime.jsx("span", { children: isFa ? "\u0628\u0631\u0627\u06CC \u06AF\u0631\u0648\u0647\u200C\u0628\u0646\u062F\u06CC: \u0647\u062F\u0631 \u0633\u062A\u0648\u0646 \u0631\u0627 \u0628\u0647 \u0646\u0648\u0627\u0631 \u0628\u0627\u0644\u0627\u06CC \u062C\u062F\u0648\u0644 \u0628\u06A9\u0634\u06CC\u062F" : "Drag column header to row-group panel to group" })
                  ] }),
                  groupColumns.length > 0 && /* @__PURE__ */ jsxRuntime.jsxs(
                    "button",
                    {
                      onClick: clearGrouping,
                      className: "flex items-center gap-1 transition-colors",
                      style: { color: "var(--danger)" },
                      onMouseEnter: (e) => e.currentTarget.style.color = "var(--danger)",
                      onMouseLeave: (e) => e.currentTarget.style.color = "var(--danger)",
                      children: [
                        /* @__PURE__ */ jsxRuntime.jsx(lucideReact.X, { className: "w-3 h-3" }),
                        isFa ? "\u067E\u0627\u06A9 \u06A9\u0631\u062F\u0646 \u06AF\u0631\u0648\u0647\u200C\u0628\u0646\u062F\u06CC" : "Clear grouping"
                      ]
                    }
                  )
                ]
              }
            )
          }
        ),
        /* @__PURE__ */ jsxRuntime.jsx(
          "div",
          {
            ref: gridContainerRef,
            className: "ag-grid-table-shell rounded-xl overflow-hidden border shadow-xl",
            style: {
              flex: 1,
              minHeight: 0,
              display: "flex",
              flexDirection: "column",
              borderColor: "var(--card-border)",
              backgroundColor: "var(--card-bg)"
            },
            children: /* @__PURE__ */ jsxRuntime.jsx(
              "div",
              {
                className: themeClass,
                style: {
                  flex: 1,
                  width: "100%",
                  minHeight: minGridHeight,
                  minWidth: 0
                },
                children: /* @__PURE__ */ jsxRuntime.jsx(
                  AGGridErrorBoundary,
                  {
                    resetKey: dataVersion ?? data.length,
                    fallbackTitle: isFa ? "\u062E\u0637\u0627 \u062F\u0631 \u0631\u0646\u062F\u0631 \u062C\u062F\u0648\u0644" : "Grid render error",
                    fallbackDescription: isFa ? "\u06CC\u06A9\u06CC \u0627\u0632 renderer\u0647\u0627 \u06CC\u0627 \u062A\u0646\u0638\u06CC\u0645\u0627\u062A \u0633\u062A\u0648\u0646 \u0628\u0627\u0639\u062B \u062E\u0637\u0627 \u0634\u062F." : "A column renderer or grid option caused a render error.",
                    onError: (error2) => emitTelemetry(
                      "grid.error",
                      { area: "render", message: error2.message },
                      { severity: "error" }
                    ),
                    children: /* @__PURE__ */ jsxRuntime.jsx(
                      agGridReact.AgGridReact,
                      {
                        theme: "legacy",
                        ref: gridRef,
                        masterDetail: masterDetailEnabled,
                        isRowMaster: masterDetailEnabled ? (row) => masterDetail?.isRowMaster?.(row) ?? true : void 0,
                        detailCellRendererParams: resolvedDetailCellRendererParams,
                        detailRowAutoHeight: masterDetailEnabled ? masterDetail?.detailRowAutoHeight ?? true : void 0,
                        detailRowHeight: masterDetailEnabled && masterDetail?.detailRowAutoHeight === false ? masterDetail.detailRowHeight ?? 220 : void 0,
                        keepDetailRows: masterDetailEnabled ? masterDetail?.keepDetailRows ?? false : void 0,
                        keepDetailRowsCount: masterDetailEnabled ? masterDetail?.keepDetailRowsCount ?? 10 : void 0,
                        rowData: isServerSideMode ? void 0 : data,
                        rowModelType,
                        overlayNoRowsTemplate: isFa ? '<span class="ag-grid-table-detail-empty-message">\u0647\u06CC\u0686 \u062F\u0627\u062F\u0647\u200C\u0627\u06CC \u0628\u0631\u0627\u06CC \u0646\u0645\u0627\u06CC\u0634 \u0648\u062C\u0648\u062F \u0646\u062F\u0627\u0631\u062F</span>' : '<span class="ag-grid-table-detail-empty-message">No data to display</span>',
                        serverSideDatasource: isServerSideMode ? resolvedServerSideDatasource : void 0,
                        cacheBlockSize: isServerSideMode ? effectiveCacheBlockSize : void 0,
                        maxBlocksInCache: isServerSideMode ? maxBlocksInCache : void 0,
                        blockLoadDebounceMillis: isServerSideMode ? blockLoadDebounceMs : void 0,
                        serverSideInitialRowCount: isServerSideMode ? effectiveRowCountForDiagnostics : void 0,
                        columnDefs,
                        defaultColDef,
                        autoGroupColumnDef,
                        onGridReady,
                        onFirstDataRendered: (params) => autoSizeInitialColumnsOnce(params.api),
                        rowSelection: rowSelectionConfig,
                        selectionColumnDef,
                        isRowSelectable: selectionEnabled ? () => true : void 0,
                        onSelectionChanged,
                        onRowClicked,
                        pagination: withPagination,
                        paginationPageSize: pageSize,
                        paginationPageSizeSelector: pageSizeOptions,
                        sortingOrder: ["asc", "desc", null],
                        multiSortKey: "ctrl",
                        rowGroupPanelShow: withGrouping ? "always" : "never",
                        pivotPanelShow: isPivotMode ? "always" : "never",
                        pivotMode: isPivotMode,
                        groupDefaultExpanded: 0,
                        groupDisplayType: "singleColumn",
                        groupTotalRow: "bottom",
                        onColumnMoved: (event) => {
                          if (event && event.finished === false) return;
                          syncGroupColumns();
                          persistColumnStateIfNeeded();
                          fitVisibleColumns(0, "layout");
                        },
                        onColumnPivotModeChanged: (event) => {
                          syncPivotModeState(event);
                          fitVisibleColumns(260, "pivot");
                        },
                        onColumnPivotChanged: () => {
                          persistColumnStateIfNeeded();
                          fitVisibleColumns(260, "pivot");
                        },
                        onColumnValueChanged: () => {
                          persistColumnStateIfNeeded();
                          fitVisibleColumns(260, "pivot");
                        },
                        onColumnRowGroupChanged: () => {
                          syncGroupColumns();
                          persistColumnStateIfNeeded();
                          fitVisibleColumns(260, "pivot");
                        },
                        onColumnResized: (event) => {
                          if (!event?.finished) return;
                          if (isInitialAutoSizingRef.current) return;
                          const source = String(event.source ?? "").toLowerCase();
                          if (source.includes("ui")) {
                            const resizedColumns = [
                              ...Array.isArray(event.columns) ? event.columns : [],
                              event.column
                            ].filter(Boolean);
                            resizedColumns.forEach((column) => {
                              const colId = column?.getColId?.();
                              if (colId) manuallyResizedColumnIdsRef.current.add(colId);
                            });
                          }
                          persistColumnStateIfNeeded(event);
                          try {
                            event.api?.refreshHeader?.();
                          } catch {
                          }
                        },
                        onColumnVisible: () => {
                          persistColumnStateIfNeeded();
                          fitVisibleColumns(280, "visibility");
                        },
                        onColumnPinned: () => {
                          persistColumnStateIfNeeded();
                          fitVisibleColumns(0, "layout");
                        },
                        onSortChanged: () => {
                          persistColumnStateIfNeeded();
                        },
                        onFilterChanged: () => {
                          persistColumnStateIfNeeded();
                        },
                        onRowGroupOpened: () => {
                          syncGroupColumns();
                        },
                        sideBar: withSidebar ? sideBar : void 0,
                        suppressMenuHide: true,
                        suppressMovableColumns: false,
                        suppressDragLeaveHidesColumns: false,
                        suppressMoveWhenColumnDragging: false,
                        maintainColumnOrder: false,
                        statusBar: statusBarDef,
                        localeText,
                        enableRtl: isFa,
                        animateRows: false,
                        stopEditingWhenCellsLoseFocus: true,
                        enableRangeSelection: true,
                        enableFillHandle: true,
                        enableRangeHandle: true,
                        enableCellTextSelection: false,
                        ensureDomOrder: true,
                        processCellForClipboard,
                        onRangeSelectionChanged,
                        getContextMenuItems,
                        getMainMenuItems,
                        copyHeadersToClipboard: true,
                        suppressClipboardApi: false,
                        getRowId,
                        aggFuncs: { avgRounded: chunkXQTJHNP5_cjs.avgRoundedAggFunc }
                      }
                    )
                  }
                )
              }
            )
          }
        )
      ]
    }
  );
}
function useAGGridData(fetchFn, options = {}) {
  const {
    enabled = true,
    initialData = [],
    keepPreviousData = true,
    onError
  } = options;
  const [data, setData] = React2.useState(initialData);
  const [loading, setLoading] = React2.useState(enabled);
  const [error, setError] = React2.useState(null);
  const requestIdRef = React2.useRef(0);
  const fetchData = React2.useCallback(async () => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    setLoading(true);
    setError(null);
    if (!keepPreviousData) setData([]);
    try {
      const nextData = await fetchFn();
      if (requestIdRef.current === requestId) setData(nextData);
      return nextData;
    } catch (err) {
      const normalizedError = err instanceof Error ? err : new Error("Unknown error");
      if (requestIdRef.current === requestId) {
        setError(normalizedError);
        onError?.(normalizedError);
      }
      throw normalizedError;
    } finally {
      if (requestIdRef.current === requestId) setLoading(false);
    }
  }, [fetchFn, keepPreviousData, onError]);
  React2.useEffect(() => {
    if (!enabled) return;
    void fetchData();
  }, [enabled, fetchData]);
  return { data, loading, error, refetch: fetchData, setData };
}

exports.AGGridErrorBoundary = AGGridErrorBoundary;
exports.AGGridTable = AGGridTable;
exports.AG_GRID_TABLE_COMPATIBILITY = AG_GRID_TABLE_COMPATIBILITY;
exports.AG_GRID_TABLE_DEFAULT_DESIGN_TOKENS = AG_GRID_TABLE_DEFAULT_DESIGN_TOKENS;
exports.AG_GRID_TABLE_DENSITY_PRESETS = AG_GRID_TABLE_DENSITY_PRESETS;
exports.AG_GRID_TABLE_STAGE = AG_GRID_TABLE_STAGE;
exports.AG_GRID_TABLE_VERSION = AG_GRID_TABLE_VERSION;
exports.clearGridState = clearGridState;
exports.createAGGridServerSideDatasource = createAGGridServerSideDatasource;
exports.createAGGridTableActionBus = createAGGridTableActionBus;
exports.createAGGridTableCSSVariables = createAGGridTableCSSVariables;
exports.createAGGridTelemetryEmitter = createAGGridTelemetryEmitter;
exports.createActionResult = createActionResult;
exports.createBackendIntegrationContext = createBackendIntegrationContext;
exports.createBackendPreferencesAdapter = createBackendPreferencesAdapter;
exports.createBackendSavedViewsSyncAdapter = createBackendSavedViewsSyncAdapter;
exports.createBackendTelemetryAdapter = createBackendTelemetryAdapter;
exports.createDatedExportFileName = createDatedExportFileName;
exports.createFetchAGGridBackendHttpClient = createFetchAGGridBackendHttpClient;
exports.createGridStateStorageKey = createGridStateStorageKey;
exports.createGridViewsStorageKey = createGridViewsStorageKey;
exports.createOffsetPaginationQuery = createOffsetPaginationQuery;
exports.createStandardAGGridBenchmarkScenarios = createStandardAGGridBenchmarkScenarios;
exports.createTelemetryTableId = createTelemetryTableId;
exports.estimateAGGridClientMemoryMb = estimateAGGridClientMemoryMb;
exports.estimateAGGridInitialRenderMs = estimateAGGridInitialRenderMs;
exports.evaluateAGGridBackendIntegrationReadiness = evaluateAGGridBackendIntegrationReadiness;
exports.evaluateAGGridBenchmarkScenario = evaluateAGGridBenchmarkScenario;
exports.evaluateAGGridLargeDataReadiness = evaluateAGGridLargeDataReadiness;
exports.evaluateAGGridPerformanceBudget = evaluateAGGridPerformanceBudget;
exports.evaluateAGGridTableDesignReadiness = evaluateAGGridTableDesignReadiness;
exports.exportGridViews = exportGridViews;
exports.formatAGGridBenchmarkResult = formatAGGridBenchmarkResult;
exports.formatAGGridBenchmarkSuite = formatAGGridBenchmarkSuite;
exports.formatAccessibilityQualityIssues = formatAccessibilityQualityIssues;
exports.formatBackendIntegrationIssues = formatBackendIntegrationIssues;
exports.formatDesignReadinessIssues = formatDesignReadinessIssues;
exports.formatDocsQualityIssues = formatDocsQualityIssues;
exports.formatFinalReleaseIssues = formatFinalReleaseIssues;
exports.formatLargeDataReadinessIssues = formatLargeDataReadinessIssues;
exports.formatPackageQualityIssues = formatPackageQualityIssues;
exports.formatReleaseCandidateIssues = formatReleaseCandidateIssues;
exports.formatRuntimeIntegrationIssues = formatRuntimeIntegrationIssues;
exports.formatSecurityQualityIssues = formatSecurityQualityIssues;
exports.formatValidationWarnings = formatValidationWarnings;
exports.getAGGridTablePackageInfo = getAGGridTablePackageInfo;
exports.getAGGridTableThemeClassName = getAGGridTableThemeClassName;
exports.getFinalReleaseDecision = getFinalReleaseDecision;
exports.getHighestAccessibilityQualitySeverity = getHighestAccessibilityQualitySeverity;
exports.getHighestBackendIntegrationSeverity = getHighestBackendIntegrationSeverity;
exports.getHighestDesignSeverity = getHighestDesignSeverity;
exports.getHighestDocsQualitySeverity = getHighestDocsQualitySeverity;
exports.getHighestFinalReleaseSeverity = getHighestFinalReleaseSeverity;
exports.getHighestLargeDataReadinessSeverity = getHighestLargeDataReadinessSeverity;
exports.getHighestPackageQualitySeverity = getHighestPackageQualitySeverity;
exports.getHighestReleaseCandidateSeverity = getHighestReleaseCandidateSeverity;
exports.getHighestRuntimeIntegrationSeverity = getHighestRuntimeIntegrationSeverity;
exports.getHighestSecurityQualitySeverity = getHighestSecurityQualitySeverity;
exports.getHighestValidationSeverity = getHighestValidationSeverity;
exports.getReleaseCandidateVersionChannel = getReleaseCandidateVersionChannel;
exports.getRuntimeNow = getRuntimeNow;
exports.hasResizeObserverSupport = hasResizeObserverSupport;
exports.importGridViews = importGridViews;
exports.isBrowserRuntime = isBrowserRuntime;
exports.listGridViews = listGridViews;
exports.mergeGridViews = mergeGridViews;
exports.normalizeAGGridServerSideRequest = normalizeAGGridServerSideRequest;
exports.renameGridView = renameGridView;
exports.replaceGridViews = replaceGridViews;
exports.resolveAGGridTableDesignOptions = resolveAGGridTableDesignOptions;
exports.restoreGridState = restoreGridState;
exports.runAGGridBenchmarkSuite = runAGGridBenchmarkSuite;
exports.sanitizeExportFileName = sanitizeExportFileName;
exports.saveGridState = saveGridState;
exports.useAGGridData = useAGGridData;
exports.validateAGGridConfig = validateAGGridConfig;
exports.validateAGGridRuntimeIntegration = validateAGGridRuntimeIntegration;
exports.validateAGGridTableAccessibilityQuality = validateAGGridTableAccessibilityQuality;
exports.validateAGGridTableDocsQuality = validateAGGridTableDocsQuality;
exports.validateAGGridTableFinalReleaseReadiness = validateAGGridTableFinalReleaseReadiness;
exports.validateAGGridTablePackageQuality = validateAGGridTablePackageQuality;
exports.validateAGGridTableReleaseCandidate = validateAGGridTableReleaseCandidate;
exports.validateAGGridTableSecurityQuality = validateAGGridTableSecurityQuality;
//# sourceMappingURL=chunk-OZIVKYZK.cjs.map
//# sourceMappingURL=chunk-OZIVKYZK.cjs.map