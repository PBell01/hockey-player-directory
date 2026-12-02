# CI Gate Design — Hockey Staff Ops

## 1. Purpose and staff risk

Continuous integration is an automated checklist that runs on each proposed change; if a check is red, the change does not merge.

Scouting and medical staff use this app during live games and busy practice weeks. A broken sign-in, a scouting screen that hides existing events, or an access-control regression can lock staff out or expose sealed data. Those are release blockers, not cosmetic defects.

## 2. When the gate runs

| Event | Branches | Purpose |
| --- | --- | --- |
| `pull_request` | Pull requests targeting `main` | Catch regressions before review approval and merge. |
| `push` | `main` | Verify the protected branch remains green after merge or an authorized direct push. |

In GitHub branch protection, require both stable status checks named `unit` and `e2e` before merging to `main`. Require the pull request workflow to be up to date before merge if that repository option is enabled.

## 3. Jobs and commands

Run on a clean Ubuntu runner with Node.js 24 and the npm lockfile. Install dependencies with `npm ci`. Keep the jobs separate and make `e2e` depend on `unit`, so fast code checks finish before the browser suite starts.

### Job `unit`

1. Check TypeScript with `npx tsc --noEmit`.
2. Run the Vitest suite with `npm test` (`vitest run` from `package.json`).
3. Build the production app with `npm run build` to catch bundler and server/client boundary regressions before deploy.

The role-matrix tests in `tests/access/least-privilege-roles.test.ts` skip when their Supabase account configuration is incomplete. CI must validate that every required value is present before `npm test`; a missing value must fail the job, not produce a green run with skipped authorization coverage.

### Job `e2e`

1. Install the project dependencies with `npm ci`.
2. Install the configured browser with `npx playwright install --with-deps chromium`.
3. Run the Playwright suite with `npm run test:e2e`.

`playwright.config.ts` starts the app using `npm run dev` and uses `http://localhost:3000` by default. Keep that `webServer` behavior for CI unless a later implementation intentionally switches to a production preview. The E2E suite must include `e2e/auth.spec.ts` (valid sign-in, rejected sign-in, signed-out access, role-appropriate access, and sign-out) and `e2e/staff-workflows.spec.ts` (filter and review a specific scouting event). The medical test account is needed by the role-appropriate E2E case as well as the role-matrix tests.

Set `CI=true` in Actions so the existing Playwright configuration uses one worker and its configured retries. Upload `test-results/` on failure for screenshots and traces; retain artifacts for at least 7 days. The current reporter is `list`, so do not claim an HTML report unless the config is separately changed.

## 4. Runner environment and secrets

Use a dedicated CI Supabase project, not the shared course or production project. Apply the required migrations, create the staff auth users and `staff_profiles` rows, and seed the rows required by the access tests and `supabase/dev-scouting-seed.sql` before running the gate. The development seed deletes and replaces fixture tables, so it must never be applied to a shared or production database.

| Name | GitHub storage | Used by |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Actions variable | App runtime and Supabase role-matrix tests. |
| `VITE_SUPABASE_ANON_KEY` | Actions variable | Browser app and role-matrix tests; public/anon key only. |
| `TEST_ASSISTANT_SCOUT_EMAIL` | Actions secret | Auth E2E, scouting workflow E2E, and role-matrix tests. |
| `TEST_ASSISTANT_SCOUT_PASSWORD` | Actions secret | Auth E2E and role-matrix tests. |
| `TEST_VIDEO_ANALYST_EMAIL` | Actions secret | Role-matrix tests. |
| `TEST_VIDEO_ANALYST_PASSWORD` | Actions secret | Role-matrix tests. |
| `TEST_MEDICAL_EMAIL` | Actions secret | Role-matrix tests. |
| `TEST_MEDICAL_PASSWORD` | Actions secret | Role-matrix tests. |

Never put password values in this document, workflow YAML, logs, or committed files. These test identities must be dedicated non-human accounts with only their intended roles. The current E2E and unit suites do not require `SUPABASE_SERVICE_ROLE_KEY` or `APP_ORIGIN`; do not provide privileged credentials to these jobs. If future tests require either value, review the need and scope before adding it.

Pull-request workflows from forks do not receive repository secrets. Do not work around that restriction with `pull_request_target` while checking out or running untrusted pull-request code. Decide and document a trusted-runner policy for fork contributions before making these secret-dependent checks required for external contributors.

## 5. Pass/fail and blocked-merge policy

| Result | Staff risk | Required action |
| --- | --- | --- |
| `unit` and `e2e` pass | No automated evidence of a logic, build, auth, role-access, or covered staff-workflow regression. | Merge may proceed after human review. |
| Typecheck, Vitest, or build fails | Code or production-bundle regression may break staff screens or authorization. | Do not merge. Fix the failure or revert the change. |
| Auth or staff-workflow E2E fails | Staff may be unable to sign in, may see the wrong data, or may be unable to review a game event. | Release blocker: do not merge until the cause is fixed and the relevant check passes. |
| Required environment, seed data, runner, or browser setup is missing | The gate has not established that staff paths work. | Treat as failed, not passed or skipped; repair CI setup before merging. |
| Suspected transient failure | Staff risk is unknown until checked. | One rerun may diagnose infrastructure flakiness. If it remains red, do not merge until root-caused. |

“Blocked merge” means GitHub branch protection prevents merging to `main` while either required status check is failing or pending. Do not bypass a red auth, role-access, or staff-workflow check during the season without an incident owner documenting the reason and follow-up in the pull request.

## 6. Time and reliability budgets

- `unit` target: under 5 minutes, excluding dependency setup.
- `e2e` target: under 15 minutes, including Chromium setup and app startup.
- Do not silently skip required auth or role tests. Quarantine a flaky test only with a linked issue, an owner, and an explicit temporary replacement control.

## 7. Implementation notes

- Workflow file for the next step: `.github/workflows/ci.yml`. This document defines policy only; it is not the workflow.
- Keep job IDs/status checks stable as `unit` and `e2e` so branch protection can require them.
- Use `actions/setup-node` with Node.js 24 and npm caching keyed by `package-lock.json`; install with `npm ci`.
- Pass the public Supabase variables and test-user secrets to the jobs that need them, and add an explicit preflight that fails if a required variable is empty.
- Use the Playwright config's local `webServer`; do not depend on a developer `.env` file or Vercel deployment for this gate.
- Save Playwright failure artifacts with a finite retention period. Never print environment values in diagnostic output.

## 8. Open questions / implementation notes

- Provision and maintain an isolated CI Supabase project with migrations, role profiles, test accounts, and deterministic rows for the access and workflow tests.
- Decide how secret-dependent checks will gate pull requests from forks without exposing secrets to untrusted code.
- Confirm whether GitHub branch protection can require the `unit` and `e2e` checks for this repository and who can configure it.
- Confirm the CI project remains within the documented 15-minute E2E budget; investigate latency or flakiness rather than weakening assertions.
- Add a separate post-deploy smoke check for `/` and `/login` as described in the shipping brief; it is not part of this pre-merge gate design.