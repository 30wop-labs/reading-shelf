# Runbook: Deploy / staging rehearsal

## Purpose
Rehearse a deploy of the static site locally, on an isolated loopback server, and confirm every request stays on that origin. Production hosting is GitHub Pages, deployed by the workflow on push to `main`. This runbook never changes production.

## When to use
- Before a PR is merged into `develop`, to check the build serves correctly.
- Before the board approves a production release, as a rehearsal.

## Before you start
- Node 20+ and npm installed (`node -v`).
- A clean checkout of the branch or commit under test: `git status --short` prints nothing.
- Dependencies installed: `npm ci`.
- Note the commit: `git rev-parse HEAD`.

## Steps
1. Pick a free port (default 8090; never 8080). Check it is free:
   `PORT=8090; lsof -nP -iTCP:$PORT -sTCP:LISTEN && echo "IN USE - choose another" || echo free`
   If in use, try 8091, 8092, and so on, and use that number below.
2. Start the server (binds 127.0.0.1 only):
   `PORT=$PORT node scripts/serve.js &` then `SERVER_PID=$!`
3. Confirm it is up:
   `curl -sS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:$PORT/index.html`
4. Verify origin confinement. First, without following redirects, fetch each page and confirm no redirect and a CSP:
   `for p in index.html about.html 404.html; do curl -sS -o /tmp/rs-$p -w "$p %{http_code} redirect=%{redirect_url}\n" http://127.0.0.1:$PORT/$p; done`
   `grep -c "Content-Security-Policy" /tmp/rs-index.html /tmp/rs-about.html /tmp/rs-404.html`
   Then run the origin guard. It makes every request itself with redirects disabled and checks each request URL and each redirect target before sending, so nothing off-origin is ever requested:
   `node scripts/check-origin.js http://127.0.0.1:$PORT`
   A grep of the HTML is not evidence of origin confinement; only the guard is.
5. Run the automated tests against the same code: `PORT=8095 npm test` (it starts its own server; use a different free port from step 1).
6. Stop the server: `kill $SERVER_PID`, then `rm -f /tmp/rs-*.html`.

## Expected results
- Step 3 prints `200`.
- Step 4: `index.html` and `about.html` are `200`, `404.html` is `200` when requested directly; `redirect=` is empty for all; each CSP count is `1`; the guard prints `origin confinement: PASS` (exit 0, no `OFF-ORIGIN` lines).
- Step 5 ends with all tests passed and exit code 0.

## What to report
Commit SHA, port used, the output of steps 3 to 5, and pass/fail for each.

## Stop and hand back to the Product Owner
Stop and report if: the port cannot be made free, any response redirects, the guard exits non-zero, or any request or redirect targets a non-loopback origin, a CSP is missing, any test fails, or anyone asks you to deploy to production (that needs board approval).
