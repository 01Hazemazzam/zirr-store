import "server-only";
import { cairoDay } from "@/lib/format";
import { userDb } from "@/lib/supabase/server";
import type { Database } from "@/lib/database.types";
import { latinDigits } from "@/lib/text";
import { fromCairoLocal } from "./cairo";
import { searchTerm } from "./search";
import type { Staff } from "./guard";

export type OrderStatus = Database["public"]["Enums"]["order_status"];
export const statuses: OrderStatus[] = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled", "refunded"];
export const periods = ["today", "yesterday", "7", "30", "90"] as const;
export const ORDERS_PER_PAGE = 20;

export type OrderFilter = { status?: string; q?: string; period?: string };

const startOf = (day: string) => fromCairoLocal(`${day}T00:00`)!.toISOString();

function range(period: string | undefined) {
  if (period === "today") return { from: startOf(cairoDay()) };
  if (period === "yesterday") return { from: startOf(cairoDay(-1)), to: startOf(cairoDay()) };
  if (period === "7" || period === "30" || period === "90") return { from: startOf(cairoDay(1 - Number(period))) };
  return {};
}

/** The same search and period for the rows and for the counts on the status tabs. */
// Not async: awaiting a query builder would run it.
function filtered(db: Awaited<ReturnType<typeof userDb>>, staff: Staff, f: OrderFilter, status: OrderStatus | null, head: boolean) {
  let q = db.from("orders").select("id, number, contact_name, phone, governorate, status, total, placed_at, is_demo", { count: "exact", head });
  // The demo account also owns anything a visitor orders while signed in as it. Those rows stay out.
  if (staff.readOnly) q = q.eq("is_demo", true);
  if (status) q = q.eq("status", status);
  const { from, to } = range(f.period);
  if (from) q = q.gte("placed_at", from);
  if (to) q = q.lt("placed_at", to);
  const term = searchTerm(f.q);
  if (term) {
    const digits = latinDigits(term).replace(/[\s+-]/g, "");
    const any = [`contact_name.ilike.%${term}%`, `number.ilike.%${term}%`];
    if (/^\d{3,}$/.test(digits)) any.push(`phone.ilike.%${digits}%`);
    q = q.or(any.join(","));
  }
  return q;
}

export async function listOrders(staff: Staff, f: OrderFilter, page: number) {
  const status = statuses.find((s) => s === f.status) ?? null;
  const from = (page - 1) * ORDERS_PER_PAGE;
  const db = await userDb();
  const [rows, ...counts] = await Promise.all([
    filtered(db, staff, f, status, false).order("placed_at", { ascending: false }).order("number", { ascending: false }).range(from, from + ORDERS_PER_PAGE - 1),
    ...[null, ...statuses].map((s) => filtered(db, staff, f, s, true)),
  ]);
  const failed = counts.find((c) => c.error)?.error ?? (rows.error?.code === "PGRST103" ? null : rows.error);
  if (failed) throw new Error(`orders: ${failed.message}`);
  const count = Object.fromEntries([null, ...statuses].map((s, i) => [s ?? "all", counts[i].count ?? 0])) as Record<OrderStatus | "all", number>;
  return { rows: rows.data ?? [], total: count[status ?? "all"], counts: count, status };
}

export async function getOrder(staff: Staff, id: string) {
  const db = await userDb();
  let q = db.from("orders").select("*, order_items(*), order_events(*), payments(*), refunds(*)").eq("id", id);
  if (staff.readOnly) q = q.eq("is_demo", true);
  const { data: order, error } = await q.order("created_at", { referencedTable: "order_events" }).order("id", { referencedTable: "order_events" }).maybeSingle();
  if (error) throw new Error(`order: ${error.message}`);
  if (!order) return null;

  const actors = [...new Set(order.order_events.map((e) => e.actor).filter((a): a is string => !!a && a !== order.user_id))];
  let others = db.from("orders").select("status").eq("phone", order.phone).neq("id", order.id).limit(500);
  if (staff.readOnly) others = others.eq("is_demo", true);
  const [next, names, history] = await Promise.all([
    db.rpc("allowed_next_status", { p: order.status }),
    actors.length ? db.from("profiles").select("id, full_name").in("id", actors) : Promise.resolve({ data: [] as { id: string; full_name: string | null }[] }),
    others,
  ]);
  return {
    order,
    next: next.data ?? [],
    names: new Map((names.data ?? []).map((n) => [n.id, n.full_name])),
    others: { total: history.data?.length ?? 0, cancelled: history.data?.filter((o) => o.status === "cancelled").length ?? 0 },
  };
}
