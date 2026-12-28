# Academicall changes — installation and rollback

Frontend base: `7898541cb5b7a207660da0a744f94fa7eb6a64eb` (Academicall-live).
Backend base: `fbd840cbf23b2bd2acde8a7162531411c0080d52` (Academicall-api submodule).

This is a CHANGED-FILES-ONLY overlay, not a complete application. No deployment or production data changes were made. No public commits/pushes were made, as requested.

## Install

1. Use a clean staging checkout at the listed bases. Initialize the backend with `git submodule update --init Academicall-api`. Back up current source and deployment artifacts. If your source differs, review/merge the supplied files instead of blindly overwriting.
2. Extract this ZIP into the Academicall-live root. `src/` belongs to the frontend. `Academicall-api/src/` and `Academicall-api/tests/` belong to the separate API repository. `tests/` and `docs/improvements/` are verification and instructions. Do not replace either root with only this partial ZIP.
3. Use Node 22 or newer and existing deployment configuration. Frontend: `npm ci`, then `npm run build`. API: from `Academicall-api/`, run `npm ci`, `npx prisma generate`, then `npm run build`. No new dependencies were added. Do not copy the stale top-level TypeScript server into the API deployment.
4. No schema or data migration is introduced. Do not run database reset, db push, data imports or new seeds against production. Existing aspirations are untouched; when editing a legacy free-text course, select its supplied course again or clear it. Course selection remains optional.
5. Deploy the API and frontend through your normal reviewed staging/release process, API first. Both roots must be installed for consistent validation. This package does not deploy anything automatically. Confirm staging with the checks below before releasing.

## Automated verification

Frontend helper/existing Pages tests: `node --test tests/userNavigation.test.mjs tests/programmeRoute.test.mjs tests/documentReader.test.mjs functions/_shared/og.test.mjs`.

For real API tests, create a DISPOSABLE local PostgreSQL database called `academicall_test`. Example: `docker run -d --name academicall-improvements-db -e POSTGRES_PASSWORD=academicall-local-test -e POSTGRES_DB=academicall_test -p 127.0.0.1:55432:5432 postgres:16-alpine`.
From `Academicall-api/`, set `DATABASE_URL=postgresql://postgres:academicall-local-test@127.0.0.1:55432/academicall_test`, run `npx prisma migrate deploy`, `npx prisma generate`, `npm run build`, then `node --test tests/improvements.test.mjs`. Test guards refuse nonlocal/non-test database URLs. All accounts/data are synthetic.

Browser checks: install Playwright in your local test environment (`npm install --no-save --package-lock=false playwright`, then `npx playwright install chromium`). Start frontend `npm run dev -- --host 127.0.0.1`. Ensure its API URL uses the default localhost:4000, without a production VITE_API_URL override. From frontend root run `node docs/improvements/run-browser.mjs` for intercepted fixtures and failure states.

For the real local UI/API/PostgreSQL checks, in a separate terminal from API root run `node tests/improvements-ui-server.mjs` with the disposable DATABASE_URL above. Then from frontend root run `node docs/improvements/run-browser.mjs --integration`. This fixture server binds localhost:4000 and localhost:4200, creates only synthetic local accounts/PDF and cleans up on Ctrl-C. Stop it afterward. Do not deploy test scripts as production server entry points. Remove the disposable Docker container with `docker rm -f academicall-improvements-db` when finished. No live credentials are needed.

## Manual staging smoke checks

- Admin → Documents: filter pending/rejected/approved; reject then approve a test document and reload. Verify reviewer identity/time in backend records. An unprivileged account must receive 403; wrong-institution reviewers receive 404. Unknown/missing statuses return 400. Simulate a failed documents request and use Retry; confirm it is not presented as an empty successful result.
- Student → My Library, dark theme: inspect navigation, metadata, list/grid, search, sort, folder dialog and menus. Toggle back to light theme. Confirm selection badges remain readable on their light backgrounds.
- Aspirant → My choices: search and select an institution; type a nonexistent course and try Save (must be blocked). Clear/filter and choose a supplied course; save/reload. POST/PUT/PATCH requests with forged course IDs or an institution/course mismatch must fail with 400. A second institution must differ from the first.
- Programme → Open document: must stay in the same tab at `/reading-hub/doc/:id`; PDF text should render. Test missing/invalid/unsupported files for explanatory safe states. Test office-document hosting/CORS separately in your environment.

## Rollback

Restore only the changed source files to their previously backed-up versions in BOTH repositories; remove the newly added `src/lib/documentReader.js` and test/report files if desired. Rebuild/redeploy each previous release through the normal process. No database rollback is required because this change adds no migration and does not rewrite saved data. Admin review actions performed after installing still persist: use the review controls deliberately to undo a particular approve/reject decision; restoring code does not reverse data edits.

Course Rep follow-up: also install `src/pages/CourseRepPanel.jsx` and `Academicall-api/src/controllers/announcements.controller.ts` from this cumulative overlay. Read COURSE-REP-ADDENDUM.md. Reproduce rep/student smoke using the same local servers and `node docs/improvements/run-browser.mjs --rep`.

Programme route addition: see PROGRAMME-ROUTE-ADDENDUM.md. Canonical student destination is `/programme`; old Department URLs are redirect-only. Copy all listed frontend link/routing files and API moderation/document files from the manifest. No catalogue data removal or backend membership API rename is required.

Final UI additions: see UI-AND-CHAT-ADDENDUM.md. Include the new course-rep/programme-layout stylesheets and modified UserLayout/ProgrammeChat/StudentDepartment/CourseRepPanel source. Test with --rep and --layout. No new migrations or dependencies.

Sidebar theme follow-up: read SIDEBAR-THEME-ADDENDUM.md. Copy the cumulative sidebar components plus index/dark-theme stylesheets; no new logo assets, dependencies or migrations. Run browser checks with `--sidebar`.

Mobile navigation follow-up: read MOBILE-NAVIGATION-ADDENDUM.md. Install the new shared navigation data, MobileBottomNav, MoreNavigation and mobile stylesheet with the updated App/UserLayout/sidebar/reader/group files. No new dependencies or migrations. Reproduce role-specific bottom-bar/More checks with `--mobile-nav`; desktop sidebar checks use `--sidebar`, and chat viewport checks use `--layout`.
