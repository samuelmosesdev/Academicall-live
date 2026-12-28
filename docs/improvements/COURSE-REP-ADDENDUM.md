# Course Rep immediate publishing follow-up

The cumulative ZIP retains the earlier improvements and adds the following narrowly scoped fixes, at the same frontend/API bases:

- Course Rep panel uses the assigned programme as its existing API scope key. Its writing modal now receives `program` and `authMode`, so it uses the real API instead of the obsolete Firestore fallback.
- Rep files publish as `approved` immediately, regardless of `autoPublish` or a client-supplied pending status. No admin-review call is needed. Content edits of owned, currently assigned rep materials also remain approved.
- Server create/edit checks enforce the authenticated database role, assigned institution/programme/level, ownership and course. Active linked courses must belong to that institution; unlinked legacy courses are limited to the default UofA institution. For other institutions, link courses through the existing academic catalogue before attaching materials. Programme-group uploads do not need a course record.
- Ordinary students cannot publish programme materials or forge their role. Their existing private-library upload flow remains separate. Rep edits cannot move a material to another scope, erase its file URL, edit another uploader's material or edit material outside the rep's current assignment.
- Rep-written announcements now carry the correct institution ID and notify the programme stream, so students can read them immediately. The change does not grant broader admin rights. Requests to add a new official catalogue course still follow the existing approval process; writing posts and uploading materials do not.

Install and rollback follow INSTALL-AND-ROLLBACK.md. Install BOTH source roots and rebuild. No schema migration or data rewrite is introduced. Existing historical pending documents are not bulk-published; editing an owned in-scope rep material republishes it. Admin decisions and past data are not silently rewritten by installing this overlay.

Verification uses the real local API and disposable PostgreSQL, synthetic accounts, plus an explicitly labelled local object-storage signing/transport fixture for the browser upload. Production R2 upload credentials and production student visibility are not verified. To reproduce, start the documented local fixture API and Vite, then run `node docs/improvements/run-browser.mjs --rep`. Screenshots 19–21 show rep writing/upload publication and the student's immediate visibility. The script checks the create/edit responses are approved without an admin approval request.
