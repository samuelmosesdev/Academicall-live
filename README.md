# Academicall

React 19 + Vite + Tailwind frontend, Express/Prisma API, Cloudflare Pages, and
Capacitor Android source.

- `src/`, `public/`: frontend
- `backend/`: active API, Prisma schema/migrations, private UTME assets, and tests
- `functions/`: Cloudflare Pages metadata routes
- `firebase-functions/`: optional Firebase Hosting metadata adapter
- `android/`: native shell source
- `scripts/package-upgrade.py`: reproducible source archive

The old root API and the nested project copy under `scripts/` were removed.
The `Academicall-api` submodule is an unchanged upstream reference; the complete
upgraded server is in `backend/`, which the root Dockerfile deploys.

See [UPGRADE.md](UPGRADE.md) for configuration, migrations, Firebase, roles,
feature access, payment cards, verification, and rollout order.

```sh
npm install
npm run build
npm test
npm run test:pages-functions
cd backend
npm ci
# Configure backend/.env from backend/.env.example
npx prisma generate
npx prisma migrate deploy
npm run build
npm run dev
```

Run `npm run dev` at root in a second terminal. Set `VITE_API_URL` to the matching
API origin plus `/api/v1`; deploy frontend and API as a compatible pair.
Never publish `backend/assets/utme-bank` through static hosting.
