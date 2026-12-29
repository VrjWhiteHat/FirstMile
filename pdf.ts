"use client";
import type { Page } from "./schema";
export async function loadPdf(file: File) {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  return pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
}
export type Doc = Awaited<ReturnType<typeof loadPdf>>;

export async function renderPage(doc: Doc, n: number, quote = "") {
  const page = await doc.getPage(n);
  const viewport = page.getViewport({ scale: 1.6 });
  const canvas = document.createElement("canvas");
  canvas.width = viewport.width; canvas.height = viewport.height;
  const ctx = canvas.getContext("2d")!;
  await page.render({ canvasContext: ctx, viewport }).promise;
  const target = quote.replace(/\s+/g, "");
  if (target) {
    ctx.fillStyle = "rgba(56,103,232,.22)";
    for (const t of (await page.getTextContent()).items) {
      if (!("str" in t)) continue;
      const s = t.str.replace(/\s+/g, "");
      if (s.length < 4 || !(target.includes(s) || s.includes(target))) continue;
      const [x, y] = viewport.convertToViewportPoint(t.transform[4], t.transform[5]);
      ctx.fillRect(x, y - t.height * 1.6, t.width * 1.6, t.height * 1.9);
    }
  }
  return canvas;
}

export async function readPages(doc: Doc, progress: (s: string) => void): Promise<Page[]> {
  const pages: Page[] = [];
  let worker: any;
  try {
    for (let n = 1; n <= doc.numPages; n++) {
      progress(`Reading page ${n} of ${doc.numPages}`);
      const content = await (await doc.getPage(n)).getTextContent();
      let text = content.items.map((t) => ("str" in t ? t.str + (t.hasEOL ? "\n" : "") : "")).join("");
      const ocr = text.trim().length < 40;
      if (ocr) {
        progress(`Scanned page ${n}: running OCR`);
        worker ??= await (await import("tesseract.js")).createWorker("eng");
        text = (await worker.recognize(await renderPage(doc, n))).data.text;
      }
      pages.push({ text, ocr });
    }
  } finally { await worker?.terminate(); }
  return pages;
}
