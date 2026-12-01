# Shipping Readiness Brief — Hockey Staff Ops

## 1. Context
- App: TanStack Start (React + TypeScript + Vite) hockey staff app with Supabase Auth (cookie sessions) and Supabase Postgres with row-level security.
- Season reality: staff rely on it during live games and busy practice weeks.
- Goal of this sprint: ship safely and fail loudly (end-to-end tests, merge gates, Vercel deploy checks, and operational logging).

## 2. Critical users (actors)
| Actor | Why they matter in-season | What "broken" looks like |
| --- | --- | --- |
| Scouting staff (including assistant scout and video analyst) | Review and log scouting events before and during games | Cannot sign in; /scouting shows "No scouting events visible" when events exist |
| Coaching staff | Need games and player information at practice and on the bench | Blank page, or players and games pages that load empty |
| Medical staff | Need sealed medical data kept sealed | A wrong role can see medical data, or medical staff are locked out |
| Operations lead / GM | Decides whether a deploy is safe and gets the first bug report | Deploy "succeeds" but the site is blank or returns errors; no trail to debug |
| Data provider (outside company) | Sends game events to the ingestion route | Events refused or silently not saved |
| Future teammate (you next week) | Needs to know what to protect | Guessing which environment variables and tests matter |

## 3. Must-not-break workflows
1. **Staff sign-in and sign-out.** Sign in at /login with a valid test account, reach /scouting, and see the signed-in email and Sign out in the nav. A wrong password shows an error and no session.
   - Pass: signed-in user reaches /scouting and sees scouting events.
   - Fail: error page, blank screen, or "please sign in" after a successful login.
2. **Protected access by role.** Signed-out visitors and roles without access get nothing sensitive. Scouting roles see events. Medical data is not visible to assistant scout or video analyst.
   - Pass: each role sees only what `docs/access/access-matrix-v2.md` allows.
   - Fail: a forbidden role reads sealed data, or an allowed role sees an empty list.
3. **Core staff workflow: scouting events list.** A signed-in scouting role opens /scouting and sees the events the database rules allow.
   - Pass: the list renders with real rows, or a clear empty message for a role with no rows.
   - Fail: spinner that never ends, error page, or every role seeing the same rows.
4. **Event ingestion.** The provider's event is accepted once, a repeat does not create a second row, and a bad payload gets a field-level error.
   - Pass: first send returns 201, a repeat returns the same id with no second row, a missing field returns 422 naming the field.
   - Fail: double-counted goal, 500 on a valid event, or a success reply when the save failed.

## 4. Current inventory (what we already have)
- Local app runs: yes (`npm run dev`).
- Supabase Auth wired: yes (email and password, cookie sessions through `@supabase/ssr`).
- Staff screens present: /, /login, /scouting, /scouting/events, /scouting/players, /scouting/aggregates, /players, /players/{id}, /games, /directory. API routes: /api/events, /api/evaluations.
- Unit tests (Vitest): partial. `tests/api/ingestion-validation.test.ts` (15 tests), `src/services/playerRosterService.test.ts` (4 tests), `src/lib/auth/require-session.test.ts`, and `tests/access/least-privilege-roles.test.ts` (16 role break-tests that need test accounts and environment variables set, and are skipped without them). `npm test` runs `vitest run`.
- E2E tests (Playwright or similar): none.
- GitHub repo with push and merge: yes. (Confirm with the `.github/workflows` check.)
- GitHub Actions workflows today: [none, or list files after checking].
- Vercel project: exists, one Hobby project, with `vercel.json` setting security headers. Env vars are set in the dashboard.
- Environment variables (names only): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `APP_ORIGIN`, and the `TEST_*` account variables for the role tests (local only). `.env.example` lists the public names. The full list is not yet documented in one place.
- Operational logging and runbook: none. Failed events and sessions leave no structured trail.

## 5. Shipping risks (mid-season failure modes)
| Risk | Why it hurts hockey staff | Gap today |
| --- | --- | --- |
| Broken auth at rink-side | Staff locked out before warmups. Already happened once: sessions were stored where the server could not see them, and an old session blocked /scouting on the live site. | No end-to-end sign-in test against the deployed build |
| Blank page after a deploy | The CSP header blanked the live site once because the framework writes inline scripts. | No automated check that the deployed home page and /login render |
| Missing environment variable on the host | Missing `APP_ORIGIN` makes every write return 403. A missing service key makes event saves return 500. | No env checklist or startup check |
| Merge without tests | A bad build reaches teammates. A dependency advisory already blocked a Vercel build. | No CI gate on pull requests |
| Role rules drift | The 16 role tests are skipped without test accounts, so a loosened policy could ship unnoticed. | Role tests not run in CI |
| Nightly dependency | `nitro` is installed as a nightly build, so a build can change with no code change. | Not pinned |
| No mid-game debug trail | A coach reports a bug at 7:40 p.m. and nobody knows where to look. | No structured logging or runbook |

## 6. Success criteria for this sprint
- [ ] Playwright covers sign-in, a wrong-password case, a signed-out redirect or refusal, and /scouting for a role that should see events, each with a clear pass or fail.
- [ ] GitHub Actions runs type checks, unit tests, and end-to-end tests on pull requests and blocks merge on failure.
- [ ] Vercel deploy uses documented environment variables (names only) and a post-deploy check that the home page and /login return HTTP 200 and render.
- [ ] Basic structured logging on the ingestion routes and sign-in failures, plus a short mid-game debug runbook.
- [ ] A stakeholder handoff ties tests, CI, deploy, and ops back to this brief.

## 7. Out of scope (for now)
- Redesigning the staff screens.
- Moving the older /scouting/events, /scouting/players, and /scouting/aggregates pages behind the server session check.
- Closing the open development policy on the `players` table, or removing the service-role key from the older directory code (both recorded in earlier handoffs).
- Provider identity (how the data provider proves who it is) and saving evaluations.
- Perfect coverage of every edge case. Critical paths come first.

## 8. Open questions
- Which single workflow is the highest-priority end-to-end path: sign-in plus /scouting, or sign-in plus /players?
- Which test accounts can end-to-end tests use in CI, and where are their credentials stored (GitHub secrets, never in the repo)?
- Should end-to-end tests run against a Vercel preview URL or a local build? Preview URLs would fail the `APP_ORIGIN` check unless added.
- Who can set secrets in GitHub and Vercel if the learner cannot?
- Is a separate Supabase project needed for CI so tests don't touch real data?