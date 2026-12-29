import { z } from "zod";
export const Category = z.enum(["Eligibility","Deadline","Document","Step","Condition"]);
export const Item = z.object({
  category: Category, page: z.number().int().positive(), quote: z.string().min(12).max(700),
  status: z.enum(["verified","review","unverified"]), note: z.string().optional(),
});
export type Item = z.infer<typeof Item>;
export type Page = { text: string; ocr: boolean };
export const AiResponse = z.object({ items: z.array(Item.pick({ category: true, page: true, quote: true })).max(60) });
export const squash = (s: string) => s.replace(/\s+/g, "").toLowerCase();
