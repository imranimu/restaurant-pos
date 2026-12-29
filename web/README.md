# Customer Web (Phase 2)

Next.js (App Router) + TypeScript storefront for the restaurant ordering
platform. It reproduces the approved Menu Book prototype experience against
the real Laravel API: page-flipping menu book, dish options, set meals,
"set your table" thali, tray/receipt checkout, secure demo card payment,
sealed confirmation, quick list view, and My Orders with status tracking.

## Run it

The backend must be running first (Phase 1):

```bash
cd ../backend
php artisan serve          # http://127.0.0.1:8000
```

Then, in a second terminal:

```bash
cd web
cp .env.example .env.local   # optional; defaults already point at :8000
npm install
npm run dev                  # http://localhost:3000
```

Open http://localhost:3000. If the backend is not reachable the site shows
an offline message with these steps instead of fake menu data.

## Configuration

| Env var | Default | Meaning |
|---|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | `http://127.0.0.1:8000/api/v1` | Laravel API base |
| `NEXT_PUBLIC_RESTAURANT_SLUG` | `shahi-handi` | Which restaurant this storefront shows |

CORS: the backend already allows `api/*` from any origin
(`backend/config/cors.php`), so `localhost:3000` works out of the box.
Tighten `allowed_origins` before production.

## Notes

- Guests can browse and build a tray; sign-in/register is required at
  checkout and the cart is preserved through login (localStorage).
- All totals shown before ordering are estimates; the server recalculates
  and its total is what payment/sealed pages display.
- Card payment is a demo: the card view masks the number (last 4 only,
  Show/Hide eye with auto re-mask, CVC never printed), and only brand +
  last 4 are sent to `POST /orders/{id}/pay-demo`. Stripe is a later phase.
- Dish photos use the API `image_url` when present, with a slug-based
  fallback photo map (`lib/images.ts`) and a gradient/initial fallback so
  no broken-image icons ever show.
- `npm test` runs cart/pricing/card logic tests. `npm run build` must pass
  before pushing.
