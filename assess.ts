import type { Item } from "./schema";
export type Answers = { marks: string; income: string; age: string };
export type Signal = { result: "meets" | "not" | "check"; label: string; item: Item };

const MONTHS = "january february march april may june july august september october november december".split(" ");
export function findDate(s: string): Date | null {
  let m = s.match(/\b(\d{1,2})[\/.-](\d{1,2})[\/.-](20\d\d)\b/);
  let d = 0, mo = 0, y = 0;
  if (m) [d, mo, y] = [+m[1], +m[2], +m[3]];
  else {
    const names = MONTHS.join("|");
    if ((m = s.match(new RegExp(`(\\d{1,2})(?:st|nd|rd|th)?\\s+(${names}),?\\s+(20\\d\\d)`, "i"))))
      [d, mo, y] = [+m[1], MONTHS.indexOf(m[2].toLowerCase()) + 1, +m[3]];
    else if ((m = s.match(new RegExp(`(${names})\\s+(\\d{1,2}),?\\s+(20\\d\\d)`, "i"))))
      [d, mo, y] = [+m[2], MONTHS.indexOf(m[1].toLowerCase()) + 1, +m[3]];
    else return null;
  }
  const date = new Date(y, mo - 1, d, 23, 59);
  return date.getMonth() === mo - 1 ? date : null;
}

const checks: { key: keyof Answers; label: string; topic: RegExp; value: RegExp; ok: (u: number, n: number) => boolean }[] = [
  { key: "marks", label: "Minimum marks", topic: /marks|aggregate|percent|%/i,
    value: /(?:minimum(?: of)?|at least|not less than)\D{0,30}?(\d{2}(?:\.\d+)?)\s*(?:%|per ?cent)/i, ok: (u, n) => u >= n },
  { key: "income", label: "Family income limit", topic: /income/i,
    value: /(?:not exceed(?:ing)?|not be more than|up ?to|maximum(?: of)?)\s*(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d+)?\s*(?:lakhs?)?)/i, ok: (u, n) => u <= n },
  { key: "age", label: "Upper age limit", topic: /\bage\b/i,
    value: /(?:not exceed(?:ing)?|not be more than|maximum(?: age)?(?: of)?|below the age of|upper age limit(?: is)?)\s*(\d{2})/i, ok: (u, n) => u <= n },
];
const exceptions = /\b(SC|ST|OBC|PwD|EWS|female|girls|relax\w*|except|unless|whereas|respectively|or)\b/i;

export function assess(items: Item[], a: Answers): Signal[] {
  return items.filter((i) => i.category === "Eligibility").map((item) => {
    const c = checks.find((c) => c.topic.test(item.quote));
    if (!c) return { result: "check", label: "Read and confirm yourself", item };
    const raw = item.quote.match(c.value)?.[1];
    const limit = raw ? parseFloat(raw.replace(/,/g, "")) * (/lakh/i.test(raw) ? 1e5 : 1) : NaN;
    const rivals = items.filter((x) => x.category === "Eligibility" && c.topic.test(x.quote)).length;
    if (!a[c.key] || !limit || rivals > 1 || item.status !== "verified" || exceptions.test(item.quote))
      return { result: "check", label: `${c.label}: ${!a[c.key] ? "your answer is missing" : "needs your reading"}`, item };
    return { result: c.ok(+a[c.key], limit) ? "meets" : "not", label: c.label, item };
  });
}
