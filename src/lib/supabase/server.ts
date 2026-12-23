import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { supabaseKey, supabaseUrl } from "../env";
import type { Database } from "../database.types";
import { systemDb } from "./admin";

/** Acts as the signed-in person. Row level security applies to everything it does. */
export async function userDb() {
  const jar = await cookies();
  return createServerClient<Database>(supabaseUrl(), supabaseKey(), {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (all) => {
        try {
          for (const { name, value, options } of all) jar.set(name, value, options);
        } catch {
          // Server Components cannot set cookies. The proxy refreshes the session instead.
        }
      },
    },
  });
}

export type Viewer = { id: string; email: string | null; role: "customer" | "admin" | "demo_admin" };

/** Who is asking, checked with the auth server. Null for guests. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const db = await userDb();
  const { data } = await db.auth.getUser();
  if (!data.user) return null;
  // The auth server has confirmed this id. A failed read must stop here: guessing "customer" would lift the demo account's limits.
  const roles = await systemDb().from("user_roles").select("role").eq("user_id", data.user.id);
  if (roles.error) throw new Error(`roles: ${roles.error.message}`);
  const has = (r: string) => roles.data.some((x) => x.role === r);
  return { id: data.user.id, email: data.user.email ?? null, role: has("admin") ? "admin" : has("demo_admin") ? "demo_admin" : "customer" };
});

/** The viewer as a shopper. Every visitor of the admin demo shares one account, so in the shop it counts as a guest. */
export async function getShopper(): Promise<Viewer | null> {
  const viewer = await getViewer();
  return viewer?.role === "demo_admin" ? null : viewer;
}
