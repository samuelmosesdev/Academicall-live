Latest follow-up: [30 December workflow audit](docs/WORKFLOW-AUDIT.md).

# Academicall product upgrade

Task branch: `comma/8162840576`. This is source delivery for review; no production
migration, merge, payment or Firebase delivery was performed.

## Runtime and upstream API

**Use `backend/` for the upgraded API.** It contains the full Express/Prisma API,
private question assets, all existing migrations, new migrations, and tests.
The root Dockerfile builds this directory on Node 22. The frontend remains Vite,
React 19 and Tailwind v4 at the repository root.

`Academicall-api` is now synchronized to the fetchable API branch
`comma/8162840576` at `08db01b`. The initial anonymous push failed, but the live-QA
follow-up restored authenticated GitHub access. `backend/` is the self-contained
copy used by the root Dockerfile and source ZIP; the API repository uses the same
Express source and PostgreSQL migration history. Deploy one API service, not two.

The obsolete root API/schema, nested `scripts/` project snapshot, and duplicate
providers were removed. Optional Firebase Hosting metadata is isolated in
`firebase-functions/`; `functions/` contains only Cloudflare Pages code. See
`backend/UPSTREAM.md` and `docs/LIVE-QA.md`.

## What changed

- Landing: retained the original Ink & Lemon composition, Fraunces/Geist/Geist Mono
  fonts, violet `#454ADE`, aqua `#44FFD1`, midnight `#0F0326`, lemon `#F8F32B`.
  Added restrained entrance, image handoff, CTA hover and magnetic motion. An
  earlier alternate composition was reverted following design feedback.
- Student: retained existing dashboard content and themes; introduced layered
  application surfaces, consistent statistic skeletons, content-sized board
  slides, contained image-only artwork, and gradient image failure fallbacks.
  Mobile greeting wraps compactly instead of hiding the student's name.
- Mobile: floating segmented navigation, animated active indicator, hold/context
  menu shortcuts, slide-over navigation, and horizontal swipes between top-level
  tabs. Interactive controls, horizontal scrolling regions and board carousels
  do not trigger tab swipes. Existing More routes remain available.
- Admin: restored the gradient sidebar, grouped navigation, dark surfaces, active
  route boundary matching, and automatic scrolling to the current sidebar entry.
  Real user/document/subscription aggregates replace missing or page-limited
  counts. Growth chart switches between total members and new members rather
  than relabeling the same metric as paid users. Existing user management,
  governance, content and payment tools remain available.
- Staff: removed the old alpha/beta operational roles and Agent profile model.
  New roles are administrator, manager, support and content editor. Staff
  directory uses full emails and API-created accounts; temporary passwords must
  be changed on first sign-in. Granular permissions and add-on duties remain in
  Staff access. Responsibilities can be assigned, tracked and completed.
- UTME: separate test → subject → session-style pages using `?step=1/2/3`, animated
  transitions, existing exam room, resume support. Raw bank JSON files moved from
  `public/utme` into private `backend/assets/utme-bank`. Candidate catalog returns
  only subject slug/name. Only staff with `utme.manage` may inspect the bank or
  change server-owned session quantities at `/admin/utme-bank`.
- Feature access: DB-persisted free/premium/unavailable policies for UTME subject
  choice, UTME session start, reading materials, course practice and timetable.
  Settings are editable at `/admin/feature-access`, enforced on API requests, and
  reflected in route gates and guided test errors. Existing broad feature/billing
  switches still apply as an additional layer.
- Cards: `/admin/access-cards` issues one or up to 100 purchaser-bound codes,
  plans/duration/expiry, one-time plaintext display, status history and unused-card
  revocation. `/redeem` activates cards; the existing upgrade page links to it.
  Paystack remains intact.
- Push: environment-configured FCM worker, explicit browser connect action,
  async Firebase support detection, API device registration/removal, saved
  category preferences, foreground/background notifications and safe same-origin
  notification clicks. Classes and announcements default on. Optional categories
  default off, with account notices retained. Missing Firebase shows a disabled
  delivery state without breaking in-app updates.

## Install and run

Use Node 22 or newer. From repository root:

```sh
npm install
npm run build
npm test
npm run test:pages-functions
cd backend
npm ci
cp .env.example .env
# Fill DATABASE_URL and required environment values in your local environment.
npx prisma generate
npx prisma migrate deploy
npm run build
npm run dev
```

In a second terminal at root, set `VITE_API_URL=http://localhost:4000/api/v1` and
run `npm run dev`. Production frontend build requires its real API URL in
`VITE_API_URL`. Deploy only `dist/` to Pages; private backend assets must never be
published as static files. The root Dockerfile builds the API from `backend/`.
If using a service with a root-directory setting instead, select `backend/` and
use `npm ci && npx prisma generate && npm run build`; start with `npm start`.

The production API already requires `DATABASE_URL`, `JWT_SECRET`,
`VAULT_ENCRYPTION_KEY` and `PAYSTACK_SECRET_KEY`; keep existing values. Preserve
`TWO_FACTOR_KEY`, storage, mail and Google settings. Set `CORS_ORIGIN` and
`PUBLIC_APP_URL` for the frontend. `UTME_BANK_DIR` is optional and defaults to
`assets/utme-bank` relative to the backend working directory. The included assets
must accompany the API release. Never expose server-only variables through Vite.

## Migration and seed

Back up the production database first. Apply **backend** migrations using the
same database/migration history as the existing Academicall API:

```sh
cd backend
npx prisma migrate deploy
npx prisma generate
```

`20261230100000_staff_roles` preserves legacy beta permissions before renaming
`agent → support` and `alphaAgent → manager`, renames the profile table and domain
column, and adds the editor role. IDs, metadata, assignments and custom permission
lists survive. `20261230101000_product_access` adds policies/cards and seeds free
policy defaults. No production demo accounts are required or seeded.

Optional existing catalog seeds (unchanged):

```sh
npm run db:seed:institutions
npm run db:seed:curricula
```

An explicit development fixture script is included for screenshots/testing:
`node scripts/seed-upgrade-demo.cjs`. It refuses production and any database other
than local `127.0.0.1:55432/academicall_upgrade`. Its six `@example.test` accounts
are disposable and must never be provisioned in production.

The frontend and API role changes must ship together. Use a maintenance window:
back up → migrate/deploy API → deploy frontend → invalidate old sessions if
needed → smoke-test. Rollback requires the database backup and previous matching
API/frontend; do not simply roll the API enum schema backwards.

Remove/retire older public bank deployments and previews and purge CDN caches of
`/utme/*.json`; older releases exposed inventory, and the new release cannot
revoke files already downloaded from those releases.

## Role and permission matrix

| Role | Rank | Defaults | Assignment authority |
| --- | --- | --- | --- |
| Administrator | 4 | All capabilities, staff/settings management | All roles and duties |
| Manager | 3 | Broad people/content/operations capabilities with sensitive exceptions | Below-rank accounts, only granted capabilities |
| Support | 2 | View users, support tickets, review requests | No staff-role or platform-setting changes |
| Content editor | 2 | Materials, courses, CBT, UTME, announcements, board | Content only by default |
| Student / course rep / aspirant | 1 | Existing account-specific features | No staff privileges |

Administrator is the highest authority (no second super-admin tier was added).
Administrators may customise individual capabilities in Staff access. Staff can
never grant themselves privileges; rank and capability checks stay server-side.
Only administrators manage granular feature policies and create responsibilities
through the new simple team page. Existing organisation tools retain supervisor
workflows. Only the assignee or an administrator can update a responsibility.
The historic `newsAgent` identifier is retained as a separate editorial account
compatibility role/duty; it is not the retired alpha/beta staff model.

## Feature policies and cards

Policies: `utme.subjects`, `utme.questions`, `library.read`, `practice.start`,
`timetable.view`. Missing rows default to free, DB failures return errors rather
than granting paid access. Premium eligibility uses the existing billing service,
including active subscriptions and legacy manually granted plans. A global
feature disable or broad premium setting may still restrict the entire feature.

Cards use 12 uppercase alphanumeric characters without ambiguous glyphs. Issue
codes to the purchaser's exact account email (case-normalised); email binding is
one of the supported alternatives to user-ID binding. Save/copy each full code
immediately after issuance and deliver it privately. Only a digest and last four
characters persist. Listing never returns full codes. No email delivery service
is implied by issuing a card.

Redemption locks the card row and purchaser row in a transaction, validates
ownership/verified email/status/expiry, conditionally marks it redeemed, creates one subscription
reference and updates the account plan. Same-account retries return success
without a second subscription. Different cards for one purchaser extend existing
access rather than racing. Redemption attempts are rate-limited. Revocation is
limited to unused cards; it does not refund or cancel an already active plan.

## Firebase setup

1. Enable Cloud Messaging in the Firebase project. Register a Web App and create
   a Web Push certificate (public VAPID key).
2. Set frontend build variables: `VITE_FIREBASE_API_KEY`,
   `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`,
   `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`,
   `VITE_FIREBASE_APP_ID`, `VITE_FIREBASE_VAPID_KEY`.
3. Set `FIREBASE_SERVICE_ACCOUNT` on the API host using its secret manager, as
   raw JSON or base64 JSON. The account must have Firebase Messaging send access.
   Never commit this value, place it in `VITE_*`, or send it in a chat message.
4. Deploy frontend over HTTPS, ensure `/firebase-messaging-sw.js` is accessible
   at the origin root and CSP allows Firebase SDK resources. Rebuild after
   changing public web config. The worker receives that public config through
   its registration URL; no project credentials are hardcoded in its source.
5. In Settings → browser notifications, choose categories and connect the browser.
   Permission is requested only after this action. A previously denied site
   permission must be changed in the browser's own site settings.
6. Send a class/announcement through the existing notification APIs; the existing
   dispatcher delivers new notification rows using the saved device token and
   preferences. Verify foreground and background delivery on a real HTTPS host.

Widget-ready FCM data is string-valued: `schemaVersion: "1"`, `notificationId`,
`title`, `body`, `type`, `link`, `classId`, `classTime` (ISO time or empty),
`classState` (`scheduled`, `cancelled`, `no_class`, `no_update`), `updatedAt`.
Class producers should provide explicit state/time values in notification `data`.
Missing class data uses `no_update` for non-class messages; no class time is
invented. No native Android home-screen widget was built.

## Motion map

| Detail | Location |
| --- | --- |
| Toggle squash | PushSettings `.upgrade-toggle:active` |
| Hold to confirm | Access cards `HoldConfirm`, one-second pointer/keyboard hold |
| Magnetic CTA | Existing primary landing CTA via `Magnetic` |
| Pill glide | MobileBottomNav active indicator transform |
| Skeleton handoff | Board/statistic placeholders and new page content |
| Search expand | Student topbar search focus width transition |
| Collapsing title | Student topbar greeting/date after 80px scroll |
| Layout-shaped skeletons | Subject choices, board, statistics, access pages |
| Mobile interactions | UserLayout and MobileBottomNav |

All new motion respects `prefers-reduced-motion`; animations are CSS-based and do
not introduce a motion library. Hold duration is retained as action confirmation.

## Verification and limits

- `npm install`, frontend production build, backend `npm ci`, Prisma generation
  and TypeScript build passed.
- Root tests: 15 passed. Pages function metadata tests: 3 passed.
- Upgrade PostgreSQL/API suite: 8 passed (private catalog, quantity rejection,
  paid/disabled enforcement, purchaser binding, concurrent/idempotent redemption,
  expiry/revocation, roles, analytics and notification preferences).
- Existing API smoke/realtime suite: 11 passed, 1 Redis integration test skipped
  because Redis was not configured. Paystack signature/checkout/idempotency and
  existing authentication/storage checks passed with test fixtures.
- Fresh baseline migration plus legacy-record upgrade passed: role names,
  permissions, profile metadata and domain data survived.
- Real browser checks: landing at desktop/mobile, student mobile drawer/hold
  shortcuts, board clipping, card generation/redemption/hold revocation, policy
  persistence, staff responsibilities, admin active navigation, notification
  toggles and a running UTME session. Screenshots are Task attachments.
- Existing frontend bundle-size warning remains; this upgrade does not claim a
  full route/bundle optimisation. Full historic integration/catalog suites,
  Android compilation, production email/R2/Paystack transactions and actual FCM
  delivery were not run. Practice scoring remains the existing client-scored
  practice system and is not a certified high-stakes examination service.

The upgraded API and frontend were deployed on 30 December 2026. Production
frontend: `https://academicall.site`; API:
`https://academicall-api-1.onrender.com/api/v1`. The API service now builds
`Academicall-api` branch `comma/8162840576` at `08db01b`. Both staff/access migrations
completed on production without reset, content deletion or seeding. Frontend
source `6305647` was published to the Pages production target; Git main was not
merged. See [live QA and deployment evidence](docs/LIVE-QA.md).

Real student desktop/mobile checks passed, including private UTME catalog,
quantity-override rejection, admin permission denial, reading and timetable.
Actual FCM delivery still needs Firebase web/VAPID configuration and the API
service account; the disabled state works until these are supplied. Production
Paystack transactions, email/R2 writes and Android compilation were not exercised.
The matching API is also preserved under `backend/` in the main repository.

## Delivery artifacts

`scripts/package-upgrade.py` creates the source-only ZIP from tracked files. It
includes the complete `backend/`, private question assets, frontend, native source,
all migrations, docs and environment examples. It excludes dependencies, secrets,
build outputs, Android generated caches/APKs, and the unchanged upstream submodule.

Screenshots in the Task use `evidence/` names: `landing-{desktop,mobile}-final.png`,
`student-{desktop,mobile}-final.png`, `admin-dashboard-final.png`,
`access-cards-final.png`, `feature-access-final.png`, `notification-settings.png`,
`utme-step-{1,2}.png`, `utme-exam.png`, `staff-responsibilities.png`, and
`admin-utme-bank-final.png`. The evidence archive contains these final captures.
