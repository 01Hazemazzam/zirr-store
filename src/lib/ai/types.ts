import type { UIMessage } from "ai";
import type { ProductCardData } from "../catalog/types";

export type CompareRow = { label_ar: string; label_en: string; values: (string | null)[] };
export type OrderCard = { id: string; number: string; status: string; total: number; placed_at: string; items: { name_ar: string; name_en: string; quantity: number }[] };
export type AssistantParts = {
  products: { items: ProductCardData[] };
  compare: { items: ProductCardData[]; rows: CompareRow[] };
  orders: { items: OrderCard[] };
  notice: { mode: "ai" | "basic"; reason?: "no_key" | "limit" | "error" };
  conversation: { id: string };
};
export type AssistantMessage = UIMessage<never, AssistantParts>;
export type Emit = <K extends "products" | "compare" | "orders">(kind: K, data: AssistantParts[K]) => void;
