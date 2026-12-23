/** For a hosted project: reads .env.local (or real environment variables) and creates both staff accounts. */
import { existsSync, readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { parse } from "./env-file";
import { ensureStaff } from "./staff";

const env = { ...(existsSync(".env.local") ? parse(readFileSync(".env.local", "utf8")) : {}), ...process.env } as Record<string, string | undefined>;
const need = (k: string) => env[k] || (() => { throw new Error(`Set ${k} first.`); })();
const db = createClient(need("NEXT_PUBLIC_SUPABASE_URL"), need("SUPABASE_SECRET_KEY"), { auth: { persistSession: false } });
await ensureStaff(db, need("ADMIN_EMAIL"), need("ADMIN_PASSWORD"), "admin");
await ensureStaff(db, need("DEMO_ADMIN_EMAIL"), need("DEMO_ADMIN_PASSWORD"), "demo_admin");
console.log("Both staff accounts are ready.");
