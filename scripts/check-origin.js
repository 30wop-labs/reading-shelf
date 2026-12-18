'use strict';
// Origin-confinement check for the smoke-test runbook.
// Usage: node scripts/check-origin.js <base-url> [path ...]
// Loads each page in a real browser. Every request (including script-,
// CSS- and redirect-initiated ones) is checked against the base origin
// BEFORE it is sent; off-origin requests are aborted and reported.
// A redirect whose target is off-origin is aborted before it is followed.
const { chromium } = require('playwright');

async function main() {
  const base = new URL(process.argv[2] || '');
  const paths = process.argv.slice(3);
  if (!paths.length) paths.push('index.html', 'about.html', '404.html');
  const violations = [];
  const seen = [];
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext();
    await context.route('**/*', (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== base.origin) {
        violations.push(`${route.request().method()} ${url.href}`);
        return route.abort('blockedbyclient');
      }
      seen.push(url.href);
      return route.continue();
    });
    for (const p of paths) {
      const page = await context.newPage();
      const resp = await page.goto(new URL(p, base).href, { waitUntil: 'networkidle' });
      console.log(`${p} status=${resp.status()} final=${page.url()}`);
      if (new URL(page.url()).origin !== base.origin) violations.push(`final URL ${page.url()}`);
      await page.close();
    }
  } finally {
    await browser.close();
  }
  console.log(`same-origin requests: ${seen.length}`);
  if (violations.length) {
    console.log('OFF-ORIGIN requests blocked:');
    violations.forEach((v) => console.log('  ' + v));
    process.exit(1);
  }
  console.log('origin confinement: PASS');
}

main().catch((e) => { console.error(e.message); process.exit(2); });
