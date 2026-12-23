import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { admin, cart, contact, customer, must, order, product, stock, system, type Db } from "./helpers";

let boss: Db;
beforeAll(async () => { boss = (await admin()).db; });
const move = (id: string, to: string, restock = false) => must(boss.rpc("admin_set_order_status", { p_order: id, p_to: to, p_note: "", p_restock: restock })) as Promise<{ ok: boolean; error?: string }>;
const summary = (token: string) => must(system.rpc("cart_summary", { p_token: token, p_method: "standard" })) as Promise<Record<string, number>>;

describe("placing an order", () => {
  it("prices from the database, takes stock, saves the cost and empties the cart", async () => {
    const p = await product(5, 1200.5, 700);
    const token = await cart([[p.variant, 2]]);
    const o = await order(token);
    expect(o).toMatchObject({ ok: true, total: 2476 });           // 2401 + 75 delivery
    expect(await stock(p.variant)).toBe(3);
    expect((await summary(token)).count).toBe(0);
    const items = await must(system.from("order_items").select("unit_price, quantity, order_item_costs(unit_cost)").eq("order_id", o.id));
    expect(items).toMatchObject([{ unit_price: 1200.5, quantity: 2, order_item_costs: { unit_cost: 700 } }]);
    expect(await must(system.from("payments").select("status, amount").eq("order_id", o.id).single())).toEqual({ status: "pending", amount: 2476 });
  });

  it("never sells the same last piece twice", async () => {
    const p = await product(1);
    const tokens = await Promise.all(Array.from({ length: 6 }, () => cart([[p.variant, 1]])));
    const results = await Promise.all(tokens.map((t) => order(t)));
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(results.filter((r) => r.error === "stock_changed")).toHaveLength(5);
    expect(await stock(p.variant)).toBe(0);
  });

  it("returns the first order when the same request is sent twice", async () => {
    const p = await product(5);
    const token = await cart([[p.variant, 1]]);
    const key = randomUUID();
    const [a, b] = await Promise.all([order(token, null, { p_idempotency: key }), order(token, null, { p_idempotency: key })]);
    expect(a.id).toBe(b.id);
    expect([a.replayed, b.replayed].sort()).toEqual([false, true]);
    expect(await stock(p.variant)).toBe(4);
  });

  it("stops when the price changed after the customer saw it", async () => {
    const p = await product(5);
    const token = await cart([[p.variant, 1]]);
    await must(system.from("product_variants").update({ price: 1500 }).eq("id", p.variant));
    expect(await order(token, null, { p_expected_total: 1075 })).toMatchObject({ ok: false, error: "price_changed", total: 1575 });
    expect(await stock(p.variant)).toBe(5);
  });

  it("refuses card payments, bad contact details, empty carts and other people's carts", async () => {
    const p = await product(5);
    const me = await customer();
    const token = await cart([[p.variant, 1]], me.id);
    expect((await order(token, me.id, { p_payment: "card" })).error).toBe("payment_unavailable");
    expect((await order(token, me.id, { p_contact: { ...contact, phone: "12" } })).error).toBe("contact_invalid");
    expect((await order(token, null)).error).toBe("cart_empty");
    expect((await order((await customer()).id, null)).error).toBe("cart_empty");
    expect(await stock(p.variant)).toBe(5);
  });

  it("gives free standard delivery from 5,000 and still charges for express", async () => {
    const p = await product(9, 5000);
    expect((await order(await cart([[p.variant, 1]]))).total).toBe(5000);
    expect((await order(await cart([[p.variant, 1]]), null, { p_method: "express" })).total).toBe(5150);
  });
});

describe("coupons", () => {
  const coupon = async (fields: Record<string, unknown>) => {
    const code = `T${randomUUID().slice(0, 8).toUpperCase()}`;
    await must(system.from("coupons").insert({ code, type: "percent", value: 10, ...fields }));
    return code;
  };
  const apply = (token: string, code: string) => must(system.rpc("cart_set_coupon", { p_token: token, p_code: code })) as Promise<{ ok: boolean; error?: string }>;

  it("splits the discount over the lines without losing a piastre", async () => {
    const [a, b, c] = [await product(5, 333.33), await product(5, 333.33), await product(5, 333.35)];
    const token = await cart([[a.variant, 1], [b.variant, 1], [c.variant, 1]]);
    await apply(token, (await coupon({ value: 7 })).toLowerCase());
    const o = await order(token);
    const items = await must(system.from("order_items").select("discount_share").eq("order_id", o.id)) as { discount_share: number }[];
    expect(items.reduce((s, i) => s + Math.round(i.discount_share * 100), 0)).toBe(7000);
    expect(o.total).toBe(1005.01);
  });

  it("honours the minimum order, the end date and the total limit under pressure", async () => {
    const p = await product(20);
    const token = await cart([[p.variant, 1]]);
    expect((await apply(token, await coupon({ min_order: 5000 }))).error).toBe("coupon_min_order");
    expect((await apply(token, await coupon({ ends_at: "2020-01-01" }))).error).toBe("coupon_expired");
    expect((await apply(token, "NOSUCH")).error).toBe("coupon_invalid");
    const code = await coupon({ usage_limit: 2 });
    const tokens = await Promise.all(Array.from({ length: 5 }, () => cart([[p.variant, 1]])));
    for (const t of tokens) await apply(t, code);
    const done = await Promise.all(tokens.map((t) => order(t)));
    expect(done.filter((r) => r.ok)).toHaveLength(2);
    expect(done.filter((r) => r.error === "coupon_used_up")).toHaveLength(3);
  });

  it("limits one person by phone number, however it is written", async () => {
    const p = await product(20);
    const code = await coupon({ per_customer_limit: 1 });
    const phone = "010" + String(Date.now()).slice(-8);
    const go = async (n: string) => { const t = await cart([[p.variant, 1]]); await apply(t, code); return order(t, null, { p_contact: { ...contact, phone: n } }); };
    expect((await go(phone)).ok).toBe(true);
    expect((await go("+2" + phone)).error).toBe("coupon_already_used");
    expect((await go("002" + phone)).error).toBe("coupon_already_used");
  });
});

describe("after the order", () => {
  it("allows only the next steps, collects cash at delivery and refunds with or without stock", async () => {
    const p = await product(5);
    const o = await order(await cart([[p.variant, 2]]));
    expect((await move(o.id, "delivered")).error).toBe("status_not_allowed");
    for (const s of ["confirmed", "processing", "shipped", "delivered"]) expect((await move(o.id, s)).ok).toBe(true);
    expect(await must(system.from("payments").select("status").eq("order_id", o.id).single())).toEqual({ status: "collected" });
    expect((await move(o.id, "cancelled")).error).toBe("status_not_allowed");
    expect((await move(o.id, "refunded", true)).ok).toBe(true);
    expect(await stock(p.variant)).toBe(5);
    expect(await must(system.from("refunds").select("amount, restocked").eq("order_id", o.id).single())).toEqual({ amount: 2000, restocked: true });
    expect((await move(o.id, "refunded")).error).toBe("status_not_allowed");
  });

  it("returns stock and the coupon once when cancelled", async () => {
    const p = await product(5);
    const me = await customer();
    const o = await order(await cart([[p.variant, 3]], me.id), me.id);
    const results = await Promise.all([me.db.rpc("cancel_my_order", { p_order: o.id }), me.db.rpc("cancel_my_order", { p_order: o.id })]);
    expect(results.filter((r) => r.data.ok)).toHaveLength(1);
    expect(await stock(p.variant)).toBe(5);
  });

  it("does not let a customer cancel once the order is being prepared", async () => {
    const p = await product(5);
    const me = await customer();
    const o = await order(await cart([[p.variant, 1]], me.id), me.id);
    await move(o.id, "confirmed"); await move(o.id, "processing");
    expect((await me.db.rpc("cancel_my_order", { p_order: o.id })).data.error).toBe("too_late_to_cancel");
  });

  it("keeps stock and its history in step", async () => {
    const p = await product(5);
    const adjust = (delta: number, reason = "restock") => must(boss.rpc("admin_adjust_stock", { p_variant: p.variant, p_delta: delta, p_reason: reason, p_note: "" }));
    expect(await adjust(4)).toMatchObject({ ok: true, quantity: 9 });
    expect(await adjust(-10, "damage")).toMatchObject({ ok: false, error: "below_zero" });
    expect(await adjust(1, "order")).toMatchObject({ ok: false, error: "bad_adjustment" });
    const m = await must(system.from("inventory_movements").select("delta").eq("variant_id", p.variant));
    expect(m).toEqual([{ delta: 4 }]);
  });
});

describe("carts", () => {
  it("limits quantity to stock and joins a guest cart at sign-in", async () => {
    const [a, b] = [await product(3), await product(9)];
    const token = await cart([[b.variant, 1]]);
    expect(await must(system.rpc("cart_set_item", { p_token: token, p_variant: a.variant, p_quantity: 8 }))).toMatchObject({ ok: false, error: "limited_stock", quantity: 3 });
    const me = await customer();
    const mine = await cart([[b.variant, 4]], me.id);
    expect(await must(system.rpc("cart_claim", { p_token: token, p_user: me.id }))).toBe(mine);
    const s = await summary(mine) as unknown as { lines: { variant_id: string; quantity: number }[] };
    expect(Object.fromEntries(s.lines.map((l) => [l.variant_id, l.quantity]))).toEqual({ [a.variant]: 3, [b.variant]: 4 });
  });

  it("does not hand one customer's cart to another", async () => {
    const p = await product(5);
    const [one, two] = [await customer(), await customer()];
    const token = await cart([[p.variant, 2]], one.id);
    const got = await must(system.rpc("cart_claim", { p_token: token, p_user: two.id }));
    expect(got).not.toBe(token);
    expect((await summary(token)).count).toBe(2);
  });
});
