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
