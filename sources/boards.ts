// Employers' own public job boards: read one, return its openings as plain data (SRC-20 to SRC-23).
// Pure: no database, no AI and no app imports. What we publish is decided in services/offer-check.ts.
import { z } from "zod";
import { findCity } from "@/lib/cities";

export type Board = { companyId: string; kind: "smartrecruiters" | "greenhouse" | "teamtailor"; slug: string };
/** One line per employer. Add one only for a board the employer publishes itself and that has openings in Morocco. */
export const boards: readonly Board[] = [
  { companyId: "alten", kind: "smartrecruiters", slug: "ALTEN" }, { companyId: "inetum", kind: "smartrecruiters", slug: "Inetum2" },
  { companyId: "devoteam", kind: "smartrecruiters", slug: "Devoteam" }, { companyId: "scalian", kind: "smartrecruiters", slug: "Scalian" },
  { companyId: "trigo", kind: "smartrecruiters", slug: "Trigo" }, { companyId: "mazars", kind: "smartrecruiters", slug: "MAZARS" },
  { companyId: "wavestone", kind: "smartrecruiters", slug: "Wavestone1" }, { companyId: "sgs", kind: "smartrecruiters", slug: "SGS" },
  { companyId: "veolia", kind: "smartrecruiters", slug: "Veolia" }, { companyId: "glovo", kind: "smartrecruiters", slug: "DeliveryHero" },
  { companyId: "bosch", kind: "smartrecruiters", slug: "BoschGroup" },
  { companyId: "artefact", kind: "greenhouse", slug: "artefact" }, { companyId: "nuitee", kind: "greenhouse", slug: "nuitee" },
  { companyId: "cash-plus", kind: "teamtailor", slug: "careers.cashplus.ma/fr" },
];
/** `inMorocco` is null when the board doesn't say. `text` is null when the board gives it on a second page. */
export type Opening = { id: string; title: string; type: string; city: string | null; inMorocco: boolean | null; postedOn: string; url: string; text: string | null };

const named: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "'", lsquo: "'", ldquo: '"', rdquo: '"', laquo: "«", raquo: "»", ndash: "-", mdash: "-", hellip: "...", bull: "-",
  eacute: "é", egrave: "è", ecirc: "ê", agrave: "à", acirc: "â", ccedil: "ç", ocirc: "ô", icirc: "î", iuml: "ï", ucirc: "û", ugrave: "ù", Eacute: "É", oelig: "œ" };
const code = (n: number) => Number.isInteger(n) && n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : " ";
const decode = (text: string) => text.replace(/&(?:#x([0-9a-f]+)|#(\d+)|([a-z]+));/gi, (_, hex, number, name) => hex ? code(parseInt(hex, 16)) : number ? code(Number(number)) : named[name] ?? " ");
/** A listing's HTML as plain text. It is read by our rules and then forgotten, never stored or rendered (SRC-22). */
export const plainText = (html: string): string => decode(decode(html).replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<(br|\/p|\/li|\/h\d|\/div|\/ul)[^>]*>/gi, "\n").replace(/<[^>]+>/g, " "))
  .replace(/[^\S\n]+/g, " ").replace(/\s*\n\s*/g, "\n").trim();

const MAX_BYTES = 6_000_000;
export type Get = (url: string) => Promise<string>;
/** Short, bounded and never redirected, because the addresses come from the list above (SRC-21). */
export const get: Get = async (url) => {
  const response = await fetch(url, { signal: AbortSignal.timeout(15_000), redirect: "error", cache: "no-store", headers: { Accept: "application/json, application/rss+xml" } });
  if (!response.ok) throw new Error(`${new URL(url).hostname} answered ${response.status}`);
  const text = await response.text();
  if (text.length > MAX_BYTES) throw new Error(`${new URL(url).hostname} sent too much`);
  return text;
};

const Smart = z.object({ totalFound: z.number(), content: z.array(z.object({ id: z.string(), name: z.string(), releasedDate: z.string(),
  location: z.object({ city: z.string().nullish(), country: z.string().nullish() }).nullish(), typeOfEmployment: z.object({ label: z.string().nullish() }).nullish() })) });
const SmartDetail = z.object({ jobAd: z.object({ sections: z.record(z.string(), z.object({ text: z.string().nullish() }).nullish()) }) });
const Green = z.object({ jobs: z.array(z.object({ id: z.number(), title: z.string(), absolute_url: z.url(), first_published: z.string().nullish(), updated_at: z.string(),
  location: z.object({ name: z.string().nullish() }).nullish(), content: z.string().nullish() })) });

const smart = (slug: string) => `https://api.smartrecruiters.com/v1/companies/${encodeURIComponent(slug)}/postings`;
/** A free text such as "Capital Tower, Casablanca, Maroc": the city we know in it, and whether it is in Morocco. Whole words only, or "Massachusetts" would be Assa. */
function place(text: string | null | undefined): Pick<Opening, "city" | "inMorocco"> {
  if (!text?.trim()) return { city: null, inMorocco: null };
  const words = text.split(/[^\p{L}\p{N}']+/u).filter(Boolean);
  const city = [4, 3, 2, 1].flatMap((size) => words.map((_, i) => findCity(words.slice(i, i + size).join(" ")))).find(Boolean) ?? null;
  return { city, inMorocco: city !== null || /\b(morocco|maroc)\b/i.test(text) };
}
const tag = (item: string, name: string) => decode((new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, "i").exec(item)?.[1] ?? "").replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/, "$1")).trim();
const dayOf = (date: string) => new Date(date).toISOString().slice(0, 10); // throws on a date we can't read, and the board counts as failed

export async function readBoard({ kind, slug }: Board, read: Get = get): Promise<Opening[]> {
  if (kind === "smartrecruiters") {
    const all: Opening[] = [];
    for (let offset = 0, total = 1; offset < Math.min(total, 500); offset += 100) {
      const page = Smart.parse(JSON.parse(await read(`${smart(slug)}?country=ma&limit=100&offset=${offset}`)));
      total = page.totalFound;
      all.push(...page.content.map((o) => ({ id: o.id, title: o.name, type: o.typeOfEmployment?.label ?? "", city: findCity(o.location?.city ?? "") ?? o.location?.city ?? null,
        inMorocco: o.location?.country ? o.location.country.toLowerCase() === "ma" : null, postedOn: dayOf(o.releasedDate), url: `https://jobs.smartrecruiters.com/${encodeURIComponent(slug)}/${encodeURIComponent(o.id)}`, text: null })));
    }
    return all;
  }
  if (kind === "greenhouse") return Green.parse(JSON.parse(await read(`https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(slug)}/jobs?content=true`))).jobs
    .map((o) => ({ id: String(o.id), title: o.title, type: "", ...place(o.location?.name), postedOn: dayOf(o.first_published ?? o.updated_at), url: o.absolute_url, text: plainText(o.content ?? "") }));
  const items = (await read(`https://${slug}/jobs.rss`)).match(/<item>[\s\S]*?<\/item>/g) ?? [];
  return items.map((item) => ({ id: /\/jobs\/(\d+)/.exec(tag(item, "link"))?.[1] ?? tag(item, "guid"), title: tag(item, "title"), type: "", ...place(tag(item, "tt:city") || tag(item, "tt:locations").replace(/<[^>]+>/g, " ")),
    postedOn: dayOf(tag(item, "pubDate")), url: z.url({ protocol: /^https$/ }).parse(tag(item, "link")), text: plainText(tag(item, "description")) }));
}
/** The full listing, for boards whose list leaves it out. Only the parts about the work, not the ones about the employer. */
export async function readText(board: Board, opening: Opening, read: Get = get): Promise<string> {
  if (opening.text !== null) return opening.text;
  const { jobAd: { sections } } = SmartDetail.parse(JSON.parse(await read(`${smart(board.slug)}/${encodeURIComponent(opening.id)}`)));
  return ["jobDescription", "qualifications", "additionalInformation"].map((name) => plainText(sections[name]?.text ?? "")).filter(Boolean).join("\n");
}
