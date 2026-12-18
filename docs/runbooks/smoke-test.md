# Runbook: Smoke test

## Purpose
Quickly confirm the site's pages load, navigate, and make no external requests. Works on a local server or the published GitHub Pages URL.

## When to use
After a staging rehearsal, after a production deploy that the board approved, and after a rollback.

## Before you start
- The base URL: local `http://127.0.0.1:8090` (use a checked-free port, never 8080) or the Pages URL given by the Product Owner. Export it: `BASE=http://127.0.0.1:8090`.
- For local, the server is running (see deploy-staging.md steps 1-2).

## Steps
1. Home page: `curl -sS -o /dev/null -w '%{http_code}\n' $BASE/index.html`
2. About page: `curl -sS -o /dev/null -w '%{http_code}\n' $BASE/about.html`
3. Stylesheet and script: `curl -sS -o /dev/null -w '%{http_code}\n' $BASE/css/styles.css` and the same for `$BASE/js/main.js`.
4. Missing page shows the 404 page: `curl -sS $BASE/does-not-exist.html | grep -o '<title>[^<]*</title>'` (on GitHub Pages the status is 404; the local server also returns 404).
5. In a browser, open `$BASE/index.html`, press Tab: the "Skip to main content" link appears with a visible focus outline; Tab again reaches Home, then About. Activate About with Enter and confirm the About page loads.
6. Browser developer tools, Network tab: reload and confirm every request is to the same origin.

## Expected results
- Steps 1-3 print `200`.
- Step 4 prints `<title>Page not found - Reading Shelf</title>`.
- Step 5 behaves as described; step 6 shows no cross-origin requests and no CSP errors in the console.

## What to report
Base URL, commit SHA or deploy run, each step's result, and screenshots for any failure.

## Stop and hand back to the Product Owner
Stop if any step fails, any external request or console CSP error appears, or the page content looks wrong. Do not attempt fixes or rollback without instruction.
