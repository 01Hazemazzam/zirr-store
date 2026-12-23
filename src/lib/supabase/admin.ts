import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseUrl } from "../env";
import type { Database } from "../database.types";

/**
 * Bypasses row level security. Only for work a visitor cannot do alone:
 * guest carts, placing orders, a guest order opened by its private token, rate limits, and reading the role of a confirmed user.
 */
export function systemDb() {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) throw new Error("Missing environment variable SUPABASE_SECRET_KEY.");
  return createClient<Database>(supabaseUrl(), key, { auth: { persistSession: false, autoRefreshToken: false } });
}
