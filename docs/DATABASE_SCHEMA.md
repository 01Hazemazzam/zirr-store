# Database schema

Postgres 17 on Supabase. The source of truth is `supabase/migrations`; this page explains it.
Money is `numeric`, never a float. Times are `timestamptz`, and reports use Cairo days.

## Tables

| Area | Table | What it holds |
|---|---|---|
| People | `profiles` | Name, phone and language, one row per account (`id` = `auth.users.id`) |
| | `user_roles` | `customer`, `admin` or `demo_admin`. Kept apart from `profiles` so nobody can change their own role |
| | `addresses` | Saved delivery addresses, at most one default per person |
| Catalog | `categories` | Name in both languages, order |
| | `products` | Texts in both languages, `specs` (shown), `attributes` (used by filters and the assistant), `search_text` with a trigram index |
| | `product_variants` | What a customer buys: SKU, price, earlier price |
| | `product_images` | Path and alternative text in both languages |
| | `product_cost_history` | Purchase cost with its start date. Staff only |
| Stock | `inventory` | Units on hand per version, low-stock limit |
| | `inventory_movements` | Every change with its reason, order and person |
| Cart | `carts`, `cart_items` | One cart per account, or per secret cookie for a visitor |
| | `coupons` | Percent or fixed, dates, minimum order, limits |
| Orders | `orders` | Contact, address, amounts, status and times. `idempotency_key` stops double orders, `access_token` is the private guest link |
| | `order_items` | A copy of names, price and discount share at the time of the order |
| | `order_item_costs` | A copy of the cost, in its own table so customers cannot read it |
| | `order_events` | Status history |
| | `payments`, `refunds` | One of each per order |
| Assistant | `conversations`, `messages` | Shopping assistant history |
| Store | `store_settings` | Delivery, payment, policies, store and assistant settings. `is_public` controls who reads them |
| | `customer_events`, `audit_log` | Behaviour events and staff actions |
| | `wishlists`, `wishlist_items`, `reviews` | Saved products. `reviews` is ready but has no screen in this release |

`variant_availability` is a view. The public sees "in stock", "low" and a capped quantity from it, not the exact stock.

Rate-limit counters live in the `private` schema, which the API does not expose.

## Relations

- `products.category_id` blocks deletion of a category that is in use.
- `order_items` keep their copy when a product or version is deleted.
- Deleting an account removes its cart, addresses, wishlist and conversations. Orders stay without the account link.

## Who can do what

Row level security is on for every table.

| Data | Visitor | Customer | `demo_admin` | `admin` |
|---|---|---|---|---|
| Active products, categories, public settings | read | read | read | read and write |
| Own profile, addresses, wishlist | – | read and write | own only | own only |
| Orders, items, payments | private link through the server | own, read only | demo orders, read only | all, read only |
| Order status, stock | – | cancel own pending order | – | through functions that check the rules |
| Costs, coupons, stock movements | – | – | read | read and write |
| Audit log | – | – | – | read |

Nobody can insert or change an order through a table. It happens only through these functions:

| Function | Does |
|---|---|
| `cart_summary`, `cart_set_item`, `cart_set_coupon`, `cart_claim` | Cart with server-side prices, coupon and stock checks |
| `place_order` | One transaction: locks stock rows in a fixed order, recomputes all amounts, checks the coupon limits, copies costs, lowers the stock, empties the cart |
| `admin_set_order_status` | Allows only valid steps, returns stock, records payment or refund |
| `admin_adjust_stock` | Changes stock and writes the reason |
| `cancel_my_order`, `set_default_address` | Customer actions on their own rows |
| `catalog` | Search, filters, sorting and paging |
| `hit_rate_limit` | Atomic counter for limits |
| `analytics_overview`, `_daily`, `_breakdown`, `_inventory`, `_customers` | Metrics. They force demo data for `demo_admin` |

Order steps: `pending → confirmed → shipped → delivered → refunded`, and `cancelled` before delivery.

## Metric definitions

| Metric | Definition |
|---|---|
| Net revenue | Items after discount for orders **delivered** in the period, minus refunds made in the period. No delivery fees |
| Gross profit | Net revenue minus the copied purchase cost. It is not net profit |
| Ordered value | Total of orders **placed** in the period except cancelled ones, with delivery |
| Average order | Ordered value ÷ those orders |
| Returning customer | Ordered in the period and at least once before. A customer is an account, or a phone number for a guest |
| Refused at the door | Cancelled after shipping ÷ shipped |
| Days left | Units on hand ÷ average daily sales over 30 days. Empty when fewer than 5 units sold |
