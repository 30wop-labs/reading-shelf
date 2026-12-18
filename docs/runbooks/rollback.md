# Runbook: Rollback

## Purpose
Return the published GitHub Pages site to the last known-good version.

## When to use
Only when the Product Owner instructs it after a bad production deploy, and the board has authorised production changes.

## Before you start
- Written instruction from the Product Owner naming the bad commit or run.
- `gh` authenticated; repo `30wop-labs/reading-shelf`.
- Identify the last good commit: `git fetch origin && git log --oneline -10 origin/main`.

## Steps
1. Record the current state: `git rev-parse origin/main` and `gh run list --workflow=deploy.yml --branch main --limit 5`.
2. Prepare a revert on a new branch from `origin/main`: `git switch -c revert-<short-sha> origin/main`, then `git revert --no-edit <bad-sha>` (add `-m 1` for a merge commit).
3. Verify locally: `npm ci && PORT=8095 npm test`.
4. Push and open a PR for the Product Owner and board: `git push -u origin HEAD` and `gh pr create --base main --title "Revert <bad-sha>" --body "Rollback of <bad-sha>"`. Do not merge it; only the board merges into `main`.
5. After the board merges, watch the deploy: `gh run watch $(gh run list --workflow=deploy.yml --limit 1 --json databaseId --jq '.[0].databaseId')`.
6. Run smoke-test.md against the Pages URL.

## Expected results
- Step 3 passes. After merge, the deploy run concludes `success` and the smoke test passes, with the site matching the last good commit.

## What to report
Bad and good SHAs, PR URL, deploy run URL, smoke test results.

## Stop and hand back to the Product Owner
Stop if the revert conflicts, tests fail, the deploy run fails, no board approval exists, or the last good commit is unclear. Never force-push or edit `main` directly.
