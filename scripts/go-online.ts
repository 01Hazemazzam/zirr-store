/**
 * Sets up the online copy once: a Supabase project with the demo store in it, the two staff accounts,
 * and a Vercel project with its settings. It does not publish the site; `vercel deploy --prod` does that.
 * Run it yourself: it handles secret keys. They go to .env.hosted (never in Git) and to Vercel, and are never printed.
 * Safe to run again: it continues from what already exists.
 */
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { parse } from "./env-file";
import { ensureStaff } from "./staff";

const NAME = "zirr-store", REGION = "eu-central-1", FILE = ".env.hosted";
const secret = () => `z${randomBytes(24).toString("base64url")}`;   // never starts with a dash, which a command line would read as an option
const read = (f: string) => (existsSync(f) ? parse(readFileSync(f, "utf8")) : {});
const env: Record<string, string> = {
  AI_PROVIDER: "google", AI_MODEL: "gemini-flash-latest", AI_DAILY_LIMIT: "300",
  ADMIN_EMAIL: "admin@zirr.local", ADMIN_PASSWORD: secret(), DEMO_ADMIN_EMAIL: "demo-admin@zirr.local", DEMO_ADMIN_PASSWORD: secret(),
  SUPABASE_DB_PASSWORD: secret(), ...read(FILE),
};
const save = () => writeFileSync(FILE, Object.entries(env).map(([k, v]) => `${k}=${v}`).join("\n") + "\n");
save();   // before anything is created, so a password is never lost

/** Hides every secret value in case a tool repeats one in an error. */
const hide = (s: string) => Object.entries(env).reduce((t, [k, v]) => (/PASSWORD|SECRET|API_KEY/.test(k) && v ? t.replaceAll(v, "[hidden]") : t), s);
function run(cmd: string, args: string[], input?: string, mayFail = false) {
  const r = spawnSync(cmd, args, { encoding: "utf8", shell: process.platform === "win32", input: input ?? "", env: { ...process.env, SUPABASE_DB_PASSWORD: env.SUPABASE_DB_PASSWORD }, maxBuffer: 1e8 });
  if (r.status !== 0 && !mayFail) throw new Error(hide(`${cmd} ${args.slice(0, 2).join(" ")} failed:\n${r.stderr}\n${r.stdout}`).slice(0, 3000));
  return r.stdout ?? "";
}
type Project = { ref: string; name: string; status: string };
const list = <T,>(out: string, key: string): T[] => { const j = JSON.parse(out.slice(out.search(/[[{]/))); return Array.isArray(j) ? j : j[key]; };
const find = () => list<Project>(run("supabase", ["projects", "list", "-o", "json"]), "projects").find((p) => p.name === NAME);

let project = find();
if (!project) {
  console.log("Creating the Supabase project (free plan)...");
  const [org, ...more] = list<{ id: string }>(run("supabase", ["orgs", "list", "-o", "json"]), "organizations");
  if (!org || more.length) throw new Error("Expected exactly one Supabase organization. Create the project by hand and run this again.");
  run("supabase", ["projects", "create", NAME, "--org-id", org.id, "--region", REGION, "--db-password", env.SUPABASE_DB_PASSWORD]);
}
for (let i = 0; i < 40 && project?.status !== "ACTIVE_HEALTHY"; i++) { await new Promise((r) => setTimeout(r, 10_000)); project = find(); }
if (project?.status !== "ACTIVE_HEALTHY") throw new Error("The Supabase project is not ready yet. Run this again in a few minutes.");
console.log("Supabase project ready:", project.ref);

const keys = list<{ name: string; type?: string; api_key: string }>(run("supabase", ["projects", "api-keys", "--project-ref", project.ref, "--reveal", "-o", "json"]), "keys");
const key = (type: string, old: string) => (keys.find((k) => k.type === type) ?? keys.find((k) => k.name === old))?.api_key ?? "";
env.NEXT_PUBLIC_SUPABASE_URL = `https://${project.ref}.supabase.co`;
env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = key("publishable", "anon");
env.SUPABASE_SECRET_KEY = key("secret", "service_role");
if (!env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || !env.SUPABASE_SECRET_KEY) throw new Error("Could not read the project's keys.");
save();

console.log("Loading the tables, access rules and demo store...");
run("supabase", ["link", "--project-ref", project.ref]);
run("supabase", ["db", "push", "--include-seed", "--yes"]);

const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
await ensureStaff(db, env.ADMIN_EMAIL, env.ADMIN_PASSWORD, "admin");
await ensureStaff(db, env.DEMO_ADMIN_EMAIL, env.DEMO_ADMIN_PASSWORD, "demo_admin");
console.log("Staff accounts ready.");

console.log("Creating the Vercel project and its settings...");
run("vercel", ["project", "add", NAME], undefined, true);   // fails harmlessly when it exists
run("vercel", ["link", "--yes", "--project", NAME]);
const settings = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "SUPABASE_SECRET_KEY", "AI_PROVIDER", "AI_MODEL", "AI_DAILY_LIMIT", "DEMO_ADMIN_EMAIL", "DEMO_ADMIN_PASSWORD", "GOOGLE_GENERATIVE_AI_API_KEY"];
for (const k of settings) if (env[k]) run("vercel", ["env", "add", k, "production", "--force", "--yes", /SECRET|PASSWORD|API_KEY$/.test(k) ? "--sensitive" : "--no-sensitive"], env[k]);
console.log(`Done. Your admin sign-in is in ${FILE} (ADMIN_EMAIL and ADMIN_PASSWORD).`);
