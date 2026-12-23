# Implementation plan

Each slice is finished, tested and committed before the next starts.

1. **Pictures**: room scene, 19 products, phone crops. Exported to `public/img` as AVIF and WebP.
2. **Foundation**: Next.js app, Supabase local, migrations, RLS, functions, seed, DB tests.
3. **Homepage**: gpt-taste page in Arabic and English. Two hillclimb rounds at most.
4. **Shop**: catalog, product page, cart, checkout, confirmation, account, wishlist.
5. **Admin**: overview shell, orders, products, inventory, coupons, settings, one-click demo.
6. **Assistant**: provider, tools, limits, basic mode, chat UI, history.
7. **Analytics**: SQL metrics, charts, insights, business assistant.
8. **Release check**: build, unit, DB, e2e, both languages at 1280 and 360, README, deployment guide.

Progress is tracked in `PROGRESS.md`.
