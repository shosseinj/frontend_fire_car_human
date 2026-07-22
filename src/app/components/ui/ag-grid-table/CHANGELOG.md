## Stable focused patch — search/filter/formula/chart readability

- Added a visible, theme-aware animated border/ring to the main quick search and column search inputs without changing their behavior.
- Fixed AG Grid Set Filter item spacing and clipping for first/last values.
- Improved Pivot output and detail grid dark/light theme readability while preserving the existing layout.
- Fixed formula result extraction for selected ranges, including localized numeric strings, and simplified the modal to show calculation type, numeric cell count, result, copy, and close.
- Improved Chart Range and Chart Settings dark-mode readability and expanded Persian locale labels where AG Grid/Charts allow overrides.

## 1.0.0-rc.10 — Vazir Typography / Pivot Visual Rebuild / Scoped Pivot Print

- Applied `Vazir` as the primary font across AG Grid headers, cells, floating filters, menus, tooltips, pagination, side panels, custom Pivot UI and chart wrapper while preserving AG Grid icon font rendering.
- Increased grid and header typography slightly for Persian readability without requiring browser zoom.
- Reworked AG Grid interaction styling for row hover, selected row, cell focus, button hover/active/focus and theme-aware text colors.
- Rebuilt the visual layout of the custom Pivot builder into a clearer minimal enterprise workflow with grouped cards, numbered steps, helper text and less crowded controls.
- Changed the Pivot print action to print only the Pivot result table, including report title and generation date/time, instead of printing the whole page.
- Added Persian user-facing error message mapping for common fetch/network/authorization/server failures and made the render error fallback theme-compatible.
- Updated Pivot UX audit and added a UI/UX recommendation report for AG Grid styling and performance.
- Verified `npm install`, `npm run lint`, `npm run type-check`, `npm run test` and `npm run build`. Playwright E2E is blocked in this sandbox because the Chromium browser binary is not installed.


## 1.0.0-rc.9 — Container-aware Responsive Scale

- Fixed responsive scaling for 1920×1080 and smaller workspace sizes by measuring the actual table container instead of only `window.innerWidth`.
- Explicit `rowHeight` / `headerHeight` values are now scaled down safely when the container height/width is limited, while remaining full-size on large workspaces.
- Column widths now scale more intelligently on narrower containers while preserving header readability.
- Reconnected hardcoded AG Grid cell/header padding and font sizes to responsive CSS variables.
- Added a responsive `page.tsx` example for camera pages that removes fixed spacious table sizing.

## 1.0.0-rc.8 — Responsive Stable Grid / Pivot UI Visibility / Persian Column Chooser

- Improved responsive scaling so the table stays the primary visible area on smaller monitors while high-resolution layouts remain spacious.
- Stabilized header/body alignment by removing body-only min-width forcing and refreshing header/cells after fit operations.
- Added flex defaults for columns without explicit width so headers and body fill available width without leaving empty table space.
- Improved manual/header auto-size handling so built-in auto-size commands also trigger the project fit-to-width pass.
- Improved custom Pivot button contrast, action colors and compact fullscreen chrome using theme-aware variables.
- Localized the AG Grid header menu column chooser label to Persian: انتخاب ستون‌ها.
- Registered release manifest `RELEASE-MANIFEST-1.0.0-rc.8.json` for version/change-history tracking.

## 1.0.0-rc.6 — Stable Auto-Fit / Persian Auto-Size Menu / Pivot UX Polish

- Reworked smart column fitting to prevent visual jumping and repeated auto-refresh loops.
- Auto-fit now measures headers/content only on stable events and stretches columns only when horizontal empty space remains.
- Removed noisy auto-fit from sort/filter/manual column resize event chains.
- Localized AG Grid auto-size context menu labels for Persian users.
- Improved custom Pivot/detail grids with stable fitting, Persian locale text, less chrome and more matrix workspace.
- Registered release manifest `RELEASE-MANIFEST-1.0.0-rc.6.json` for version/change-history tracking.

## 1.0.0-rc.5 — Custom Pivot Runtime Fix / Smart Column Auto-Fit / Stable Release Candidate

- Fixed custom Pivot crash caused by `heatmapBounds` initialization order.
- Added header-aware smart column auto-fit on initial grid load.
- Re-fits columns after refresh, filters, sorting, column visibility, grouping/pivot changes, saved views and external action bus commands.
- Applied the same smart fit behavior to custom Pivot result grid and Pivot drill-down detail grid.
- Preserved Persian native side-bar labels: ستون‌ها، فیلترها، پیوت.
- Registered release manifest `RELEASE-MANIFEST-1.0.0-rc.5.json` for version/change-history tracking.

## 1.0.0-rc.4 — Enterprise Custom Pivot Fullscreen UX / Persian Side-Bar Labels / Stable Release Candidate

- Localized native AG Grid right-edge side-bar labels in Persian/RTL mode: `ستون‌ها`, `فیلترها`, and `پیوت`.
- Kept native built-in Pivot access attached to the right edge of the table, matching standard AG Grid Enterprise behavior.
- Rebuilt the custom Pivot workspace as a fullscreen-first enterprise surface with no shortcut/help overlay and no draggable/windowed demo behavior.
- Upgraded the custom Pivot result matrix to use AG Grid capabilities: sorting, filtering, floating filters, resizing, moving columns, side-bar columns/filters panels, range selection, selected row count and aggregation status.
- Improved the Pivot drill-down detail table with a fullscreen professional AG Grid layout, theme-aware header, quick search, CSV export, pagination, range selection and side panels.
- Stretched the custom Pivot content area and polished spacing, headers, toolbar, loading/empty states and theme-aware borders/backgrounds.
- Registered release manifest `RELEASE-MANIFEST-1.0.0-rc.4.json` for version/change-history tracking.

## 1.0.0-rc.2 — Theme-Aware AG Grid & Pivot Optimization / Stable Release Candidate

- Reconnected AG Grid chrome, headers, menus, filters, side panels, selected rows, hover states, pagination and pivot styling to host CSS theme variables (`--accent`, `--accent-rgb`, `--accent-soft`, `--card-bg`, `--card-border`, `--foreground`, `--text-secondary`, `--hover-bg`).
- Fixed built-in Pivot side panel wiring by using `agColumnsToolPanel` configured for Row Groups, Values, Pivots and Pivot Mode instead of the unreliable custom `agPivotToolPanel` id.
- Added a compact left-side Pivot action group with built-in Pivot toggle, Pivot panel opener and fullscreen custom Pivot button while preserving existing toolbar and custom actions.
- Improved custom Pivot behavior so it opens fullscreen by default with existing close/minimize/reading/settings/undo/redo/export/drill-down capabilities intact.
- Aligned package dependencies for the existing custom Pivot interactions (`framer-motion` and `@dnd-kit/*`) so production builds can resolve the imported modules.
- Added release manifest `RELEASE-MANIFEST-1.0.0-rc.2.json` for version/change-history registration in this standalone package.

## 1.0.0-rc.1 — Final Release Readiness

- Added Stage 21 final release readiness package for controlled promotion to `1.0.0`.
- Added release manifest, final release notes, migration guide, final checklist and post-release maintenance guide.
- Added `quality:final-release` and public final-release readiness helpers.

## 1.0.0-rc.1 — Stable Release Candidate

- Locked the package as the first release candidate.
- Added release-candidate quality gate and helper module.
- Added final RC release notes, migration guide, API stability policy and acceptance checklist.
- Wired `quality:rc` into aggregate release quality checks.

## 1.0.0-stage.19 — Benchmark & Performance Ready

- Added performance benchmark utilities and CI quality gate.
- Added scenario-level estimates for initial readiness, client memory and renderer cost.
- Added `README-STAGE-19.md` and `PERFORMANCE-BENCHMARKS.md`.

## 1.0.0-stage.16 — Server-Side & Large Data Ready

- Added server-side row model adapter and backend request normalization.
- Added large-data readiness diagnostics, telemetry and quality gate.
- Added cache block controls, server-side example and large-data docs.

# Changelog

## 1.0.0-stage.13 — Accessibility & Test Automation Ready

- Added accessibility quality validation helpers and tests.
- Added Playwright configuration and axe smoke test for Storybook.
- Added `KeyboardAndA11yReview` Storybook story.
- Added `quality:a11y`, `test:a11y` and `test:e2e` scripts.
- Added accessibility and test automation documentation/checklists.
- Updated release quality gates to include accessibility automation.

## 1.0.0-stage.12 — Developer Experience & Docs Preview Ready

- Added Storybook configuration with React + Vite.
- Added a11y addon configuration for accessibility review.
- Added Storybook stories for default, runtime-quality, empty and error states.
- Added reusable demo rows/columns for documentation examples.
- Added docs quality helper and tests.
- Added `scripts/check-docs.mjs` and `npm run quality:docs`.
- Added docs preview checklist and Stage 12 documentation.
- Updated release quality gates to include documentation verification.



## 1.0.0-stage.11 — Distribution Governance Ready

- Renamed the package identity to `@nikan/ag-grid-table`.
- Updated package stage to `distribution-governance-ready`.
- Added internal publishing scripts and dry-run release commands.
- Added public API verification through `scripts/check-public-api.mjs`.
- Added guarded manual publish workflow with npm provenance support.
- Expanded CI to test Node.js 20 and 22 and validate package contents with `npm pack --dry-run`.
- Added governance documents: `RELEASE-PROFILE.md`, `API-SURFACE.md`, `SECURITY.md`, `SUPPORT.md`, and `CONTRIBUTING.md`.
- Added `.npmrc.example` for the `@nikan` registry scope.
- Strengthened package quality gates for scoped names, publish blockers, engines and restricted access.

## 1.0.0-stage.10 — Release Quality & CI Ready

- Added package quality gates via `qualityGates.ts`.
- Added package verification script `scripts/verify-package.mjs`.
- Added GitHub Actions workflow for typecheck, tests, package quality and build.
- Added tests for package quality validation.
- Exported package quality helpers from public API.
- Updated package/version metadata to stage 10.


## 1.0.0-stage.9 — Package & Release Readiness

### Added

- Internal package metadata through `package.json`.
- ESM/CJS build configuration through `tsup.config.ts`.
- Production-oriented TypeScript configuration through `tsconfig.json`.
- Public barrel entrypoint through `public-api.ts`.
- Runtime package metadata through `version.ts`.
- Vitest configuration and starter tests for validation and saved views.
- Package usage example.
- Compatibility, migration and release checklists.

### Changed

- `index.tsx` now exports package version helpers.
- Documentation now describes package-based consumption in addition to copy/paste usage.

### Notes

- Earlier stages used `@your-org/ag-grid-table` as a template placeholder. Stage 11 replaces it with `@nikan/ag-grid-table`.

## 1.0.0-stage.8 — Enterprise Integration

- Added external controller API.
- Added action bus.
- Added command telemetry for external actions.

## 1.0.0-stage.7 — Observability

- Added runtime telemetry events.
- Added performance budget checks.
- Added render error reporting from the error boundary.

## 1.0.0-stage.6 — Production Diagnostics

- Added configuration validation warnings.
- Added strict validation mode.
- Added production example and quality checklist.

## 1.0.0-stage.5 — Cloud-ready Saved Views

- Added saved-view import/export.
- Added backend sync adapter contract.

## 1.0.0-stage.4 — Saved Views

- Added named grid views.
- Added versioned grid state snapshots.

## 1.0.0-stage.3 — Enterprise-ready UX

- Added error boundary.
- Added export filename sanitization.
- Added layout reset controls.

## 1.0.0-stage.2 — Professionalization

- Added debounced search.
- Added empty/error/loading states.
- Added safer storage helpers.

## 1.0.0-stage.1 — Optimization & Security

- Removed hardcoded license key.
- Removed unsafe HTML rendering path.
- Fixed pivot details and cache correctness.

## 1.0.0-stage.14 — Security & Supply Chain Ready

- Added `securityQuality.ts` and `securityQuality.test.ts`.
- Added `scripts/check-security.mjs` and `scripts/generate-sbom.mjs`.
- Added dependency, license compliance, supply-chain and audit documentation.
- Added `quality:security`, `security:sbom`, `security:audit` and `audit:prod` scripts.
- Connected security checks to release quality gates and CI.
- Updated package/version metadata to `security-supply-chain-ready`.

## 1.0.0-stage.15 — Runtime Integration Ready

- Added runtime integration quality layer.
- Added `agGridRuntime.ts` and runtime helper tests.
- Added browser-safe timing and animation-frame helpers.
- Added idempotent AG Grid module registration.
- Added runtime warnings for DOM availability, ResizeObserver, Enterprise license configuration and large grids without stable row ids.
- Added container resize handling through `ResizeObserver`.
- Added `quality:runtime` and `test:runtime` scripts.
- Added `README-STAGE-15.md` and `RUNTIME-INTEGRATION.md`.

## 1.0.0-stage.17 — Design System & Theme Ready

- Added `designSystem.ts` with typed tokens, density presets, theme variants and readiness diagnostics.
- Added `themeMode`, `visualDensity`, `designVariant`, `designTokens`, `highContrast`, `showDesignWarnings` and `onDesignWarnings` props.
- Reworked AG Grid custom CSS to use CSS variables and RTL/LTR-specific theme classes.
- Added `quality:design`, `test:design`, `README-STAGE-17.md`, `DESIGN-SYSTEM-THEMING.md` and a design-system Storybook scenario.

## 1.0.0-stage.18 — Backend Integration Ready

- Added backend integration helpers for Saved Views, preferences and telemetry.
- Added backend readiness diagnostics and component warning panel.
- Added REST adapter examples and backend contract documentation.


## Stage 22 — Pivot Performance & Analytics Ready

- Added optimized Pivot accumulator engine.
- Added `median` and `distinct` Pivot aggregations.
- Added exact drill-down index for Pivot detail rows.
- Added JSON Pivot export and Pivot analytics quality gate.

## Stage 23 — Pivot Async & Worker Ready

- Added async Pivot computation with cancellable lifecycle.
- Added optional Web Worker execution and cooperative fallback.
- Added `pivotComputeMode`, `pivotAsyncThresholdRows`, `pivotAsyncThresholdCells`, `pivotWorkerFactory`, `showPivotAsyncWarnings`, `onPivotAsyncWarnings` and `onPivotComputeStatusChange` props.
- Added `pivotAsync.ts`, `pivotAsync.test.ts`, `scripts/check-pivot-async.mjs`, `README-STAGE-23.md` and `PIVOT-ASYNC-WORKER.md`.
- Wired `quality:pivot-async` into `quality:release`.

## Stage 24 — Pivot Server-Side Ready

- Added `pivotServerSide.ts` with `PivotServerSideQuery`, `PivotServerSideResponse` and `PivotServerSideAdapter`.
- Added `createFetchPivotServerSideAdapter` for REST-backed Pivot calculations.
- Added `pivotServerSideMode`, `pivotServerSideAdapter`, threshold props and server-side Pivot warning callbacks.
- Wired server-side Pivot execution into the Pivot modal with response validation and cancellation support.
- Added `quality:pivot-server`, `test:pivot-server`, `README-STAGE-24.md`, `PIVOT-SERVER-SIDE.md` and `AGGridTable.pivot-server-side.example.tsx`.


## 1.0.0-rc.10 - Pivot UX hardening and build validation

- Pinned Storybook and Vite-related dev dependencies to compatible versions so `npm install` resolves deterministically.
- Added `lint` and `type-check` script aliases expected by delivery checks.
- Fixed TypeScript `noImplicitOverride` issues in the error boundary and declaration-generation issues in the Jalali date filter.
- Restored legacy-compatible AG Grid module registration behavior while keeping the modern no-argument registration path.
- Fixed design-system default accent token expectations used by the existing tests.
- Improved the custom Pivot modal with a clear build-flow panel, live configuration summary, validation messages, better responsive layout, and a populated selection metrics bar.
- Added `PIVOT-UX-AUDIT.md` with a strengths/weaknesses table and Pivot logic explanation.

## 2026-06-30 — Vazir, Pivot rebuild, print, density and column search pass

- Applied a stronger Vazir/Vazirmatn font layer with `@font-face` definitions for weights 100, 300, 400, 500, 700 and 900, and raised the effective AG Grid font size to the requested 16–17px range.
- Fixed the earlier responsive clamp that forced AG Grid text back down to ~14px.
- Made AG Grid header text and Side Panel labels dynamic and theme-aware instead of fixed white/black values.
- Added stronger group-row/group-by styling with accent border, separate background, bold text and larger expand/collapse icon sizing.
- Added a fallback for the blank `ag-icon-menu-alt` icon while preserving AG Grid icon font behavior where available.
- Added a main-grid column search/show-hide panel compatible with normal Grid, grouping and AG Grid pivot mode.
- Added a Density Mode control with compact/standard/spacious options persisted in browser storage.
- Reworked Pivot actions so Print, Excel and Reset are in the result action row; removed Pivot read-mode, undo and redo controls from the visible UX.
- Switched Pivot printing from `window.open` to an isolated iframe-based print document to prevent blank/empty print pages and restrict output to title, generated date/time and the Pivot table.
- Updated the drill-down detail table to stay visually aligned with the main/Pivot AG Grid and removed maximize/minimize controls.
- Increased Pivot control spacing, font size, dropdown z-index and selected-field scroll behavior.

Validation:
- `npm install --ignore-scripts --no-audit --no-fund`: passed.
- `npm run type-check`: passed.
- `npm run lint`: passed.
- `npm run test`: passed, 16 files / 53 tests.
- `npm run build`: passed.
- `npm run test:e2e`: failed because the Playwright Chromium binary is not installed in this sandbox (`npx playwright install` required).

## Final stability patch after v2 baseline

- Kept the stable v2 baseline and applied only the requested AG Grid/Pivot fixes.
- Added route-like custom Pivot opening with `#custom-pivot` from the main grid button without changing the broader table structure.
- Replaced the main-grid column search panel with a simple input that supports multiple terms separated by `-`, `،`, `,`, or spaces and restores the previous column visibility state when cleared.
- Kept initial fit-to-width behavior and manual column resizing; hidden-column changes still refill the grid width.
- Added a richer Formula modal for context-menu calculations with selected columns, first 20 numeric values, ignored values count, live function switching, and copy result.
- Limited context-menu customization and localized Chart Range to Persian while avoiding data/column-state resets on right-click.
- Tightened Pivot settings visually: removed long instructional copy, kept Print/Reset only in the output action row, made display options compact, and improved Pivot/drill-down table header readability.
- Made popovers, dropdowns, chart settings panels, Pivot panels, and modals opaque and theme-aware.
- Improved AG Grid drag ghost styling for column drag/drop.
- Added Persian locale entries for chart/no-data messaging where AG Grid exposes locale hooks.

## Stable Patch - Limited AG Grid/Pivot Fixes

- Kept the stable v2-based structure and applied only the requested focused fixes.
- Simplified the right-click formula modal so it only shows the selected formula result plus Copy Result and Close actions.
- Added clearer spacing between AG Grid set-filter checkbox items.
- Added a subtle theme-accent animated ring to quick search, column search, Pivot search, and detail search inputs.
- Removed Save/Load preset buttons from the Pivot UI while leaving underlying helper logic untouched.
- Converted Pivot display options back to a compact collapsible checklist and placed it in the main settings row with row grouping, matrix columns, value, and aggregation.
- Fixed Pivot column totals so enabling column totals adds a bottom grand-total row in the Pivot grid.
- Fixed Pivot print double-trigger behavior and removed duplicate table markup from the print document.
- Fixed Pivot search input icon/placeholder spacing.
- Stabilized the Pivot detail modal sizing and cleaned up its pagination/footer presentation so users should not need browser zoom-out to view cells.
