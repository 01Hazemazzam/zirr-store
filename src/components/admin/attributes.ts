/** The facts the assistant reads, by category. Numbers are stored as numbers: recommendations ignore text. */
export const uses = ["study", "work", "travel", "design", "gaming", "programming", "photo", "daily", "drawing", "reading", "home", "sport"] as const;
export const numberKeys = ["ram", "ssd", "gpu", "kg", "battery_h", "inch", "cameras", "hz"] as const;
export const booleanKeys = ["pen", "wireless", "anc", "portable"] as const;
export const textKeys = ["resolution"] as const;

export type AttributeKey = (typeof numberKeys)[number] | (typeof booleanKeys)[number] | (typeof textKeys)[number];

export const attributesByCategory: Record<string, AttributeKey[]> = {
  laptops: ["ram", "ssd", "gpu", "kg", "battery_h", "inch"],
  phones: ["ram", "ssd", "inch", "battery_h", "cameras"],
  tablets: ["ram", "ssd", "inch", "kg", "battery_h", "pen"],
  audio: ["battery_h", "wireless", "anc", "portable"],
  monitors: ["inch", "hz", "resolution"],
  accessories: ["wireless"],
};

export const isNumber = (k: string) => (numberKeys as readonly string[]).includes(k);
export const isBoolean = (k: string) => (booleanKeys as readonly string[]).includes(k);
