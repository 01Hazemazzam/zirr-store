import { createHash, randomUUID } from "node:crypto";
import { createServerClient } from "@supabase/ssr";
import { expect, test, type Page } from "@playwright/test";
import { customer, env, must, product, system } from "../db/helpers";

// Everything a test makes is remembered here and removed afterwards. Seeded products are only looked at.
const made = { products: [] as string[], coupons: [] as string[], users: [] as string[], carts: [] as string[] };
let ip = "";
let errors: string[] = [];

test.beforeEach(async ({ context, page }) => {
  // Each test is its own visitor, so the order rate limit never carries over between runs.
  ip = `10.${rand()}.${rand()}.${rand()}`;
  await context.setExtraHTTPHeaders({ "x-forwarded-for": ip });
  errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
});

test.afterEach(async ({ context }) => {
  const cart = (await context.cookies()).find((c) => c.name === "cart")?.value;
  if (cart) made.carts.push(cart);
  expect(errors, "uncaught errors in the page").toEqual([]);
});

test.afterAll(async () => {
  if (made.products.length) {
    const lines = await must(system.from("order_items").select("order_id").in("product_id", made.products));
    const orders = [...new Set((lines as { order_id: string }[]).map((l) => l.order_id))];
    if (orders.length) {
      await must(system.from("inventory_movements").delete().in("order_id", orders));
      await must(system.from("orders").delete().in("id", orders));
    }
    await must(system.from("products").delete().in("id", made.products));
  }
  if (made.coupons.length) await must(system.from("coupons").delete().in("code", made.coupons));
  if (made.carts.length) await must(system.from("carts").delete().in("token", made.carts));
  for (const id of made.users) await system.auth.admin.deleteUser(id);
});

const rand = () => Math.floor(Math.random() * 250) + 1;

async function thing(quantity: number, price = 1000) {
  const p = await product(quantity, price);
  made.products.push(p.id);
  return p;
}

async function coupon(perCustomer: number | null = null) {
  const code = `E2E${randomUUID().slice(0, 8).toUpperCase()}`;
  await must(system.from("coupons").insert({ code, type: "percent", value: 10, min_order: 500, per_customer_limit: perCustomer }));
  made.coupons.push(code);
  return code;
}

/** Signs the browser in the same way the server would, by giving it the session cookies. */
async function signInBrowser(page: Page, email: string, password: string) {
  const jar: { name: string; value: string }[] = [];
  const db = createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    cookies: { getAll: () => [], setAll: (all) => { jar.push(...all.filter((c) => c.value)); } },
  });
  const { error } = await db.auth.signInWithPassword({ email, password });
  if (error) throw error;
  await expect.poll(() => jar.length).toBeGreaterThan(0);
  await page.context().addCookies(jar.map((c) => ({ name: c.name, value: c.value, url: "http://localhost:3000" })));
}

async function newCustomer(page: Page) {
  const who = await customer();
  made.users.push(who.id);
  const email = (await who.db.auth.getUser()).data.user!.email!;
  await signInBrowser(page, email, "correct-horse-9");
  return { id: who.id, email };
}

async function addToCart(page: Page, slug: string, locale = "en") {
  await page.goto(`/${locale}/product/${slug}`);
  await page.getByRole("button", { name: locale === "ar" ? "ضيف للسلة" : "Add to cart", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: locale === "ar" ? "اتضاف للسلة" : "Added to your cart" })).toBeVisible();
}

async function fillContact(page: Page, phone = "010 1234 5678") {
  await page.getByLabel("Full name").fill("Test Person");
  await page.getByLabel("Mobile number").fill(phone);
  await page.getByLabel("Governorate").selectOption("Cairo");
  await page.getByLabel("City or district").fill("Nasr City");
  await page.getByLabel("Street, building and flat").fill("1 Test Street");
}

const place = (page: Page) => page.getByRole("button", { name: "Place order" });
const ordersOf = async (productId: string) => (await must(system.from("order_items").select("order_id").eq("product_id", productId))) as { order_id: string }[];
const summary = (page: Page) => page.locator("section[aria-labelledby=review]");

/** The store's main hides sideways overflow, so page width alone would not show a clipped layout. */
async function expectNothingClipped(page: Page) {
  const clipped = await page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    return [...document.querySelectorAll("main *")].filter((el) => {
      const r = el.getBoundingClientRect();
      if (!r.width || (r.right <= width + 1 && r.left >= -1) || el.closest(".sr-only")) return false;
      for (let p = el.parentElement; p && p.tagName !== "MAIN"; p = p.parentElement) if (getComputedStyle(p).overflowX !== "visible") return false;
      return true;
    }).map((el) => `${el.tagName} ${el.getAttribute("class")}`);
  });
  expect(clipped).toEqual([]);
}

test.describe("catalog", () => {
  test("search, filters and sort live in the address and survive reload and back", async ({ page }, info) => {
    const phone = info.project.name === "phone";
    await page.goto("/en/shop/laptops");
    await expect(page.getByRole("heading", { level: 1, name: "Laptops" })).toBeVisible();

    if (phone) await page.getByRole("button", { name: "Filters" }).click();
    const filters = phone ? page.getByRole("dialog", { name: "Filters" }) : page.getByRole("complementary");
    await filters.getByLabel("To", { exact: true }).fill("٦٠٠٠٠");
    await filters.getByRole("button", { name: phone ? "Show results" : "Apply" }).click();
    await expect(page).toHaveURL(/\/en\/shop\/laptops\?max=60000$/);
    await expect(page.getByRole("heading", { name: "ROG Strix G15" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "MacBook Pro 14 M3" })).toHaveCount(0);

    await page.getByLabel("Sort by").selectOption("price_asc");
    await expect(page).toHaveURL(/max=60000&sort=price_asc/);
    await page.reload();
    await expect(page.getByLabel("Sort by")).toHaveValue("price_asc");
    // Other products may exist in a shared database, so compare the two seeded ones: 38,900 comes before 59,900.
    const names = await page.getByRole("main").getByRole("heading", { level: 3 }).allTextContents();
    expect(names.indexOf("MacBook Air 13 M2")).toBeGreaterThan(-1);
    expect(names.indexOf("MacBook Air 13 M2")).toBeLessThan(names.indexOf("ROG Strix G15"));

    await page.goBack();
    await expect(page).toHaveURL(/\?max=60000$/);
    await expect(page.getByLabel("Sort by")).toHaveValue("popular");

    await page.getByRole("searchbox", { name: "Search products" }).fill("rog");
    await page.getByRole("searchbox", { name: "Search products" }).press("Enter");
    await expect(page).toHaveURL(/q=rog&max=60000/);
    await expect(page.getByRole("status").filter({ hasText: "1 product" })).toBeVisible();
    await expectNothingClipped(page);
  });

  test("an empty result says what to do, and clearing brings products back", async ({ page }) => {
    await page.goto("/en/shop?q=zzzzzzzz&sale=1");
    await expect(page.getByText("Nothing matches these filters")).toBeVisible();
    await page.getByRole("button", { name: "Ask the assistant", exact: true }).last().click();
    await expect(page.getByRole("dialog", { name: "Zirr assistant" })).toBeVisible();
    await page.keyboard.press("Escape");
    await page.getByRole("main").getByRole("link", { name: "Clear filters" }).last().click();
    await expect(page).toHaveURL(/\/en\/shop$/);
    await expect(page.getByRole("status").filter({ hasText: /\d+ products/ })).toBeVisible();
  });

  test("pages, a page past the end, unknown category and focus on search", async ({ page }) => {
    await page.goto("/en/shop");
    await page.getByRole("link", { name: "Page 2" }).click();
    await expect(page).toHaveURL(/page=2/);
    await expect(page.getByRole("link", { name: "Page 2" })).toHaveAttribute("aria-current", "page");

    await page.goto("/en/shop?page=99&sort=newest");
    await expect(page).toHaveURL(/\/en\/shop\?sort=newest$/);

    await page.goto("/en/shop?focus=search");
    await expect(page.getByRole("searchbox", { name: "Search products" })).toBeFocused();
    await expect(page).toHaveURL(/\/en\/shop$/);

    expect((await page.goto("/en/shop/nothing-here"))?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "This page does not exist" })).toBeVisible();
    await expect(page).toHaveTitle(/This page does not exist/);
    expect((await page.goto("/ar/nothing/at/all"))?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "الصفحة دي مش موجودة" })).toBeVisible();
  });
});

test.describe("product", () => {
  test("choosing a version changes price and address, and adding updates the cart number", async ({ page }) => {
    await page.goto("/en/product/macbook-air-13-m2");
    await page.getByRole("radio", { name: /512 GB/ }).check();
    await expect(page).toHaveURL(/\?v=MBA13M2-512/);
    await expect(page.getByText("Product code: MBA13M2-512")).toBeVisible();
    await page.reload();
    await expect(page.getByRole("radio", { name: /512 GB/ })).toBeChecked();

    const data = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
    expect(data["@type"]).toBe("Product");
    expect(data.offers).toHaveLength(2);
    expect(data.aggregateRating).toBeUndefined();

    await page.getByRole("button", { name: "Increase quantity" }).click();
    await page.getByRole("button", { name: "Add to cart", exact: true }).click();
    await expect(page.getByRole("link", { name: "Cart (2)" })).toBeVisible();
    await expectNothingClipped(page);
  });

  test("gallery works from the keyboard", async ({ page }) => {
    await page.goto("/en/product/macbook-air-13-m2");
    await page.getByRole("list", { name: "Product pictures" }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("button", { name: "Picture 2 of 3" })).toHaveAttribute("aria-current", "true");
    await page.getByRole("button", { name: "Picture 3 of 3" }).click();
    await expect(page.getByRole("button", { name: "Picture 3 of 3" })).toHaveAttribute("aria-current", "true");
  });

  test("low stock shows a number, no stock blocks buying, hidden products are 404", async ({ page }) => {
    const p = await thing(3);
    await page.goto(`/en/product/${p.slug}`);
    await expect(page.getByText("Only 3 left")).toBeVisible();

    await must(system.from("inventory").update({ quantity: 0 }).eq("variant_id", p.variant));
    await page.reload();
    await expect(page.getByRole("button", { name: "Out of stock" })).toBeDisabled();

    await must(system.from("products").update({ is_active: false }).eq("id", p.id));
    expect((await page.reload())?.status()).toBe(404);
  });

  test("buy now goes to checkout", async ({ page }) => {
    const p = await thing(5);
    await page.goto(`/en/product/${p.slug}`);
    await page.getByRole("button", { name: "Buy now" }).click();
    await expect(page).toHaveURL(/\/en\/checkout$/);
    await expect(summary(page)).toContainText("Test");
  });

  test("the phone bar appears after the main button and leaves when you go back up", async ({ page }, info) => {
    test.skip(info.project.name !== "phone", "phones only");
    await page.goto("/en/product/macbook-air-13-m2");
    const bar = page.getByRole("button", { name: "Add to cart, MacBook Air 13 M2" });
    await expect(bar).toHaveCount(0);
    await page.getByRole("heading", { name: "Specifications" }).scrollIntoViewIfNeeded();
    await expect(bar).toBeVisible();
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await expect(bar).toHaveCount(0);
  });

  test("wishlist sends a guest to sign in and saves for a customer", async ({ page }) => {
    const p = await thing(5);
    await page.goto(`/en/product/${p.slug}`);
    await page.getByRole("button", { name: "Add to wishlist" }).click();
    await expect(page).toHaveURL(new RegExp(`/en/account/login\\?next=%2Fen%2Fproduct%2F${p.slug}`));

    await newCustomer(page);
    await page.goto(`/en/product/${p.slug}`);
    await page.getByRole("button", { name: "Add to wishlist" }).click();
    await expect(page.getByRole("button", { name: "In your wishlist" })).toHaveAttribute("aria-pressed", "true");
    await page.reload();
    await page.getByRole("button", { name: "In your wishlist" }).click();
    await expect(page.getByRole("button", { name: "Add to wishlist" })).toBeVisible();
  });
});

test.describe("cart", () => {
  test("quantity, remove with undo, coupon and free delivery", async ({ page }) => {
    const p = await thing(20, 1200);
    const code = await coupon();
    await addToCart(page, p.slug);
    await page.goto("/en/cart");
    await expect(page.getByText(/Add EGP\s3,800 more for free standard delivery\./)).toBeVisible();

    await page.getByRole("button", { name: "Increase quantity" }).click();
    await expect(page.getByRole("link", { name: "Cart (2)" })).toBeVisible();
    await expect(page.getByText(/Add EGP\s2,600 more/)).toBeVisible();

    await page.getByLabel("Coupon code").fill("NOPE-NOPE");
    await page.getByRole("button", { name: "Apply" }).click();
    await expect(page.getByText("This code is not valid or has not started yet.")).toBeVisible();
    await expect(page.getByLabel("Coupon code")).toBeFocused();
    await page.getByLabel("Coupon code").fill(code.toLowerCase());
    await page.getByRole("button", { name: "Apply" }).click();
    await expect(page.getByText(`Code ${code} applied`)).toBeVisible();
    // 2,400 less 10 percent, plus 75 delivery.
    await expect(page.getByText("EGP 2,235")).toBeVisible();
    await page.getByRole("button", { name: "Remove code" }).click();
    await expect(page.getByLabel("Coupon code")).toBeVisible();
    await expectNothingClipped(page);

    await page.getByRole("button", { name: "Remove Test from the cart" }).click();
    await expect(page.getByText("Your cart is empty")).toBeVisible();
    await expect(page.getByRole("link", { name: "Cart (0)" })).toBeVisible();
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(page.getByRole("link", { name: "Cart (2)" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Checkout" })).toBeVisible();
  });

  test("warns when stock dropped below the cart and offers the fix", async ({ page }) => {
    const p = await thing(5);
    await addToCart(page, p.slug);
    await page.goto("/en/cart");
    await page.getByRole("button", { name: "Increase quantity" }).click();
    await expect(page.getByRole("link", { name: "Cart (2)" })).toBeVisible();
    await page.getByRole("button", { name: "Increase quantity" }).click();
    await expect(page.getByRole("link", { name: "Cart (3)" })).toBeVisible();
    await must(system.from("inventory").update({ quantity: 1 }).eq("variant_id", p.variant));
    await page.reload();
    await expect(page.getByText("Only 1 available.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Checkout" })).toBeDisabled();
    await page.getByRole("button", { name: "Change to 1" }).click();
    await expect(page.getByRole("link", { name: "Checkout" })).toBeVisible();
  });
});

test.describe("checkout and order", () => {
  test("a guest sees field errors, then places one order even when pressing twice", async ({ page }) => {
    const p = await thing(10);
    await addToCart(page, p.slug);
    await page.goto("/en/checkout");
    await expect(page.getByText("Card payments are not available on this store.")).toBeVisible();

    await place(page).click();
    await expect(page.getByText("Enter your name (at least 2 letters).")).toBeVisible();
    await expect(page.getByLabel("Full name")).toBeFocused();
    await expect(page.getByLabel("Full name")).toHaveAttribute("aria-describedby", "full_name-error");

    await fillContact(page, "12345");
    await place(page).click();
    await expect(page.getByLabel("Mobile number")).toBeFocused();
    await expect(page.getByLabel("City or district")).toHaveValue("Nasr City");

    await page.getByLabel("Mobile number").fill("٠١٠ ١٢٣٤-٥٦٧٨");
    await page.getByRole("radio", { name: /Express delivery/ }).check();
    await expect(summary(page)).toContainText("EGP 1,150");
    await expectNothingClipped(page);
    await place(page).dblclick();

    await expect(page).toHaveURL(/\/en\/order\/[0-9a-f-]{36}$/);
    await expect(page.getByRole("heading", { level: 1, name: "Thank you, Test. Your order is in" })).toBeVisible();
    await expect(page.getByText(/ZR-\d+/)).toBeVisible();
    await expect(page.getByText("Cash on delivery, not collected yet")).toBeVisible();
    await expect(page.getByText("+201012345678")).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.getByRole("link", { name: "Cart (0)" })).toBeVisible();
    await expectNothingClipped(page);
    expect(await ordersOf(p.id)).toHaveLength(1);

    await page.goBack();
    await expect(page.getByText("Your cart is empty")).toBeVisible();
  });

  test("a price that changed during checkout is shown before anything is ordered", async ({ page }) => {
    const p = await thing(10, 6000);
    await addToCart(page, p.slug);
    await page.goto("/en/checkout");
    await fillContact(page);
    await must(system.from("product_variants").update({ price: 6500 }).eq("id", p.variant));
    await place(page).click();
    await expect(page.getByText("A price or the delivery fee changed.")).toBeVisible();
    await expect(summary(page)).toContainText("EGP 6,500");
    expect(await ordersOf(p.id)).toHaveLength(0);
    await place(page).click();
    await expect(page).toHaveURL(/\/en\/order\//);
  });

  test("stock taken by someone else is named and ordering waits for the cart to be fixed", async ({ page }) => {
    const p = await thing(10);
    await addToCart(page, p.slug);
    await page.goto("/en/checkout");
    await fillContact(page);
    await must(system.from("inventory").update({ quantity: 0 }).eq("variant_id", p.variant));
    await place(page).click();
    await expect(page.getByText("Test: no longer available")).toBeVisible();
    await expect(place(page)).toBeDisabled();
    await expect(page.getByLabel("City or district")).toHaveValue("Nasr City");
    expect(await ordersOf(p.id)).toHaveLength(0);
  });

  test("a one-time coupon cannot be reused with the same phone number", async ({ page }) => {
    const p = await thing(10);
    const code = await coupon(1);
    const phone = `0101${String(Date.now()).slice(-7)}`;
    for (const attempt of [1, 2]) {
      await addToCart(page, p.slug);
      await page.goto("/en/checkout");
      await page.getByLabel("Coupon code").fill(code);
      await page.getByRole("button", { name: "Apply" }).click();
      await expect(page.getByText(`Code ${code} applied`)).toBeVisible();
      await fillContact(page, phone);
      await place(page).click();
      if (attempt === 1) await expect(page).toHaveURL(/\/en\/order\//);
    }
    const alert = page.getByRole("alert").filter({ hasText: "You have already used this code." });
    await expect(alert).toBeFocused();
    await alert.getByRole("button", { name: "Remove code" }).click();
    await expect(summary(page)).toContainText("EGP 1,075");
    await place(page).click();
    await expect(page).toHaveURL(/\/en\/order\//);
    expect(await ordersOf(p.id)).toHaveLength(2);
  });

  test("too many orders from one address are refused", async ({ page }) => {
    const p = await thing(10);
    await addToCart(page, p.slug);
    await page.goto("/en/checkout");
    await fillContact(page);
    const key = `order:${createHash("sha256").update(ip).digest("hex").slice(0, 24)}`;
    for (let i = 0; i < 10; i++) await must(system.rpc("hit_rate_limit", { p_key: key, p_limit: 10, p_window_seconds: 3600 }));
    await place(page).click();
    await expect(page.getByText("Too many orders in a short time.")).toBeVisible();
    expect(await ordersOf(p.id)).toHaveLength(0);
  });

  test("a signed-in customer saves the address and finds it next time", async ({ page }) => {
    const p = await thing(10);
    const who = await newCustomer(page);

    await addToCart(page, p.slug);
    await page.goto("/en/checkout");
    await expect(page.getByLabel("Email")).toHaveValue(who.email);
    await expect(page.getByRole("link", { name: "Have an account? Sign in" })).toHaveCount(0);
    await fillContact(page);
    await page.getByLabel("Save this address to my account").check();
    await place(page).click();
    await expect(page.getByRole("link", { name: "See it in your account" })).toBeVisible();

    expect(await must(system.from("orders").select("user_id").eq("user_id", who.id))).toHaveLength(1);
    expect(await must(system.from("addresses").select("city, is_default").eq("user_id", who.id))).toEqual([{ city: "Nasr City", is_default: true }]);

    await addToCart(page, p.slug);
    await page.goto("/en/checkout");
    await expect(page.getByRole("radio", { name: /1 Test Street/ })).toBeChecked();
    await expect(page.getByLabel("City or district")).toHaveValue("Nasr City");
  });

  test("the shared demo account orders as a guest", async ({ page }) => {
    const p = await thing(10);
    await signInBrowser(page, env.DEMO_ADMIN_EMAIL, env.DEMO_ADMIN_PASSWORD);
    await addToCart(page, p.slug);
    await page.goto("/en/checkout");
    await fillContact(page);
    await expect(page.getByLabel("Save this address to my account")).toHaveCount(0);
    await place(page).click();
    await expect(page).toHaveURL(/\/en\/order\//);
    const [line] = await ordersOf(p.id);
    expect(await must(system.from("orders").select("user_id").eq("id", line.order_id).single())).toEqual({ user_id: null });
  });

  test("the whole path in Arabic", async ({ page }) => {
    const p = await thing(10);
    await addToCart(page, p.slug, "ar");
    await page.goto("/ar/cart");
    await page.getByRole("link", { name: "كمّل الطلب" }).click();
    await page.getByLabel("الاسم بالكامل").fill("Test Person");
    await page.getByLabel("رقم الموبايل").fill("01012345678");
    await page.getByLabel("المحافظة").selectOption({ label: "الجيزة" });
    await page.getByLabel("المدينة أو الحي").fill("الدقي");
    await page.getByLabel("الشارع ورقم العمارة والشقة").fill("١ شارع الاختبار");
    await page.getByRole("button", { name: "أكّد الطلب" }).click();
    await expect(page).toHaveURL(/\/ar\/order\//);
    await expect(page.getByRole("heading", { level: 1, name: "شكرًا يا Test، طلبك اتسجل" })).toBeVisible();
    await expect(page.getByText("الدقي، الجيزة")).toBeVisible();
    await expectNothingClipped(page);
  });

  test("a wrong order link is 404", async ({ page }) => {
    expect((await page.goto("/en/order/not-a-token"))?.status()).toBe(404);
    expect((await page.goto(`/en/order/${randomUUID()}`))?.status()).toBe(404);
  });
});

test("policies, about, sitemap and robots", async ({ page, request }) => {
  await page.goto("/en/policies");
  await expect(page.getByRole("heading", { level: 1, name: "Delivery and returns" })).toBeVisible();
  await expect(page.getByRole("row", { name: /Standard/ })).toContainText("EGP 75");
  await expect(page.getByRole("heading", { name: "Contact us" })).toHaveCount(0);
  await expectNothingClipped(page);

  await page.goto("/ar/about");
  await expect(page.getByRole("heading", { level: 1, name: "عن المشروع" })).toBeVisible();
  await expectNothingClipped(page);

  const map = await (await request.get("/sitemap.xml")).text();
  expect(map).toContain("/ar/product/macbook-air-13-m2");
  expect(map).not.toContain("/checkout");
  expect(await (await request.get("/robots.txt")).text()).toContain("Disallow: /ar/order/");
});
