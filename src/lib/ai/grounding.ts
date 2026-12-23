import { latinDigits } from "../text";

const NUMBER = /\d+(?:[.,\u066B\u066C]\d+)*/g;
const toNumber = (s: string) => {
  const plain = s.replace(/[\u066C,](?=\d{3}(?!\d))/g, "").replace(/[\u066B,]/g, ".");
  return Number(plain);
};
/** Numbers in a text. "40k", "40 ألف" and "40 thousand" all count as 40000. */
export function numbersIn(text: string): number[] {
  const s = latinDigits(text);
  return [...s.matchAll(NUMBER)].map((m) => {
    const n = toNumber(m[0]);
    return /^\s*(?:k\b|thousand|[أا]لف)/i.test(s.slice(m.index + m[0].length)) ? Math.round(n * 1000) : n;
  }).filter(Number.isFinite);
}

/** Collects every number a tool returned, so the answer can be checked against it. */
export function collectNumbers(value: unknown, into: Set<number>) {
  if (typeof value === "number") into.add(value);
  else if (typeof value === "string") for (const n of numbersIn(value)) into.add(n);
  else if (Array.isArray(value)) for (const v of value) collectNumbers(v, into);
  else if (value && typeof value === "object") for (const v of Object.values(value)) collectNumbers(v, into);
}

/** Large numbers in a shop are prices. Any that no tool returned and the customer did not write is made up. */
export function isGrounded(sentence: string, known: Set<number>, threshold = 100) {
  const list = [...known];
  return numbersIn(sentence).every((n) => {
    if (n < threshold || known.has(n)) return true;
    // Allow the exact difference between two known figures: "2,500 cheaper".
    return list.some((a) => a >= threshold && known.has(a + n));
  });
}

/** Releases text sentence by sentence and swaps any sentence with an unknown price for a safe one. */
export function createGuard(known: Set<number>, safe: string, write: (text: string) => void) {
  let buffer = "";
  let replaced = false;
  const release = (s: string) => {
    if (isGrounded(s, known)) return write(s);
    if (!replaced) write(`${safe}${/\s*$/.exec(s)?.[0] ?? ""}`);
    replaced = true;
  };
  return {
    push(delta: string) {
      buffer += delta;
      let m: RegExpExecArray | null;
      // A dot between digits is a decimal point, not the end of a sentence.
      while ((m = /^[\s\S]*?(?:[.!؟?](?=\s)|\n)\s*/.exec(buffer))) { release(m[0]); buffer = buffer.slice(m[0].length); }
    },
    end() { if (buffer) release(buffer); buffer = ""; },
    get replaced() { return replaced; },
  };
}
