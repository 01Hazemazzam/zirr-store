import "server-only";
import type { Locale } from "../i18n";
import { money } from "../format";
import { normalize } from "../text";
import { listProducts } from "../catalog/queries";
import { reason, recommend, type Use } from "../catalog/recommend";
import type { ProductCardData } from "../catalog/types";
import type { categories, Toolbox } from "./tools";

type Category = (typeof categories)[number];
const has = (s: string, words: string[]) => words.some((w) => s.includes(w));

const categoryWords: [Category, string[]][] = [
  ["laptops", ["لابتوب", "لاب توب", "كمبيوتر محمول", "laptop", "notebook"]],
  ["phones", ["موبايل", "تليفون", "هاتف", "جوال", "phone", "mobile"]],
  ["tablets", ["تابلت", "لوحي", "ايباد", "tablet", "ipad"]],
  ["audio", ["سماع", "سبيكر", "هيدفون", "headphone", "earbud", "speaker", "audio", "headset"]],
  ["monitors", ["شاشه", "شاشات", "مونيتور", "monitor", "display"]],
  ["accessories", ["كيبورد", "لوحه مفاتيح", "ماوس", "keyboard", "mouse", "accessor", "اكسسوار"]],
];
const useWords: [Use, string[]][] = [
  ["gaming", ["العاب", "جيمنج", "جيمز", "gaming", "game"]],
  ["design", ["تصميم", "مونتاج", "رسومات", "design", "video edit", "photoshop", "3d"]],
  ["travel", ["سفر", "خفيف", "travel", "light", "portable"]],
  ["study", ["دراس", "جامعه", "مدرس", "كليه", "طالب", "study", "university", "school", "student", "college"]],
  ["work", ["شغل", "مكتب", "عمل", "برمج", "work", "office", "programming", "coding"]],
];

/** Reads a budget: "تحت 40 ألف", "under 40k", "38,900". */
export function readBudget(text: string): number | undefined {
  const s = normalize(text).replace(/(\d)[,،](?=\d{3})/g, "$1");
  const k = /(\d+(?:\.\d+)?)\s*(?:الف|k\b|thousand)/.exec(s);
  if (k) return Math.round(Number(k[1]) * 1000);
  const n = /(?<![a-z\d-]|zr\s)(\d{4,6})(?!\d)/.exec(s);
  return n ? Number(n[1]) : undefined;
}

/** Words that say too little to mean one product. */
const generic = new Set(["apple", "ابل", "studio", "ستوديو", "max", "pro", "mini", "ultra", "air", "generation", "ماكس", "ميني", "الترا", "العاشر", "الثاني", "master", "magic", "2nd generation", "10th generation", "الجيل العاشر", "الجيل الثاني"].map(normalize));

/** Finds product names, the longest first, so "Nabda 2 Pro" is not read as "Nabda 2". */
export function findProducts(text: string, all: ProductCardData[]): ProductCardData[] {
  let s = ` ${normalize(text)} `;
  const names = all.map((p) => [normalize(p.name_ar), normalize(p.name_en)]);
  // People leave out the last words ("MacBook Air") or the brand ("S24 Ultra"). A short name counts only when one product has it.
  const keys = all.flatMap((p, i) => names[i].flatMap((full) => {
    const w = full.split(" ");
    const short = w.flatMap((_, k) => [w.slice(0, k + 1).join(" "), w.slice(k).join(" ")])
      .filter((x) => x.length > 2 && !/^[\d\s]+$/.test(x) && !generic.has(x) && !readCategory(x) && names.filter((q) => q.some((y) => ` ${y} `.includes(` ${x} `))).length === 1);
    return [full, ...short].map((x) => [x, p] as const);
  })).sort((a, b) => b[0].length - a[0].length);
  const found: { at: number; p: ProductCardData }[] = [];
  for (const [key, p] of keys) {
    const at = s.search(new RegExp(`(?<![\\p{L}\\d])(?:ال|و|ب|لل|ل)?${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\d])`, "u"));
    if (at < 0) continue;
    if (!found.some((f) => f.p.id === p.id)) found.push({ at, p });
    s = s.slice(0, at + 1) + " ".repeat(key.length) + s.slice(at + 1 + key.length);
  }
  return found.sort((a, b) => a.at - b.at).map((f) => f.p);
}

export const readCategory = (t: string) => categoryWords.find(([, w]) => has(normalize(t), w))?.[0];
export const readUse = (t: string) => useWords.find(([, w]) => has(normalize(t), w))?.[0];

/** Answers without AI. It recognises common questions, calls the same tools and says when it does not understand. */
export async function basicAnswer({ message, earlier, locale: l, toolbox, supportEmail }: { message: string; earlier: string[]; locale: Locale; toolbox: Toolbox; supportEmail: string }): Promise<string> {
  const ar = l === "ar";
  const s = normalize(message);
  const all = (await listProducts({ limit: 48 })).items;
  const named = findProducts(message, all);

  if (has(s, ["موظف", "انسان", "بني ادم", "خدمه العملاء", "human", "real person", "agent", "representative"])) {
    if (supportEmail) return ar ? `تقدر تكلم فريق المتجر على ${supportEmail}.` : `You can reach the store team at ${supportEmail}.`;
    return ar ? "ده متجر تجريبي ومفيش فريق دعم وراه، فمش هقدر أحولك لشخص. أقدر أساعدك في المنتجات والسياسات وحالة طلبك." : "This is a demo store without a support team, so I cannot pass you to a person. I can help with products, policies and your order status.";
  }

  const number = /zr-?\s?(\d{4,12})/.exec(s)?.[1];
  if (number || has(s, ["طلبي", "طلباتي", "الاوردر", "اوردر", "حاله الطلب", "فين الطلب", "my order", "order status", "track", "where is my"])) {
    const r = await toolbox.get_customer_order({ order_number: number ? `ZR-${number}` : undefined });
    if ("error" in r) {
      if (r.error === "sign_in_required") return ar ? "سجّل الدخول الأول عشان أقدر أعرض طلباتك. لو طلبت كزائر، افتح الرابط اللي ظهر لك بعد الطلب." : "Please sign in so I can show your orders. If you ordered as a guest, open the link shown after checkout.";
      return ar ? "مش لاقي طلب بالرقم ده في حسابك." : "I cannot find that order in your account.";
    }
    return ar ? "دي طلباتك، وحالة كل طلب مكتوبة عليه." : "Here are your orders with the status of each one.";
  }

  const policy = has(s, ["استرجاع", "ارجاع", "ارجع", "استبدال", "return", "refund", "exchange"]) ? "returns" : has(s, ["ضمان", "warranty", "guarantee"]) ? "warranty"
    : has(s, ["توصيل", "شحن", "يوصل", "deliver", "shipping"]) ? "delivery" : has(s, ["دفع", "فيزا", "تقسيط", "كاش", "pay", "visa", "card", "cash", "instal"]) ? "payment" : null;
  if (policy) {
    const p = await toolbox.get_store_policies({ topic: "all" }) as unknown as { delivery: { standard_egp: number; express_egp: number; free_standard_from_egp: number; standard_working_days: number[]; express_working_days: number[] }; returns: { days: number }; warranty: { months_by_category: Record<string, number> } };
    const d = p.delivery, w = p.warranty.months_by_category;
    const range = (x: number[]) => x.join(ar ? " إلى " : " to ");
    const text = {
      returns: [`تقدر ترجع المنتج خلال ${p.returns.days} يوم من الاستلام، وتعاينه قبل ما تدفع.`, `You can return a product within ${p.returns.days} days of delivery, and check it before you pay.`],
      warranty: [`الضمان ${w.laptops} شهر على اللابتوبات والشاشات، و${w.phones} شهر على باقي المنتجات.`, `The warranty is ${w.laptops} months on laptops and monitors, and ${w.phones} months on everything else.`],
      delivery: [`التوصيل العادي ${money(d.standard_egp, l)} خلال ${range(d.standard_working_days)} أيام عمل، ومجاني من ${money(d.free_standard_from_egp, l)}. السريع ${money(d.express_egp, l)} خلال ${range(d.express_working_days)} يوم عمل.`, `Standard delivery costs ${money(d.standard_egp, l)} and takes ${range(d.standard_working_days)} working days. It is free from ${money(d.free_standard_from_egp, l)}. Express costs ${money(d.express_egp, l)} and takes ${range(d.express_working_days)} working days.`],
      payment: ["الدفع نقدًا عند الاستلام. الدفع بالكارت والتقسيط مش متاحين حاليًا.", "You pay in cash on delivery. Cards and instalments are not available yet."],
    }[policy];
    return ar ? text[0] : text[1];
  }

  if (named.length >= 2) {
    const [a, b] = named;
    await toolbox.compare_products({ slugs: named.slice(0, 4).map((p) => p.slug) });
    const gap = Math.abs(a.price - b.price), cheap = a.price <= b.price ? a : b, other = cheap === a ? b : a;
    const wins = new Map<ProductCardData, string[]>();
    const check = (key: string, low: boolean, arText: string, enText: string) => {
      const x = cheap.attributes[key], y = other.attributes[key];
      if (typeof x !== "number" || typeof y !== "number" || x === y) return;
      const winner = x < y === low ? cheap : other;
      wins.set(winner, [...(wins.get(winner) ?? []), ar ? arText : enText]);
    };
    check("kg", true, "أخف", "is lighter");
    check("ram", false, "ذاكرته أكبر", "has more memory");
    check("battery_h", false, "بطاريته أطول", "lasts longer");
    check("gpu", false, "رسوماته أقوى", "has stronger graphics");
    const extra = [...wins].map(([p, w]) => (ar ? `${p.name_ar} ${w.join(" و")}.` : `The ${p.name_en} ${w.join(" and ")}.`));
    const first = gap ? (ar ? `${cheap.name_ar} أوفر بـ ${money(gap, l)}.` : `The ${cheap.name_en} costs ${money(gap, l)} less.`) : ar ? "السعر واحد." : "They cost the same.";
    return [first, ...extra].join(" ") + (ar ? " باقي الفروق في الجدول." : " The table shows the rest.");
  }

  if (named.length === 1) {
    const p = named[0];
    await toolbox.get_product_details({ slug: p.slug });
    const stock = !p.in_stock ? (ar ? "وغير متوفر حاليًا" : "and it is out of stock right now") : p.is_low ? (ar ? "والكمية محدودة" : "and stock is limited") : ar ? "ومتوفر" : "and it is in stock";
    return ar ? `${p.name_ar}: ${p.tagline_ar}. سعره يبدأ من ${money(p.price, l)} ${stock}.` : `${p.name_en}: ${p.tagline_en.charAt(0).toLowerCase()}${p.tagline_en.slice(1)}. It starts at ${money(p.price, l)} ${stock}.`;
  }

  // Shopping. Missing details are taken from the last few messages, so "something cheaper" keeps its subject.
  const recent = [message, ...earlier.slice(-3).reverse()];
  const firstOf = <T,>(f: (t: string) => T | undefined) => recent.map(f).find((x) => x !== undefined);
  const own = { category: readCategory(message), use: readUse(message), budget: readBudget(message) };
  const cheaper = has(s, ["ارخص", "اوفر", "cheaper", "less expensive"]), alternatives = has(s, ["بديل", "غيره", "alternative", "something else"]);
  if (own.category || own.use || own.budget || cheaper || alternatives) {
    const use = own.use ?? firstOf(readUse);
    const category = own.category ?? firstOf(readCategory) ?? (use ? "laptops" : undefined);
    const budget = own.budget ?? firstOf(readBudget);
    if (category === "laptops" && use && !cheaper) {
      const r = recommend(all, use, budget ?? 1_000_000);
      if (r) {
        await toolbox.search_products({ category, use, max_price: r.overBudget ? undefined : budget, in_stock_only: true });
        const nm = r.best[`name_${l}`];
        return r.overBudget ? `${reason(r, use, budget ?? 0, l)} ${ar ? `وهو ${nm}.` : `That is the ${nm}.`}` : ar ? `أرشح لك ${nm} بسعر ${money(r.best.price, l)}. ${reason(r, use, budget ?? 0, l)}` : `I would choose the ${nm} for ${money(r.best.price, l)}. ${reason(r, use, budget ?? 0, l)}`;
      }
    }
    const r = await toolbox.search_products({ category, max_price: budget, in_stock_only: true, sort: cheaper ? "price_asc" : undefined });
    if (r.total) return cheaper ? (ar ? "رتبتهم لك من الأقل سعرًا." : "Here they are, lowest price first.") : ar ? `لقيت ${r.total} ${r.total > 10 ? "منتج" : "منتجات"} تناسب طلبك. دي أكتر اختيارات مطلوبة.` : `I found ${r.total} that ${r.total === 1 ? "matches" : "match"}. These are the most ordered.`;
    return ar ? "مفيش منتج متوفر بالمواصفات دي. جرّب ترفع الميزانية أو تغيّر النوع." : "Nothing in stock matches that. Try a higher budget or another kind of product.";
  }

  if (/^(ا?ل?سلام|اهلا|هاي|مرحبا|صباح|مساء|hi\b|hello|hey)/.test(s.trim())) return ar ? "أهلًا بيك. قول لي بتدور على إيه وميزانيتك كام، وأنا أرشح لك." : "Hello. Tell me what you are looking for and your budget, and I will suggest something.";
  const words = message.trim().slice(0, 80);
  const r = await toolbox.search_products({ query: words });
  if (r.total) return ar ? "ده اللي لقيته في الكتالوج." : "This is what I found in the catalog.";
  return ar ? "مش متأكد إني فهمتك. اكتب نوع الجهاز والميزانية، مثلًا: لابتوب للجامعة تحت 40 ألف. أو اسألني عن التوصيل والاسترجاع." : "I am not sure I understood. Tell me the kind of product and a budget, for example: a laptop for university under 40,000. You can also ask about delivery and returns.";
}
