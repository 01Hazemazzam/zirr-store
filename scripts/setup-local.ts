/**
 * Prepares a computer for local work: writes .env.local from the running Supabase
 * and creates the owner admin and the read-only demo admin.
 * Run it again at any time. It keeps values you already set.
 */
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { parse } from "./env-file";
import { ensureStaff } from "./staff";

const status = parse(execFileSync("supabase", ["status", "-o", "env"], { encoding: "utf8", shell: process.platform === "win32", stdio: ["ignore", "pipe", "ignore"] }));
const now = existsSync(".env.local") ? parse(readFileSync(".env.local", "utf8")) : {};
const secret = () => randomBytes(18).toString("base64url");
const env: Record<string, string> = {
  AI_PROVIDER: "google", AI_MODEL: "gemini-flash-latest", GOOGLE_GENERATIVE_AI_API_KEY: "", AI_DAILY_LIMIT: "300",
  NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
  ADMIN_EMAIL: "admin@zirr.local", ADMIN_PASSWORD: secret(), DEMO_ADMIN_EMAIL: "demo-admin@zirr.local", DEMO_ADMIN_PASSWORD: secret(),
  ...now,
  NEXT_PUBLIC_SUPABASE_URL: status.API_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: status.PUBLISHABLE_KEY ?? status.ANON_KEY,
  SUPABASE_SECRET_KEY: status.SECRET_KEY ?? status.SERVICE_ROLE_KEY,
  DATABASE_URL: status.DB_URL,
};
writeFileSync(".env.local", Object.entries(env).map(([k, v]) => `${k}=${v}`).join("\n") + "\n");

const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
await ensureStaff(db, env.ADMIN_EMAIL, env.ADMIN_PASSWORD, "admin");
await ensureStaff(db, env.DEMO_ADMIN_EMAIL, env.DEMO_ADMIN_PASSWORD, "demo_admin");
console.log("Ready. Your admin sign-in is in .env.local (ADMIN_EMAIL and ADMIN_PASSWORD). Start the site with: pnpm dev");
