'use strict';
const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;
const books = require('../data/books.json');

const order = { reading: 0, read: 1, want: 2 };
const expected = books.slice().sort((a, b) => order[a.status] - order[b.status] || a.title.localeCompare(b.title, 'en', { sensitivity: 'base' }));

test('lists all 12 books in status then title order with details', async ({ page }) => {
  await page.goto('/index.html');
  const items = page.getByRole('list').filter({ has: page.getByRole('heading', { level: 3 }) }).getByRole('listitem');
  await expect(items).toHaveCount(12);
  const titles = await items.getByRole('heading', { level: 3 }).allTextContents();
  expect(titles).toEqual(expected.map((b) => b.title));
  const first = items.first();
  await expect(first).toContainText(expected[0].author);
  await expect(first).toContainText(String(expected[0].year));
  await expect(first).toContainText(expected[0].genres.join(', '));
  await expect(first).toContainText('Currently reading');
  await expect(first).toContainText(expected[0].note);
});

test('book text renders literally and never executes', async ({ page }) => {
  const evil = books.map((b, i) => (i === 0 ? { ...b, title: '<b>t</b>', note: '<img src=x onerror=alert(1)>' } : b));
  await page.route('**/data/books.json', (r) => r.fulfill({ json: evil }));
  let dialog = false;
  page.on('dialog', (d) => { dialog = true; d.dismiss(); });
  await page.goto('/index.html');
  await expect(page.getByText('<img src=x onerror=alert(1)>')).toBeVisible();
  await expect(page.locator('#shelf img, #shelf b')).toHaveCount(0);
  expect(dialog).toBe(false);
});

test('shows a plain message if books.json fails to load', async ({ page }) => {
  await page.route('**/data/books.json', (r) => r.fulfill({ status: 500, body: 'no' }));
  await page.goto('/index.html');
  await expect(page.getByRole('status')).toContainText('could not be loaded');
  await expect(page.getByRole('listitem').filter({ hasText: 'Author' })).toHaveCount(0);
});

test('shelf has no serious or critical axe violations', async ({ page }) => {
  await page.goto('/index.html');
  await expect(page.getByRole('heading', { level: 3 }).first()).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(violations.filter((v) => ['serious', 'critical'].includes(v.impact))).toEqual([]);
});
