import type { Item, Page } from "./schema";

const rules: [Item["category"], RegExp][] = [
  ["Deadline", /last date|deadline|apply by|on or before|clos(es|ing)/i],
  ["Document", /certificate|mark ?sheet|photograph|passport|aadhaar|proof of|transcript|enclose|attach/i],
  ["Eligibility", /eligib|minimum|at least|family income|annual income|age (limit|of)|years of age/i],
  ["Step", /\b(apply|register|submit|upload|fill)\b|portal/i],
  ["Condition", /\b(must|shall|will be rejected|not eligible|cancelled|only)\b/i],
];
export const sentences = (text: string) =>
  text.replace(/\n\s*(?=[•▪●-]|\d{1,2}[.)]\s)/g, "¶").replace(/\s+/g, " ")
    .split(/¶|(?<!\b(?:Rs|No|Dr|Mr|St|e\.g|i\.e|\d))[.;!?]\s+(?=[A-Z0-9(•])/)
    .map((s) => s.trim()).filter((s) => s.length >= 12 && s.length <= 700);

export function extract(pages: Page[]): Item[] {
  const seen = new Set<string>();
  return pages.flatMap((p, i) => sentences(p.text).flatMap((quote) => {
    const hit = rules.find(([, r]) => r.test(quote));
    if (!hit || seen.has(quote)) return [];
    seen.add(quote);
    const vague = /to be (announced|notified)|tentative|may be|as applicable|subject to/i.test(quote);
    return [{ category: hit[0], page: i + 1, quote,
      status: p.ocr || vague ? "review" as const : "verified" as const,
      note: p.ocr ? "Read by OCR. Compare with the scan." : vague ? "Wording is not definite." : undefined }];
  }));
}
