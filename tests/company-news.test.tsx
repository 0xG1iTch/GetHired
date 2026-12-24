import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, test, vi } from "vitest";
import { CompanyNews } from "@/components/profile/company-news";
import { Tracker } from "@/components/profile/tracker";
import { StoryForm } from "@/components/stories/story-form";
import { viewer } from "@/fixtures/demo";
import { offersToTell } from "@/services/application-story";
import { companyNews, markNewsSeen, newsLines, type Found } from "@/services/company-news";

// A stand-in database: each table answers with its rows, and every call is written down.
const db = vi.hoisted(() => ({ rows: {} as Record<string, unknown[]>, calls: [] as [string, string, unknown[]][], live: [] as string[], told: [] as unknown[] }));
vi.mock("@/services/identity/session", () => ({
  databaseFailure: (error: unknown) => { if (error) throw error; },
  requireIdentitySession: async () => ({ user: { id: "me" }, client: { from: (table: string) => {
    const query: unknown = new Proxy({}, { get: (_, name: string) => name === "then" ? (done: (value: unknown) => void) => done({ data: db.rows[table] ?? [], error: null })
      : (...args: unknown[]) => { db.calls.push([table, name, args]); return query; } });
    return query;
  } } }),
}));
vi.mock("@/services/jobs", () => ({ listJobs: async () => db.live.map((id) => ({ id })) }));
vi.mock("@/services/experiences", () => ({ listMyExperiences: async () => db.told }));
vi.mock("@/app/(app)/applications/actions", () => ({ trackOffer: vi.fn(), seenNews: vi.fn() }));
vi.mock("@/app/(app)/career-actions", () => ({ recordChoice: vi.fn() }));
vi.mock("@/app/(app)/experiences/story-actions", () => ({ shareStoryAction: vi.fn() }));
beforeEach(() => { db.rows = {}; db.calls = []; db.live = []; db.told = []; });

const at = (minute: number) => `2026-12-24T10:${String(minute).padStart(2, "0")}:00.123456+00:00`;
const company = (id: string) => ({ id, name: id.toUpperCase(), is_fictional: false });
const story = (companyId: string, minute: number): Found => ({ companyId, at: at(minute), label: "A new student story", labels: "New student stories", href: `/companies/${companyId}#stories` });

test("UX-89 one line for each company, newest first, at most three, and never a number", () => {
  const ids = ["a", "b", "c", "d"], seen = new Map(ids.map((id) => [id, at(5)]));
  const lines = newsLines([ids.map((id, i) => story(id, 10 + i)).concat(story("d", 20))], seen, ids.map(company));
  expect(lines.map((line) => line.companyId)).toEqual(["d", "c", "b"]);
  expect(lines[0]).toMatchObject({ at: at(20), links: [{ label: "New student stories" }] });
  expect(lines[1].links[0].label).toBe("A new student story");
  expect(newsLines([[story("a", 5)]], seen, [company("a")]), "seen, or older than the day they tracked the offer").toEqual([]);
});

test("UX-89 only live offers the student can read and did not handle, and never their own story", async () => {
  db.rows = {
    career_decisions: [{ job_id: "j1", news_seen_at: at(5), jobs: { company_id: "a" } }, { job_id: "gone", news_seen_at: at(1), jobs: null }],
    companies: [company("a")],
    story_versions: [{ company_id: "a", published_at: at(9), stories: { id: "mine" } }],
    jobs: [["new", []], ["closed", []], ["tracked", [{ job_id: "tracked" }]]].map(([id, career_decisions]) => ({ id, company_id: "a", title: `Offer ${id}`, live_since: at(8), career_decisions, job_submissions: null })),
  };
  db.live = ["new", "tracked"];
  expect(await companyNews(viewer)).toEqual([{ companyId: "a", company: "A", isFictional: false, at: at(8), links: [{ label: "A new offer: Offer new", href: "/companies/a#offers" }] }]);
  expect(db.calls).toContainEqual(["story_versions", "eq", ["status", "approved"]]);
  expect(db.calls).toContainEqual(["career_decisions", "in", ["stage", ["saved", "applied", "interview", "offer"]]]);
});

test("UX-89 nothing followed reads nothing else, and nothing new shows nothing", async () => {
  expect(await companyNews(viewer)).toEqual([]);
  expect(new Set(db.calls.map(([table]) => table))).toEqual(new Set(["career_decisions"]));
  expect(renderToStaticMarkup(<CompanyNews news={[]} />)).toBe("");
});

test("UX-89 'seen' marks the student's own rows of the companies on screen, never back in time", async () => {
  db.rows = { career_decisions: [{ job_id: "j1", news_seen_at: at(5), jobs: { company_id: "a" } }, { job_id: "j2", news_seen_at: at(5), jobs: { company_id: "b" } }] };
  await markNewsSeen(viewer, [{ companyId: "a", at: at(9) }]);
  const change = db.calls.slice(db.calls.findIndex(([, name]) => name === "update"));
  expect(change.map(([, name, args]) => [name, ...args])).toEqual([["update", { news_seen_at: at(9) }], ["eq", "user_id", "me"], ["in", "job_id", ["j1"]], ["lt", "news_seen_at", at(9)]]);
  await expect(markNewsSeen(viewer, [{ companyId: "a", at: "soon" }])).rejects.toMatchObject({ code: "invalid" });
});

test("UX-88 a result starts a story from the student's own row, and accepting is never starting work", async () => {
  const row = (job_id: string, stage: string, company_id = "a") => ({ job_id, stage, jobs: { title: "Backend intern", field: "backend", engagement: "internship", company_id, companies: { name: "Atlas" } } });
  db.rows = { career_decisions: [row("1", "interview"), row("2", "offer"), row("3", "accepted"), row("4", "rejected"), row("5", "withdrawn"), row("6", "rejected", "told")] };
  db.told = [{ companyId: "told", story: { label: "Private. Only you can read it." } }, { companyId: "a", story: { label: null } }];
  const offers = await offersToTell(viewer);
  expect(offers.map((o) => [o.jobId, o.outcome])).toEqual([["1", "pending"], ["2", "offer-not-started"], ["3", "offer-not-started"], ["4", "rejected"], ["5", "withdrew"]]);
  expect(db.calls).toContainEqual(["career_decisions", "eq", ["user_id", "me"]]);
  const { company: name, role, outcome } = offers[2];
  const form = renderToStaticMarkup(<StoryForm login={null} hasProfile={false} draftKey="x" start={{ companies: [], given: { company: name, what: "application", role, outcome }, field: "backend", engagement: "internship", thisYear: 2026 }} />);
  expect(form).toMatch(/value="offer-not-started" selected/);
  expect(form).toMatch(/<input(?=[^>]*value="application")(?=[^>]*checked)[^>]*>/);
  expect(form, "private until they choose otherwise").toMatch(/<input(?=[^>]*value="me")(?=[^>]*checked)[^>]*>/);
  expect(form).not.toMatch(/<input(?=[^>]*value="work")(?=[^>]*checked)[^>]*>/);
});

test("UX-88 the tracker offers it only when the page says so", () => {
  expect(renderToStaticMarkup(<Tracker jobId="1" tell />)).toContain('href="/stories/new?offer=1"');
  expect(renderToStaticMarkup(<Tracker jobId="1" />)).not.toContain("/stories/new");
});
