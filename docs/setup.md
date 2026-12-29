# Setup and local test guide (Phase 1)

## Requirements

- PHP 8.2+ with extensions: pdo_mysql, mbstring, openssl, tokenizer, xml, ctype, json, bcmath
- Composer 2
- MySQL 8 (or MariaDB 10.6+)

## Steps

```bash
git clone https://github.com/imranimu/restaurant-pos.git
cd restaurant-pos/backend
cp .env.example .env
```

Create the database, then edit `.env`:

```sql
CREATE DATABASE restaurant_pos CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

```dotenv
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=restaurant_pos
DB_USERNAME=root
DB_PASSWORD=your_mysql_password
```

```bash
composer install
php artisan key:generate
php artisan migrate --seed
php artisan serve
```

## Check it

1. Admin: http://127.0.0.1:8000/admin/login
   - `admin@shahihandi.test` / `password` (demo only — change it)
   - Dashboard shows today's orders/sales; Orders opens on today's date;
     use the date filter for past days (seed includes past orders).
   - Open an order: change status, assign the delivery man.
   - Menu chapters/items: create and edit a dish, see it in the API menu.
2. API (base `http://127.0.0.1:8000/api/v1`):
   - `GET /restaurants/shahi-handi/menu`
   - `POST /auth/login` with `customer@shahihandi.test` / `password`
   - `POST /orders` with the bearer token (see docs/api.md example)
   - `POST /orders/{id}/pay-demo` `{"brand":"Visa","last4":"4242"}`
   - Login as `delivery@shahihandi.test`, `GET /delivery/me`,
     `GET /delivery/orders`, then
     `PATCH /delivery/orders/{id}/status` `{"status":"delivered"}`;
     `GET /delivery/history` (no date = today + summary)
   - Login as admin, `GET /owner/orders` (no date = today + summary)
3. Tests: `php artisan test`
   (uses in-memory SQLite via phpunit.xml; MySQL is the runtime database)

## Notes

- Re-seeding a fresh database: `php artisan migrate:fresh --seed`
  (destructive — local/demo only).
- Demo passwords are for local testing only. Change them before deploying.
- Card payment is a demo. Only brand + last4 are stored. Stripe is a
  later phase.
