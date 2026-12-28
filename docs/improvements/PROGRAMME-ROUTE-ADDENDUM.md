# Programme-only student destination

Canonical student URL is `/programme`. Sidebar, dashboard calls to action, library Programme links, notification defaults and generated moderation context links now target it. Old `/department` and `/dashboard/department` URLs replace-redirect to the corresponding `/programme` path while preserving suffix, query and fragment. The old route renders only a redirect; there is no parallel Department page. The internal historical component filename is preserved to keep this overlay reversible.

Rep upload and publication wording now consistently says Programme. Upload requests carry the assigned programme ID when present and the API validates it against the active programme, assignment name and institution before saving. The existing API's string `program`/historical `department` scope fields remain compatible.

This is a student navigation change, not removal of academic departments. Catalogue hierarchy, department records, admin catalogue routes, membership backend API paths and database schema remain unchanged. No migration is needed. Install both source roots; rollback uses the existing backup/rebuild instructions.

Focused route assertions check canonical destinations, legacy prefix boundaries, query/fragment preservation and redirect-only legacy rendering. The local Course Rep smoke additionally asserts the upload programme ID and both legacy redirects; screenshot 22 records the canonical URL's Programme page after a legacy navigation. Production deployment remains unverified.
