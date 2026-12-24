# Zirr

An electronics store in Arabic and English, with a shopping assistant and a business dashboard.
It is a **portfolio demo**: the store and its prices are invented, the products are real, and no order is shipped. It is not affiliated with the brands it shows.

| Part | What it does |
|---|---|
| Store | Homepage, catalog with search and filters, product pages, cart with coupons, checkout with cash on delivery, private order page |
| Account | Sign-up and sign-in, profile, addresses, orders with status steps, wishlist |
| Shopping assistant | Finds, compares and explains products, answers policy questions, shows the customer's own orders |
| Admin | Overview, analytics, orders, products, stock, coupons, settings, activity log |
| Business assistant | Finds what needs attention, answers questions about the figures, shows the figures it used |

## Run it on your computer

You need Node 22 or later, pnpm, Docker Desktop (running) and the Supabase CLI.

```bash
pnpm install
pnpm local
```

`pnpm local` starts the database, loads the demo data, writes `.env.local` with a new admin password, and opens the site at http://localhost:3000.
The first start downloads the database images and can take several minutes. Later, `pnpm dev` is enough while Docker is running.

- **Store:** http://localhost:3000
- **Read-only admin demo, one click:** http://localhost:3000/en/admin/demo
- **Full admin:** http://localhost:3000/en/admin, with `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `.env.local`

## Turn on the AI

Without a key both assistants run in **basic mode**: they recognise common questions and answer from the same data, without AI.

1. Create a key in Google AI Studio.
2. Put it in `.env.local` as `GOOGLE_GENERATIVE_AI_API_KEY` and restart.

The key stays on the server. Limits: 20 messages per visitor per hour, and `AI_DAILY_LIMIT` per day for the whole site. After that, basic mode answers.
To use another company, edit only `src/lib/ai/provider.ts`.

## Checks

```bash
pnpm typecheck && pnpm lint
pnpm test        # rules, price guard, assistant with a fake model
pnpm test:db     # orders, coupons, stock races, access rules (needs the local database)
pnpm test:e2e    # real browser, desktop and phone (needs Chrome)
```

## Put it online (Supabase + Vercel)

Quick way: sign in to both tools (`supabase login`, `vercel login`), run `pnpm online` once, then `vercel deploy --prod`. The steps below do the same by hand.

The live copy is https://zirr-store.vercel.app (Supabase in Frankfurt). `.vercelignore` lists what may be uploaded, because Vercel's tool does not read `.gitignore`. Sign-in settings for the live copy are in `supabase/config.toml` under `[remotes.production]`; apply them with `supabase config push`.

1. Create a Supabase project. Then:
   ```bash
   supabase login
   supabase link --project-ref YOUR_PROJECT_REF
   supabase db push --include-seed    # leave out --include-seed for an empty store
   ```
2. In Supabase, open **Authentication → URL Configuration**. Set the Site URL to your domain and add `https://YOUR_DOMAIN/**` to the redirect list. Under **Email**, connect an SMTP service, or password-reset emails will be very limited.
3. Import the repository in Vercel and add the variables from `.env.example`. Mark `SUPABASE_SECRET_KEY`, `GOOGLE_GENERATIVE_AI_API_KEY` and `DEMO_ADMIN_PASSWORD` as sensitive. Set `NEXT_PUBLIC_SITE_URL` to your domain.
4. Create the two staff accounts from your computer, with the hosted values set in the terminal: `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `DEMO_ADMIN_EMAIL`, `DEMO_ADMIN_PASSWORD`, `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SECRET_KEY`:
   ```bash
   pnpm staff
   ```
5. Deploy. Then place one test order, find it in the admin, and cancel it.

`DATABASE_URL` is used only by the database tests. Do not add it to Vercel.

## Built, and not built

**Built:** everything in the table above, in both languages, on desktop and phone.

**Not built in this version**
- Card payments. The adapter is ready in `src/lib/payments`, and checkout says cards are not available. No payment is ever simulated.
- Review screens, newsletter and customer segments. The `reviews` table is ready.
- Emails for order updates.
- A person behind "talk to a human". The assistant says so. Add a support email in admin settings to change this.

**Must be replaced before real use:** the name Zirr, demo prices, product photos (use the makers' own), support contact, policies reviewed by a lawyer, and a card gateway if you need one.

## More

- [What it must do](docs/PRD.md), [how it is built](docs/ARCHITECTURE.md), [database](docs/DATABASE_SCHEMA.md), [plan](docs/IMPLEMENTATION_PLAN.md), [progress](PROGRESS.md)
- Product pictures are photographs from Wikimedia Commons with the background changed (scripts in `tools/photos`). Authors and licences are listed on the About page and in `src/lib/photo-credits.ts`. Keep that list if you reuse the pictures.
- The room at the top of the homepage was made in Blender with free CC0 materials from Poly Haven (scripts in `tools/renders`).
