# Architecture

- **App**: Next.js 16 (App Router, `src/`), React 19, TypeScript, Tailwind 4, shadcn/ui for admin controls, GSAP for storefront scroll motion, Motion for small state changes, Recharts for charts.
- **Data**: Supabase (Postgres 17, Auth, Storage). Local through the Supabase CLI; the same migrations run on a hosted project.
- **AI**: Vercel AI SDK behind `src/lib/ai/provider.ts`. Google Gemini first. Other providers are added in that one file.

## Folders
```
src/app/[locale]/(shop)     storefront pages
src/app/[locale]/admin      dashboard
src/app/api/assistant       streaming shopping assistant
src/app/api/insights        business assistant
src/proxy.ts                locale redirect + session refresh
src/lib/supabase            server (user session), browser, admin (secret key, server-only)
src/lib/i18n                ar and en dictionaries, formatting
src/lib/ai                  provider, tools, basic-mode engine, limits
src/lib/analytics           typed wrappers for SQL metrics, insight rules
src/lib/payments            PaymentProvider interface, cash-on-delivery provider
src/server                  server actions, one file per area
supabase/migrations         schema, functions, RLS
supabase/seed               demo data generator
tests                       unit, db (RLS and functions), e2e
tools/renders               Blender scripts for the pictures
```

## Trust boundaries
1. The browser holds only the publishable key. RLS is the last line of defence on every table.
2. Orders are created only by the SQL function `place_order`. It recomputes prices, coupon and delivery, locks stock rows, snapshots cost, and is idempotent. No client can insert into orders.
3. Admin writes go through server actions that check the role, validate with Zod, and use the caller's own session, so RLS checks again. Each writes to `audit_log`.
4. `demo_admin` can select rows with `is_demo = true` only and has no write policy anywhere. Analytics functions force the demo filter for that role.
5. The secret key is used only in `src/lib/supabase/admin.ts` (server-only): guest carts, guest order view by private token, rate limits.

## Adding a card gateway later
Implement `PaymentProvider` (`start`, `verifyWebhook`, `refund`) and register it in `src/lib/payments/index.ts`. The order stays `pending` until a verified webhook marks the payment as collected.
