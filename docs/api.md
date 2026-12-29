# API contract — /api/v1

JSON responses: `{ "data": ... }` on success,
`{ "message": "...", "errors": { field: [..] } }` on validation errors (422).
Authenticated routes need `Authorization: Bearer <token>` (Sanctum).

## Public

- `GET /restaurants/{slug}` — restaurant profile, settings, opening hours, delivery zones
- `GET /restaurants/{slug}/menu` — chapters with available items and option groups/options
- `GET /restaurants/{slug}/set-meals` — set meals with groups and choices
- `GET /restaurants/{slug}/offers` — active offers

## Auth

- `POST /auth/register` `{name,email,password,password_confirmation,phone?}` → token (customer)
- `POST /auth/login` `{email,password}` → token (any role; delivery man uses this too)
- `POST /auth/logout` (auth)
- `GET /auth/me` (auth)

## Customer (auth, role customer)

- `GET|POST /addresses`, `PUT|DELETE /addresses/{id}`
- `POST /orders` — create order, server calculates all money:

```json
{
  "restaurant_id": 1,
  "type": "delivery",
  "payment_method": "card",
  "customer_name": "Test Customer",
  "customer_phone": "07123456789",
  "address": "1 Demo Street, London",
  "postcode": "E1 1AA",
  "offer_code": "WELCOME10",
  "items": [
    {"menu_item_id": 1, "quantity": 2, "option_ids": [1, 4], "note": "Less oil"},
    {"set_meal_id": 1, "quantity": 1, "choice_ids": [1, 5, 9]}
  ]
}
```

  `type` is `delivery` or `pickup`; `payment_method` is `card` or `cash`.
  Address/postcode required for delivery. Required option groups and
  set-meal groups are enforced; items/options/choices must belong to the
  restaurant.
- `GET /orders` — my orders (newest first)
- `GET /orders/{id}` — my order detail incl. items and status history
- `POST /orders/{id}/pay-demo` `{brand, last4}` — demo card confirmation.
  Records a payment with brand + last4 only and marks the order paid.
  **Never send or store a full card number or CVC.** Stripe comes later.

## Delivery man (auth, role delivery_man)

- `GET /delivery/orders` — orders assigned to me (active first)
- `PATCH /delivery/orders/{id}/status` `{status: picked_up|on_its_way|delivered}`
  — only for orders assigned to me; updates assignment + order status.

## Owner / admin (auth, role super_admin|owner|manager)

- `GET /owner/orders?date=YYYY-MM-DD&restaurant_id=` — date-wise order
  history. **Defaults to today** when `date` is omitted. Response includes
  `summary: {date, orders, sales, delivery, pickup}` plus the order list.
  Owner/manager are scoped to their own restaurant.
