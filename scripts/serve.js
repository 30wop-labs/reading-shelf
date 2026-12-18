'use strict';
// Minimal static file server for local use and tests. Loopback only.
const http = require('http');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const port = Number(process.env.PORT || process.argv[2] || 8090);
const host = '127.0.0.1';
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8' };
const served = /^(\/(index|about|404)\.html|\/css\/[\w.-]+|\/js\/[\w.-]+|\/data\/[\w.-]+)$/;

function send(res, status, file) {
  fs.readFile(file, (err, body) => {
    if (err) { res.writeHead(500); return res.end('Server error'); }
    res.writeHead(status, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff' });
    res.end(body);
  });
}

http.createServer((req, res) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); } catch { res.writeHead(400); return res.end('Bad request'); }
  if (pathname === '/') pathname = '/index.html';
  const file = path.join(root, pathname);
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end('Method not allowed'); }
  if (served.test(pathname) && file.startsWith(root + path.sep) && fs.existsSync(file)) return send(res, 200, file);
  send(res, 404, path.join(root, '404.html'));
}).listen(port, host, () => console.log(`Serving on http://${host}:${port}`));
