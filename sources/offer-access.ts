// SRC-04. Use only the signed-in student's token. Never retain contact or description fields.
import { plainText } from "./boards";
import { askedFor, yearsAsked } from "@/lib/listing";
import { roleOfTitle } from "@/lib/roles";
import { skillsIn } from "@/lib/skills";
import { Job } from "@/lib/contracts";
import { z } from "zod";
import type { SourcePolicy } from "@/lib/contracts";

const Page = z.array(z.object({ id: z.number().int().positive() }).passthrough()).max(100);
const Details = z.object({
  id: z.number().int().positive(), company_id: z.number().int().positive(),
  title: z.string().trim().min(1).max(180), contract_type: z.enum(["stage","cdi","cdd"]),
  valid_at: z.iso.datetime({offset:true}), invalid_at: z.iso.datetime({offset:true}),
  little_description: z.string().max(20000).nullish(), big_description: z.string().max(100000).nullish(),
});

export function normalizeIntraOffer(raw: unknown, companies: ReadonlyMap<number,string>, now: Date): Job | null {
  const parsed = Details.safeParse(raw);
  if (!parsed.success) return null;
  const row = parsed.data;
  const companyId = companies.get(row.company_id);
  const title = plainText(row.title);
  const role = roleOfTitle(title);
  if (!companyId || !role || title.includes("@") || Date.parse(row.valid_at) > +now || Date.parse(row.invalid_at) <= +now) return null;
  const text = plainText([row.little_description,row.big_description].join("\n"));
  const {needed, bonus} = askedFor(text);
  const requiredSkills = skillsIn(title + "\n" + needed).slice(0,12);
  const preferredSkills = skillsIn(bonus).filter(s => !requiredSkills.includes(s)).slice(0,8);
  const day = (date: string) => new Date(date).toISOString().slice(0,10);
  return Job.parse({ id:String(row.id), sourceId:"intra-offers", companyId, title, field:role.field,
    engagement:row.contract_type === "stage" ? "internship" : "job",
    country:null, city:null, remote:"unknown", requiredSkills, preferredSkills, tasks:[],
    educationText:null, monthlyMad:null, minYears:yearsAsked(text), startsOn:null,
    postedOn:day(row.valid_at), expiresOn:day(row.invalid_at), lastCheckedAt:now.toISOString(),
    applyUrl:"https://companies.intra.42.fr/offers/" + row.id, isFictional:false });
}

export function permitsIntra(policy: SourcePolicy) {
  const { allow } = policy;
  return policy.id === "intra-offers" && policy.scope === "42" && !policy.isFictional &&
    allow.retrieve && allow.display && allow.store && allow.rank && !!policy.retentionDays && !!policy.permissionRef.trim();
}

export async function readIntraOffers(token: string, policy: SourcePolicy, companies: ReadonlyMap<number,string>) {
  const jobs = new Map<string, Job>();
  const now = new Date();
  const empty = { ids: [] as string[], jobs: [] as Job[] };
  if (!permitsIntra(policy)) return empty;
  const ids = new Set<string>();
  const signal = AbortSignal.timeout(8000);
  for (let page = 1; page <= 5; page++) {
    const url = new URL("https://api.intra.42.fr/v2/offers");
    url.searchParams.set("sort","-created_at");
    url.searchParams.set("page[number]", String(page));
    url.searchParams.set("page[size]", "100");
    const res = await fetch(url,{ headers:{ Authorization:"Bearer " + token }, cache:"no-store", redirect:"error", signal });
    if (!res.ok) return empty;
    const rows = Page.safeParse(await res.json());
    if (!rows.success) return empty;

    for (const row of rows.data) {
      if (row.invalid_at != null && !(Date.parse(String(row.invalid_at)) > +now)) continue;
      if (row.valid_at != null && !(Date.parse(String(row.valid_at)) <= +now)) continue;
      ids.add(String(row.id));
      const job = normalizeIntraOffer(row, companies, now);
      if (job) jobs.set(job.id,job);
    }
    if (rows.data.length < 100) break;
    await new Promise(resolve => setTimeout(resolve,550));
  }
  return { ids:[...ids], jobs:[...jobs.values()] };
}

export async function offerAccess(token: string, policy: SourcePolicy) {
  return (await readIntraOffers(token, policy, new Map())).ids;
}
