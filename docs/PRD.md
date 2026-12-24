# Zirr: product spec

Date: 2026-12-23. Status: built on the owner's "keep building, don't wait for my reply". Defaults marked **(default)** were chosen by Claude and can be changed.

## What it is
A bilingual (Arabic first, English second) electronics store that shows three things working together: a premium storefront, a shopping assistant that answers from the real catalog, and analytics that explain the numbers. It is a portfolio showpiece for clients in Egypt and the Gulf.

"Zirr" (زِرّ, "button") is a working name. **(default)**

## Who uses it
- **Visitor or client** evaluating the work: browses, asks the assistant, places a test order, opens the read-only admin demo in one click.
- **Customer account**: profile, addresses, orders, wishlist.
- **Admin (owner)**: runs products, orders, stock, coupons and settings.
- **Demo admin**: sees seeded data only and can change nothing.

## Agreed with the owner
1. Portfolio showpiece, not a client template or a multi-store SaaS.
2. Egypt and the Gulf, Arabic and English with full right-to-left layout, EGP prices, cash on delivery.
3. Electronics and laptops.
4. "Showpiece first" scope: storefront, checkout, assistant, analytics and AI insights at full quality. Admin covers products, orders, inventory, coupons and settings.
5. Look: gpt-taste rules, photo-real product pictures with MacBook-level detail, in a bright Scandinavian room. Scored with the design-hillclimb skill.

## After launch (not in this version)
Reviews moderation, customer segments screen, newsletter, card payments, category editing screen, shipping-zone editor, human chat hand-off beyond a contact link.

## Honesty rules
- Products are real, with specs from the makers' pages. The store, prices, stock and orders are invented, and the store says it is not affiliated with the brands. A "demo store" notice is visible on every storefront page.
- Seeded orders and customers carry `is_demo = true` and the dashboard says so.
- No invented testimonials, reviews, client logos or usage numbers. The storefront shows no reviews until real ones exist.
- No payment is ever shown as paid unless an admin records the cash as collected.
- Without an AI key the assistant runs in "basic mode", says so, and uses the same data tools.

## Commercial rules
- Currency EGP, `numeric(12,2)`. Prices include VAT. **(default)**
- Delivery: standard 75 EGP, free from 5,000 EGP after discount; express 150 EGP. **(default)**
- Coupons: percent or fixed, minimum order, start and end, total and per-customer limits. One per order. Never discounts delivery.
- Guest checkout is allowed. A guest opens the order with a private link.
- Order states: pending, confirmed, processing, shipped, delivered, cancelled, refunded. Only the allowed next steps can be chosen.
- Stock is taken when the order is placed and returned when it is cancelled. A refund returns stock only if the admin says so.
- Order numbers look like `ZR-100123`.

## Metric definitions
Time zone Africa/Cairo.
- **Placed value**: total of all orders placed in the period, minus cancelled ones. Shows demand.
- **Net revenue**: items minus discounts for orders **delivered** in the period, minus refunds made in the period. Excludes delivery fees. With cash on delivery, money exists only after delivery.
- **Gross profit**: net revenue minus the unit cost saved on each order line. It is not net profit: rent, ads, salaries and courier fees are not recorded, and the screen says so.
- **AOV**: placed value divided by orders placed (not cancelled).
- **Refusal rate**: cancelled after shipping, divided by orders shipped.
- **Returning customer**: ordered in the period and also had an earlier non-cancelled order.
- **Days of stock**: units on hand divided by average daily units ordered over the last 30 days. Hidden if fewer than 5 units sold.

## Assistant rules
- It never queries the database. It calls six server functions: search_products, get_product_details, compare_products, get_store_policies, get_customer_order, get_inventory_availability.
- Product cards and prices are drawn from tool results, not from the model's text.
- Order lookup needs a signed-in customer and only returns that customer's orders.
- Limits: 20 messages per visitor per hour, 300 per day for the whole store. Then it falls back to basic mode. **(default)**
- Message length is capped, history is trimmed, and tool output is treated as data, never as instructions.

## Business assistant rules
- Metrics are computed in SQL first. The model receives only those figures and explains them.
- No free text-to-SQL.
- Every statement carries the metrics it is based on. A figure in the answer that is not in the supplied metrics makes the answer fall back to the rule-based version.

## Done means
Every acceptance criterion in the original brief that is in scope passes an automated test, plus a visual check at 1280 and 360 px in both languages.
