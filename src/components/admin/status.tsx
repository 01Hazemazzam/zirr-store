import type { Locale } from "@/lib/i18n";
import { orderStatus } from "@/lib/i18n/assistant";
import type { OrderStatus } from "@/server/admin/orders-data";
import { Badge, type Tone } from "./page";

const tone: Record<OrderStatus, Tone> = { pending: "amber", confirmed: "sea", processing: "sea", shipped: "sea", delivered: "green", cancelled: "red", refunded: "grey" };

export function StatusBadge({ status, locale }: { status: OrderStatus; locale: Locale }) {
  return <Badge tone={tone[status]}>{orderStatus[locale][status]}</Badge>;
}
