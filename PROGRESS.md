# Progress

Handoff file. Each batch updates its own part.

- [x] Pictures: room and 19 products
- [ ] Database: schema, access rules, functions, seed, tests
- [ ] Homepage
- [x] Shop: catalog, product, cart, checkout, confirmation, policies, about, 404/error, sitemap, robots. Tests: `tests/e2e/shop.spec.ts`.
  - Account batch: reuse `toggleWishlist` / `isWishlisted` (`src/server/wishlist.ts`); call `ensureCart()` after sign-in and `forgetCart()` on sign-out; links already point to `/account/login?next=`, `/account/orders/[number]`.
  - Demo admin shops as a guest (cart and orders are not tied to the shared account).
- [ ] Account: sign-in, profile, addresses, orders, wishlist
- [x] Admin: sign-in and read-only demo, orders, products and pictures, inventory, coupons, settings, activity log (tests: tests/e2e/admin.spec.ts). Overview and analytics screens are the lead's.
- [ ] Assistant
- [ ] Analytics and insights
- [ ] Release check
