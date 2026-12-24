import { MockLanguageModelV4, simulateReadableStream } from "ai/test";
import type { LanguageModel } from "ai";
import { describe, expect, it, vi } from "vitest";
import { products } from "./fixtures";

vi.mock("@/lib/catalog/queries", () => ({ listProducts: async () => ({ items: products, total: products.length }) }));
const { runAssistant } = await import("@/lib/ai/assistant");
const { basicAnswer, findProducts, readBudget, readCategory, readUse } = await import("@/lib/ai/basic");
const { createGuard, isGrounded, numbersIn } = await import("@/lib/ai/grounding");
type Toolbox = import("@/lib/ai/tools").Toolbox;

const toolbox = (over: Record<string, unknown> = {}) => ({
  search_products: vi.fn(async () => ({ total: 1, products: [{ name: "Nawa Air 14", price_egp: 38900 }] })), get_product_details: vi.fn(async () => ({})), compare_products: vi.fn(async () => ({})),
  get_store_policies: vi.fn(async () => ({})), get_customer_order: vi.fn(async () => ({ error: "sign_in_required" })), get_inventory_availability: vi.fn(async () => ({})), ...over,
}) as unknown as Toolbox;

const usage = { inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: 1, text: 1, reasoning: 0 } };
const finish = (unified: "stop" | "tool-calls") => ({ type: "finish" as const, finishReason: { unified, raw: unified }, usage });
const says = (...parts: string[]) => [{ type: "stream-start" as const, warnings: [] }, { type: "text-start" as const, id: "t" }, ...parts.map((delta) => ({ type: "text-delta" as const, id: "t", delta })), { type: "text-end" as const, id: "t" }, finish("stop")];
const calls = (toolName: string, input: object) => [{ type: "stream-start" as const, warnings: [] }, { type: "tool-call" as const, toolCallId: "c1", toolName, input: JSON.stringify(input) }, finish("tool-calls")];
const model = (...steps: ReturnType<typeof says | typeof calls>[]) => {
  let i = 0;
  return new MockLanguageModelV4({ doStream: async () => ({ stream: simulateReadableStream({ chunks: steps[Math.min(i++, steps.length - 1)] as never[] }) }) }) as LanguageModel;
};
const run = async (m: LanguageModel, tb = toolbox(), text = "a laptop for study") => {
  let out = "";
  await runAssistant({ model: m, toolbox: tb, locale: "en", history: [{ role: "user", content: text }], today: "2026-12-23", write: (t) => { out += t; } });
  return out;
};

describe("assistant with a model", () => {
  it("runs the tool and lets a price from the tool through", async () => {
    const tb = toolbox();
    expect(await run(model(calls("search_products", { category: "laptops" }), says("I would choose the Nawa Air 14 ", "for EGP 38,900. It is light.")), tb)).toBe("I would choose the Nawa Air 14 for EGP 38,900. It is light.");
    expect(tb.search_products).toHaveBeenCalledOnce();
  });
  it("replaces a price that no tool returned", async () => {
    const out = await run(model(calls("search_products", {}), says("The Nawa Air 14 costs EGP 29,", "999. It is light.")));
    expect(out).not.toContain("29,999");
    expect(out).toContain("confirmed price is on the product page");
    expect(out).toContain("It is light.");
  });
  it("throws when the provider fails, so the caller can use basic mode", async () => {
    const broken = new MockLanguageModelV4({ doStream: async () => { throw new Error("quota"); } }) as LanguageModel;
    await expect(run(broken)).rejects.toThrow();
  });
  it("keeps going when a tool fails", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await run(model(calls("search_products", {}), says("The catalog is not available right now.")), toolbox({ search_products: async () => { throw new Error("db down"); } }))).toBe("The catalog is not available right now.");
    log.mockRestore();
  });
});

describe("price guard", () => {
  it("reads numbers in both languages", () => {
    expect(numbersIn("٣٨٬٩٠٠ ج.م")).toEqual([38900]);
    expect(numbersIn("تحت 40 ألف")).toEqual([40000]);
    expect(numbersIn("1.2 kg, 40k")).toEqual([1.2, 40000]);
  });
  it("allows small numbers, known prices and exact differences", () => {
    const known = new Set([38900, 31500]);
    expect(isGrounded("14 hours", known)).toBe(true);
    expect(isGrounded("It costs 7,400 less", known)).toBe(true);
    expect(isGrounded("It costs 7,500 less", known)).toBe(false);
  });
  it("does not split a sentence at a decimal point", () => {
    let out = "";
    const g = createGuard(new Set(), "SAFE.", (t) => { out += t; });
    g.push("It weighs 1."); g.push("2 kg. Ok"); g.end();
    expect(out).toBe("It weighs 1.2 kg. Ok");
  });
});

describe("basic mode", () => {
  it.each([["لابتوب تحت ٤٠ ألف", 40000], ["under 40k", 40000], ["38,900 EGP", 38900], ["Hams H1", undefined], ["order ZR-100245", undefined], ["order zr 100245", undefined], ["laptop under 40000", 40000]])("reads the budget in %s", (text, budget) => expect(readBudget(text)).toBe(budget));
  it("reads the kind and the use", () => {
    expect([readCategory("عايز سماعة"), readUse("للجامعة")]).toEqual(["audio", "study"]);
    expect([readCategory("gaming laptop"), readUse("gaming laptop")]).toEqual(["laptops", "gaming"]);
  });
  it("prefers the longer product name", () => {
    expect(findProducts("قارن نبضة 2 برو و نبضة 2", products).map((p) => p.slug)).toEqual(["nabda-2-pro", "nabda-2"]);
    expect(findProducts("is the Nabda 2 Pro good?", products).map((p) => p.slug)).toEqual(["nabda-2-pro"]);
  });

  it("understands short names, and ignores words that fit several products", () => {
    const real = [["air", "MacBook Air 13 M2", "ماك بوك إير 13 M2"], ["pro", "MacBook Pro 14 M3", "ماك بوك برو 14 M3"], ["s24", "Galaxy S24 Ultra", "جالاكسي S24 ألترا"], ["ip", "iPhone 15", "آيفون 15"], ["ipm", "iPhone 15 Pro Max", "آيفون 15 برو ماكس"], ["max", "AirPods Max", "إيربودز ماكس"], ["xm3", "Sony WH-1000XM3", "سوني WH-1000XM3"], ["display", "Apple Studio Display 27", "آبل ستوديو ديسبلاي 27"], ["rog", "ROG Strix G15", "روج ستريكس G15"], ["app2", "AirPods Pro 2", "إيربودز برو 2"]]
      .map(([slug, name_en, name_ar]) => ({ ...products[0], id: slug, slug, name_en, name_ar }));
    const find = (t: string) => findProducts(t, real).map((p) => p.slug);
    expect(find("macbook air or macbook pro?")).toEqual(["air", "pro"]);
    expect(find("قارن الماك بوك اير و جالكسي S24 الترا")).toEqual(["air", "s24"]);
    expect(find("iphone 15 vs iphone 15 pro max")).toEqual(["ip", "ipm"]);
    expect(find("سماعة سوني ولا ايربودز ماكس")).toEqual(["xm3", "max"]);
    expect(find("an apple laptop, max 40000")).toEqual([]);
    expect(find("laptop for programming")).toEqual([]);
    expect(find("تسجيل الخروج")).toEqual([]);
    expect(find("macbook pro 2023")).toEqual(["pro"]);
    expect(find("الروج كويس؟")).toEqual(["rog"]);
  });
  const answer = (message: string, tb = toolbox(), earlier: string[] = []) => basicAnswer({ message, earlier, locale: "en", toolbox: tb, supportEmail: "" });
  it("asks a visitor to sign in before order help", async () => expect(await answer("where is my order")).toContain("sign in"));
  it("is honest that nobody is behind a demo store", async () => expect(await answer("I want a human")).toContain("without a support team"));
  it("recommends within the budget and says so when nothing fits", async () => {
    expect(await answer("laptop for study under 40000")).toContain("Nawa Air 14");
    expect(await answer("gaming laptop under 40000")).toMatch(/No laptop under .* dedicated graphics/);
  });
  it("keeps the subject of the last message", async () => {
    const tb = toolbox();
    await answer("something cheaper", tb, ["a phone please"]);
    expect(tb.search_products).toHaveBeenCalledWith(expect.objectContaining({ category: "phones", sort: "price_asc" }));
  });
});
