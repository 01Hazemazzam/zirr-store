import { createHash, randomUUID } from "node:crypto";
import { createServerClient } from "@supabase/ssr";
import { expect, test, type Page } from "@playwright/test";
import { cart, env, guest, must, order, product, stock, system } from "../db/helpers";

// Every account here is made by the test and removed afterwards, including the stand-ins for the demo and owner roles.
const made = { emails: [] as string[], users: [] as string[], products: [] as string[], carts: [] as string[] };
const PASSWORD = "correct-horse-9";
let ip = "";
let errors: string[] = [];

const rand = () => Math.floor(Math.random() * 250) + 1;
const hash = (v: string) => createHash("sha256").update(v).digest("hex").slice(0, 24);
const newEmail = () => `acct-${randomUUID()}@test.local`;

test.beforeEach(async ({ context, page }) => {
  // Each test is its own visitor, so rate limits never carry over between runs.
  ip = `10.${rand()}.${rand()}.${rand()}`;
  await context.setExtraHTTPHeaders({ "x-forwarded-for": ip });
  errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
});

test.afterEach(async ({ context }) => {
  const guestCart = (await context.cookies()).find((c) => c.name === "cart")?.value;
  if (guestCart) made.carts.push(guestCart);
  expect(errors, "uncaught errors in the page").toEqual([]);
});

test.afterAll(async () => {
  if (made.emails.length) {
    const list = await system.auth.admin.listUsers({ perPage: 1000 });
    made.users.push(...list.data.users.filter((u) => made.emails.includes(u.email!)).map((u) => u.id));
  }
  // Orders first: deleting a person only detaches them.
  if (made.users.length) {
    const orders = (await must(system.from("orders").select("id").in("user_id", made.users))) as { id: string }[];
    if (orders.length) {
      const ids = orders.map((o) => o.id);
      await must(system.from("inventory_movements").delete().in("order_id", ids));
      await must(system.from("orders").delete().in("id", ids));
    }
  }
  if (made.products.length) await must(system.from("products").delete().in("id", made.products));
  if (made.carts.length) await must(system.from("carts").delete().in("token", made.carts));
  for (const id of made.users) await system.auth.admin.deleteUser(id);
});

async function person(role?: "admin" | "demo_admin") {
  const email = newEmail();
  const { data, error } = await system.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true, user_metadata: { full_name: "Test Person" } });
  if (error) throw error;
  made.users.push(data.user.id);
  if (role) await must(system.from("user_roles").insert({ user_id: data.user.id, role }));
  return { id: data.user.id, email };
}

/** Session cookies, the same ones the server would set. Replaces whoever was signed in. */
async function signInBrowser(page: Page, email: string) {
  const jar: { name: string; value: string }[] = [];
  const db = createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    cookies: { getAll: () => [], setAll: (all) => { jar.push(...all.filter((c) => c.value)); } },
  });
  const { error } = await db.auth.signInWithPassword({ email, password: PASSWORD });
  if (error) throw error;
  await expect.poll(() => jar.length).toBeGreaterThan(0);
  await page.context().clearCookies({ name: /^sb-/ });
  await page.context().addCookies(jar.map((c) => ({ name: c.name, value: c.value, url: "http://localhost:3000" })));
}

const passwordWorks = async (email: string, password: string) => !(await guest().auth.signInWithPassword({ email, password })).error;

async function thing(quantity = 10) {
  const p = await product(quantity, 1000);
  made.products.push(p.id);
  return p;
}

async function orderFor(userId: string, variant: string) {
  const token = await cart([[variant, 2]], userId);
  const placed = await order(token, userId);
  expect(placed.ok, placed.error).toBe(true);
  await must(system.from("carts").delete().eq("token", token));
  return placed;
}

/** What the dashboard does when it moves an order on: the status and its line in the timeline. */
async function ship(orderId: string) {
  await must(system.from("orders").update({ status: "shipped" }).eq("id", orderId));
  await must(system.from("order_events").insert({ order_id: orderId, from_status: "pending", to_status: "shipped" }));
}

/** Waits for React, so a click is handled by the page and not by the browser alone. */
async function open(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
}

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

async function signInForm(page: Page, email: string, password = PASSWORD) {
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}

const formError = (page: Page, text: string) => page.getByRole("alert").filter({ hasText: text });
const saved = (page: Page, text: string) => page.getByRole("status").filter({ hasText: text });

test.describe("access", () => {
  test("sign up keeps the guest cart, sign out drops it, sign in brings it back", async ({ page }) => {
    const p = await thing();
    const email = newEmail();
    made.emails.push(email);
    await open(page, `/en/product/${p.slug}`);
    await page.getByRole("button", { name: "Add to cart", exact: true }).click();
    await expect(page.getByRole("link", { name: "Cart (1)" })).toBeVisible();
    const token = (await page.context().cookies()).find((c) => c.name === "cart")!.value;

    await open(page, "/en/account/register?next=/en/checkout");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByText("Enter your name (at least 2 letters).")).toBeVisible();
    await expect(page.getByLabel("Full name")).toBeFocused();
    await expect(page.getByLabel("Full name")).toHaveAttribute("aria-describedby", "full_name-full_name-error");
    await page.getByLabel("Full name").fill("Nour Test");
    await page.getByLabel("Email", { exact: true }).fill(email);
    await page.getByLabel("Password", { exact: true }).fill("short");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByLabel("Password", { exact: true })).toBeFocused();
    await expect(page.getByLabel("Full name")).toHaveValue("Nour Test");
    await expectNothingClipped(page);
    await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
    await page.getByRole("button", { name: "Create account" }).click();

    await expect(page).toHaveURL("/en/checkout");
    await expect(page.getByLabel("Email")).toHaveValue(email);
    const claimed = (await must(system.from("carts").select("user_id").eq("token", token).single())) as { user_id: string | null };
    expect(claimed.user_id).not.toBeNull();

    await open(page, "/en/account");
    await expect(page.getByLabel("Full name")).toHaveValue("Nour Test");
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/en$/);
    await expect(page.getByRole("link", { name: "Cart (0)" })).toBeVisible();
    expect((await page.context().cookies()).filter((c) => c.name === "cart" || c.name.startsWith("sb-"))).toEqual([]);

    await open(page, "/en/account/login");
    await signInForm(page, email);
    await expect(page).toHaveURL(/\/en\/account$/);
    await expect(page.getByRole("link", { name: "Cart (1)" })).toBeVisible();
  });

  test("a wrong password and an unknown email answer the same", async ({ page }) => {
    const who = await person();
    await open(page, "/en/account/login");
    await signInForm(page, who.email, "not-the-password");
    await expect(formError(page, "The email or password is not correct.")).toBeFocused();
    await signInForm(page, newEmail(), "not-the-password");
    await expect(formError(page, "The email or password is not correct.")).toBeVisible();
    await expect(page).toHaveURL(/\/en\/account\/login$/);
  });

  test("private pages ask for sign-in and come back, and never leave the site", async ({ page }) => {
    const who = await person();
    for (const [path, next] of [["account", "account"], ["account/orders", "account%2Forders"], ["account/orders/ZR-1", "account%2Forders%2FZR-1"], ["account/wishlist", "account%2Fwishlist"], ["account/addresses", "account%2Faddresses"]]) {
      await page.goto(`/en/${path}`);
      await expect(page).toHaveURL(new RegExp(`/en/account/login\\?next=%2Fen%2F${next}$`));
    }
    await page.waitForLoadState("networkidle");
    await signInForm(page, who.email);
    await expect(page).toHaveURL(/\/en\/account\/addresses$/);
    await expect(page.getByRole("heading", { level: 1, name: "Addresses" })).toBeVisible();

    for (const bad of ["https://example.com/en", "//example.com/en", "/\\example.com", "/.//example.com", "/en/account/login"]) {
      await page.context().clearCookies();
      await open(page, `/en/account/login?next=${encodeURIComponent(bad)}`);
      await signInForm(page, who.email);
      await expect(page, bad).toHaveURL(/^http:\/\/localhost:3000\/en\/account$/);
    }
  });

  test("too many tries for one email are refused", async ({ page }) => {
    const who = await person();
    const key = `login:${hash(hash(ip) + who.email)}`;
    for (let i = 0; i < 10; i++) await must(system.rpc("hit_rate_limit", { p_key: key, p_limit: 10, p_window_seconds: 900 }));
    await open(page, "/en/account/login");
    await signInForm(page, who.email);
    await expect(formError(page, "Too many attempts")).toBeVisible();
  });

  test("password reset: same answer for any email, and the emailed link leads to a new password", async ({ page }) => {
    const who = await person();
    const sent = saved(page, "If an account exists for this email");
    await open(page, "/en/account/reset");
    for (const email of [who.email, newEmail()]) {
      await open(page, "/en/account/reset");
      await page.getByLabel("Email", { exact: true }).fill(email);
      await page.getByRole("button", { name: "Send the link" }).click();
      await expect(sent).toBeVisible();
    }

    await page.goto("/en/account/confirm?token_hash=nonsense&type=recovery");
    await expect(page).toHaveURL(/\/en\/account\/reset\?expired=1$/);
    await expect(formError(page, "That link does not work or has expired.")).toBeVisible();
    await page.goto("/en/account/new-password");
    await expect(page.getByText("open the link we emailed you")).toBeVisible();

    // The same one-time token the email would carry. Delivery itself is not tested here.
    const link = await system.auth.admin.generateLink({ type: "recovery", email: who.email });
    if (link.error) throw link.error;
    await open(page, `/en/account/confirm?token_hash=${link.data.properties.hashed_token}&type=recovery`);
    await expect(page).toHaveURL(/\/en\/account\/new-password$/);
    await page.getByLabel("New password").fill("a-new-password-7");
    await page.getByRole("button", { name: "Save password" }).click();
    await expect(saved(page, "Your password was changed")).toBeVisible();
    await expect(page.getByLabel("New password")).toHaveValue("");
    await expectNothingClipped(page);
    expect(await passwordWorks(who.email, "a-new-password-7")).toBe(true);
    expect(await passwordWorks(who.email, PASSWORD)).toBe(false);
  });

  test("a password sign-in cannot open the new-password page", async ({ page }) => {
    const who = await person();
    await signInBrowser(page, who.email);
    await page.goto("/en/account/new-password");
    await expect(page.getByText("open the link we emailed you")).toBeVisible();
    await expect(page.getByLabel("New password")).toHaveCount(0);
  });
});

test.describe("account", () => {
  test("profile and password", async ({ page }) => {
    const who = await person();
    await signInBrowser(page, who.email);
    await open(page, "/en/account");
    await expect(page.getByText(who.email)).toBeVisible();

    await page.getByLabel("Mobile number").fill("123");
    await page.getByRole("button", { name: "Save details" }).click();
    await expect(page.getByLabel("Mobile number")).toBeFocused();
    await page.getByLabel("Mobile number").fill("٠١٠ ١٢٣٤-٥٦٧٨");
    await page.getByLabel("Full name").fill("Salma Test");
    await page.getByRole("button", { name: "Save details" }).click();
    await expect(saved(page, "Saved")).toBeVisible();
    await page.reload();
    await page.waitForLoadState("networkidle");
    await expect(page.getByLabel("Mobile number")).toHaveValue("01012345678");
    await expect(page.getByLabel("Full name")).toHaveValue("Salma Test");

    await page.getByLabel("Mobile number").fill("");
    await page.getByRole("button", { name: "Save details" }).click();
    await expect.poll(async () => ((await must(system.from("profiles").select("phone").eq("id", who.id).single())) as { phone: string | null }).phone).toBeNull();

    await page.getByLabel("Current password").fill("not-the-password");
    await page.getByLabel("New password").fill("another-pass-8");
    await page.getByRole("button", { name: "Change password" }).click();
    await expect(page.getByText("That is not your current password.")).toBeVisible();
    await expect(page.getByLabel("Current password")).toBeFocused();
    expect(await passwordWorks(who.email, PASSWORD)).toBe(true);
    await page.getByLabel("Current password").fill(PASSWORD);
    await page.getByRole("button", { name: "Change password" }).click();
    await expect(saved(page, "Your password was changed")).toBeVisible();
    expect(await passwordWorks(who.email, "another-pass-8")).toBe(true);
    // Still signed in on this device.
    await page.reload();
    await expect(page.getByRole("heading", { level: 1, name: "Profile" })).toBeVisible();
    await expectNothingClipped(page);
  });

  test("addresses: add, edit, default, delete with a question first", async ({ page }) => {
    const who = await person();
    await signInBrowser(page, who.email);
    await open(page, "/en/account/addresses");
    await expect(page.getByText("No addresses yet")).toBeVisible();
    await page.getByRole("link", { name: "Add an address" }).click();

    const fill = async (label: string, street: string) => {
      await page.getByLabel("Address name").fill(label);
      await page.getByLabel("Full name").fill("Test Person");
      await page.getByLabel("Mobile number").fill("01012345678");
      await page.getByLabel("Governorate").selectOption("Cairo");
      await page.getByLabel("City or district").fill("Nasr City");
      await page.getByLabel("Street, building and flat").fill(street);
      await page.getByRole("button", { name: "Save address" }).click();
    };
    await page.getByRole("button", { name: "Save address" }).click();
    await expect(page.getByText("Choose a governorate.")).toBeVisible();
    await expectNothingClipped(page);
    await fill("Home", "1 Test Street");
    await expect(page).toHaveURL(/\/en\/account\/addresses$/);
    await expect(page.getByRole("heading", { name: "Home" })).toBeVisible();
    await page.getByRole("link", { name: "Add an address" }).click();
    await fill("Work", "2 Office Street");
    await expect(page).toHaveURL(/\/en\/account\/addresses$/);

    const rows = async () => (await must(system.from("addresses").select("label, is_default, street").eq("user_id", who.id).order("label"))) as { label: string; is_default: boolean; street: string }[];
    expect((await rows()).map((r) => r.is_default)).toEqual([true, false]);
    await page.getByRole("button", { name: "Make default" }).click();
    await expect.poll(async () => (await rows()).map((r) => r.is_default)).toEqual([false, true]);

    await page.getByRole("link", { name: "Edit address Home" }).click();
    await expect(page.getByLabel("Street, building and flat")).toHaveValue("1 Test Street");
    await expect(page.getByLabel("Governorate")).toHaveValue("Cairo");
    await page.getByLabel("Street, building and flat").fill("3 New Street");
    await page.getByRole("button", { name: "Save address" }).click();
    await expect(page.getByText("3 New Street")).toBeVisible();
    await expectNothingClipped(page);

    await page.getByRole("button", { name: "Delete address Work" }).click();
    const dialog = page.getByRole("dialog", { name: "Delete this address?" });
    await dialog.getByRole("button", { name: "No, keep it" }).click();
    expect(await rows()).toHaveLength(2);
    await page.getByRole("button", { name: "Delete address Work" }).click();
    await dialog.getByRole("button", { name: "Yes, delete it" }).click();
    await expect(page.getByRole("heading", { name: "Work" })).toHaveCount(0);
    // The default passes to the one left.
    await expect.poll(async () => (await rows()).map((r) => [r.label, r.is_default])).toEqual([["Home", true]]);

    const other = await person();
    const theirs = (await must(system.from("addresses").insert({ user_id: other.id, full_name: "Other Person", phone: "01000000000", governorate: "Giza", city: "Dokki", street: "9 Their Street" }).select("id").single())) as { id: string };
    expect((await page.goto(`/en/account/addresses?edit=${theirs.id}`))?.status()).toBe(404);
  });

  test("orders: list, details, cancel while allowed, and other people's numbers are 404", async ({ page }) => {
    const p = await thing(10);
    const who = await person();
    await signInBrowser(page, who.email);
    await open(page, "/en/account/orders");
    await expect(page.getByText("No orders yet")).toBeVisible();

    const mine = await orderFor(who.id, p.variant);
    const shipped = await orderFor(who.id, p.variant);
    await ship(shipped.id);
    const other = await person();
    const theirs = await orderFor(other.id, p.variant);

    await page.reload();
    await expect(page.getByRole("link", { name: mine.number })).toBeVisible();
    await expect(page.getByRole("link", { name: theirs.number })).toHaveCount(0);
    await expectNothingClipped(page);
    await page.getByRole("link", { name: mine.number }).click();
    await expect(page.getByRole("heading", { level: 1, name: `Order ${mine.number}` })).toBeVisible();
    await expect(page.locator("li[aria-current=step]")).toContainText("Pending");
    await expect(page.getByText("Cash on delivery, not collected yet")).toBeVisible();
    await expectNothingClipped(page);

    expect(await stock(p.variant)).toBe(4);
    await page.getByRole("button", { name: "Cancel order" }).click();
    await page.getByRole("dialog", { name: "Cancel this order?" }).getByRole("button", { name: "Yes, cancel it" }).click();
    await expect(page.locator("li[aria-current=step]")).toContainText("Cancelled");
    await expect(page.getByRole("button", { name: "Cancel order" })).toHaveCount(0);
    expect(await stock(p.variant)).toBe(6);

    await page.goto(`/en/account/orders/${shipped.number}`);
    await expect(page.locator("li[aria-current=step]")).toContainText("Shipped");
    await expect(page.getByRole("button", { name: "Cancel order" })).toHaveCount(0);

    for (const number of [theirs.number, "ZR-999999999", "nonsense"]) {
      expect((await page.goto(`/en/account/orders/${number}`))?.status(), number).toBe(404);
    }
    // The owner's role may read every order in the dashboard, but their account shows only their own.
    const owner = await person("admin");
    await signInBrowser(page, owner.email);
    expect((await page.goto(`/en/account/orders/${theirs.number}`))?.status()).toBe(404);
    await page.goto("/en/account/orders");
    await expect(page.getByText("No orders yet")).toBeVisible();
  });

  test("an order shipped while its page is open cannot be cancelled", async ({ page }) => {
    const p = await thing(10);
    const who = await person();
    const placed = await orderFor(who.id, p.variant);
    await signInBrowser(page, who.email);
    await open(page, `/en/account/orders/${placed.number}`);
    await ship(placed.id);
    await page.getByRole("button", { name: "Cancel order" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Yes, cancel it" }).click();
    await expect(formError(page, "already being prepared")).toBeVisible();
    await page.reload();
    await expect(page.locator("li[aria-current=step]")).toContainText("Shipped");
    expect(await must(system.from("orders").select("status").eq("id", placed.id).single())).toEqual({ status: "shipped" });
    expect(await stock(p.variant)).toBe(8);
  });

  test("wishlist shows saved products and removes them", async ({ page }) => {
    const p = await thing(5);
    const hidden = await thing(5);
    const who = await person();
    await signInBrowser(page, who.email);
    await open(page, "/en/account/wishlist");
    await expect(page.getByText("Your wishlist is empty")).toBeVisible();

    for (const item of [hidden, p]) {
      await open(page, `/en/product/${item.slug}`);
      await page.getByRole("button", { name: "Add to wishlist" }).click();
      await expect(page.getByRole("button", { name: "In your wishlist" })).toBeVisible();
    }
    await must(system.from("products").update({ is_active: false }).eq("id", hidden.id));
    await open(page, "/en/account/wishlist");
    await expect(page.getByRole("link", { name: "Test", exact: true })).toBeVisible();
    await expect(page.getByText("This product is not for sale right now", { exact: true })).toBeVisible();
    await expectNothingClipped(page);
    await page.getByRole("button", { name: "Remove Test from your wishlist" }).click();
    await expect(page.getByRole("link", { name: "Test", exact: true })).toHaveCount(0);
    await page.getByRole("button", { name: "Remove This product is not for sale right now from your wishlist" }).click();
    await expect(page.getByText("Your wishlist is empty")).toBeVisible();
  });

  test("the pages in Arabic", async ({ page }) => {
    const who = await person();
    await open(page, "/ar/account/login?next=/en/account/orders");
    await page.getByLabel("الإيميل", { exact: true }).fill(who.email);
    await page.getByLabel("كلمة السر", { exact: true }).fill(PASSWORD);
    await page.getByRole("button", { name: "ادخل", exact: true }).click();
    // The return address follows the language of the page.
    await expect(page).toHaveURL(/\/ar\/account\/orders$/);
    await expect(page.getByRole("heading", { level: 1, name: "طلباتي" })).toBeVisible();
    await expectNothingClipped(page);
  });
});

test.describe("demo account", () => {
  // A stand-in with the same role. The real demo account is never written to.
  test("shows why it is read-only", async ({ page }) => {
    const p = await thing(5);
    const demo = await person("demo_admin");
    await must(system.from("addresses").insert({ user_id: demo.id, label: "Home", full_name: "Demo Person", phone: "01000000000", governorate: "Cairo", city: "Maadi", street: "1 Demo Street" }));
    await signInBrowser(page, demo.email);
    const notice = page.getByText("This is the shared demo account.");

    await open(page, "/en/account");
    await expect(notice).toBeVisible();
    await expect(page.getByLabel("Full name")).toBeDisabled();
    await expect(page.getByLabel("New password")).toBeDisabled();
    await expect(page.getByRole("button", { name: "Save details" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Change password" })).toBeDisabled();
    await open(page, "/en/account/addresses");
    await expect(page.getByRole("heading", { name: "Home" })).toBeVisible();
    await expect(page.getByRole("button", { name: /Delete address/ })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Add an address" })).toHaveCount(0);
    await open(page, "/en/account/addresses?new=1");
    await expect(page.getByRole("button", { name: "Save address" })).toBeDisabled();
    await open(page, `/en/product/${p.slug}`);
    await page.getByRole("button", { name: "Add to wishlist" }).click();
    await expect(page.getByRole("status").filter({ hasText: /demo/i })).toBeVisible();
    // It is a guest in the shop, so it can still sign in to an account of its own.
    const own = await person();
    await open(page, "/en/account/login");
    await signInForm(page, own.email);
    await expect(page).toHaveURL("/en/account");
    await expect(page.getByText(own.email)).toBeVisible();
    await expect(notice).toHaveCount(0);
  });

  // The forms are filled in as a customer, then the session is swapped, so the server itself has to refuse.
  test("the server refuses every write", async ({ page }) => {
    const p = await thing(10);
    const who = await person();
    const demo = await person("demo_admin");
    const address = { full_name: "Test Person", phone: "01000000000", governorate: "Cairo", city: "Nasr City", street: "1 Test Street" };
    await must(system.from("addresses").insert([{ user_id: who.id, label: "Home", is_default: true, ...address }, { user_id: who.id, label: "Work", is_default: false, ...address }]));
    const placed = await orderFor(who.id, p.variant);
    const list = (await must(system.from("wishlists").insert({ user_id: who.id }).select("id").single())) as { id: string };
    await must(system.from("wishlist_items").insert({ wishlist_id: list.id, product_id: p.id }));

    const refused = () => expect(formError(page, "The demo account is read-only")).toBeVisible();
    const asCustomerThenDemo = async (path: string) => {
      await signInBrowser(page, who.email);
      await open(page, path);
      await signInBrowser(page, demo.email);
    };

    await asCustomerThenDemo("/en/account");
    await page.getByLabel("Full name").fill("Changed Name");
    await page.getByRole("button", { name: "Save details" }).click();
    await refused();

    await asCustomerThenDemo("/en/account");
    await page.getByLabel("Current password").fill(PASSWORD);
    await page.getByLabel("New password").fill("changed-pass-1");
    await page.getByRole("button", { name: "Change password" }).click();
    await refused();

    await asCustomerThenDemo("/en/account/addresses?new=1");
    await page.getByRole("button", { name: "Save address" }).click();
    await refused();

    await asCustomerThenDemo("/en/account/addresses");
    await page.getByRole("button", { name: "Make default" }).click();
    await refused();
    await page.getByRole("button", { name: "Delete address Work" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Yes, delete it" }).click();
    await expect(formError(page, "The demo account is read-only")).toHaveCount(2);

    await asCustomerThenDemo(`/en/account/orders/${placed.number}`);
    await page.getByRole("button", { name: "Cancel order" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Yes, cancel it" }).click();
    await refused();

    await asCustomerThenDemo("/en/account/wishlist");
    await page.getByRole("button", { name: "Remove Test from your wishlist" }).click();
    await refused();

    // The password page that asks for no current password.
    const link = await system.auth.admin.generateLink({ type: "recovery", email: who.email });
    if (link.error) throw link.error;
    await page.context().clearCookies();
    await open(page, `/en/account/confirm?token_hash=${link.data.properties.hashed_token}&type=recovery`);
    await signInBrowser(page, demo.email);
    await page.getByLabel("New password").fill("changed-pass-2");
    await page.getByRole("button", { name: "Save password" }).click();
    await refused();

    expect(await passwordWorks(demo.email, PASSWORD)).toBe(true);
    expect(await passwordWorks(who.email, PASSWORD)).toBe(true);
    expect(await must(system.from("profiles").select("full_name").eq("id", demo.id).single())).toEqual({ full_name: "Test Person" });
    expect(await must(system.from("profiles").select("full_name").eq("id", who.id).single())).toEqual({ full_name: "Test Person" });
    expect(await must(system.from("addresses").select("id").eq("user_id", demo.id))).toEqual([]);
    expect(await must(system.from("addresses").select("label, is_default").eq("user_id", who.id).order("label"))).toEqual([{ label: "Home", is_default: true }, { label: "Work", is_default: false }]);
    expect(await must(system.from("orders").select("status").eq("id", placed.id).single())).toEqual({ status: "pending" });
    expect(await must(system.from("wishlist_items").select("product_id").eq("wishlist_id", list.id))).toHaveLength(1);
  });
});
