import { system } from "./helpers";

/** Removes only what the tests made: test products, test people and their orders. */
export async function teardown() {
  await system.from("orders").delete().eq("contact_name", "Test Person").eq("is_demo", false);
  await system.from("carts").delete().is("user_id", null).gt("created_at", new Date(Date.now() - 3600_000).toISOString());
  await system.from("products").delete().like("slug", "test-%");
  await system.from("coupons").delete().like("code", "T________");
  for (;;) {
    const { data } = await system.auth.admin.listUsers({ perPage: 200 });
    const mine = data.users.filter((u) => u.email?.endsWith("@test.local"));
    if (!mine.length) break;
    for (const u of mine) await system.auth.admin.deleteUser(u.id);
  }
}
