# Progress

Handoff file. Each batch updates its own part.

- [x] Pictures: the rendered room (homepage hero) and 21 real product photos
- [x] Database: schema, access rules, functions, seed, tests (`tests/db`)
- [x] Homepage: two design rounds, version from round 2 kept
- [x] Shop: catalog, product, cart, checkout, confirmation, policies, about, 404/error, sitemap, robots. Tests: `tests/e2e/shop.spec.ts`.
  - Account batch: reuse `toggleWishlist` / `isWishlisted` (`src/server/wishlist.ts`); call `ensureCart()` after sign-in and `forgetCart()` on sign-out; links already point to `/account/login?next=`, `/account/orders/[number]`.
  - Demo admin shops as a guest (cart and orders are not tied to the shared account).
- [x] Account: sign-up, sign-in, sign-out, password reset, profile, password, addresses, orders with cancel, wishlist. Tests: `tests/e2e/account.spec.ts`. Not tested: real email delivery (no local mail catcher).
  - The shared demo login is locked in the database too (migration 06, tested in `tests/db/access.test.ts`).
  - Also open: send one real reset email (`db:start` leaves out mailpit), so delivery and the `?code=` link are untested.
- [x] Admin: sign-in and read-only demo, orders, products and pictures, inventory, coupons, settings, activity log (tests: tests/e2e/admin.spec.ts). Overview and analytics screens are the lead's.
- [x] Assistant (`tests/e2e/assistant.spec.ts`). Not tested: live Gemini answers, no key yet
- [x] Analytics and insights: overview with the question box, and the full report
- [x] Real products and photos: 17 products, specs from the makers' pages, photos from Wikimedia Commons with credits on the About page (`tools/photos`)
- [x] Release check (2026-12-24, production build): 33 unit, 27 database and 109 browser tests pass (1 desktop skip: a phone-only test); contrast, keyboard focus and overflow checked on 8 public pages in both languages at 1280 and 360
- [x] Online: https://zirr-store.vercel.app (2026-12-24). Checked live: pictures, search, checkout with cash on delivery, basic assistant, demo admin, analytics, Arabic on a phone, and that strangers cannot read orders
- [ ] Still open online: Gemini key, email service, support contact, and whether new accounts must confirm their email
