'use strict';
const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

const pages = [
  { path: '/index.html', title: 'Reading Shelf' },
  { path: '/about.html', title: 'About - Reading Shelf' },
];

for (const p of pages) {
  test.describe(p.path, () => {
    test('has title, landmarks and a single main', async ({ page }) => {
      await page.goto(p.path);
      await expect(page).toHaveTitle(p.title);
      await expect(page.getByRole('main')).toHaveCount(1);
      await expect(page.getByRole('banner')).toHaveCount(1);
      await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    });

    test('has a same-site CSP and makes no external requests', async ({ page, baseURL }) => {
      const external = [];
      page.on('request', (r) => { if (!r.url().startsWith(baseURL)) external.push(r.url()); });
      await page.goto(p.path);
      const csp = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
      expect(csp).toContain("default-src 'none'");
      expect(csp).not.toMatch(/https?:|\*|unsafe-/);
      expect(external).toEqual([]);
    });

    test('has no serious or critical axe violations', async ({ page }) => {
      await page.goto(p.path);
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      expect(violations.filter((v) => ['serious', 'critical'].includes(v.impact))).toEqual([]);
    });

    test('is keyboard navigable with visible focus', async ({ page, browserName }) => {
      // macOS WebKit only tabs to links with Alt+Tab (Safari default); other browsers use Tab.
      const tab = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';
      await page.goto(p.path);
      await page.keyboard.press(tab);
      await expect(page.getByRole('link', { name: 'Skip to main content' })).toBeFocused();
      await page.keyboard.press(tab);
      const link = page.getByRole('link', { name: 'Home' });
      await expect(link).toBeFocused();
      const outline = await link.evaluate((el) => getComputedStyle(el).outlineStyle);
      expect(outline).not.toBe('none');
    });
  });
}

test('navigation links work', async ({ page }) => {
  await page.goto('/index.html');
  await page.getByRole('link', { name: 'About' }).click();
  await expect(page).toHaveURL(/about\.html$/);
});

test('unknown path serves the 404 page', async ({ page }) => {
  const res = await page.goto('/nope.html');
  expect(res.status()).toBe(404);
  await expect(page).toHaveTitle('Page not found - Reading Shelf');
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.filter((v) => ['serious', 'critical'].includes(v.impact))).toEqual([]);
});

test('path traversal is not served', async ({ request }) => {
  const res = await request.get('/..%2fpackage.json');
  expect(res.status()).toBe(404);
});
