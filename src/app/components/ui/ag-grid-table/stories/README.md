# AGGridTable Storybook scenarios

This folder contains demo-only Storybook stories. They are intentionally kept outside the published public API and are used for documentation, accessibility review and product sign-off.

Recommended review flow:

1. Run `npm run storybook`.
2. Open the default Persian story and verify RTL toolbar behavior.
3. Open the English runtime-quality story and verify diagnostics/performance warnings.
4. Use the a11y addon panel to inspect contrast, labels and dialog semantics.
5. Run `npm run build:storybook` before release if the package docs need to be published internally.
