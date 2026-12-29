# Customer App (Phase 3)

React Native + **Expo SDK 58** + TypeScript + expo-router customer app for
the restaurant ordering platform (demo brand: Shahi Handi). Dark green/gold
menu-book experience adapted for mobile: chapter menu with search and
veg/spicy filters, dish additional-options sheet, set meal builder,
"your table" thali cart with pairing suggestions, receipt checkout,
secure demo card payment view, sealed confirmation, order tracking,
address book, and a Server Settings screen for local testing.

## Run it (physical phone + Expo Go)

1. Start the backend so the phone can reach it (same Wi-Fi):

   ```bash
   cd backend
   php artisan serve --host=0.0.0.0 --port=8000
   ```

2. Start the app:

   ```bash
   cd apps/customer
   npm install
   npx expo start
   ```

3. Scan the QR code with **Expo Go (SDK 58)**.
4. In the app, open **Profile → Server Settings** and enter your
   computer's LAN address, e.g. `http://192.168.1.10:8000/api/v1`,
   then **Test connection** and **Save server**.
   (On a simulator/emulator the default `http://127.0.0.1:8000/api/v1`
   works as-is. On a real phone `127.0.0.1` is the phone itself, so the
   LAN address is required.)

Demo customer login is in the root README. Test card:
`4242 4242 4242 4242`, any future expiry and CVC. Card payment is a demo —
only brand + last 4 are sent to the server; the full number and CVC never
leave the phone and are never stored.

## Checks

```bash
npm run typecheck   # tsc --noEmit
npm test            # cart/pricing/card/server-URL unit tests
npx expo-doctor
npx expo export --platform android
```

## Notes

- Auth token is stored in `expo-secure-store`; cart and server URL in
  AsyncStorage. Guest cart survives sign-in.
- API base can also be preset with `EXPO_PUBLIC_API_BASE_URL`
  (see `.env.example`), but Server Settings overrides it at runtime.
- Android cleartext HTTP is enabled for LAN development
  (`expo-build-properties`); use HTTPS before any real release.
- No app icon assets are committed yet (Expo Go shows a default icon);
  add branded icons before a store build.
