import type { ProductCardData } from "@/lib/catalog/types";
import type { PeriodMetrics, Report } from "@/lib/analytics/types";

const product = (slug: string, en: string, ar: string, price: number, attributes: ProductCardData["attributes"], over: Partial<ProductCardData> = {}): ProductCardData => ({
  id: slug, slug, name_ar: ar, name_en: en, tagline_ar: "وصف", tagline_en: "Tagline", category: "laptops", category_ar: "لابتوبات", category_en: "Laptops", attributes, specs: [], image: null, image_2: null,
  price, compare_at_price: null, variant_id: `v-${slug}`, variant_count: 1, in_stock: true, is_low: false, is_featured: false, created_at: "2026-01-01", ...over,
});
export const products = [
  product("nawa-air-14", "Nawa Air 14", "نواة إير 14", 38900, { kg: 1.2, gpu: 0, ram: 16, battery_h: 14, uses: ["study", "work", "travel"] }),
  product("nawa-mini-13", "Nawa Mini 13", "نواة ميني 13", 27900, { kg: 1.05, gpu: 0, ram: 8, battery_h: 12, uses: ["study", "travel"] }),
  product("nawa-pro-14", "Nawa Pro 14", "نواة برو 14", 62900, { kg: 1.6, gpu: 6, ram: 32, battery_h: 10, uses: ["design", "work"] }),
  product("sahm-16", "Sahm 16", "سهم 16", 54900, { kg: 2.3, gpu: 8, ram: 32, battery_h: 6, uses: ["gaming", "design"] }),
  product("nabda-2", "Nabda 2", "نبضة 2", 18900, { ram: 8 }, { category: "phones" }),
  product("nabda-2-pro", "Nabda 2 Pro", "نبضة 2 برو", 27500, { ram: 12 }, { category: "phones" }),
];

const metrics = (over: Partial<PeriodMetrics> = {}): PeriodMetrics => ({
  orders: 100, orders_all: 105, placed_value: 1_000_000, aov: 10_000, delivered_orders: 90, net_revenue: 900_000, gross_profit: 180_000, gross_margin_pct: 20, cost_of_goods: 720_000, lines_without_cost: 0, discounts: 5000,
  delivery_fees: 3000, refunds: 0, refund_count: 0, units: 140, customers: 95, returning_customers: 15, new_customers: 80, returning_rate_pct: 15.8, cancelled: 5, shipped: 95, refused_after_shipping: 3, refusal_rate_pct: 3.2, ...over,
});
export const report = (current: Partial<PeriodMetrics> = {}, previous: Partial<PeriodMetrics> = {}, over: Partial<Report> = {}): Report => ({
  overview: { scope: "demo", from: "2026-11-01", to: "2026-11-30", previous_from: "2026-10-02", previous_to: "2026-10-31", current: metrics(current), previous: metrics(previous), previous_complete: true, first_order_day: "2026-07-01", has_real: false },
  daily: [], products: [], categories: [], governorates: [], coupons: [], stock: [],
  customers: { customers: 0, repeat_customers: 0, repeat_rate_pct: null, orders_per_customer: null, avg_delivered_value: null, one_order: 0, two_three: 0, four_plus: 0 }, ...over,
});
