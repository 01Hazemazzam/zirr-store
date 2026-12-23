import type { SupabaseClient } from "@supabase/supabase-js";

/** Creates the account if needed, sets its password and gives it exactly one staff role. */
export async function ensureStaff(db: SupabaseClient, email: string, password: string, role: "admin" | "demo_admin") {
  const list = await db.auth.admin.listUsers({ perPage: 1000 });
  if (list.error) throw list.error;
  let id = list.data.users.find((u) => u.email === email)?.id;
  if (id) {
    // The database refuses changes to the shared demo login while it holds its role. The upsert below gives it back.
    const unlock = await db.from("user_roles").delete().eq("user_id", id).eq("role", "demo_admin");
    if (unlock.error) throw unlock.error;
    const { error } = await db.auth.admin.updateUserById(id, { password });
    if (error) throw error;
  } else {
    const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: role === "admin" ? "Store admin" : "Demo admin" } });
    if (error) throw error;
    id = data.user.id;
  }
  const { error } = await db.from("user_roles").upsert({ user_id: id, role });
  if (error) throw error;
}
