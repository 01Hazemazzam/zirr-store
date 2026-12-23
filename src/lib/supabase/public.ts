import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseKey, supabaseUrl } from "../env";
import type { Database } from "../database.types";

/** Reads public catalog data as an anonymous visitor. Uses no cookies, so pages can be cached. */
export const publicDb = () => createClient<Database>(supabaseUrl(), supabaseKey(), { auth: { persistSession: false, autoRefreshToken: false } });
