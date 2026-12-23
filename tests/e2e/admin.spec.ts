import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { expect, test, type Browser, type Locator, type Page } from "@playwright/test";
import { parse } from "../../scripts/env-file";

const env = parse(readFileSync(".env.local", "utf8"));
const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });

// A 1x1 PNG.
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");

type Saved = Awaited<ReturnType<Awaited<ReturnType<Browser["newContext"]>>["storageState"]>>;

async function signInAdmin(page: Page) {
  await page.goto("/en/admin/login");
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Email").fill(env.ADMIN_EMAIL);
  await page.getByLabel("Password").fill(env.ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(/\/en\/admin$/);
}

async function open(page: Page, path: string) {
  await page.goto(path);
  // Forms answer only once the page is interactive.
  await page.waitForLoadState("networkidle");
}

const panel = (page: Page, heading: string) => page.locator("section").filter({ has: page.getByRole("heading", { name: heading, exact: true }) });
const field = (scope: Page | Locator, label: string) => scope.getByLabel(label, { exact: true });
const noSideScroll = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);

async function placeOrder(variant: string, quantity: number) {
  const cart = await db.from("carts").insert({}).select("token").single();
  if (cart.error) throw cart.error;
  await db.rpc("cart_set_item", { p_token: cart.data.token, p_variant: variant, p_quantity: quantity });
  const r = await db.rpc("place_order", {
    p_token: cart.data.token, p_user: null, p_method: "standard", p_payment: "cod", p_idempotency: crypto.randomUUID(), p_locale: "en", p_expected_total: null,
    p_contact: { full_name: "E2E Admin Test", phone: "01000000001", governorate: "Cairo", city: "Nasr City", street: "1 Test Street" },
  });
  if (r.error || !r.data?.ok) throw new Error(`place_order: ${r.error?.message ?? JSON.stringify(r.data)}`);
  return r.data as { id: string; number: string };
}

const stockOf = async (variant: string) => (await db.from("inventory").select("quantity").eq("variant_id", variant).single()).data?.quantity;
const statusOf = async (order: string) => (await db.from("orders").select("status").eq("id", order).single()).data?.status;

test.describe("access", () => {
  test("guests are sent to sign in and mistakes are explained", async ({ page }) => {
    await open(page, "/en/admin/orders");
    await expect(page).toHaveURL(/\/en\/admin\/login$/);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);

    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByText("Fill in this field.")).toHaveCount(2);
    await expect(page.getByLabel("Email")).toBeFocused();

    await page.getByLabel("Email").fill(env.ADMIN_EMAIL);
    await page.getByLabel("Password").fill("not-the-password");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "not right" })).toBeVisible();
    await noSideScroll(page);
  });

  test("a customer account is refused", async ({ page }) => {
    const email = `e2e-customer-${Date.now()}@example.test`, password = "Customer-pass-123";
    const made = await db.auth.admin.createUser({ email, password, email_confirm: true });
    if (made.error) throw made.error;
    try {
      await open(page, "/en/admin/login");
      await page.getByLabel("Email").fill(email);
      await page.getByLabel("Password").fill(password);
      await page.getByRole("button", { name: "Sign in" }).click();
      await expect(page.getByRole("alert").filter({ hasText: "no access" })).toBeVisible();
      await open(page, "/en/admin/orders");
      await expect(page).toHaveURL(/\/admin\/login$/);
    } finally {
      await db.auth.admin.deleteUser(made.data.user.id);
    }
  });

  test("the demo account reads sample data and can change nothing", async ({ page, baseURL }) => {
    await open(page, "/en/admin/demo");
    await page.getByRole("button", { name: "Open the demo" }).click();
    await page.waitForURL(/\/en\/admin$/);
    await open(page, "/en/admin/orders?status=pending");
    await expect(page.getByText("read-only demo with sample data")).toBeVisible();
    await expect(page.locator("tbody tr").first()).toBeVisible();

    await page.locator("tbody tr").first().getByRole("link").click();
    const confirm = page.getByRole("button", { name: "Confirm order" });
    await expect(confirm).toBeDisabled();
    await expect(page.getByRole("button", { name: "Cancel order" })).toBeDisabled();
    await expect(page.getByText("The demo account can only read, so saving is turned off.").first()).toBeVisible();
    const id = page.url().split("/").pop()!;

    // Switch the controls back on by hand: the server has to refuse on its own.
    await page.waitForLoadState("networkidle");
    await page.evaluate(() => document.querySelectorAll("fieldset[disabled], button[disabled]").forEach((el) => el.removeAttribute("disabled")));
    await confirm.click();
    await expect(page.getByRole("alert").filter({ hasText: "Nothing was changed" })).toBeVisible();
    expect(await statusOf(id)).toBe("pending");

    const upload = await page.request.post("/en/admin/upload", { headers: { origin: baseURL! }, multipart: { product: crypto.randomUUID(), file: { name: "a.png", mimeType: "image/png", buffer: png } } });
    expect(upload.status()).toBe(403);
    expect(await upload.json()).toEqual({ ok: false, error: "read_only" });

    await open(page, "/en/admin/activity");
    await expect(page.getByText("Only the store admin can see the activity log.")).toBeVisible();
    await noSideScroll(page);
  });
});

test.describe.serial("the owner runs the store", () => {
  const tag = `${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;
  const slug = `e2e-${tag}`, sku = `E2E-${tag}`.toUpperCase(), code = `E2E${tag}`.toUpperCase().slice(0, 24), name = `E2E Laptop ${tag}`;
  let session: Saved;
  let startedAt = "";
  let product = "", variant = "";
  const orders: string[] = [];

  test.beforeAll(async ({ browser }) => {
    startedAt = new Date().toISOString();
    const context = await browser.newContext({ baseURL: "http://localhost:3000" });
    await signInAdmin(await context.newPage());
    session = await context.storageState();
    await context.close();
  });
  test.beforeEach(async ({ context }) => {
    await context.addCookies(session.cookies);
  });

  test.afterAll(async () => {
    if (orders.length) await db.from("orders").delete().in("id", orders);
    const made = (await db.from("products").select("id, product_images(path), product_variants(id)").eq("slug", slug).maybeSingle()).data;
    const coupon = (await db.from("coupons").select("id").eq("code", code).maybeSingle()).data;
    // Pictures and costs are logged under their own ids, so find them before the product goes.
    const logged: string[] = [];
    if (made) {
      for (const [entity, key, id] of [["product_images", "product_id", made.id], ...(made.product_variants as { id: string }[]).map((v) => ["product_cost_history", "variant_id", v.id])]) {
        const rows = await db.from("audit_log").select("entity_id").eq("entity", entity).eq(`changes->>${key}`, id);
        logged.push(...(rows.data ?? []).map((r) => r.entity_id as string));
      }
      const files = (made.product_images as { path: string }[]).map((i) => i.path.split("/product-images/")[1]).filter(Boolean);
      if (files.length) await db.storage.from("product-images").remove(files);
      await db.from("products").delete().eq("id", made.id);
    }
    if (coupon) await db.from("coupons").delete().eq("id", coupon.id);
    const ids = [...logged, made?.id, coupon?.id, ...orders, ...((made?.product_variants ?? []) as { id: string }[]).map((v) => v.id)].filter((x): x is string => !!x);
    if (ids.length) await db.from("audit_log").delete().in("entity_id", ids);
    await db.from("audit_log").delete().eq("entity", "store_settings").eq("entity_id", "store").gte("created_at", startedAt);
  });

  test("creates a product, which starts hidden", async ({ page }) => {
    await open(page, "/en/admin/products/new");
    await page.getByRole("button", { name: "Create product" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Some fields need fixing" })).toBeVisible();
    await expect(field(page, "Name (Arabic)")).toBeFocused();

    await field(page, "Name (Arabic)").fill("لابتوب اختبار");
    await field(page, "Name (English)").fill(name);
    await field(page, "Product address").fill(slug);
    await field(page, "Category").selectOption({ label: "Laptops" });
    await field(page, "SKU").fill("NA14-512");
    await field(page, "Version name (Arabic)").fill("512 جيجابايت");
    await field(page, "Version name (English)").fill("512 GB");
    await field(page, "Price (EGP)").fill("20000");
    await field(page, "Earlier price (optional)").fill("19000");
    await field(page, "Unit cost (EGP)").fill("abc");
    await page.getByRole("button", { name: "Create product" }).click();
    await expect(page.getByText("Enter a number without symbols.")).toBeVisible();
    await field(page, "Unit cost (EGP)").fill("15000");
    await page.getByRole("button", { name: "Create product" }).click();
    await expect(page.getByText("The earlier price must be higher than the price.")).toBeVisible();

    await field(page, "Earlier price (optional)").fill("22000");
    await page.getByRole("button", { name: "Create product" }).click();
    await expect(page.getByText("Another version already uses this SKU.")).toBeVisible();
    expect((await db.from("products").select("id").eq("slug", slug)).data).toHaveLength(0);
    expect((await db.from("audit_log").select("id").eq("entity", "products").eq("changes->>slug", slug)).data).toHaveLength(0);

    await field(page, "SKU").fill(sku);
    await page.getByRole("button", { name: "Create product" }).click();
    await page.waitForURL(/\/admin\/products\/[0-9a-f-]{36}$/);
    product = page.url().split("/").pop()!;
    await expect(page.getByText("This product is hidden. Customers cannot see it.")).toBeVisible();

    const row = await db.from("product_variants").select("id, inventory(quantity), product_cost_history(unit_cost)").eq("product_id", product).single();
    variant = row.data!.id;
    expect(row.data!.inventory).toMatchObject({ quantity: 0 });
    expect(row.data!.product_cost_history).toEqual([{ unit_cost: 15000 }]);
  });

  test("uploads pictures and refuses the wrong files", async ({ page, baseURL }) => {
    await open(page, `/en/admin/products/${product}`);
    const file = page.getByLabel("Choose a picture");
    const submit = page.getByRole("button", { name: "Upload picture" });

    await submit.click();
    await expect(page.getByRole("alert").filter({ hasText: "Choose a picture." })).toBeVisible();
    await file.setInputFiles({ name: "notes.png", mimeType: "image/png", buffer: Buffer.from("this is not a picture") });
    await submit.click();
    await expect(page.getByRole("alert").filter({ hasText: "must be a JPG, PNG, WebP or AVIF" })).toBeVisible();

    const big = Buffer.concat([png, Buffer.alloc(5 * 1024 * 1024)]);
    const tooBig = await page.request.post("/en/admin/upload", { headers: { origin: baseURL! }, multipart: { product, file: { name: "big.png", mimeType: "image/png", buffer: big } } });
    expect(tooBig.status()).toBe(413);
    const elsewhere = await page.request.post("/en/admin/upload", { headers: { origin: "https://example.com" }, multipart: { product, file: { name: "a.png", mimeType: "image/png", buffer: png } } });
    expect(elsewhere.status()).toBe(403);

    for (const alt of ["First test picture", "Second test picture"]) {
      await file.setInputFiles({ name: "a.png", mimeType: "image/png", buffer: png });
      await page.locator('form[enctype="multipart/form-data"]').getByLabel("Picture description (English)").fill(alt);
      await submit.click();
      await expect(page.getByRole("img", { name: alt })).toBeVisible();
    }
    await page.getByRole("button", { name: "Move earlier: Picture 2" }).click();
    await expect(page.getByRole("listitem", { name: "Picture 1" }).getByRole("img")).toHaveAttribute("alt", "Second test picture");

    await page.getByRole("listitem", { name: "Picture 2" }).getByRole("button", { name: "Remove picture" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Remove picture" }).click();
    await expect(page.getByRole("listitem", { name: "Picture 2" })).toHaveCount(0);
    const left = await db.from("product_images").select("path, alt_en").eq("product_id", product);
    expect(left.data).toHaveLength(1);
    expect((await page.request.get(left.data![0].path)).ok()).toBe(true);
    await noSideScroll(page);
  });

  test("saves specifications and assistant details, then shows the product in the store", async ({ page, browser, baseURL }) => {
    await open(page, `/en/admin/products/${product}`);
    const specs = panel(page, "Specifications");
    await specs.getByRole("button", { name: "Add a specification" }).click();
    await field(specs, "Name (Arabic)").fill("الذاكرة");
    await specs.getByRole("button", { name: "Save specifications" }).click();
    await expect(specs.getByText("This field is required.")).toHaveCount(3);
    await field(specs, "Name (English)").fill("Memory");
    await field(specs, "Value (Arabic)").fill("16 جيجابايت");
    await field(specs, "Value (English)").fill("16 GB");
    await specs.getByRole("button", { name: "Save specifications" }).click();
    await expect(specs.getByRole("status")).toHaveText("Saved.");

    const facts = panel(page, "Assistant details");
    await field(facts, "Memory (GB)").fill("١٦");
    await field(facts, "Weight (kg)").fill("1.3");
    await facts.getByLabel("Study").check();
    await facts.getByRole("button", { name: "Save assistant details" }).click();
    await expect(facts.getByRole("status")).toHaveText("Saved.");

    const basics = panel(page, "Basics");
    await basics.getByLabel("Visible in the store").check();
    await basics.getByRole("button", { name: "Save Basics" }).click();
    await expect(basics.getByRole("status")).toHaveText("Saved.");

    const saved = await db.from("products").select("specs, attributes, is_active").eq("id", product).single();
    expect(saved.data).toMatchObject({ is_active: true, specs: [{ k_en: "Memory", v_en: "16 GB" }], attributes: { ram: 16, kg: 1.3, uses: ["study"] } });

    const visitor = await browser.newPage({ baseURL });
    await open(visitor, `/en/product/${slug}`);
    await expect(visitor.getByRole("heading", { level: 1, name })).toBeVisible();
    await visitor.close();
  });

  test("changes stock with a reason and keeps the history", async ({ page }) => {
    await open(page, "/en/admin/inventory?state=out");
    await page.getByRole("link", { name, exact: true }).click();
    await page.waitForURL(new RegExp(`/admin/inventory/${variant}$`));
    await page.waitForLoadState("networkidle");
    const adjust = panel(page, "Change the quantity");
    await field(adjust, "Quantity").fill("10");
    await field(adjust, "Note (optional)").fill("e2e delivery");
    await adjust.getByRole("button", { name: "Record the change" }).click();
    await expect(page.getByTestId("on-hand")).toHaveText("10");

    await field(adjust, "Reason").selectOption("damage");
    await field(adjust, "Quantity").fill("11");
    await adjust.getByRole("button", { name: "Record the change" }).click();
    await expect(adjust.getByText("That is more than the stock on hand.")).toBeVisible();

    await field(adjust, "Reason").selectOption("correction");
    await field(adjust, "Quantity").fill("2");
    await adjust.getByRole("button", { name: "Record the change" }).click();
    await expect(adjust.getByText("This field is required.")).toBeVisible();
    await adjust.getByLabel("Removes units").check();
    await adjust.getByRole("button", { name: "Record the change" }).click();
    await expect(page.getByTestId("on-hand")).toHaveText("8");
    await expect(panel(page, "Stock movements").getByText("e2e delivery")).toBeVisible();

    const level = panel(page, "Alert at");
    await field(level, "Alert at").fill("9");
    await level.getByRole("button", { name: "Save alert level" }).click();
    await expect(page.getByText("Running low").first()).toBeVisible();
    await noSideScroll(page);
  });

  test("moves an order only along the allowed steps and returns stock on refund", async ({ page }) => {
    const order = await placeOrder(variant, 2);
    orders.push(order.id);
    expect(await stockOf(variant)).toBe(6);

    await open(page, `/en/admin/orders?q=${order.number}`);
    await page.getByRole("link", { name: order.number }).click();
    await page.waitForURL(new RegExp(order.id));
    await page.waitForLoadState("networkidle");
    await expect(page.getByRole("button", { name: "Mark delivered" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Refund" })).toHaveCount(0);

    for (const [button, status] of [["Confirm order", "confirmed"], ["Start preparing", "processing"], ["Hand to courier", "shipped"], ["Mark delivered", "delivered"]]) {
      await page.getByRole("button", { name: button }).click();
      await expect.poll(() => statusOf(order.id)).toBe(status);
    }

    await page.getByRole("button", { name: "Refund" }).click();
    const dialog = page.getByRole("dialog", { name: `Record a refund for order ${order.number}?` });
    await dialog.getByRole("button", { name: "Yes, record the refund" }).click();
    await expect(dialog.getByText("This field is required.")).toBeVisible();
    await dialog.getByLabel("Came back in good shape, add them to stock").check();
    await dialog.getByRole("button", { name: "Yes, record the refund" }).click();
    await expect(page.getByText("This order is finished.")).toBeVisible();
    expect(await statusOf(order.id)).toBe("refunded");
    expect(await stockOf(variant)).toBe(8);
    await expect(page.getByText("Returned to stock")).toBeVisible();
    await noSideScroll(page);
  });

  test("refuses a step that someone else already took, and cancels after asking", async ({ page }) => {
    const order = await placeOrder(variant, 1);
    orders.push(order.id);
    await open(page, `/en/admin/orders/${order.id}`);

    const second = await page.context().newPage();
    await open(second, `/en/admin/orders/${order.id}`);
    await second.getByRole("button", { name: "Confirm order" }).click();
    await expect.poll(() => statusOf(order.id)).toBe("confirmed");
    await second.close();

    await page.getByRole("button", { name: "Confirm order" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "changed somewhere else" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Start preparing" })).toBeVisible();

    await page.getByRole("button", { name: "Cancel order" }).click();
    const dialog = page.getByRole("dialog", { name: `Cancel order ${order.number}?` });
    await dialog.getByRole("button", { name: "Go back" }).click();
    expect(await statusOf(order.id)).toBe("confirmed");
    await page.getByRole("button", { name: "Cancel order" }).click();
    await dialog.getByLabel("Reason").fill("e2e cancel");
    await dialog.getByRole("button", { name: "Yes, cancel it" }).click();
    await expect.poll(() => statusOf(order.id)).toBe("cancelled");
    await expect(page.getByText("e2e cancel")).toBeVisible();
    expect(await stockOf(variant)).toBe(8);

    await open(page, `/en/admin/products/${product}`);
    await expect(page.getByText("This product has orders, so it cannot be deleted.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Delete this product" })).toHaveCount(0);
  });

  test("creates a coupon and turns it off", async ({ page }) => {
    await open(page, "/en/admin/coupons/new");
    await field(page, "Code").fill("ZIRR10");
    await field(page, "Discount value").fill("95");
    await field(page, "Starts (optional)").fill("2027-01-10T10:00");
    await field(page, "Ends (optional)").fill("2027-01-09T10:00");
    await page.getByRole("button", { name: "Create coupon" }).click();
    await expect(page.getByText("The largest percentage is 90.")).toBeVisible();
    await expect(page.getByText("The end must be after the start.")).toBeVisible();

    await field(page, "Discount value").fill("12");
    await field(page, "Ends (optional)").fill("2027-07-09T10:00");
    await page.getByRole("button", { name: "Create coupon" }).click();
    await expect(page.getByText("A coupon with this code already exists.")).toBeVisible();

    await field(page, "Code").fill(code.toLowerCase());
    await page.getByRole("button", { name: "Create coupon" }).click();
    await page.waitForURL(/\/admin\/coupons$/);
    await page.waitForLoadState("networkidle");
    const row = await db.from("coupons").select("value, starts_at, is_active").eq("code", code).single();
    // 10:00 in Cairo, which is two hours ahead of UTC in January.
    expect(row.data).toMatchObject({ value: 12, is_active: true });
    expect(new Date(row.data!.starts_at).toISOString()).toBe("2027-01-10T08:00:00.000Z");

    await page.getByRole("button", { name: `Turn off ${code}` }).click();
    await expect(page.getByRole("button", { name: `Turn on ${code}` })).toBeVisible();
    expect((await db.from("coupons").select("is_active").eq("code", code).single()).data?.is_active).toBe(false);
    await noSideScroll(page);
  });

  test("saves settings and the store shows them", async ({ page }) => {
    const before = (await db.from("store_settings").select("value").eq("key", "store").single()).data!.value;
    try {
      await open(page, "/en/admin/settings");
      const assistant = panel(page, "Shopping assistant");
      await field(assistant, "Suggested questions (English)").fill("x".repeat(121));
      await assistant.getByRole("button", { name: "Save Shopping assistant" }).click();
      await expect(assistant.getByText("This text is too long.")).toBeVisible();
      const store = panel(page, "Store contact");
      await field(store, "Support email").fill("not-an-email");
      await store.getByRole("button", { name: "Save Store contact" }).click();
      await expect(store.getByText("Enter a valid email address.")).toBeVisible();
      await field(store, "Support email").fill("e2e-support@example.test");
      await store.getByRole("button", { name: "Save Store contact" }).click();
      await expect(store.getByRole("status")).toHaveText("Saved.");
      expect((await db.from("store_settings").select("value").eq("key", "store").single()).data!.value).toEqual({ ...before, support_email: "e2e-support@example.test" });
    } finally {
      await db.from("store_settings").update({ value: before }).eq("key", "store");
    }
    await noSideScroll(page);
  });

  test("records who changed what, in both languages", async ({ page }) => {
    await open(page, "/en/admin/activity");
    await expect(page.getByText("Support email: empty → e2e-support@example.test").first()).toBeVisible();
    await expect(page.getByRole("link", { name: code }).first()).toBeVisible();
    await noSideScroll(page);
    await open(page, "/ar/admin/activity");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("سجل التعديلات");
    await noSideScroll(page);
  });

  test("signs out", async ({ page, isMobile }) => {
    await open(page, "/en/admin/orders");
    if (isMobile) await page.getByRole("button", { name: "Menu" }).click();
    await page.getByRole("button", { name: "Sign out" }).click();
    await page.waitForURL(/\/admin\/login$/);
    await open(page, "/en/admin/orders");
    await expect(page).toHaveURL(/\/admin\/login$/);
  });
});
