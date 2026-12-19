'use strict';
// Regression tests for scripts/check-origin.js: redirect hops must be blocked
// BEFORE a request reaches a different origin. The receiving origin records
// every request it gets; it must record zero when the check reports a block.
const { test, expect } = require('@playwright/test');
const http = require('http');
const path = require('path');
const { execFile } = require('child_process');

const script = path.resolve(__dirname, '..', 'scripts', 'check-origin.js');
const listen = (server) => new Promise((r) => server.listen(0, '127.0.0.1', () => r(server.address().port)));
const close = (server) => new Promise((r) => server.close(r));
const run = (args) => new Promise((resolve) => {
  execFile('node', [script, ...args], (err, stdout, stderr) => resolve({ code: err ? err.code : 0, out: stdout + stderr }));
});

let receiver, origin, received, receiverPort, originPort;

test.beforeEach(async () => {
  received = [];
  receiver = http.createServer((req, res) => {
    received.push(req.url);
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end('<!doctype html><title>other</title>');
  });
  receiverPort = await listen(receiver);
  origin = http.createServer((req, res) => {
    const other = `http://127.0.0.1:${receiverPort}/hit`;
    const html = (body) => { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end(`<!doctype html><title>t</title>${body}`); };
    switch (req.url) {
      case '/clean.html': return html('<p>ok</p>');
      case '/nav-direct': res.writeHead(302, { Location: other }); return res.end();
      case '/nav-chain': res.writeHead(302, { Location: '/nav-hop2' }); return res.end();
      case '/nav-hop2': res.writeHead(307, { Location: other }); return res.end();
      case '/sub-direct.html': return html('<img src="/img-redirect">');
      case '/sub-chain.html': return html('<img src="/img-hop1">');
      case '/img-redirect': res.writeHead(302, { Location: other }); return res.end();
      case '/img-hop1': res.writeHead(302, { Location: '/img-hop2' }); return res.end();
      case '/img-hop2': res.writeHead(302, { Location: other }); return res.end();
      case '/same-redirect': res.writeHead(302, { Location: '/clean.html' }); return res.end();
      default: res.writeHead(404); return res.end();
    }
  });
  originPort = await listen(origin);
});

test.afterEach(async () => { await close(origin); await close(receiver); });

const blocked = [
  ['main-frame redirect to another origin', '/nav-direct'],
  ['main-frame redirect chain ending off-origin', '/nav-chain'],
  ['subresource redirect to another origin', '/sub-direct.html'],
  ['subresource redirect chain ending off-origin', '/sub-chain.html'],
];

for (const [name, p] of blocked) {
  test(`blocks ${name} with zero requests received`, async () => {
    const { code, out } = await run([`http://127.0.0.1:${originPort}`, p]);
    expect(code).toBe(1);
    expect(out).toContain('OFF-ORIGIN');
    expect(out).toContain(`http://127.0.0.1:${receiverPort}/hit`);
    expect(received).toEqual([]);
  });
}

test('passes a clean page and a same-origin redirect', async () => {
  const { code, out } = await run([`http://127.0.0.1:${originPort}`, '/clean.html', '/same-redirect']);
  expect(code).toBe(0);
  expect(out).toContain('origin confinement: PASS');
  expect(received).toEqual([]);
});
