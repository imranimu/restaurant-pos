# Architecture

## Principles

- **Multi-restaurant-ready, single-restaurant launch.** Every tenant table
  carries `restaurant_id`. Adding a restaurant later is data, not a schema
  change. Staff users (owner/manager/delivery man) are scoped to one
  restaurant via `users.restaurant_id`; `super_admin` sees all.
- **One API for web + customer app + delivery app** (`/api/v1`, Sanctum
  bearer tokens). The Blade admin panel uses session auth on the same
  codebase and models.
- **Server-side pricing only.** `App\Services\OrderService` recalculates
  every line from current menu prices, option price deltas, set-meal choice
  deltas, delivery zone fee and offer discount. Client-sent totals are
  ignored.
- **Order snapshots.** `order_items` stores `name_snapshot`, `unit_price`
  and `options_snapshot` (JSON), plus rows in `order_item_options`, so menu
  edits never change past orders.
- **People model.** One `users` table with a `role` column
  (`super_admin`, `owner`, `manager`, `delivery_man`, `customer`).
  `customers` is a profile row linked to a customer user;
  `delivery_men` is a profile row linked to a delivery-man user and a
  restaurant. Addresses belong to the customer user.
- **Statuses.** Order: `new, accepted, preparing, sealed, on_its_way,
  delivered, cancelled`. Payment is separate:
  `pending, paid, cash_on_delivery, failed, refunded`.
  Every order status change writes `order_status_history`.
- **Money** is `decimal(10,2)` GBP throughout.

## Tables

restaurants, restaurant_settings, opening_hours, delivery_zones,
menu_chapters, menu_items, item_option_groups, item_options,
set_meals, set_meal_groups, set_meal_choices, offers,
users, customers, customer_addresses, delivery_men,
orders, order_items, order_item_options, order_status_history,
payments, delivery_assignments
(plus Laravel users support tables, cache, jobs, personal_access_tokens).

## Phases

1. **Phase 1 (done here):** MySQL schema, Laravel/Sanctum API, Blade admin
   panel, demo seed data, feature tests.
2. **Phase 2 (done here):** customer web frontend in `web/` (Next.js App
   Router + TypeScript, plain CSS) — Menu Book experience from the
   prototype wired to the real API, guest cart, checkout auth, secure demo
   card payment, sealed confirmation, My Orders tracking.
3. **Phase 3 (done):** Expo SDK 58 customer app in `apps/customer/`.
4. **Phase 4 (done):** Expo SDK 58 delivery man app in `apps/delivery/`,
   with additive delivery API endpoints (rider profile/availability,
   assigned-order detail, cash-on-delivery collection recorded on
   `orders.cash_collected_at`, date-wise rider history + day summary).
5. Later: Stripe payments, push notifications, live tracking, printing.
