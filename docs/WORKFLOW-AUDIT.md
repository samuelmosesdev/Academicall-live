# Product workflow audit — 30 December 2026

Branch: `comma/8162840576` in both repositories. This is an audit of the current API-authenticated web product, its route/controller/model references and live data/configuration. Historical data is preserved; this is not a claim that unused source alone proves an external API has no users.

## Findings and changes

| Finding | Evidence and action |
| --- | --- |
| Obsolete material approval | Course reps already publish immediately. Removed approve/reject controls and status filters from Documents and Document Center, both approval endpoints, controller implementations, API helpers, capability catalogue/defaults/positions and approval-only tests. Staff cannot change publication status through PATCH. |
| Broken rep deletion request | The UI called `/documents/:id/delete-request`, which never existed. Replaced it with confirmed direct soft deletion. Server checks ownership, institution and current rep programme/level. Recovery still works. |
| Material approvals recreated through Requests | Removed the frontend approval/delete side effects. New generic material/document-delete requests are rejected; historical requests stay readable and cannot be reviewed again. |
| Ineffective staff preferences | `autoPublish` was irrelevant because staff uploads publish directly; `canImportAI` had no consumer. Removed UI and API writes. Historical columns are `@ignore` in Prisma, outside the generated runtime model. |
| Historical approval metadata | Removed runtime writes and generated-client fields for `approvedById`/`approvedAt`; retained columns. New documents publish directly. The only SQL migration changes the default status to `approved`; existing withheld records are not published. |
| Missing Practice/CBT | Live availability explicitly disabled `practice`; the independent `practice.start` access policy was free. The availability gate was correct. Restore only the Practice switch, preserving other configuration. Live bank has 60 questions. |
| Exam session leftovers | Removed the false Auto-saving badge, reset scroll/hints when opening a question, and disabled the shell’s tab-swipe gesture inside the exam so a swipe cannot discard a session. |
| Misleading empty Practice | Fetch errors were swallowed as empty question banks. Added visible errors and retry; removed its obsolete Firestore data path. Question imports now notify mounted API consumers. |
| Lost course request drafts | Current rep/import forms send `payload`/`details`, which the API discarded. Preserve that contract in the existing JSON metadata/body fields, including a compatibility view for the deployed frontend. Server supplies requester identity and pending/review attribution. |
| Stale screens | Removed unreferenced StudentDocumentsComingSoon, StudentSubscription and AdminChangeRequests. Removed the duplicate AdminActivity implementation/nav entry; old `/admin/activity` links redirect to the existing activity log. |
| Retired backend controls | No current frontend calls or UI for CGPA/results. Removed four editor routes and implementations, plus dead results/download feature catalogue entries. CGPA table stays available through archive-only data export. |
| Unused backend models | SupportCannedReply, PaymentOrphan and StaffProfile have no service consumers. Marked archive-only with `@@ignore`, removing generated runtime delegates while preserving tables. The live StaffProfile page edits the User account, not the old StaffProfile model. |
| Unreachable old components and hooks | Followed the module graph from `src/main.jsx`; removed 18 unreferenced UI/helper modules and the abandoned subscription-pricing hook. Kept source tests and native bootstrap preparation. |
| Conflicting timetable paywall | Removed the hardcoded inner Pro gate and navigation lock marker. The route policy and API now govern access; verified both free access and premium denial locally. |
| Misleading subscription copy | Removed “timetable locked” and timetable-as-premium claims, which contradicted the live free timetable policy. Corrected practice quantity copy. |
| Retired Firestore activity writes | Removed fallback writes from the API-only activity helpers, including a document counter write to an unrelated old database. |

## Live read-only preflight

- Documents: 16 course-rep, 7 personal, 1 staff; all `approved`. No pending review migration needed.
- Requests: 4 approved profile changes and 1 approved material request. Completed material history is retained.
- Practice: 60 questions, 0 generated quizzes. `practice` was explicitly off; `practice.start` was free.
- General tests: 1 stored test and 6 attempts. These are not the course Practice/CBT implementation.
- Academic results: 0 rows.
- Roles: admin, manager, support, courseRep, user, aspirant present. No legacy agent role migration needed.
- Inspected 432 main-router method/path definitions; no exact duplicate registrations. Checked controller exports and model delegates for missing consumers.

## Deliberately retained

- **General-test engine and models:** no current web screen, but a stored exam and six attempts are evidence of use. Keep the API/data export rather than infer retirement from the frontend alone. Removing this needs a product decision about that existing exam/history.
- **Documents upload/management and Document Center:** different current purposes. Documents publishes official staff materials and groups them by course; Center restores deleted materials, group files and vaults. Only their duplicate approval workflow was removed.
- **Document status visibility:** protects historical withheld material and prevents accidental publication. Deleted and personal/private material access rules remain.
- **Course requests and profile review:** still used by current forms. Course requests are distinct from the retired material approvals; their lost-payload bug was repaired.
- **`/practice/history` and `/utme/attempts`:** different current UTME history/session consumers. They are not duplicate course-Practice endpoints.
- **Legacy News Agent role compatibility:** current UI assigns News as an additive duty; the API maps legacy role submissions to that duty. Keep this working compatibility, rather than confuse it with retired beta/alpha staff roles.
- **Payments/claims, access cards, staff duties, houses, moderation, data export, notification and storage APIs:** connected to current product flows. No speculative removal from empty datasets.
- **Historical database tables/columns and migration history:** no DROP, truncation, mass deletion or reset. `@ignore`/`@@ignore` retain schema knowledge while excluding retired runtime structures; archived results remain in data export.

## Verification and deployment

Results and release identifiers are recorded below after checks complete. Live config changes are limited to restoring Practice, with an audit event. Browser mutation checks use a disposable local database; production content is not deleted or edited.

Local validation before deployment: frontend and deployment-source TypeScript builds pass; root 15 and Pages 3 checks pass; API workflow regressions 15 pass; smoke/realtime 11 pass, Redis skipped (not configured). Browser checks covered both document management surfaces, course-rep confirmed deletion, Activity redirect, Practice session start, forced question-load failure/retry and timetable free/premium policy transitions. Existing bundle-size warnings remain.

## Production result

- API code `0cdbe18`, Render release `dep-dcqh3orncjis739c7550` is live at `https://academicall-api-1.onrender.com/api/v1`.
- Frontend code `f44d853` (main cleanup `c8b37f3`, filter recovery `3f72860`), Pages release `d081ced3` is live at `https://academicall.site`. Chromium confirms `/assets/index-DPaNzA2T.js`, matching the credential-configured production build.
- Practice was restored through a narrow audited configuration update; `practice.start` remains free. The 60-question bank loads with 200; the navigation is visible, two existing course sets can be opened and a real live question session starts without submitting an attempt.
- The real account's default programme filter did not match the existing bank's department labels. Added a one-click “View all available sets” action for eligible accounts and honest empty-state guidance; free-plan programme restrictions remain. No bank metadata was relabelled or scope widened.
- Live health, policies, documents, timetable and generated-quiz reads return 200. Retired material approval endpoints and CGPA reads return 404. The course-rep/student-side account receives 403 from the real `/users` staff endpoint (the unregistered `/admin/users` path is not a permissions test).
- Live read-only database recheck confirms the default-only migration completed, Practice is on, all 24 document counts/states are unchanged, and the stored general test/six attempts remain intact.
- Desktop/mobile real-account Practice checks pass with no page exceptions; mobile has no horizontal overflow. Expected 403/404 probes are separate from normal page loading.
- Admin and rep mutation workflows were tested with the real local API/PostgreSQL fixture, including direct deletion/recovery and policy changes. Production content mutations were deliberately avoided. A fresh production admin MFA session was not opened in this pass; authenticated live UI verification used the provided student-side course-rep account.
- Validation totals: 44 automated checks passed (15 root, 3 Pages, 15 API workflow, 11 smoke/realtime); one Redis check skipped. Frontend, API and Pages worker builds pass. Existing bundle-size warnings remain.

Evidence attached to the task: `audit-admin-documents-local.png`, `audit-practice-final-live.png`, `audit-practice-session-live.png`, `audit-practice-mobile-final-live.png`.

Final mobile session check confirms the deployed scroll reset (`scrollY=0`), absence of the false autosave badge and no horizontal overflow. The shell swipe gesture stays inside Practice.
