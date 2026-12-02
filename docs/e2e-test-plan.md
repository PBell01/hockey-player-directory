# E2E Test Plan — Hockey Staff Ops (Sprint 7)

## Purpose
Protect the mid-season staff workflows from `docs/shipping-readiness-brief.md` with end-to-end checks that run against a real running app before merge and deploy.

## Actors
| Actor | Role in app | Notes |
| --- | --- | --- |
| Scouting test user | Signed-in staff, role `assistant_scout` (`scout-test@example.com`) | Dedicated test account. Allowed to read scouting events and games. |
| Medical test user | Signed-in staff, role `medical` (`medical-test@example.com`) | Dedicated test account. Not allowed to read scouting events. |
| Signed-out visitor | No session | Sees the sign-in prompt and no scouting data. |

Not in scope as actors: the outside data provider (it posts to an API route, not through the screens) and real staff accounts.

## Test environment & setup
- **App under test:** the local dev server (`npm run dev`, URL recorded in the Playwright config, for example http://localhost:3000). A later step may point the same tests at a deployed preview.
- **Auth:** Supabase Auth test users. Credentials come from environment variables, never from this repo. Local names: `TEST_ASSISTANT_SCOUT_EMAIL`, `TEST_ASSISTANT_SCOUT_PASSWORD`, `TEST_MEDICAL_EMAIL`, `TEST_MEDICAL_PASSWORD`. In CI they will be GitHub secrets.
- **Data:** the test database needs at least one `games` row and one `scouting_events` row, so the allowed role sees a real list. Without them an empty result looks the same as a denied one.
- **Role setup:** each test user needs a `staff_profiles` row with the right role. A user with no row has no role and sees no data.
- **Reset expectations:** these journeys only read and sign in, so they change no data and need no cleanup. Sign-out should leave the browser with no session between specs.
- **Known limit:** the Supabase project used is the real course project. A separate CI project is an open question.

## Selector strategy (stable locators)
1. Prefer role plus accessible name, for example the button named "Sign in" and the heading named "Staff sign-in".
2. Prefer label text for inputs: "Email" and "Password".
3. Use the error text with `role="alert"` for failed sign-in messages.
4. Add `data-testid` only when role and label are ambiguous. For example, the nav's Sign out button may need one if its name clashes with the sign-out button on the login page.
5. Do not use CSS class chains or Tailwind utility strings as locators.

## In-scope journeys (Sprint 7)

### E2E-01 — Staff sign-in (happy path)
- **Actor:** Scouting test user
- **Goal:** Sign in and reach the app with a live session.
- **Steps:**
  1. Open `/login`.
  2. Fill "Email" and "Password" with the scouting test credentials.
  3. Click "Sign in".
  4. Observe the page after the redirect to `/`.
- **Pass signal:** The URL is no longer `/login`, and the nav shows the signed-in email and a "Sign out" button instead of "Login".
- **Fail signal:** Still on `/login`, an error alert is showing, or the nav still shows "Login".
- **Data/setup:** Valid scouting test credentials from environment variables.

### E2E-02 — Wrong password is refused
- **Actor:** Signed-out visitor using the scouting email with a wrong password
- **Goal:** A failed sign-in shows an error and creates no session.
- **Steps:**
  1. Open `/login`.
  2. Fill "Email" with the scouting email and "Password" with a wrong value.
  3. Click "Sign in".
- **Pass signal:** An alert with the error text is visible, the URL is still `/login`, and navigating to `/scouting` still shows the sign-in prompt.
- **Fail signal:** The page navigates away, or no error appears.

### E2E-03 — Signed-out visitor gets no scouting data
- **Actor:** Signed-out visitor
- **Goal:** A protected staff screen shows no data without a session.
- **Steps:**
  1. In a fresh browser context, open `/scouting`.
- **Pass signal:** The text "Please sign in to view scouting events." is visible, and no event rows are shown.
- **Fail signal:** Event rows or event details are visible while signed out.
- **Note:** There is no redirect to `/login` today. The journey checks the sign-in prompt, not a redirect.

### E2E-04 — Role sees what the matrix allows on /scouting
- **Actor:** Scouting test user, then medical test user
- **Goal:** The allowed role sees real events and the forbidden role does not.
- **Steps:**
  1. Sign in as the scouting test user and open `/scouting`.
  2. Sign out, then sign in as the medical test user and open `/scouting`.
- **Pass signal:** The scouting user sees the heading "Scouting events" and at least one event row. The medical user sees no event rows, and no event details appear in the page.
- **Fail signal:** The scouting user sees "No scouting events visible for your account" although seed data exists, or the medical user sees event rows.
- **Data/setup:** Seed rows as above, and both `staff_profiles` roles in place.
- **Known gap:** For the medical role the page's wording or error handling may differ from a plain empty message. Confirm what it actually shows before writing the assertion.

### E2E-05 — Scouting staff review a specific scouting event
- **Actor:** Scouting test user
- **Goal:** Find a particular observation during game review using the event filters.
- **Steps:**
  1. Sign in as the scouting test user and open `/scouting/events`.
  2. Choose a visible event's player and game, then filter by that event type.
- **Pass signal:** The matching event remains visible with its event type, player, and game after the filters are applied.
- **Fail signal:** The matching event disappears, an error is shown, or no events match the filters.
- **Data/setup:** Load `supabase/dev-scouting-seed.sql`, which provides one Alex Mercer goal against Buffalo on Jan 15, and ensure the scouting test user can read the rows.
- **Reset expectations:** This is a read-only filter workflow and changes no data.

## Out of scope (later)
- Posting to `/api/events` and `/api/evaluations` (covered by the existing Vitest tests and a later API check).
- Duplicate-delivery and idempotency behavior.
- The older `/scouting/players` and `/scouting/aggregates` pages, and the `/players` pages.
- Password reset and invite flows.
- Visual regression and the full mobile device matrix.
- Production data and real staff accounts.

## Traceability to shipping brief
| Brief risk / workflow | Journey ID | Why it gates merge |
| --- | --- | --- |
| Staff sign-in and sign-out (workflow 1); broken auth at rink-side | E2E-01, E2E-02 | A coach locked out before warmups is the worst mid-season failure. |
| Protected access by role (workflow 2) | E2E-03, E2E-04 | A wrong role reading sealed data, or an allowed role seeing nothing, is a privacy or usability failure. |
| Core workflow: scouting events list and review (workflow 3) | E2E-04, E2E-05 | Staff must see allowed events and be able to narrow the list to a specific observation. |
| Blank page after a deploy | E2E-01, E2E-03 | Each opens a page and asserts visible content, so a blank page fails them. |

Event ingestion (workflow 4) is not covered here, because it is an API route and not a screen.

## Pass/fail summary for CI (future steps)
- The suite fails the build if any in-scope journey fails.
- Flaky selectors are treated as test bugs to fix, not "ignore and merge".
- Tests skip with a clear message if the credential variables are missing, and that skip must be treated as a CI failure so a missing secret can't pass silently.

## Open questions
- [ ] Should E2E run against a separate Supabase project so tests don't touch the real course data?
- [ ] Should the tests run against a Vercel preview? Preview URLs would need to be in `APP_ORIGIN`, and the CSP and inline scripts behave differently there.
- [ ] What exactly does `/scouting` show for the medical role, a thrown 403 or an empty list?
- [ ] Should `/scouting` redirect signed-out visitors to `/login`? If so, E2E-03 changes.
- [ ] Does the nav's Sign out need a `data-testid`?