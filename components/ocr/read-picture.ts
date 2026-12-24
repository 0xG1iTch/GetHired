// Turns a picture into text, in the student's browser. The picture is never uploaded, and every file of the reader comes from our own site.
import { pictureProblem, readingScale, tidyText } from "@/lib/picture-text";

export class CannotReadPicture extends Error {}
type Tell = (words: string) => void;

// tesseract.js takes its files from a CDN unless it gets their addresses. The bundler copies these four next to the app's own scripts, like the PDF worker.
// shortcut: one core, for browsers with SIMD (Safari 16.4 or newer, as Next.js asks). An older one is told to paste the text.
const full = (url: URL) => new URL(url.href, location.href).href; // the bundler gives a path, and a worker needs the whole address
const files = {
  worker: () => full(new URL("tesseract.js/dist/worker.min.js", import.meta.url)),
  // The core belongs to tesseract.js, so pnpm keeps it here and not in the top folder.
  core: () => full(new URL("../../node_modules/.pnpm/node_modules/tesseract.js-core/tesseract-core-simd-lstm.wasm.js", import.meta.url)),
  fra: () => full(new URL("@tesseract.js-data/fra/4.0.0_best_int/fra.traineddata.gz", import.meta.url)),
  eng: () => full(new URL("@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz", import.meta.url)),
};
async function openReader(failed: (why: unknown) => void) {
  const { createWorker } = await import("tesseract.js");
  // It asks for "fra.traineddata.gz", and the bundler adds a hash to that name. So its worker starts with our addresses, and can fetch nothing else.
  const start = `const get = fetch, ours = ${JSON.stringify({ fra: files.fra(), eng: files.eng() })}; self.fetch = (url) => get(ours[url.split("/").pop().split(".")[0]]); importScripts(${JSON.stringify(files.worker())});`;
  const workerPath = URL.createObjectURL(new Blob([start], { type: "text/javascript" }));
  try { return await createWorker(["fra", "eng"], 1, { workerPath, corePath: files.core(), langPath: "/", workerBlobURL: false, cacheMethod: "none", errorHandler: failed }); }
  finally { URL.revokeObjectURL(workerPath); }
}

/** Reads the pictures one after the other. Stopping, or a failed download, closes the reader at once. */
export async function readPictures(pictures: Blob[], tell: Tell, signal?: AbortSignal): Promise<string> {
  let fail: (why: unknown) => void = () => {};
  const failed = new Promise<never>((_, reject) => { fail = reject; });
  failed.catch(() => {});
  signal?.addEventListener("abort", () => fail(signal.reason), { once: true });
  tell("Getting the reader ready. The first time, it downloads about 5 MB…");
  const opening = openReader(fail), text: string[] = [];
  try {
    const reader = await Promise.race([opening, failed]).catch((e) => { throw signal?.aborted ? e : new CannotReadPicture("The reader didn't download. Check your connection and try again, or paste the text."); });
    for (const [i, picture] of pictures.entries()) {
      tell(pictures.length > 1 ? `Reading page ${i + 1} of ${pictures.length}…` : "Reading the text in the picture…");
      text.push((await Promise.race([reader.recognize(picture), failed])).data.text);
    }
  } catch (e) { throw signal?.aborted || e instanceof CannotReadPicture ? e : new CannotReadPicture("We couldn't read this picture. Try another one, or paste the text."); }
  finally { opening.then((reader) => reader.terminate(), () => {}); }
  return tidyText(text.join("\n\n"));
}

export const toBlob = (canvas: HTMLCanvasElement) => new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new CannotReadPicture("This picture is too large for your browser. Take a screenshot of the text only, or paste the text."))));
async function resized(file: File): Promise<Blob> {
  const picture = await createImageBitmap(file).catch(() => { throw new CannotReadPicture("We couldn't open this picture. Try another one, or paste the text."); });
  const canvas = document.createElement("canvas"), scale = readingScale(picture.width, picture.height), pen = canvas.getContext("2d")!;
  canvas.width = Math.round(picture.width * scale); canvas.height = Math.round(picture.height * scale);
  pen.fillStyle = "#fff"; pen.fillRect(0, 0, canvas.width, canvas.height); // black text on a transparent picture
  pen.imageSmoothingQuality = "high"; pen.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  return toBlob(canvas);
}
export async function readPicture(file: File, tell: Tell, signal?: AbortSignal): Promise<string> {
  const problem = pictureProblem(file);
  if (problem) throw new CannotReadPicture(problem);
  const text = await readPictures([await resized(file)], tell, signal);
  if (text.length < 20) throw new CannotReadPicture("We found no text in this picture. Try a sharper one, or paste the text.");
  return text;
}
