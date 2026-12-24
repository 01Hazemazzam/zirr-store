import { beforeAll, describe, expect, it } from "vitest";
import { ensureStaff } from "../../scripts/staff";
import { admin, cart, customer, demoAdmin, guest, must, order, product, signIn, system, type Db } from "./helpers";

type Person = { db: Db; id: string };
let ann: Person, bob: Person, boss: Person, demo: Person, orderId: string, slug: string, variant: string, productId: string;
beforeAll(async () => {
  [ann, bob, boss, demo] = [await customer(), await customer(), await admin(), await demoAdmin()];
  const p = await product(50);
  ({ slug, variant, id: productId } = p);
  orderId = (await order(await cart([[variant, 1]], ann.id), ann.id)).id;
});
const count = async (q: PromiseLike<{ data: unknown[] | null }>) => (await q).data?.length ?? 0;

describe("customers", () => {
  it("see only their own orders, lines, events and payments", async () => {
    expect(await count(ann.db.from("orders").select("id"))).toBe(1);
    for (const t of ["orders", "order_items", "order_events", "payments", "refunds"]) {
      expect(await count(bob.db.from(t).select("*").limit(5)), t).toBe(0);
      expect(await count(guest().from(t).select("*").limit(5)), t).toBe(0);
    }
  });

  it("never see costs, coupons, stock counts, staff data or other people", async () => {
    for (const t of ["order_item_costs", "product_cost_history", "coupons", "inventory", "inventory_movements", "audit_log", "customer_events", "carts", "cart_items"])
      for (const who of [ann.db, guest()]) expect(await count(who.from(t).select("*").limit(5)), t).toBe(0);
    expect(await count(ann.db.from("profiles").select("id"))).toBe(1);
    expect(await count(ann.db.from("user_roles").select("role"))).toBe(1);
  });

  it("cannot write orders, roles, prices, stock or reviews", async () => {
    const attempts = [
      ann.db.from("orders").insert({ contact_name: "x", phone: "+20100", governorate: "x", city: "x", street: "x", subtotal: 1, total: 1 }),
      ann.db.from("orders").update({ status: "delivered" }).eq("id", orderId),
      ann.db.from("user_roles").insert({ user_id: ann.id, role: "admin" }),
      ann.db.from("user_roles").update({ role: "admin" }).eq("user_id", ann.id),
      ann.db.from("profiles").update({ is_demo: true }).eq("id", ann.id),
      ann.db.from("inventory").update({ quantity: 999 }).eq("variant_id", variant),
      ann.db.from("payments").update({ status: "collected" }).eq("order_id", orderId),
      ann.db.from("messages").insert({ role: "assistant", content: "x" }),
    ];
    for (const a of attempts) expect((await a).error?.code).toBe("42501");
    expect(await must(ann.db.from("product_variants").update({ price: 1 }).eq("id", variant).select())).toEqual([]);
    expect((await must(system.from("product_variants").select("price").eq("id", variant).single()) as { price: number }).price).toBe(1000);
  });

  it("cannot call staff or server functions", async () => {
    const calls: [string, Record<string, unknown>][] = [
      ["admin_set_order_status", { p_order: orderId, p_to: "confirmed" }], ["admin_adjust_stock", { p_variant: variant, p_delta: 5, p_reason: "restock" }],
      ["analytics_overview", { p_from: "2026-01-01", p_to: "2026-01-31" }], ["analytics_inventory", {}], ["analytics_customers", {}],
      ["place_order", { p_token: orderId, p_user: bob.id, p_contact: {}, p_method: "standard", p_payment: "cod", p_idempotency: orderId, p_locale: "en", p_expected_total: null }],
      ["cart_claim", { p_token: orderId, p_user: bob.id }], ["cart_summary", { p_token: orderId }], ["hit_rate_limit", { p_key: "x", p_limit: 1, p_window_seconds: 60 }],
    ];
    for (const [fn, args] of calls) for (const who of [ann.db, guest()]) expect((await who.rpc(fn, args)).error, fn).toBeTruthy();
    expect((await bob.db.rpc("cancel_my_order", { p_order: orderId })).data.error).toBe("order_not_found");
  });

  it("keep addresses and wishlists private", async () => {
    const address = { full_name: "Ann", phone: "+201000000000", governorate: "Cairo", city: "Maadi", street: "9 Street" };
    await must(ann.db.from("addresses").insert({ ...address, user_id: ann.id }).select());
    expect((await bob.db.from("addresses").insert({ ...address, user_id: ann.id })).error?.code).toBe("42501");
    expect(await count(bob.db.from("addresses").select("id"))).toBe(0);
    const w = await must(ann.db.from("wishlists").insert({ user_id: ann.id }).select("id").single()) as { id: string };
    expect((await bob.db.from("wishlist_items").insert({ wishlist_id: w.id, product_id: productId })).error?.code).toBe("42501");
  });
});

describe("hidden products", () => {
  it("disappear for shoppers and stay visible to staff", async () => {
    await must(boss.db.from("products").update({ is_active: false }).eq("id", productId).select());
    for (const t of ["products", "product_variants", "variant_availability"]) {
      const key = t === "products" ? "id" : t === "product_variants" ? "id" : "variant_id";
      expect(await count(guest().from(t).select("*").eq(key, t === "products" ? productId : variant)), t).toBe(0);
    }
    expect(await count(demo.db.from("products").select("id").eq("id", productId))).toBe(1);
    await must(boss.db.from("products").update({ is_active: true }).eq("id", productId).select());
  });
});

describe("demo admin", () => {
  it("cannot change the shared account, even past the site", async () => {
    // A throwaway account with the same role, so the real demo login is never at risk.
    const email = `t-${crypto.randomUUID()}@test.local`, password = "correct-horse-9";
    const made = await system.auth.admin.createUser({ email, password, email_confirm: true });
    const id = made.data.user!.id;
    try {
      const me = await signIn(email, password);
      await must(me.db.from("wishlists").insert({ user_id: id }).select());
      await must(system.from("user_roles").insert({ user_id: id, role: "demo_admin" }).select());

      expect((await me.db.auth.updateUser({ password: "another-horse-9" })).error).toBeTruthy();
      expect((await me.db.auth.updateUser({ email: `x-${email}` })).error).toBeTruthy();
      expect(await must(me.db.from("profiles").update({ full_name: "Changed" }).eq("id", id).select())).toEqual([]);
      const address = { user_id: id, full_name: "Ann", phone: "+201000000000", governorate: "Cairo", city: "Maadi", street: "9 Street" };
      expect((await me.db.from("addresses").insert(address)).error?.code).toBe("42501");
      const list = (await must(me.db.from("wishlists").select("id").single())) as { id: string };
      expect((await me.db.from("wishlist_items").insert({ wishlist_id: list.id, product_id: productId })).error?.code).toBe("42501");
      await signIn(email, password);

      await ensureStaff(system, email, "third-horse-99", "demo_admin");
      await signIn(email, "third-horse-99");
    } finally {
      await system.auth.admin.deleteUser(id);
    }
  });

  it("reads demo orders and never a visitor's order", async () => {
    expect(await count(demo.db.from("orders").select("id").limit(3))).toBe(3);
    expect(await count(demo.db.from("orders").select("id").eq("is_demo", false))).toBe(0);
    expect(await count(demo.db.from("orders").select("id").eq("id", orderId))).toBe(0);
    expect(await count(demo.db.from("order_items").select("id").eq("order_id", orderId))).toBe(0);
    expect(await count(demo.db.from("inventory_movements").select("id").eq("order_id", orderId))).toBe(0);
    expect(await count(demo.db.from("profiles").select("id"))).toBe(1);
    expect(await count(demo.db.from("audit_log").select("id"))).toBe(0);
  });

  it("changes nothing", async () => {
    expect((await demo.db.from("products").insert({ slug: "nope", name_ar: "x", name_en: "x", category_id: productId })).error?.code).toBe("42501");
    for (const t of ["products", "product_variants", "coupons", "categories"]) expect(await count(demo.db.from(t).update({ created_at: "2020-01-01" }).not("id", "is", null).select()), t).toBe(0);
    expect(await count(demo.db.from("store_settings").update({ value: {} }).eq("key", "delivery").select())).toBe(0);
    expect(await count(demo.db.from("inventory").update({ low_stock_threshold: 0 }).eq("variant_id", variant).select())).toBe(0);
    expect((await demo.db.rpc("admin_set_order_status", { p_order: orderId, p_to: "confirmed" })).error?.code).toBe("42501");
    expect((await demo.db.rpc("admin_adjust_stock", { p_variant: variant, p_delta: 1, p_reason: "restock" })).error?.code).toBe("42501");
  });

  it("gets demo figures even when it asks for real ones", async () => {
    const r = await must(demo.db.rpc("analytics_overview", { p_from: "2020-01-01", p_to: "2020-01-31", p_scope: "real" })) as { scope: string; has_real: boolean };
    expect(r).toMatchObject({ scope: "demo", has_real: false });
  });
});

describe("admin", () => {
  it("leaves a trace of every change", async () => {
    await must(boss.db.from("products").update({ tagline_en: "Changed" }).eq("id", productId).select());
    const log = await must(boss.db.from("audit_log").select("actor, action, changes").eq("entity_id", productId).order("id", { ascending: false }).limit(1).single()) as { actor: string; changes: Record<string, unknown> };
    expect(log.actor).toBe(boss.id);
    expect(log.changes).toHaveProperty("tagline_en");
  });
});

describe("search", () => {
  it("ignores Arabic spelling differences and treats wildcards as text", async () => {
    const find = async (q: string) => ((await must(guest().rpc("catalog", { p_query: q }))) as { slug: string }[]).map((r) => r.slug);
    expect(await find("ماك بوك اير")).toContain("macbook-air-13-m2");
    expect(await find("سماعه")).toContain("sony-wh-1000xm3");
    expect(await find("LAPTOP rog")).toEqual(["rog-strix-g15"]);
    expect(await find("%")).toEqual(await find(""));
    expect(await find("zzzz")).toEqual([]);
    expect(slug).toBeTruthy();
  });
});
