# Delivered changes and actual verification

Date: 2026-12-28. Frontend base `7898541cb5b7a207660da0a744f94fa7eb6a64eb`; API base `fbd840cbf23b2bd2acde8a7162531411c0080d52`.

## Implemented

1. Existing Admin → Documents desk: review-status filter, visible status, approve rejected/reject approved documents, disabled actions while saving, capability-aware upload/review/delete controls, load-error retry, refresh after deletion. Removed unsupported dead Firebase read branch with undefined imports. API rejects malformed/missing review status with 400 instead of silently approving, retaining capability and institution authorization.
2. Student library dark theme: corrected hard-coded dark secondary labels, metadata, navigation, controls, dialogs, list selection, sharing labels and badges; retained dark text on light thumbnail badges.
3. Aspirant institution selection remains supplied-list-only. Course input now filters supplied programmes and commits an ID/name only after an option is selected. Unselected typed text blocks submission. Shared aspirant/admin forms use the same selection UI. API validates active institution, active programme and faculty/department ownership before replacing saved choices; canonical names are stored. Stale institution search/tree results are hidden while a different query/institution loads. Optional blank course remains allowed.
4. Programme Open document uses the existing same-tab `/reading-hub/doc/:id` route. A shared document helper rejects malformed/unsafe URLs and unsupported/missing files. Reader handles these states explicitly, resolves PDFs from filename or URL, and avoids making a fake document request/activity record for explicit external documents. A failed protected-document lookup does not fall back to a query-string URL.

## Checks completed

- `npm ci`: frontend completed; API dependencies installed with `npm ci --ignore-scripts`, then Prisma client explicitly generated.
- Frontend `npm run build`: passed, including a final build after UI polish. Existing large-bundle warning remains.
- Actual API `npm run build`: passed after installing the API's own dependencies and generating its own Prisma client. Initial build with the checked-in stale dependencies failed; corrected environment, not source workaround.
- Frontend `npm run lint`: passed with repository warnings; no fatal lint errors. This ran before final small UI polish; changed JSX subsequently passed production build.
- `node --test tests/documentReader.test.mjs functions/_shared/og.test.mjs`: 8 tests passed.
- `node --test Academicall-api/tests/improvements.test.mjs`: 7 focused tests passed against a real disposable local PostgreSQL 16 database, all existing migrations applied. These exercise real HTTP routes and database reads/writes, not mocked authorization. Includes 401/403/404 checks, invalid/mismatched courses, preservation after invalid saves, optional courses, duplicate choices, shared admin validation, malformed review states and authorized reject/approve attribution.
- Browser fixture suite: passed with zero uncaught page exceptions. Actual app UI, intercepted API responses and generated PDF. Screenshots 01–13 have a yellow LOCAL FIXTURE label. Covers library grid/list/dialog, invalid/selected courses and blocked submit, same-tab PDF rendering, unsupported/missing files, admin reject/approve/filter and simulated load-error retry.
- Browser local integration suite: passed with zero uncaught page exceptions. Actual local API, real password sign-in endpoint, real disposable PostgreSQL, synthetic accounts and a locally served PDF. Screenshots 14–18 have a green LOCAL INTEGRATION label. Verified library records, same-tab rendered PDF, aspirant choice persisted in PostgreSQL, and admin rejected/reapproved a document through real authorized endpoints.

## Scope and limitations

No production deployment, production data mutation, public push or live credential storage. Local evidence is not evidence of a production release. The parent reported the supplied live student sign-in failed and admin sign-in reached 2FA; production authenticated smoke tests remain unverified. Do not claim live integration works from these results.

Production storage CORS/access, office-document Google viewer availability, native/offline/mobile behavior and the entire existing regression suite were not verified. Supported preview types are constrained to recognizable document/image extensions; files without a usable filename/URL extension require uploader metadata correction. Office previews still depend on the existing embedded external viewer. Legacy free-text aspirations are not migrated; invalid legacy course names must be cleared or reselected when edited.

The additional Admin Settings failed-read/default-overwrite finding was deferred from this ZIP when the owner asked for immediate delivery. No settings-control or maintenance-access-enforcement improvement is claimed. The existing settings maintenance toggle is not changed. No speculative new admin modules were added.

Evidence limitation: screenshot 15 shows reader chrome and page count but its PDF canvas appears blank. The browser assertion did find the expected PDF text layer before capture; this is not sufficient visual proof of painted page content. Treat visible PDF canvas painting as unverified by that screenshot.

All screenshots are actual browser captures. Test scripts and report are included; dependencies, generated build outputs, credentials and environment files are excluded. See INSTALL-AND-ROLLBACK.md for both repository roots, reproduction, migration and rollback instructions.


## Course Rep follow-up completed

See COURSE-REP-ADDENDUM.md. Fixed the rep writing modal's missing API/programme props, panel programme scope, announcement institution/stream publication, explicit institution/course validation and current-assignment checks on rep edits. Programme uploads publish approved immediately without admin review; edits stay approved. Ordinary students cannot publish programme materials or forge their role.

Final follow-up results: frontend production build passed; actual API TypeScript build passed after correcting a realtime-event call signature. Expanded real API/PostgreSQL suite: **12 passed, 0 failed** (includes all previous 7 plus 5 Course Rep cases). Earlier frontend/helper suite: **8 passed, 0 failed**. Rep browser smoke: **PASS**, zero uncaught page exceptions; rep wrote via UI, uploaded via UI, create response was approved, content edit stayed approved, student immediately saw the post and edited material. Screenshots **19–21** are actual captures. Presign response and object-storage transport are explicitly LOCAL FIXTURES; app create/edit/read/auth endpoints and PostgreSQL were real. Production R2 signing/upload and production integration remain unverified. No deployment/push/production mutation.


## Programme-only route follow-up completed

Canonical student destination is now `/programme`; legacy `/department` and `/dashboard/department` routes only replace-redirect, preserving path suffix/query/fragment. Student navigation, dashboard/library links, notification defaults/stored legacy notification targets and generated moderation links now resolve to Programme. Rep publication labels now consistently say Programme. Rep uploads include the assigned programme ID and server-side ID/institution/assignment validation. Catalogue hierarchy, department backend APIs and database records are preserved; no migration is added.

Final results after this addition: **frontend build PASS; actual API TypeScript build PASS; 11/11 frontend/helper/route tests PASS; 12/12 real API/PostgreSQL tests PASS**. Course Rep/student browser smoke rerun PASS with zero uncaught page errors, including an asserted programme ID in the real upload-metadata request, immediate student visibility and both legacy URL redirects with query/hash intact. Screenshots 19–21 were refreshed with Programme wording; screenshot 22 shows active Programme navigation after legacy redirect. Storage signing/transport remains explicitly a local fixture; production remains unverified. Earlier screenshots 01–18 record the earlier completed checks and can show historical wording.


## Final Course Rep UI + full Programme chat follow-ups

Completed both UI additions; see UI-AND-CHAT-ADDENDUM.md and COURSE-REP-UI-DESIGN.md. Reference: vendored Linear product layout, adapted to existing Academicall theme. A generated UI probe was used for calibration and a real-render revision corrected the app's editorial heading defaults; probe and actual captures are delivered separately because a cross-runtime raster comparison could not be composed. Generated imagery is not test evidence.

Final production frontend build passed; the actual API build previously passed and API source is unchanged by these UI follow-ups. Re-ran **11 frontend/helper/route tests (11 passed)** and **12 real API/PostgreSQL tests (12 passed)**. Rep browser smoke passed all grouped sections, upload focus, real schedule creation, write/upload/approved edit, immediate student visibility, programme ID and redirects. Programme layout browser smoke passed desktop/mobile dimension, bottom-composer, internal long-thread scrolling, no page/horizontal overflow, composer opening and navigation checks. Passing runs had zero uncaught page exceptions. Screenshots 23–27 are current UI captures. An initial instrumentation-only iframe localStorage error was fixed by limiting test initialization to the top frame; a repeated-suite rate-limit hit was resolved by restarting the disposable fixture server, then the clean layout run passed.

No production deploy/push/data mutation. Storage presign/transport stays a labelled local fixture; production R2/live integration, native keyboard/safe-area behavior remain unverified. All earlier source fixes are retained.


## Sidebar theme follow-up completed

Automatic theme-aware sidebar delivered for student/Course Rep, admin, agent and mobile drawer, using the existing app theme and persistence. Light surface/text/logo/active/hover/footer/border states added; existing dark palette retained with more readable small section labels. No new picker or backend behavior. See SIDEBAR-THEME-ADDENDUM.md.

Fresh verification: frontend production build PASS; 11/11 frontend/helper/route tests PASS; 12/12 real API/PostgreSQL regressions PASS. Sidebar browser smoke PASS for all three account layouts, desktop/mobile toggles and navigation, correct logos, preference/reload persistence, no horizontal drawer overflow and measured text contrast. Zero uncaught UI exceptions in the passing run. Current sidebar screenshots: 28–33. App/API/DB were local and real, accounts synthetic; production remains unverified. No deployment/public push. Earlier Course Rep, Programme chat and other cumulative changes are retained.


## Mobile bottom navigation follow-up

Completed mobile student/Course Rep and aspirant bottom bars and protected `/more` cards page; see MOBILE-NAVIGATION-ADDENDUM.md. The mobile sidebar/drawer/hamburger is removed from this app shell, desktop navigation/theme remains, and More uses the same permission-filtered destination data as the sidebar. Programme composer, reader, groups and Library controls have bottom-bar clearance. Settings/theme/logout remain reachable. No new preference, feature, backend authorization change, dependency or migration.

Final verification for this addition: production frontend build PASS; **14/14 frontend/helper/navigation/route tests PASS** and **12/12 real API/PostgreSQL regressions PASS**. Mobile navigation browser smoke PASS with student, aspirant and Course Rep accounts at 320/390/430px, no mobile sidebar/hamburger or horizontal overflow, fixed bar bounds, active routes, all permitted More cards, hidden unauthorized cards, theme persistence, logout cancellation, direct routes/back navigation, reader/composer/account-control clearance and desktop light/dark sidebar parity. Passing runs had zero uncaught page exceptions. Long-conversation Programme layout smoke rerun PASS with bottom-bar-aware composer bounds, internal scrolling and navigation. Current screenshots 34–43 and refreshed 26–27 record the new behavior. The earlier mobile drawer screenshots record the superseded sidebar checkpoint. API build status remains the earlier PASS; API source was unchanged by this addition.

A first dense browser pass exhausted the local general API rate limit. The final suite simulates documentation-range local client IPs, while keeping authentication, API responses and database integration real. No production rate-limit change was made. Real device keyboard/notch behavior and production integration remain unverified. All earlier cumulative fixes remain included; earlier storage upload checks still carry their local-object-storage-fixture caveat.
