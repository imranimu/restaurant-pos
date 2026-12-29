# Delivery Man App (Phase 4)

Expo SDK 58 rider app for the restaurant ordering platform. Riders sign in
with a `delivery_man` account, go online, receive assigned orders, and move
each delivery through **Picked up → On its way → Delivered**, collecting
cash on cash-on-delivery orders.

## Run it (local test)

Backend first, reachable from the phone (same Wi-Fi):

```bash
cd backend
php artisan serve --host=0.0.0.0 --port=8000
```

Then the app:

```bash
cd apps/delivery
npm install
npx expo start
```

Scan the QR code with **Expo Go (SDK 58)**. In the app open
**Profile → Server Settings**, enter your computer's LAN address
(e.g. `http://192.168.1.10:8000/api/v1`), tap **Test connection**, then
**Save server**. A simulator/emulator can keep the default `127.0.0.1`.

Demo rider login is in the repo root README (seed data — change before any
real use). Customer/admin accounts are rejected with a
"delivery riders only" message.

## Try the full flow

1. Sign in as the rider, switch **Online** on the Today tab.
2. In the admin panel (`/admin/login`), open an order and assign it to the
   delivery man (or use the seeded assigned order).
3. The order appears on the rider's Today tab (polls every 20s while
   online; pull to refresh any time). Tap it for items, customer,
   tap-to-call and **Open in Maps**.
4. Tap **Picked up from restaurant → On its way to customer → Delivered**.
   For cash-on-delivery orders, delivery asks to confirm the cash amount
   collected; it can also be marked later with **Mark cash collected**.
5. Completed deliveries land in **History** (always opens on today) with
   deliveries / cash collected / delivery-fee totals for the day.

## Notes

- Token is kept in `expo-secure-store`; server URL is saved on-device.
- No fake data: if the backend is unreachable the app shows an offline
  state with a Server Settings shortcut.
- Delivery-fee totals are the fee charged on orders, **not** rider pay.
- Before a store release: add branded icon/splash assets, serve the API
  over HTTPS, and remove the cleartext/local-networking exceptions in
  `app.json`.
