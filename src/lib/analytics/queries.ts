import "server-only";
import { userDb } from "../supabase/server";
import type { Period } from "./period";
import type { BreakdownRow, Customers, Daily, Overview, Report, Scope, StockRow } from "./types";

/** Runs the metric functions as the signed-in person. The database decides what that person may see. */
export async function getReport(period: Period, scope: Scope = "all"): Promise<Report> {
  const db = await userDb();
  const range = { p_from: period.from, p_to: period.to, p_scope: scope };
  const call = async <T>(fn: string, args: object): Promise<T> => {
    const { data, error } = await db.rpc(fn as "analytics_overview", args as never);
    if (error) throw new Error(`${fn}: ${error.message}`);
    return data as unknown as T;
  };
  const by = (p_by: string, p_limit = 30) => call<BreakdownRow[]>("analytics_breakdown", { ...range, p_by, p_limit });
  const [overview, daily, products, categories, governorates, coupons, stock, customers] = await Promise.all([
    call<Overview>("analytics_overview", range), call<Daily[]>("analytics_daily", range), by("product"), by("category"), by("governorate"), by("coupon"),
    call<StockRow[]>("analytics_inventory", { p_scope: scope }), call<Customers>("analytics_customers", { p_scope: scope }),
  ]);
  return { overview, daily, products, categories, governorates, coupons, stock, customers };
}
