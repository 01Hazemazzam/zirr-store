export type CartLine = {
  variant_id: string; product_id: string; slug: string; sku: string;
  name_ar: string; name_en: string; variant_ar: string; variant_en: string; image: string | null;
  price: number; compare_at_price: number | null; quantity: number; available: number; line_total: number;
};
export type CartSummary = {
  lines: CartLine[]; count: number; subtotal: number; discount: number; delivery_fee: number; total: number;
  coupon: { code: string; ok?: boolean; error?: string; min_order?: number } | null;
};
export type DeliveryMethod = "standard" | "express";
export const emptyCart: CartSummary = { lines: [], count: 0, subtotal: 0, discount: 0, delivery_fee: 0, total: 0, coupon: null };
