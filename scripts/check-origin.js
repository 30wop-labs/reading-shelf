'use strict';
// Origin-confinement check for the smoke-test runbook.
// Usage: node scripts/check-origin.js <base-url> [path ...]
// Loads each page in a real browser and confines every request to the base
// origin. The browser never follows a redirect itself: each request is made
// by this script with redirects disabled, and every hop (the request URL and
// each Location target) is checked BEFORE it is sent. An off-origin request
// or redirect target is aborted, never fetched, and reported. Exit 0 = clean,
// 1 = violation, 2 = error.
const { chromium } = require('playwright');

const MAX_HOPS = 10;

async function main() {
  const base = new URL(process.argv[2] || '');
  const paths = process.argv.slice(3);
  if (!paths.length) paths.push('index.html', 'about.html', '404.html');
  const violations = [];
  const seen = [];
  const allowed = (u) => u.origin === base.origin;
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext();
    await context.route('**/*', async (route) => {
      const request = route.request();
      let url = new URL(request.url());
      for (let hop = 0; hop <= MAX_HOPS; hop++) {
        if (!allowed(url)) {
          violations.push(`${request.method()} ${url.href}${hop ? ' (redirect target)' : ''}`);
          return route.abort('blockedbyclient');
        }
        seen.push(url.href);
        const response = await route.fetch({ url: url.href, maxRedirects: 0 });
        const location = response.headers()['location'];
        if (response.status() < 300 || response.status() > 399 || !location) {
          return route.fulfill({ response });
        }
        try { url = new URL(location, url); } catch { return route.abort('blockedbyclient'); }
      }
      violations.push(`too many redirects ${request.url()}`);
      return route.abort('blockedbyclient');
    });
    await context.routeWebSocket(/.*/, (ws) => {
      const u = new URL(ws.url());
      const same = u.host === base.host;
      if (same) return ws.connectToServer();
      violations.push(`WebSocket ${u.href}`);
      return ws.close();
    });
    for (const p of paths) {
      const page = await context.newPage();
      try {
        const resp = await page.goto(new URL(p, base).href, { waitUntil: 'networkidle' });
        console.log(`${p} status=${resp.status()}`);
      } catch (e) {
        console.log(`${p} navigation failed: ${e.message.split('\n')[0]}`);
      }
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
