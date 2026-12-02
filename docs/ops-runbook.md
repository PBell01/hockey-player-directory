# Mid-game ops runbook: Hockey Staff Ops

Use this when staff report that sign-in, scouting, roster, game, or event workflows are failing during a game or practice. First goal: restore a safe path and keep staff informed. Do not troubleshoot with production data in chat.

## First five minutes

1. **Capture the report (1 minute).** Record the reporter's role (not their password), affected route, action attempted, local time and time zone, exact non-sensitive error text, browser/device, and whether anyone else is affected. Ask for a screenshot only after they remove names or other sensitive details that should not be shared.
2. **Reproduce the same staff path (1 minute).** Open the Production URL from `docs/vercel-hobby-setup.md`. Try the reported route and action. Record whether it works, fails, or is intermittent. Never ask for a staff password, session cookie, auth token, or medical details.
3. **Check the last deploy and CI (1 minute).** In Vercel, open the existing project and inspect **Deployments** for the Production deployment time and commit. In GitHub, open **Actions** and check the `unit` and `e2e` jobs for that commit. A red required check means do not treat the release as verified; follow the team's approved rollback or fix-forward process.
4. **Check environment configuration (1 minute).** Open `docs/vercel-env-checklist.md` and compare the required variable **names**, environment scope, and presence in Vercel Settings → Environment Variables. Do not copy, print, or send values. Check that Production uses the intended Supabase project and exact `APP_ORIGIN`. Only an authorized project owner should change a Production value; redeploy after an approved change.
5. **Check runtime logs and communicate (1 minute).** In Vercel, open **Deployments → current Production deployment → Logs / Runtime Logs**, then filter around the report time. Send staff a short update with what is known, the next check, and when they will hear back. Give a paper/manual fallback if the workflow is blocked.

## Decision table

| What you observe | Next action |
| --- | --- |
| `/` or `/login` is blank or returns an error after a new deploy | Check the deployment's build/runtime logs and CI commit. If the previous Production deployment was healthy, use the team's approved Vercel rollback procedure and confirm the page renders. |
| Login fails for multiple staff | Check Supabase status, recent deploy/runtime errors, and the configured public Supabase URL/key names from `docs/vercel-env-checklist.md`. Do not request passwords or tokens. |
| One staff member cannot access a screen | Record their expected role and route. Have an authorized admin verify account status and role assignment through approved tools; do not broaden permissions as a quick fix. |
| `/scouting` says no events although staff expect events | Check the user's role, event/game availability, Supabase status, and current deployment logs. Do not infer access from a different user's session. |
| Event create or another write returns 403 | Check the configured Production `APP_ORIGIN` against the exact Production origin and inspect runtime logs. Do not disable the origin check to restore writes. |
| CI is red on the deployed commit or required checks are pending | Treat the change as unverified. Review the failing `unit` or `e2e` job, then follow the approved fix-forward or rollback path. A green Vercel build alone is not a substitute for CI. |
| No app-specific logger entries appear | The shared helper only emits where code imports and calls it. Check Vercel platform/runtime logs and browser console as appropriate; absence of helper output does not prove the request never happened. |

## Where logs live

- **Server/runtime:** Vercel project → Deployments → select the Production deployment → **Logs / Runtime Logs**. Availability and retention depend on the Vercel plan and deployment.
- **Browser:** browser DevTools → Console, only when a client-side clue is needed. Ask for relevant error text, not a full console export that may contain personal or session data.
- **Shared app logger:** `src/lib/logger.ts` emits JSON entries with `timestamp`, `level`, `message`, and optional sanitized `context`. Context keys such as password, token, secret, authorization, cookie, session, and API key are redacted. The helper is not yet wired into every route; only call sites that use it produce these entries.

Do not put passwords, tokens, cookies, service-role keys, full auth/session objects, or sensitive medical/personnel details in log context. Redaction is a backstop, not permission to log secrets.

## Safe recovery and communication

1. Keep one incident owner. Do not make simultaneous dashboard/config changes while another person is diagnosing the same issue.
2. If staff work is blocked, tell them what is unavailable, the approved paper/manual fallback, and the time of the next update. Do not promise an ETA you cannot support.
3. Before closing, ask the original reporter to retry the same route and action. Confirm the result and time.
4. Do not bypass CI, weaken role access, disable security headers, or expose a privileged key as a mid-game workaround.

## After-action note

Record the start/end time, impact and affected roles/routes, observed symptoms, Vercel deployment and commit, GitHub Actions run and job results, relevant non-sensitive log message identifiers, recovery action, and reporter confirmation. Do not include passwords, tokens, cookies, service-role keys, or medical details.

Create a follow-up with an owner and due date if a test, CI gate, environment check, or runbook step failed. Tie it to the relevant journey in `docs/e2e-test-plan.md` and the risk in `docs/shipping-readiness-brief.md`.

## References

- Risk and must-not-break workflows: `docs/shipping-readiness-brief.md`
- Production/Preview variables and dashboard checks: `docs/vercel-env-checklist.md`
- Existing build settings and security headers: `vercel.json`
- CI merge gate: `.github/workflows/ci.yml`
- Structured logger: `src/lib/logger.ts`
- Existing project and Production URL: `docs/vercel-hobby-setup.md`
