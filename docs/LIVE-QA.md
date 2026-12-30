Latest follow-up: [30 December workflow audit](./WORKFLOW-AUDIT.md).

# Live QA and cleanup — 30 December 2026

## Build and accounts

Real desktop/mobile Playwright sessions signed in successfully with the supplied
student and admin accounts. Admin authenticator verification succeeded. Passwords
and session tokens were neither printed nor persisted. Screenshot email fields
were redacted. The student signed out; the admin session was held in memory for
the deployment follow-up. No production content, preferences or billing records were changed. The reviewed
staff-role migration renamed legacy roles and preserved user/staff metadata.

The site served `/assets/index-BMGQsRx9.js`. It contains the upgrade's catalog,
policy, card, staff and mobile-navigation code; repository `main` remained at
`06524c1` while the task branch was at `f68cbe0`. The live build did not advertise
an exact source SHA, so the check establishes the upgrade family rather than
claiming an exact commit from an environment-dependent bundle hash.

## Confirmed findings

| Finding | Evidence | Resolution |
| --- | --- | --- |
| Frontend/API mismatch | 404 `/utme/catalog`, `/access/policies`, `/admin/stats/overview`, `/admin/stats/growth`, `/admin/access/cards`, `/admin/utme/bank`, `/admin/utme/session-rules` | Implementations and migrations already exist in the pushed API branch; matching API now deployed; post-deploy catalog/policies return 200 |
| Markdown shown literally | Live board body displayed `**TODAY**` and `**TOMORROW**` | Safe React-text emphasis renderer; no HTML injection |
| Disabled practice still visible/fetched | Public feature config disabled `practice`; home called `/questions` and got 403 `feature_off` | Navigation, direct-route boundary, dashboard preview and question fetch now follow availability |
| Misleading payment prompt | UTME's 404 appeared beside “Activate a plan” | Only a real premium-required response offers payment; 404 gets an update/retry message |
| Stuck admin placeholders | Cards/policies/bank displayed “Not found” while leaving skeletons or editable forms | Explicit retryable load-error state, no perpetual skeleton or usable unavailable form |
| No-op admin settings | General branding/support/banner/plan-note fields had no active user consumers; old maintenance field did not control the real gate | Removed dead fields; settings now use real availability/maintenance endpoints and retain working document helpers/display size |
| Legacy programme guidance | Existing programme name displayed beside “Add your programme” | Curriculum-link guidance now distinguishes an unmatched legacy programme from missing profile data |
| Conflicting/no-op student settings | Old notification/reminder/learning settings were saved separately but not consumed | Removed them; real `/me/notification-prefs`, appearance, account and plan controls remain; stored legacy settings are not overwritten |

Student dashboard, courses, library, mobile drawer/navigation, notification
preferences and sign-out loaded without page exceptions or horizontal overflow.
The student was a Pro course representative with editorial/house duties, so the
News desk and House desk entries were authorised duties, not permission leaks.
Reference reads real scoped class events; working course/programme/library tools
were retained rather than removed merely because the sidebar was long.

Admin user/staff directories and notifications loaded. Admin sidebar active
mapping was correct (already fixed in the previous branch). Analytics, cards,
policies and UTME management failures were missing endpoints on the live service,
not missing implementations in the task branch.

## Feature/control mapping

| User feature | Related admin content space |
| --- | --- |
| `practice` | CBT Builder and Create CBT shortcut |
| `utme` | UTME bank and UTME policy rows |
| `readingHub` | Document publishing and reading policy |
| `materials` or `readingHub` | File center |
| `courses` / `programme` / `choices` | Course and academic catalog tools as applicable |
| `aspirantHouse` | House management |
| `programme` | Department feeds |
| `upgrade` | Payments/access cards |
| `news` / `secretariat` | Their authorised editorial/office spaces |

Both nav visibility and direct-route boundaries use this mapping. Disabled parent
features also hide granular monetization rows. Users/staff/audit/notifications
remain operational controls. Availability switches remain in Settings so disabled
features can deliberately be re-enabled; audience-limited rules are preserved.
Existing authenticated APIs and data for re-enableable features remain intact.

## Removed obsolete API/source surfaces

- Duplicate root `src/app.ts`, `src/server.ts`, controllers, routes, middleware,
  Express types, Prisma helper/schema/migrations and obsolete root compiler config.
  Only the canonical API migration history under `backend/prisma` is active.
- Incomplete older project copy nested under `scripts/`, including its duplicate
  API/schema, function copy, manifests, static files and installation instructions.
  The actual source packaging tool remains.
- Unused Firebase theme provider and platform-settings hook (zero importers).
- Retired Firestore Paystack webhook/manual verifier, R2 signer and class-event
  triggers. Express/PostgreSQL Paystack, storage and push remain; optional metadata
  hosting is preserved separately. No existing Firebase deployment was deleted.
- Retired Firestore import CLI/package command with obsolete role/model writes.
  SQL migration history and imported legacy staff metadata are preserved.
- Unused server dependencies from the frontend manifest, stale hosting cache, and
  7,447 generated dependency/build files from the API repository. Docker now copies
  source/assets explicitly after npm ci.

No production tables or content were dropped. Current device-token aliases and
other compatibility routes with active tests/clients were deliberately retained.

## Verification

- Frontend production build and Cloudflare Pages Functions compilation pass.
- Root tests: 15 pass. Pages metadata tests: 3 pass.
- Upgrade PostgreSQL/API tests: 8 pass.
- Existing API smoke/realtime: 11 pass, 1 Redis test skipped (no Redis configured).
- Thirteen targeted browser checks pass: safe emphasis, escaped HTML, disabled
  nav/fetches/routes, non-payment 404 handling, admin load errors, hidden inactive
  controls/policies, and a real availability switch driving navigation.
- Existing lint warnings and the frontend bundle-size warning remain.

Live-before captures are in Task attachments (`artifacts/live-qa/student-*.png`,
`admin-*-live.png`). Fixture verification captures are clearly marked local:
`fixed-banner-local.png`, `trimmed-admin-local.png`, `friendly-error-local.png`.

## Deployment status

Replacement deployment tokens succeeded. The initial invalid credentials made no
production changes; deployment proceeded only with the replacement tokens.

- API: `https://academicall-api-1.onrender.com/api/v1`, Render service
  `srv-db63bfflot8c738nhhhg`, deployment `dep-dcqgel8ae00c73ftj9hg`, API commit
  `08db01b` on `comma/8162840576`. Build uses npm ci, Prisma generation and
  TypeScript compilation; health check is `/api/v1/health`. The unused second
  API service was left untouched.
- Frontend: `https://academicall.site`, Cloudflare Pages project `academicall`.
  Task branch source was published to the existing production target (`main`)
  without merging Git main. The final source build is `6305647`, using the API
  URL above. Final release: `https://b176814e.academicall.pages.dev`; the custom domain
  serves `/assets/index-dhl4RNev.js`, verified in Chromium.
- Startup applied `20261230100000_staff_roles` and
  `20261230101000_product_access`. Read-only production inspection confirmed
  both completed and the access-card, policy and staff-profile tables exist.
  No reset, table drop or production seed was run.

## Post-deploy live checks

The real student login, desktop/mobile dashboard, drawer, sign-out, reading hub,
timetable and eight notification categories load. UTME subject selection and an
open practice session work without exposing bank inventory. The server rejects
quantity override with 400. Student requests for admin cards, bank and analytics
return 403. No page exceptions were captured. Disabled practice is hidden and the
board no longer shows literal markdown. No test attempt was submitted.

The real admin login passed authenticator verification again after deployment.
Dashboard analytics, users, staff, cards, policies, UTME bank, notifications and
settings all loaded with zero captured page exceptions or failed responses.
Sidebar active states were correct, and desktop/mobile had no horizontal overflow.
All eight pages were checked read-only; the authenticated browser was closed.

Actual Firebase delivery remains untested and gracefully disabled: the production
frontend has no Firebase web configuration and the API has no Firebase service
account configured. Existing timetable entries, an empty filtered materials list,
and an unmatched legacy curriculum are real account data, not injected fixtures.

Post-deploy evidence uses `artifacts/live-qa/post-*.png` and sanitized JSON reports.
