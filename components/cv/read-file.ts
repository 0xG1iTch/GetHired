// Turns a PDF or Word file into text, in the student's browser. The file is never uploaded.
import { isContact } from "@/lib/cv";
import type { CvFile } from "@/lib/cv-check";

export class CannotRead extends Error {}
type Piece = { x: number; y: number; width: number; text: string };
export type ReadFile = { body: string } & CvFile;

const mark = /^[•●▪◦‣∙·*➢➤►✓–—-]/;
/** Chrome and Google Docs draw their bullets as shapes, so the text has none. Then a line set in from the margin, like at least one other, is a bullet. */
function withBullets(rows: { x: number; text: string }[]): string[] {
  const margin = Math.min(...rows.map((row) => row.x)), at = (x: number) => rows.filter((row) => Math.abs(row.x - x) < 1.5).length;
  if (rows.some((row) => mark.test(row.text))) return rows.map((row) => row.text);
  return rows.map(({ x, text }) => x - margin >= 8 && x - margin <= 60 && at(x) > 1 && !/^\p{Ll}/u.test(text) ? `• ${text}` : text);
}
/** Rows from top to bottom. Two columns are read one after the other, the way a person does, and reported. */
export function rowsOf(pieces: Piece[], pageWidth: number): { lines: string[]; columns: number } {
  const rows: Piece[][] = [];
  for (const piece of [...pieces].sort((a, b) => b.y - a.y || a.x - b.x)) {
    const row = rows.at(-1);
    if (row && Math.abs(row[0].y - piece.y) < 3) row.push(piece); else rows.push([piece]);
  }
  // A second column starts at the same place on many rows and holds real text. Dates on the right are short, so they don't count.
  const starts = new Map<number, number>();
  for (const piece of pieces) if (piece.x > pageWidth * 0.28 && piece.x < pageWidth * 0.75 && piece.text.trim().length > 14) { const at = Math.round(piece.x / 4); starts.set(at, (starts.get(at) ?? 0) + 1); }
  const [at, count] = [...starts].sort((a, b) => b[1] - a[1])[0] ?? [0, 0], split = at * 4 - 6;
  const left = pieces.filter((piece) => piece.x + piece.width <= split + 4).length;
  const join = (row: Piece[]) => ({ x: Math.min(...row.map((piece) => piece.x)), text: row.sort((a, b) => a.x - b.x).reduce((line, piece, i) => line + (i && piece.x - row[i - 1].x - row[i - 1].width > 1.5 ? " " : "") + piece.text, "").trim() });
  if (count >= 6 && left >= 6) {
    const side = (test: (piece: Piece) => boolean) => withBullets(rows.map((row) => join(row.filter(test))).filter((row) => row.text));
    return { lines: [...side((piece) => piece.x < split), ...side((piece) => piece.x >= split)], columns: 2 };
  }
  return { lines: withBullets(rows.map(join).filter((row) => row.text)), columns: 1 };
}
const linkWord = /(?<![\w./@-])(source code|code source|sources?|code|github|gitlab|linkedin|portfolio|website|site|demo|live|link|lien|repo|repository|d[ée]p[ôo]t)(?![\w./@-])/gi;
const bare = (url: string) => url.replace(/^https?:\/\/(www\.)?|\/$/g, "");
/** "source" or "LinkedIn" can be a link: the address is only in the file, not in its text. The link has to lie on that word, and on little else. */
export function withLink(text: string, x: number, y: number, width: number, marks: { url?: string; rect?: number[] }[]): string {
  const letter = width / text.length;
  return text.replace(linkWord, (word: string, _: string, at: number) => {
    const middle = x + (at + word.length / 2) * letter, url = marks.find(({ url, rect }) => /^https?:/.test(url ?? "") && rect && rect[2] - rect[0] < word.length * letter * 2 && middle > rect[0] - 12 && middle < rect[2] + 12 && y >= rect[1] - 3 && y <= rect[3])?.url;
    return url ? bare(url) : word;
  });
}
const profiles = [/^(?:[a-z]{2,3}\.)?linkedin\.com\/in\/[^/]+$/i, /^github\.com\/[^/]+$/i, /^[^/@\s]+@[^/@\s]+$/, /^\+?\d[\d .-]{8,}$/], shown = [/linkedin\.com\/in\//i, /github\.com\/[^/\s]+(?=[\s|,;]|$)/im, /\S@\S+\.\w/, /(?:\+|\b0)\d[\d .()-]{7,}\d/];
/** A profile behind a name or an icon is in the file and not in its text. The first of each kind goes under the other contact details,
 *  and only when the text shows none: the next LinkedIn in a CV can be a teacher's. */
export function withHidden(lines: string[], urls: string[]): string[] {
  const text = lines.join("\n"), links = urls.map((url) => url.replace(/^(?:mailto:|tel:|https?:\/\/(?:www\.)?)/, "").replace(/\/?(?:\?.*)?$/, ""));
  const hidden = profiles.flatMap((kind, i) => shown[i].test(text) ? [] : links.find((link) => kind.test(link)) ?? []);
  if (!hidden.length) return lines;
  const at = lines.slice(0, 15).findIndex(isContact);
  return lines.toSpliced(at < 0 ? 1 : at + 1, 0, hidden.join(" | "));
}
/** With a side column, the name can come after half of the CV. It is the biggest text of the first page, so it goes first. */
export function nameFirst(lines: string[], pieces: { text: string; y: number; size: number }[]): string[] {
  const big = pieces.reduce((a, b) => b.size > a.size ? b : a, { text: "", y: 0, size: 0 }), name = pieces.filter((one) => one.size === big.size && Math.abs(one.y - big.y) < 2).map((one) => one.text.trim()).join(" "), at = lines.indexOf(name);
  return at > 0 && /^\p{L}[\p{L}'’.-]+(?: \p{L}[\p{L}'’.-]*){1,3}$/u.test(name) ? [name, ...lines.toSpliced(at, 1)] : lines;
}
// The legacy build: the default one needs functions that only the newest browsers have.
async function readPdf(data: ArrayBuffer): Promise<ReadFile> {
  const pdf = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdf.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
  const task = pdf.getDocument({ data });
  try {
    const file = await task.promise, lines: string[] = [];
    let columns = 1;
    for (let i = 1; i <= Math.min(file.numPages, 6); i++) {
      const page = await file.getPage(i), [{ items }, marks] = await Promise.all([page.getTextContent(), page.getAnnotations()]);
      const read = rowsOf(items.flatMap((item) => "str" in item && item.str.trim() ? [{ x: item.transform[4], y: item.transform[5], width: item.width, text: withLink(item.str, item.transform[4], item.transform[5], item.width, marks) }] : []), page.getViewport({ scale: 1 }).width);
      const first = i > 1 ? read.lines : nameFirst(read.lines, items.flatMap((item) => "str" in item && item.str.trim() ? [{ text: item.str, y: item.transform[5], size: Math.round(Math.hypot(item.transform[2], item.transform[3])) }] : []));
      lines.push(...(i === 1 ? withHidden(first, marks.flatMap((mark) => mark.url ?? mark.unsafeUrl ?? [])) : first)); columns = Math.max(columns, read.columns);
    }
    return { body: lines.join("\n"), source: "pdf", columns };
  } finally { await task.destroy(); }
}
/** A Word file is a zip with one XML text inside. The browser already knows how to open both. */
async function readWord(data: ArrayBuffer): Promise<ReadFile> {
  const view = new DataView(data), bytes = new Uint8Array(data);
  let end = data.byteLength - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new CannotRead();
  const parts = new Map<string, Document>();
  for (let at = view.getUint32(end + 16, true), left = view.getUint16(end + 10, true); left > 0; left--) {
    const packed = view.getUint32(at + 20, true), size = view.getUint32(at + 24, true), length = view.getUint16(at + 28, true), next = at + 46 + length + view.getUint16(at + 30, true) + view.getUint16(at + 32, true), name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + length));
    if (name === "word/document.xml" || name === "word/_rels/document.xml.rels") {
      if (size > 20_000_000) throw new CannotRead();
      const local = view.getUint32(at + 42, true), start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true), part = new Blob([bytes.slice(start, start + packed)]);
      parts.set(name, new DOMParser().parseFromString(await new Response(view.getUint16(at + 10, true) === 0 ? part : part.stream().pipeThrough(new DecompressionStream("deflate-raw"))).text(), "application/xml"));
    }
    at = next;
  }
  const text = parts.get("word/document.xml"), urls = new Map([...parts.get("word/_rels/document.xml.rels")?.getElementsByTagName("Relationship") ?? []].filter((one) => one.getAttribute("TargetMode") === "External").map((one) => [one.getAttribute("Id"), one.getAttribute("Target") ?? ""]));
  if (!text) throw new CannotRead();
  // "LinkedIn" as a linked word: the address takes its place, like in a PDF.
  for (const link of text.getElementsByTagName("w:hyperlink")) {
    const url = urls.get(link.getAttribute("r:id")), [first, ...rest] = link.getElementsByTagName("w:t"), words = first ? [first, ...rest].map((one) => one.textContent).join("") : "";
    if (url && words && !words.trim().replace(linkWord, "")) { first.textContent = bare(url); for (const one of rest) one.textContent = ""; }
  }
  const paragraphs = [...text.getElementsByTagName("w:p")].map((p) => (p.getElementsByTagName("w:numPr").length ? "• " : "")
    + [...p.getElementsByTagName("*")].map((node) => node.tagName === "w:t" ? node.textContent : node.tagName === "w:tab" ? " " : node.tagName === "w:br" ? "\n" : "").join(""));
  return { body: withHidden(paragraphs, [...urls.values()]).join("\n"), source: "word", columns: null };
}
export async function readFile(file: File): Promise<ReadFile> {
  if (file.size > 8_000_000) throw new CannotRead("This file is over 8 MB. Export it again without large pictures.");
  const data = await file.arrayBuffer(), start = new TextDecoder("latin1").decode(data.slice(0, 5));
  let read: ReadFile;
  try { read = start === "%PDF-" ? await readPdf(data) : start.startsWith("PK") ? await readWord(data) : { body: "", source: "text", columns: null }; }
  catch (e) { throw e instanceof CannotRead && e.message ? e : new CannotRead("We couldn't open this file. If it has a password, remove it, or paste the text of your CV below."); }
  if (read.body.trim().length < 40) throw new CannotRead(read.source === "text" ? "Choose a PDF or a Word file (.docx), or paste the text of your CV below."
    : "We found no text in this file. It is probably a picture, so a recruiter's tool can't read it either. Export it again from Word, Google Docs or LaTeX, or paste its text below.");
  return read;
}
