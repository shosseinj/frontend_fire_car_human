# AGGridTable Accessibility Checklist

Use this checklist before promoting the table component to a shared design-system or dashboard release.

## Keyboard

- Navigate through toolbar controls with `Tab` and `Shift+Tab`.
- Activate refresh, export, layout and saved-view controls with `Enter` or `Space`.
- Confirm focus never becomes trapped in the grid toolbar or saved-view controls.
- Confirm the Pivot detail dialog closes with `Escape` and returns focus to a sensible control.

## Screen reader

- Confirm toolbar buttons expose understandable labels.
- Confirm status/toast updates are announced through polite live regions.
- Confirm error, empty and loading states communicate the current table state.
- Confirm saved-view controls describe their purpose without relying only on icons.

## RTL

- Review the Persian layout with `lang="fa"`.
- Confirm toolbar order, sticky Pivot columns and modal direction remain usable.
- Confirm exported labels and visible labels remain readable in mixed Persian/English data.

## Focus

- Check visible focus styles on buttons, inputs, selects and dialog controls.
- Confirm focus is not hidden behind sticky headers or horizontal scrolling.
- Confirm Reset Layout and Import/Export controls are reachable without a mouse.

## axe

- Run `npm run quality:a11y` before committing.
- Run `npm run test:a11y` after installing browser binaries with Playwright.
- Treat critical and serious axe violations as release blockers unless documented as AG Grid upstream limitations.

## Manual sign-off

Record the reviewer, browser, locale, dataset size and any accepted limitations in the release notes.
