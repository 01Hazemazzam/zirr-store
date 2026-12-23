export type Attributes = Record<string, string | number | boolean | string[]>;
export type Spec = { k_ar: string; k_en: string; v_ar: string; v_en: string };

/** One row of the `catalog` database function. */
export type ProductCardData = {
  id: string; slug: string;
  name_ar: string; name_en: string; tagline_ar: string; tagline_en: string;
  category: string; category_ar: string; category_en: string;
  attributes: Attributes; specs: Spec[];
  image: string | null; image_2: string | null;
  price: number; compare_at_price: number | null;
  variant_id: string; variant_count: number;
  in_stock: boolean; is_low: boolean; is_featured: boolean;
  created_at: string;
};
