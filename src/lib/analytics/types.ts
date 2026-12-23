export type PeriodMetrics = {
  orders: number; orders_all: number; placed_value: number; aov: number | null; delivered_orders: number; net_revenue: number; gross_profit: number; gross_margin_pct: number | null;
  cost_of_goods: number; lines_without_cost: number; discounts: number; delivery_fees: number; refunds: number; refund_count: number; units: number;
  customers: number; returning_customers: number; new_customers: number; returning_rate_pct: number | null; cancelled: number; shipped: number; refused_after_shipping: number; refusal_rate_pct: number | null;
};
export type Overview = { scope: Scope; from: string; to: string; previous_from: string; previous_to: string; current: PeriodMetrics; previous: PeriodMetrics; previous_complete: boolean; first_order_day: string | null; has_real: boolean };
export type Scope = "all" | "demo" | "real";
export type Daily = { day: string; orders: number; placed_value: number; net_revenue: number };
export type BreakdownRow = { key: string; label_ar: string; label_en: string; units: number; orders: number; value: number; gross_profit: number | null; previous_value: number };
export type StockRow = {
  variant_id: string; product_id: string; slug: string; sku: string; name_ar: string; name_en: string; variant_ar: string; variant_en: string; quantity: number; low_stock_threshold: number;
  units_30d: number; daily_rate: number | null; days_left: number | null; state: "out" | "low" | "soon" | "slow" | "ok"; stock_cost: number | null; last_sold_at: string | null;
};
export type Customers = { customers: number; repeat_customers: number; repeat_rate_pct: number | null; orders_per_customer: number | null; avg_delivered_value: number | null; one_order: number; two_three: number; four_plus: number };
export type Report = { overview: Overview; daily: Daily[]; products: BreakdownRow[]; categories: BreakdownRow[]; governorates: BreakdownRow[]; coupons: BreakdownRow[]; stock: StockRow[]; customers: Customers };
