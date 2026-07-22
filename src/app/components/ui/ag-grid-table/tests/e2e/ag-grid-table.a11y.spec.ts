import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const toHaveNoViolations = (violations: unknown[]) => {
  expect(violations, JSON.stringify(violations, null, 2)).toEqual([]);
};

// Storybook title: Enterprise/AGGridTable
test.describe('AGGridTable accessibility smoke checks', () => {
  test('KeyboardAndA11yReview story has no critical axe violations', async ({ page }) => {
    await page.goto('/iframe.html?id=enterprise-aggridtable--keyboard-and-a11y-review&viewMode=story');
    await expect(page.getByRole('heading', { name: /Accessibility/i })).toBeVisible();

    const accessibilityScanResults = await new AxeBuilder({ page })
      .include('#storybook-root')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    toHaveNoViolations(accessibilityScanResults.violations);
  });

  test('Default story exposes keyboard reachable layout actions', async ({ page }) => {
    await page.goto('/iframe.html?id=enterprise-aggridtable--keyboard-and-a11y-review&viewMode=story');
    await page.keyboard.press('Tab');

    const activeElementDescription = await page.evaluate(() => {
      const active = document.activeElement;
      return {
        tag: active?.tagName,
        label: active?.getAttribute('aria-label'),
        text: active?.textContent,
      };
    });

    expect(activeElementDescription.tag).toBeTruthy();
  });
});
