// UX-95, UX-96: what students do and say, for a reviewer's assistant. Counts and texts, never who. Rules, not guesses: each signal names its number.
import { AppError, type Viewer } from "@/lib/contracts";
import { roleById } from "@/lib/roles";
import { skillLabel } from "@/lib/skills";
import { actions, feedbackKinds, feedbackStatus, pages } from "@/lib/usage";
import { databaseFailure } from "./identity/session";
import { historyOf } from "@/lib/experience";
import { log, missingOf, name, reviewer, rows, state, storiesBy } from "./admin";
import { listQuestionsToReview } from "./questions";
import { listStoriesToReview } from "./stories";

const FEW = 3; // fewer people than this could point at somebody
type Count = { kind: string; what: string; times: number; people: number; most: number };
const dayFrom = (days: number) => new Date(Date.now() - days * 86_400_000).toLocaleDateString("en-CA", { timeZone: "Africa/Casablanca" }); // the day count_use saves
type Db = Awaited<ReturnType<typeof reviewer>>["db"];
/** The API gives at most 1,000 rows at a time, so a long list is read page after page until its end. */
export async function every<T>(page: (from: number, to: number) => PromiseLike<{ data: unknown; error: Parameters<typeof databaseFailure>[0] }>): Promise<T[]> {
  for (const all: T[] = []; ;) { const { data, error } = await page(all.length, all.length + 999); databaseFailure(error); const got = (data ?? []) as T[]; all.push(...got); if (got.length < 1000) return all; }
}
async function counts(db: Db, first_day: string, last_day: string): Promise<Count[]> {
  const all = await every<Count>((from, to) => db.rpc("usage_between", { first_day, last_day }).order("kind").order("what").range(from, to));
  return all.toSorted((a, b) => Number(b.people) - Number(a.people) || Number(b.times) - Number(a.times)).map((c) => ({ ...c, times: Number(c.times), people: Number(c.people), most: Number(c.most) }));
}
/** The most chosen values, only those at least 3 students share. */
function shared(values: unknown[], label: (v: string) => string = (v) => v) {
  return [...Map.groupBy(values.flat().filter(Boolean).map(String), (v) => v)].filter(([, all]) => all.length >= FEW).map(([v, all]) => ({ label: label(v), students: all.length })).toSorted((a, b) => b.students - a.students);
}
const used = [["projects", "Bring in projects"], ["cvs", "Add a CV"], ["career_decisions", "Follow an offer"], ["career_goals", "Set a goal"], ["experiences", "Add an experience"], ["stories", "Write a story"], ["company_questions", "Ask or answer about a company"], ["public_profiles", "Fill a public profile"]] as const;

export async function usage(viewer: Viewer, days: number) {
  const { db } = await reviewer(viewer);
  const [now, before, offers, companies, stories, profiles, waiting, history, using, daily] = await Promise.all([counts(db, dayFrom(days - 1), dayFrom(0)), counts(db, dayFrom(2 * days - 1), dayFrom(days)), rows(db, "offer"), rows(db, "company"), storiesBy(db),
    every<Record<string, unknown>>((from, to) => db.from("profiles").select("active_path_id,engagement,cities,interests").order("user_id").range(from, to)), feedbackRows(db), worked(db), db.rpc("students_using"), db.from("usage_counts").select("day,people,times").eq("kind", "visit").gte("day", dayFrom(days - 1)).limit(days)]);
  databaseFailure(using.error); databaseFailure(daily.error);
  const visitsOn = new Map(((daily.data ?? []) as { day: string; people: number; times: number }[]).map((d) => [d.day, d]));
  const students = new Map(((using.data ?? []) as { feature: string; students: number }[]).map((u) => [u.feature, Number(u.students)]));
  const company = new Map(companies.map((c) => [c.id, c])), offer = new Map(offers.map((o) => [o.id, o])), live = offers.filter((o) => state("offer", o) === "live");
  const of = (kind: string) => now.filter((c) => c.kind === kind), enough = (kind: string) => of(kind).filter((c) => c.most >= FEW).map((c) => ({ ...c, people: c.most })), visits = of("visit")[0] ?? { times: 0, people: 0 }, earlier = before.find((c) => c.kind === "visit") ?? { times: 0, people: 0 };
  const seen = of("page").map((c) => ({ page: pages[c.what] ?? c.what, people: c.people, times: c.times, times_per_person: Math.round((10 * c.times) / Math.max(1, c.people)) / 10 })), done = of("action").map((c) => ({ action: actions[c.what as keyof typeof actions] ?? c.what, people: c.people, times: c.times }));
  const openedCompanies = enough("company").flatMap((c) => { const row = company.get(c.what); return row ? [{ id: row.id, name: name(row), people: c.people, times: c.times, missing: missingOf(row), stories: stories.get(row.id) ?? 0 }] : []; });
  const openedOffers = enough("offer").flatMap((c) => { const row = offer.get(c.what); return row ? [{ id: row.id, title: name(row), company: company.has(String(row.company_id)) ? name(company.get(String(row.company_id))!) : null, people: c.people, times: c.times, state: state("offer", row) }] : []; });
  const looked = enough("search").map((c) => ({ search: c.what, people: c.people, times: c.times, ...(c.what.startsWith("skill: ") && { live_offers: live.filter((o) => ((o.required_skills ?? []) as string[]).includes(c.what.slice(7))).length }) }));
  const opens = of("page").find((c) => c.what === "/opportunities/*")?.times ?? 0, applied = of("action").find((c) => c.what === "apply")?.times ?? 0, problems = waiting.filter((f) => f.status === "new" && f.kind === "problem").length;
  const unopened = visits.people >= 10 ? ["/agent", "/roadmap", "/applications", "/cv", "/opportunities", "/market", "/companies", "/stories", "/events"].filter((p) => !of("page").some((c) => c.what === p)).map((p) => pages[p]) : [];
  const signals = [
    problems > 0 && { do: `Answer ${problems} new ${problems === 1 ? "problem" : "problems"}`, why: "Students wrote that something doesn't work", tool: "feedback, then answer_feedback" },
    ...looked.filter((s) => s.live_offers !== undefined && s.live_offers < 3).map((s) => ({ do: `Add offers that ask for ${skillLabel(s.search.slice(7))}`, why: `${s.people} people searched for it and ${s.live_offers} live ${s.live_offers === 1 ? "offer asks" : "offers ask"} for it`, tool: "check-jobs, then add_offer" })),
    ...openedCompanies.filter((c) => !c.stories).map((c) => ({ do: `Find a story about ${c.name}`, why: `${c.people} people opened its page and it has none`, tool: "find-stories" })),
    ...openedCompanies.filter((c) => c.missing.length > 2).map((c) => ({ do: `Complete ${c.name}`, why: `${c.people} people opened its page and it misses ${c.missing.join(", ")}`, tool: "research-company" })),
    opens >= 20 && applied / opens < 0.1 && { do: "Look at the offer page", why: `Opened ${opens} times, and the employer's site ${applied} times`, tool: "none: a change in the app" },
    ...unopened.map((page) => ({ do: `Look at ${page}`, why: "Nobody opened it in this period: hard to find, or not needed", tool: "none: a change in the app" })),
  ].filter((s) => !!s);
  return {
    period: { from: dayFrom(days - 1), to: dayFrom(0), days }, visits: { people_per_day_added_up: visits.people, pages_opened: visits.times, period_before: { people_per_day_added_up: earlier.people, pages_opened: earlier.times } },
    by_day: Array.from({ length: days }, (_, i) => dayFrom(days - 1 - i)).map((day) => ({ day, people: visitsOn.get(day)?.people ?? 0, pages: visitsOn.get(day)?.times ?? 0 })),
    pages: seen, come_back_to: seen.filter((p) => p.people >= FEW).toSorted((a, b) => b.times_per_person - a.times_per_person), actions: done,
    searches: looked, filters: enough("filter").map(({ what, people, times }) => ({ filter: what, people, times })), companies_opened: openedCompanies, offers_opened: openedOffers,
    preferences: { career_path: shared(profiles.map((p) => p.active_path_id), (id) => roleById(id)?.title ?? id), looking_for: shared(profiles.map((p) => p.engagement)), cities: shared(profiles.map((p) => p.cities)), event_topics: shared(profiles.map((p) => p.interests)) },
    features_students_use: used.map(([table, label]) => { const n = students.get(table) ?? 0; return { feature: label, students: n >= FEW ? n : n ? "fewer than 3" : 0 }; }),
    students_worked_at: history.map(({ id, ...h }) => ({ company: company.has(id) ? name(company.get(id)!) : id, ...h })),
    signals, how_to_read: `Reviewers' own visits are left out. For visits, pages and actions, a person who comes on 3 days counts 3 times. For companies, offers, searches and filters, people is the most on one single day, and they show only from ${FEW}. Searches that name no skill, role, city or company we know are counted as other: their words are never saved. No number here says who, and none predicts the future.`,
  };
}

/** Companies where at least 3 students from 1337 agreed to be counted. Postgres applies the same rule as on the company's page (UX-98). */
async function worked(db: Db) {
  const counted = await every<{ company_id: string }>((from, to) => db.from("experiences").select("company_id").eq("aggregate_consent", true).order("id").range(from, to));
  const all = await Promise.all([...new Set(counted.map((e) => e.company_id))].map(async (id) => { const { data, error } = await db.rpc("work_history", { company: id }); databaseFailure(error); return { id, ...historyOf(data) }; }));
  return all.flatMap(({ people, ...h }) => (people ? [{ ...h, students: people }] : [])).toSorted((a, b) => b.students - a.students);
}
const feedbackRows = (db: Db) => every<{ id: string; kind: keyof typeof feedbackKinds; body: string; status: keyof typeof feedbackStatus; answer: string | null; created_at: string }>((from, to) => db.from("feedback").select("id,kind,body,status,answer,created_at").order("created_at", { ascending: false }).order("id").range(from, to));
export async function readFeedback(viewer: Viewer, status: keyof typeof feedbackStatus | "all", limit: number) {
  const { db } = await reviewer(viewer), [all, stories, questions] = await Promise.all([feedbackRows(db), listStoriesToReview(viewer), listQuestionsToReview(viewer)]), found = all.filter((f) => status === "all" || f.status === status);
  return { new: Object.fromEntries(Object.keys(feedbackKinds).map((kind) => [kind, all.filter((f) => f.status === "new" && f.kind === kind).length])), total: found.length, items: found.slice(0, limit).map(({ body, created_at, ...f }) => ({ ...f, text: body, sent_on: created_at.slice(0, 10) })),
    reported: [...stories.filter((s) => s.reported).map((s) => ({ what: "a student's story", company: s.companyName, reasons: s.reasons })), ...questions.filter((q) => q.reported).map((q) => ({ what: q.answer_to ? "an answer" : "a question", company: q.company_name, reasons: q.reasons }))],
    note: "Reported texts are already hidden from students. Read and decide them on the site, at /review: students' own words stay there." };
}
export async function answerFeedback(viewer: Viewer, id: string, status: "planned" | "done" | "declined", answer: string | undefined, dryRun: boolean) {
  const { db } = await reviewer(viewer), one = (await feedbackRows(db)).find((f) => f.id === id), text = answer?.trim() || null;
  if (!one) throw new AppError("not-found", "No feedback has this id. Use feedback to get it.");
  if (text && (text.length < 2 || text.length > 300)) throw new AppError("invalid", "Keep the answer between 2 and 300 letters.");
  if (dryRun) return { would_answer: one.body, student_reads: [feedbackStatus[status], text].filter(Boolean).join(" ") };
  databaseFailure((await db.from("feedback").update({ status, answer: text }).eq("id", id)).error);
  return { answered: id, now: status, change_id: await log(viewer, "answer", "feedback", id, `${one.kind}: ${status}`, { status: one.status, answer: one.answer }, { status, answer: text }) };
}
