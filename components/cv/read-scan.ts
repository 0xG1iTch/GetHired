// A scanned CV is a PDF made of pictures. Its first pages are drawn and read in the student's browser. The file is never uploaded.
import { readPictures, toBlob } from "@/components/ocr/read-picture";
import { readingScale } from "@/lib/picture-text";

/** The text of a scan, or null when the file isn't one: not a PDF, locked, or with real text in it. */
export async function readScan(file: File, tell: (words: string) => void): Promise<string | null> {
  if (file.size > 8_000_000 || await file.slice(0, 5).text() !== "%PDF-") return null; // the size read-file.ts accepts
  const pdf = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdf.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
  // shortcut: no wasmUrl, so a scan stored as JBIG2 or JPEG 2000 draws blank and counts as no text. Serve pdfjs-dist/wasm if students bring some.
  const task = pdf.getDocument({ data: await file.arrayBuffer() }), pictures: Blob[] = [];
  try {
    const scan = await task.promise.catch(() => null);
    if (!scan) return null;
    for (let i = 1; i <= Math.min(scan.numPages, 3); i++) {
      const page = await scan.getPage(i), { items } = await page.getTextContent();
      if (items.reduce((all, item) => all + ("str" in item ? item.str.trim().length : 0), 0) >= 40) return null;
      const paper = page.getViewport({ scale: 1 }), viewport = page.getViewport({ scale: readingScale(paper.width, paper.height, 3) });
      const canvas = document.createElement("canvas"); canvas.width = Math.floor(viewport.width); canvas.height = Math.floor(viewport.height);
      await page.render({ canvas, viewport }).promise;
      pictures.push(await toBlob(canvas));
    }
  } finally { await task.destroy(); }
  return readPictures(pictures, tell);
}
