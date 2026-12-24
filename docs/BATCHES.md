# Batches

## A. Shop
Files you own: `src/app/[locale]/(shop)/**` except `page.tsx` and `layout.tsx`, `src/components/shop/**`, `src/server/{cart,checkout}.ts`, `src/lib/cart/**`, `src/lib/payments/**`, `src/lib/i18n/shop.ts`, `src/lib/validation.ts`, `tests/e2e/shop.spec.ts`, `playwright.config.ts`.

1. **Catalog** at `/[locale]/shop` and `/[locale]/shop/[category]`: server-rendered from `listProducts()`. Search box, category links, price range, in stock, on sale, sort, pagination (12 a page) all live in the URL, so back, reload and share work. `?focus=search` focuses the search field. Filters sit beside the grid on desktop and in a dialog on phones. Show the result count. Empty result: say what to change, one button to clear filters, one to ask the assistant (`useAssistant().open()`). Unknown category gives 404.
2. **Product** at `/[locale]/product/[slug]`: gallery (thumbnails, keyboard, swipe), name, tagline, price and earlier price, version selector (changes price, stock and SKU without a reload, keeps `?v=<sku>` in the URL), stock state from `variant_availability` (never an exact number unless it is under the low-stock limit), quantity, add to cart, buy now (adds, then goes to checkout), wishlist button (needs sign-in: send to `/[locale]/account/login?next=...`), "ask the assistant about it", description, specifications, delivery and returns facts from settings, related products (same category). JSON-LD Product without ratings. Hidden or unknown product gives 404. No reviews section, because no real reviews exist yet. Sticky add-to-cart bar on phones once the main button scrolls away.
3. **Cart** at `/[locale]/cart`: from `readCart()`. Change quantity, remove (with undo), coupon apply and remove with a clear message per error key returned by `cart_set_coupon`, totals from the server, "add X more for free delivery", stock warnings when `available < quantity`, empty state. Update the header number through `useCart().setCount`.
4. **Checkout** at `/[locale]/checkout`: one page. Contact, address (27 Egyptian governorates as a select; store the English name, show both languages; put the list in `src/lib/governorates.ts`), delivery method with live totals from `cart_summary`, cash on delivery as the only method with a line saying cards are not available, order summary, place order. Signed-in customers get their saved addresses and may save the new one. Server action: Zod, `PaymentProvider` lookup, `place_order` through `systemDb()` with the signed-in user's id from `getViewer()` (never from the form), idempotency key created when the page renders, `p_expected_total` = the total the customer saw. Handle `stock_changed`, `price_changed`, coupon errors, `cart_empty`, `contact_invalid` with a useful message and a refreshed summary. Rate limit with `hit_rate_limit` (10 orders per hour per visitor or IP).
5. **Order page** at `/[locale]/order/[token]`: opened by the private `access_token` through `systemDb()`. Thank-you message, number, items, totals, address, status timeline, what happens next. `noindex`. Also used by guests to come back. Validate the token as a UUID; unknown gives 404.
6. **Payments**: `src/lib/payments/index.ts` with the `PaymentProvider` interface from ARCHITECTURE and the `cod` provider. A comment shows where a gateway goes. Never mark anything as paid.
7. **Policies** at `/[locale]/policies` (all figures from settings) and **About** at `/[locale]/about` (what this project is, what is sample data, what is real, photo credits, the technologies). Honest and short.
8. `not-found` and `error` pages for the shop in both languages. `src/app/sitemap.ts` and `src/app/robots.ts`.
9. `playwright.config.ts`: `channel: "chrome"`, base URL `http://localhost:3000`, reuse the running server, one worker, projects for desktop 1280x900 and phone 360x780.

## B. Account
Files you own: `src/app/[locale]/(shop)/account/**`, `src/components/account/**`, `src/server/{auth,account,wishlist}.ts`, `src/lib/i18n/account.ts`, `tests/e2e/account.spec.ts`.

Sign up, sign in, sign out, password reset request and new-password page, profile, change password, addresses (add, edit, delete with confirmation, default), orders list, order details with tracking timeline and cancel while allowed (`cancel_my_order`), wishlist. After sign-in call `ensureCart()` so the guest cart joins the account, and return to a safe same-site `next` path.

Also:
- The demo admin account (`role === "demo_admin"`) is shared by every visitor. Refuse every account write for it on the server (profile, password, email, addresses, wishlist, order cancel) with `read_only`, before anything is changed, and show the reason in the page. Test this, including a direct password change. Never really change that account.
- `src/server/wishlist.ts` exists (`toggleWishlist`, `isWishlisted`). Reuse it; the toggle does not refresh the wishlist page yet.
- `ensureCart()` after sign-in, `forgetCart()` on sign-out (`src/lib/cart/server.ts`).
- Reuse `phone` in `src/lib/validation.ts`, `src/lib/governorates.ts`, `src/components/shop/field.tsx`, and the look of the order page `(shop)/order/[token]`.
- Links that already exist and must work: `/account`, `/account/login?next=`, `/account/orders`, `/account/orders/[number]`, `/account/wishlist`. Check them in the header, footer, checkout and product page.
- Sign-in, sign-up and reset are rate limited with `hit_rate_limit`. Sign-in and reset answers must not reveal whether an email has an account.
- Local reset emails arrive in the local mail catcher that `supabase status` names. Use it to test the whole reset flow.
- An order number that belongs to someone else gives 404.

## C. Admin
Files you own: `src/app/[locale]/admin/**`, `src/components/admin/**`, `src/components/ui/**` except `button.tsx`, `src/server/admin/**`, `src/lib/i18n/admin.ts`, `tests/e2e/admin.spec.ts`. The lead builds the overview and analytics screens: leave `src/app/[locale]/admin/(panel)/page.tsx`, `src/app/[locale]/admin/(panel)/analytics/**`, `src/components/analytics/**` and `src/lib/analytics/**` alone, and link to them in the navigation.

The dashboard has its own look: calm, dense, practical. Same fonts and colours, white and light grey, tables first, no pictures as decoration. shadcn/ui components are allowed (`npx shadcn@4 add ...`; check they work in right-to-left).

1. **Access**: `admin/login` (email and password), `admin/demo` (a page that explains the demo and has one button; a server action signs in with `DEMO_ADMIN_EMAIL` and `DEMO_ADMIN_PASSWORD` from the server environment, rate limited; if they are missing, say the demo is not set up). `admin/(panel)/layout.tsx` checks `getViewer()` for `admin` or `demo_admin`, otherwise redirects to `admin/login`. `noindex`. Sidebar on desktop, dialog on phones, language switch, sign out, link to the store.
2. **Demo admin**: a visible line says "read-only demo with sample data". Every control that writes is disabled with the reason, and every server action refuses with `read_only` before touching the database.
3. **Orders**: list with status filter, search by number, name or phone, period, pagination, all in the URL. Demo rows carry a small "demo" mark for the real admin. Details: items, money, customer, timeline, notes, only the allowed next statuses (`allowed_next_status`), confirmation for cancel and refund, a "return items to stock" choice for refunds. Through `admin_set_order_status`.
4. **Products**: list with search, category, status; create and edit: both languages, category, tagline, description, specifications editor (four fields per row), attributes used by the assistant (memory, storage, graphics, weight, battery, screen, uses) by category, featured, visible, versions with SKU, price, earlier price and cost (cost writes a new `product_cost_history` row), images uploaded to the `product-images` bucket (type and size checked on the server, order, alternative text). Hiding instead of deleting when a product has orders. A new version also needs an `inventory` row: admins may insert one with quantity 0, then stock goes in through `admin_adjust_stock`.
5. **Inventory**: stock per version with threshold, low and out-of-stock filters, adjust with a reason and note through `admin_adjust_stock`, movement history.
6. **Coupons**: list, create, edit, turn off, usage. Validation in line with the table's checks.
7. **Settings**: delivery, returns and warranty, store contact, assistant on or off and its suggested questions. Each group validated with Zod and saved as one JSON value.
8. After any write, call `revalidatePath("/", "layout")` so the storefront shows it at once.
9. **Activity log** for the real admin: who changed what and when, from `audit_log`.
