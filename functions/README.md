# Cloudflare Pages Functions

`news/`, `study/`, `og/` and `_shared/` provide same-origin sharing metadata and
image proxies. Test their shared metadata helper with `npm run test:pages-functions`.

The optional Firebase Hosting metadata adapter is separate in
`../firebase-functions/` so Firebase SDK dependencies do not enter the Pages bundle.
All account, payment, storage and push-delivery APIs are in `../backend/`.
