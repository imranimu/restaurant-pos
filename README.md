# Restaurant POS — Restaurant Ordering Platform

Multi-restaurant-ready ordering system, launching with one restaurant
(demo seed brand: **Shahi Handi**). The customer experience is based on the
approved prototype: the menu is presented like a physical restaurant menu
book, with dish options, set meals, a "set your table" view, tray/receipt
checkout, secure card payment view, sealed confirmation, and a date-wise
owner order history that always opens on the current date.

## Structure

| Folder | What | Phase |
|---|---|---|
| `backend/` | Laravel 12 + MySQL + Sanctum API and Blade Admin Panel | Phase 1 (done) |
| `web/` | Customer website — Next.js Menu Book experience | Phase 2 (done) |
| `apps/customer/` | Expo SDK 58 customer app | Phase 3 (done) |
| `apps/delivery/` | Expo SDK 58 delivery man app | **Phase 4 (done)** |
| `docs/` | Architecture, API contract, setup guide | — |

## Quick start (all phases: backend + web + customer app + delivery app)

```bash
git clone https://github.com/imranimu/restaurant-pos.git
cd restaurant-pos/backend
cp .env.example .env
# edit .env: set DB_DATABASE / DB_USERNAME / DB_PASSWORD (MySQL)
composer install
php artisan key:generate
php artisan migrate --seed
php artisan serve
```

- Admin panel: http://127.0.0.1:8000/admin/login
- Demo admin (seed, change before any real use): `admin@shahihandi.test` / `password`
- Demo delivery man: `delivery@shahihandi.test` / `password`
- Demo customer: `customer@shahihandi.test` / `password`
- API base: `http://127.0.0.1:8000/api/v1`

With the backend running, start the customer website in a second terminal:

```bash
cd web
npm install
npm run dev
```

- Customer website: http://localhost:3000 (Menu Book ordering; sign in with
  the demo customer above, or register a new account at checkout)
- Web config: `web/.env.example` (`NEXT_PUBLIC_API_BASE_URL`,
  `NEXT_PUBLIC_RESTAURANT_SLUG`). Backend CORS already allows
  `localhost:3000`.

Then the customer app (Expo Go SDK 58, phone on the same Wi-Fi):

```bash
# backend must listen on the LAN for a physical phone:
cd backend && php artisan serve --host=0.0.0.0 --port=8000
# second terminal:
cd apps/customer
npm install
npx expo start
```

Scan the QR code with Expo Go, then in the app open
**Profile → Server Settings** and set your computer's LAN address,
e.g. `http://192.168.1.10:8000/api/v1` (Test connection → Save server).
Details: [apps/customer/README.md](apps/customer/README.md).

Then the delivery man app (Expo Go SDK 58, same Wi-Fi, backend still
running with `--host=0.0.0.0`):

```bash
cd apps/delivery
npm install
npx expo start
```

Sign in with the demo delivery man above, set the LAN server address in
**Profile → Server Settings**, switch **Online**, then assign an order to
the rider from the admin panel — it appears on the rider's Today tab.
Details: [apps/delivery/README.md](apps/delivery/README.md).

Full steps and test checklist: [docs/setup.md](docs/setup.md).
API contract: [docs/api.md](docs/api.md).
Architecture and schema: [docs/architecture.md](docs/architecture.md).

## Money and payment safety

- Currency is GBP (£). All totals are calculated **server-side**; client
  totals are never trusted.
- Card payments are a **demo** in Phases 1–4. Only card brand + last 4 digits
  are recorded. Full card numbers and CVCs are never stored anywhere.
  Real Stripe integration is a later phase.
