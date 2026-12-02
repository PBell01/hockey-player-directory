# Sprint 7 ship handoff — Hockey Staff Ops

**Date:** 2026-12-02

**App:** Hockey staff ops (TanStack Start + Supabase)

**Audience:** future teammate, mentor, operations lead, coach, or GM

## 1. Client story fit

Scouting, coaching, and medical staff use this app during live games and busy practice weeks. Sprint 7 makes auth and scouting paths testable, requires automated checks before merge by policy, documents Vercel configuration, and gives the incident owner a repeatable first response instead of a mid-game guess.

**What this sprint protects:**

- Playwright journeys for sign-in, rejected sign-in, signed-out access, role-appropriate scouting access, and reviewing a filtered scouting event.
- GitHub Actions jobs for typecheck, Vitest, production build, and Playwright.
- Vercel build configuration and a name-only Preview/Production environment checklist.
- A structured logger helper and a short operational runbook.

**In-scope for game-night trust:** the paths named in `docs/e2e-test-plan.md`, especially login and scouting event access/review.

**Not yet proven for game-night use:** authenticated E2E against the configured staff accounts, medical-role E2E behavior against the real CI database, branch-protection enforcement, and current Production dashboard settings/smoke checks.

## 2. Deliverable inventory

| Area | Path(s) | Status | Evidence / gap |
| --- | --- | --- | --- |
| Shipping readiness brief | `docs/shipping-readiness-brief.md` | Gap | Defines staff risks and must-not-break flows. Its inventory text is historical and still says E2E, CI, and operational logging are absent; refresh it in the next documentation pass. |
| E2E test plan | `docs/e2e-test-plan.md` | Pass | Names auth, signed-out, role access, and E2E-05 event review; documents the seeded event and account prerequisites. |
| Playwright auth and role E2E | `e2e/auth.spec.ts` | Gap | Covers sign-in, wrong password, signed-out access, scout event visibility, medical non-disclosure, and sign-out. The authenticated cases were not verified here because staff credentials are unavailable. |
| Playwright staff workflow E2E | `e2e/staff-workflows.spec.ts` | Gap | Filters the seeded Alex Mercer goal and checks the one-result player/game/event context. Requires a scouting account and the documented seed; no authenticated run was completed here. |
| CI workflow | `.github/workflows/ci.yml` | Gap | `unit` and dependent `e2e` jobs use Node 24, `npm ci`, required-env preflights, Vitest/build, and Playwright. YAML formatting passed locally. No GitHub Actions run or branch-protection settings were verified; fork PRs cannot access the required secrets. |
| Vercel config | `vercel.json` | Pass | Uses `npm ci` and `npm run build`, preserves security headers, and does not force static `dist` output. Local production build passed. |
| Vercel environment checklist | `docs/vercel-env-checklist.md` | Gap | Lists exact app env names with placeholders and distinguishes public values, server-only service key, Preview/Production, and CI-only accounts. Dashboard values and deployment settings remain pending verification. |
| Logger | `src/lib/logger.ts` | Gap | TypeScript helper emits timestamped structured levels and redacts sensitive context keys; direct behavior probe passed. It is not yet wired into sign-in, ingestion, or other application call sites, so it does not yet provide those operational events. |
| Ops runbook | `docs/ops-runbook.md` | Pass | Reviewed for ordered five-minute response, deploy/CI/env/log checks, safe communication, and after-action notes. No live incident drill was performed. |

## 3. How we verify

### Local checks completed

- `npx tsc --noEmit` — passed after the role E2E and CI input changes.
- `npm test` — 22 tests passed; 16 role-matrix tests skipped because Supabase and test-account environment values are not configured in this workspace.
- `npm run build` — passed; Nitro generated the Vercel server output.
- `npx playwright test e2e/auth.spec.ts --grep 'signed-out visitor'` — passed, 1 test.
- Authenticated Playwright cases were attempted but stopped in fixture setup because `TEST_ASSISTANT_SCOUT_EMAIL` and `TEST_ASSISTANT_SCOUT_PASSWORD` are absent; no authenticated browser path was verified.
- `.github/workflows/ci.yml` Prettier YAML check and `git diff --check` — passed.
- Logger behavior probe — verified timestamp/level/message JSON, nested sensitive-key redaction, shared objects, and circular-reference handling.
- Source review — verified E2E assertions against the plan, CI commands against `package.json`, env names against app references, and runbook paths against existing files.

### Not verified in this pass

- Authenticated Playwright cases and `e2e/staff-workflows.spec.ts`: the attempt stopped before navigation because no scout credential is configured in this workspace. The workflow requires dedicated CI test identities and a readable seeded Supabase dataset.
- Full role-matrix run: skipped locally; a passing result requires all configured role accounts and rows.
- GitHub Actions: no hosted workflow run was inspected. Required GitHub secrets/variables, isolated database setup, and branch protection are not confirmed.
- Vercel: no dashboard access was used. Current Production/Preview variables, Production deployment commit, and post-deploy `/` and `/login` smoke checks remain unverified.
- Live logger output: the helper was directly tested, but application call sites have not been added.

## 4. CI and deploy posture

- **Merge policy:** do not merge when `unit` or `e2e` is red. `.github/workflows/ci.yml` defines both checks and fails on missing required test configuration. GitHub branch protection must require both checks before this policy actually blocks a merge; that setting still needs confirmation.
- **CI contents:** `unit` runs TypeScript, Vitest, and `npm run build`. `e2e` installs Chromium and runs `npm run test:e2e` after `unit` succeeds.
- **Deploy target:** the existing Vercel Hobby project; Production is documented as deploying from `main`. Root build settings are in `vercel.json`.
- **Environment values:** names and Preview/Production purposes are in `docs/vercel-env-checklist.md`; real values belong in Vercel settings or GitHub Actions secrets, never committed files. E2E test passwords do not belong in Vercel Production.
- **Owner:** repository/Vercel administrator or assigned operations lead must verify branch protection, provision required CI inputs, and confirm dashboard settings. No individual owner was named in this repository pass.

## 5. Mid-game ops

If staff report trouble between periods:

1. Follow `docs/ops-runbook.md` to capture a non-sensitive report, reproduce the route, check the latest Vercel deployment and GitHub Actions result, then verify env-variable names/presence without copying values.
2. Use Vercel deployment/runtime logs and, only when needed, the browser console. `src/lib/logger.ts` defines the structured log format, but only code paths that call it emit those entries today.
3. Keep staff updated and provide the approved manual fallback if a workflow is blocked. Do not bypass CI, broaden roles, or hot-edit secrets without an authorized owner and incident record.

**Primary on-call / game-night owner:** Not assigned in the repository; designate an operations lead before relying on this handoff.

**Backup:** Not assigned; designate a backup owner.

## 6. Residual risks and honest gaps

| Risk | Impact on staff | Mitigation now | Follow-up |
| --- | --- | --- | --- |
| Scout/medical credentials and data are not configured in this workspace | Authenticated E2E and all role-break tests cannot prove the live paths here | CI preflights fail loudly when variables are absent; names are documented | Provision dedicated non-human accounts and isolated seeded CI Supabase project; run the full suites |
| Fork PRs do not receive repository secrets | Secret-dependent checks fail for external contributions | Workflow uses normal `pull_request` and does not expose secrets through `pull_request_target` | Decide a trusted fork-check policy before requiring checks for outside contributors |
| Branch protection is not confirmed | A red workflow may not physically block merging | Design names required `unit` and `e2e` checks | Repository admin must enable required status checks and verify with a PR |
| Vercel dashboard and latest Production deployment were not inspected | Correct code config does not prove live settings or URLs are healthy | Existing-project setup and variable names are documented | Verify Production/Preview settings and smoke-check `/` and `/login` after a green-CI deploy |
| Logger has no application call sites | No structured auth or event messages will appear from the helper until used | Shared API and redaction behavior are implemented | Add carefully scoped calls to sign-in failures and ingestion errors; never log credentials, session material, or medical data |
| Shipping brief inventory is stale | A reader may think the sprint artifacts do not exist | This handoff records current evidence | Refresh the inventory and success checkboxes in `docs/shipping-readiness-brief.md` |
| Test data depends on development seed contents | Missing/mismatched rows make the filter E2E fail or test the wrong behavior | `docs/e2e-test-plan.md` names `supabase/dev-scouting-seed.sql` | Apply that destructive development seed only to the isolated CI database and verify the expected Alex Mercer goal exists |

## 7. Decisions log

- Use browser-visible Playwright assertions for staff paths, with the existing auth fixture rather than duplicating login setup.
- Gate on separate `unit` and `e2e` jobs; the E2E job waits for type/unit/build checks.
- Keep Vercel on the existing Hobby project and let the Nitro Vercel preset produce server output; do not configure a static `dist` directory.
- Keep production and Preview env values in the Vercel dashboard, test-user credentials in GitHub Actions secrets, and only names/placeholders in git.
- Use a small structured logger and a human runbook instead of adding an external logging SaaS in this sprint.
- Report skipped or unrun cloud-dependent checks as gaps, not green evidence.

## 8. What rolls into the next topic / sprint

- [ ] Provision an isolated CI Supabase project with migrations, role profiles, deterministic seed data, and dedicated scout/video-analyst/medical test accounts.
- [ ] Add required GitHub Actions variables/secrets, decide the fork PR secret policy, and run the hosted workflow end to end.
- [ ] Enable and verify `unit` and `e2e` branch-protection requirements on `main`.
- [ ] Run authenticated Playwright specs and verify the medical-role UI behavior against the actual CI database.
- [ ] Verify Vercel Preview/Production dashboard settings and record post-deploy smoke evidence for `/` and `/login`.
- [ ] Wire safe logger calls into high-value auth and ingestion paths; add tests around sensitive-context redaction as desired.
- [ ] Refresh stale inventory and success criteria in `docs/shipping-readiness-brief.md`.
- [ ] Assign primary and backup game-night incident owners.

## 9. Sign-off

- **Integration reviewer:** Copilot-assisted repository review; human owner sign-off pending.
- **Date:** 2026-12-02
- **Game-night ready?:** **No — operational and authenticated CI gaps remain.** Local typecheck/build and signed-out access passed, but hosted CI/branch protection, authenticated role/workflow E2E, Vercel dashboard settings, and production smoke checks still need verification.
