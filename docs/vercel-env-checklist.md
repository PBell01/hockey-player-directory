# Vercel environment variable checklist

Hockey Staff Ops uses the existing Vercel Hobby project documented in [vercel-hobby-setup.md](vercel-hobby-setup.md). Do not create another project. Keep real values in the Vercel dashboard or ignored local environment files, never in this checklist or other committed files.

## Deployment and quality gate

- The existing project is connected to this GitHub repository; Production deploys from `main` and uses the existing stable URL recorded in `vercel-hobby-setup.md`.
- Root `vercel.json` uses `npm ci` and `npm run build`, matching the checked-in lockfile and `package.json` build script. It intentionally has no `outputDirectory`: TanStack Start server functions are built by the Nitro Vercel preset in `vite.config.ts`, not exported as a static `dist` site. Existing security headers remain configured there.
- Vercel hosts the app. GitHub Actions CI in `.github/workflows/ci.yml` remains the quality gate: require its `unit` and `e2e` checks through `main` branch protection before merging. A green Vercel build or deployment does not replace passing CI.
- Confirm the existing project settings in the Vercel dashboard. Dashboard values and deployment behavior are marked **Pending verification** below because they cannot be inspected or changed from this repository.
- Preview deployments must use a non-production Supabase project where available. Do not copy production service credentials into Preview by default.

## Variables read by the app

The names below were checked against `import.meta.env` and `process.env` references in app code. All example values are placeholders, not credentials.

| Name | Scope and purpose | Preview | Production | Placeholder / configuration | Dashboard status |
| --- | --- | --- | --- | --- | --- |
| `VITE_SUPABASE_URL` | Public Supabase project URL. Read by browser and server clients. | Set to the Preview Supabase project URL. | Set to the Production Supabase project URL. | `<PREVIEW_SUPABASE_URL>` / `<PRODUCTION_SUPABASE_URL>` | Pending verification |
| `VITE_SUPABASE_ANON_KEY` | Public/anon Supabase key used by browser and server clients; access remains subject to RLS. Never put a service-role key here. | Preview anon key. | Production anon key. | `<PREVIEW_SUPABASE_ANON_KEY>` / `<PRODUCTION_SUPABASE_ANON_KEY>` | Pending verification |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server-only secret.** Used by the legacy directory and ingestion paths through `app/lib/supabase.server.ts`; bypasses RLS and must never reach browser code. | Omit unless Preview needs those server paths; if needed, use only a Preview-scoped project key. | Required for the current server paths that construct the privileged client. | `<PREVIEW_SERVER_ONLY_SERVICE_ROLE_KEY>` / `<PRODUCTION_SERVER_ONLY_SERVICE_ROLE_KEY>` | Pending verification |
| `APP_ORIGIN` | Server-side CSRF allowlist. Comma-separated exact public origins (scheme, host, port; no paths). Empty means writes are denied. | If Preview writes are used, list the exact Preview origin(s); wildcard preview hosts are not supported by the current check. | Set to the existing Production origin. | `<PREVIEW_ORIGIN>` / `<PRODUCTION_ORIGIN>` | Pending verification |

`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are deliberately Vite-prefixed and exposed to browser code. Treat only the anon key as publishable; RLS is still the authorization boundary. `SUPABASE_SERVICE_ROLE_KEY` must have no `VITE_` prefix and must only be configured in Vercel's server environment settings.

`APP_ORIGIN` is not a credential. The current allowlist compares full origins exactly, so enumerate the origins needed for Preview rather than assuming a wildcard. Production requests that use CSRF-protected writes need the Production origin configured.

## Not Vercel runtime variables

| Name | Where it belongs | Why |
| --- | --- | --- |
| `TEST_ASSISTANT_SCOUT_EMAIL`, `TEST_ASSISTANT_SCOUT_PASSWORD`, `TEST_VIDEO_ANALYST_EMAIL`, `TEST_VIDEO_ANALYST_PASSWORD`, `TEST_MEDICAL_EMAIL`, `TEST_MEDICAL_PASSWORD` | GitHub Actions secrets for CI only | Dedicated test identities used by Vitest role tests and Playwright. Never configure test passwords in Vercel Production. |
| `PLAYWRIGHT_BASE_URL`, `CI` | Playwright/CI environment as needed | Test runner controls, not app runtime configuration. |

## Dashboard checklist

1. Open the existing `hockey-player-directory` Vercel Hobby project. Do not create a new project.
2. Confirm Production is connected to the repository's `main` branch and retains the stable Production URL recorded in `vercel-hobby-setup.md`.
3. Set the Production variables above using the Production Supabase project and exact Production origin. Store the service-role key as a sensitive server-only value.
4. If Preview deployments are used, set Preview values to an isolated/non-production Supabase project. Configure the exact Preview origin in `APP_ORIGIN` when Preview write paths need to work.
5. Keep the CI test accounts and passwords in GitHub Actions secrets, not in Vercel Production.
6. Configure GitHub branch protection to require `unit` and `e2e` before merge to `main`; prevent direct pushes that bypass those checks.
7. After deploying a commit that passed CI, smoke-check that `/` and `/login` return HTTP 200 and render correctly.

## Sign-off

- [ ] Existing Vercel Hobby project confirmed; no second project created.
- [ ] Production branch is `main` and Production URL remains the existing stable URL.
- [ ] Every runtime variable name above matches the code references.
- [ ] Production and Preview use the intended Supabase projects and origins.
- [ ] No real keys, passwords, or tokens appear in committed files.
- [ ] GitHub Actions `unit` and `e2e` checks are required for merges to `main`.
- [ ] Production smoke check completed after a green-CI deployment.
