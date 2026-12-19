# Reading Shelf

A small static site (plain HTML, CSS, JavaScript). No framework, no build step, no runtime packages, no external requests. npm is used only for tests.

## Layout
`index.html`, `about.html`, `404.html`, `css/`, `js/`, `data/`, `tests/`, `scripts/serve.js` (local server), `docs/`.

## Run locally
Requires Node 20+.

    npm ci
    npm start            # http://127.0.0.1:8090
    PORT=8091 npm start  # another port (check it is free; do not use 8080)

## Tests
Playwright + axe (WCAG 2.2 AA, serious/critical must be zero), plus CSP, no-external-request, keyboard and 404 checks.

    npm ci
    npx playwright install chromium   # first time only
    npm test                          # starts its own server on PORT (default 8090)

WebKit (optional, not in CI): run the same tests with a config that sets `projects: [{ name: 'webkit', use: { browserName: 'webkit' } }]`; on macOS the keyboard test presses Alt+Tab because Safari does not Tab to links by default.

If the browser download is unavailable, use installed Chrome: `PW_CHANNEL=chrome npm test`.

`tests/check-origin.spec.js` covers `scripts/check-origin.js` (the origin guard used by the runbooks): it starts a controlled receiving origin and asserts it gets zero requests when navigation or subresource redirects are blocked. It runs as part of `npm test`.

`tests/shelf.spec.js` covers the home page list: all 12 books, ordering (reading, read, want; title within group), literal rendering of HTML-looking text (no execution), the load-failure message, and axe.

`tests/books-data.spec.js` validates `data/books.json` (12 books, field rules, status and genre mix) and names the book id for any entry that breaks a rule. To add a book, edit `data/books.json`; the test tells you what to fix (if you add one, the total must stay within the story's rules).

Test instructions live here; update this section whenever `tests/` changes. Tests use role/name locators.

## Deploy
Pushes to `main` deploy to GitHub Pages; PRs into `develop` run the tests. The two workflow files live in `.github/workflows/` and are owned by Mike; reviewed copies to install are in `docs/proposed-workflows/`. Runbooks: `docs/runbooks/` (deploy-staging, smoke-test, rollback).
