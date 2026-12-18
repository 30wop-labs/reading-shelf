'use strict';
const { defineConfig } = require('@playwright/test');
const port = Number(process.env.PORT || 8090);
module.exports = defineConfig({
  testDir: 'tests',
  use: { baseURL: `http://127.0.0.1:${port}`, channel: process.env.PW_CHANNEL || undefined },
  webServer: { command: 'node scripts/serve.js', env: { PORT: String(port) }, url: `http://127.0.0.1:${port}/`, reuseExistingServer: false },
});
