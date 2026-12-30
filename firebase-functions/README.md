# Hosting metadata functions

Cloudflare Pages uses `news/`, `study/`, `og/` and `_shared/` for link previews.
The optional Firebase Hosting adapter exports only `ogPage` from `index.js`.

Payments, accounts, notifications, storage and data live in the Express API in
`backend/`. The retired Firebase/Firestore Paystack verification, payment writes,
R2 upload signer and scheduled data cleanup functions have been removed.

The current Paystack webhook is:
`https://<api-host>/api/v1/payments/webhook/paystack`.
It verifies signatures and writes to PostgreSQL; do not point new integrations
at the retired Firebase payment endpoints. Deploying this repository to Pages
and Render does not delete previously deployed Firebase functions.
