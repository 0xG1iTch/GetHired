import { beforeEach, expect, test, vi } from "vitest";
import { viewer } from "@/fixtures/demo";
import { alike, canonicalLink, similarEvents, similarOffers } from "@/lib/duplicates";
import { calendarLink, forPerson, readEvent, registerText, whenText, whyForYou, type TechEvent } from "@/lib/events";
import { daysIn } from "@/lib/listing";

const { session, admin } = vi.hoisted(() => ({ session: vi.fn(), admin: vi.fn() }));
vi.mock("@/services/identity/session", async (original) => ({ ...(await original<typeof import("@/services/identity/session")>()), requireIdentitySession: session }));
vi.mock("@/services/identity/admin", () => ({ importClient: admin }));
import { addEvent, EventInput } from "@/services/events";

const today = "2026-12-24";
const event = (change: Partial<TechEvent> = {}): TechEvent => ({ id: "a", title: "Example Hackathon", kind: "hackathon", organizer: "Example", about: null, topics: ["ai"], startsOn: "2027-02-10", endsOn: "2027-02-12", registerBy: null, place: "morocco", city: "Rabat", country: null, url: "https://example.org/hack", logo: null, ...change });

test("dates are read in English and French, and a day without a year is the next one", () => {
  expect(daysIn("From April 26–28, 2027", today)).toEqual(["2027-04-26", "2027-04-28"]);
  expect(daysIn("du 26 au 28 avril 2027, puis le 1er mai 2027", today)).toEqual(["2027-04-26", "2027-04-28", "2027-05-01"]);
  expect(daysIn("20 January: training. 26 December: party", today)).toEqual(["2026-12-26", "2027-01-20"]);
  expect(daysIn("30 February 2027 may be wrong", today)).toEqual([]);
});
test("an announcement fills in only what it says", () => {
  expect(readEvent("🚨 Registration is open: Example's Agentic #AI Hackathon\nThe ministry invites teams to build their own agents in three days with mentors.\n📅 20 January: online training\n📅 27 January: final, Riyadh\nRegister before 15 January\nRegister: https://lnkd.in/x", today))
    .toMatchObject({ title: "Example's Agentic AI Hackathon", kind: "hackathon", startsOn: "2027-01-20", endsOn: "2027-01-27", registerBy: "2027-01-15", place: "abroad", country: "Saudi Arabia", url: "", topics: expect.arrayContaining(["ai"]) });
  expect(readEvent("EXAMPLE EXPO 2027: BIGGER THAN EVER.\nMarrakech, April 26–28, 2027, for startups.\nhttps://example.org", today)).toMatchObject({ title: "EXAMPLE EXPO 2027", kind: "conference", place: "morocco", city: "Marrakech", url: "https://example.org" });
  expect(readEvent("Come and meet us one day", today)).toMatchObject({ kind: "", startsOn: "", place: "" });
});
test("events that suit the student come first, with the reason, and finished ones are gone", () => {
  const person = { interests: ["security" as const], roleId: "ai-engineer", cities: ["Rabat"] };
  expect(whyForYou(event(), person)).toEqual(["AI fits your path, AI engineer", "It's in Rabat, one of your cities"]);
  expect(whyForYou(event({ topics: ["games"] }), person)).toEqual([]); // the city alone is no reason
  const rows = forPerson([event({ id: "games", topics: ["games"], startsOn: "2027-01-02", endsOn: null }), event({ id: "undated", startsOn: null, endsOn: null }), event({ id: "ai" }), event({ id: "ctf", topics: ["security"], startsOn: "2027-01-20", endsOn: null }),
    event({ id: "closed", registerBy: "2026-12-01" }), event({ id: "over", startsOn: "2026-12-01", endsOn: "2026-12-02" })], person, today);
  expect(rows.map((r) => r.event.id)).toEqual(["ctf", "ai", "undated", "closed", "games"]);
});
test("dates and deadlines read like a sentence, and the calendar gets the whole last day", () => {
  expect([whenText(event()), whenText(event({ endsOn: null })), whenText(event({ endsOn: "2027-03-01" })), whenText(event({ startsOn: null, endsOn: null }))]).toEqual(["10 to 12 February 2027", "10 February 2027", "10 February to 1 March 2027", "Date not announced yet"]);
  expect([registerText(event({ registerBy: "2027-01-05" }), today), registerText(event({ registerBy: today }), today), registerText(event({ registerBy: "2026-12-01" }), today)]).toEqual(["Register by 5 January, 12 days left", "Last day to register", "Registration closed on 1 December"]);
  expect(new URL(calendarLink(event())!).searchParams.get("dates")).toBe("20270210/20270213");
});

test("one page has one address, whatever tracking a share adds", () => {
  expect(canonicalLink("https://www.Example.org/Jobs/7/?utm_source=x&b=2&a=1")).toBe(canonicalLink("https://example.org/jobs/7?a=1&b=2"));
  expect(canonicalLink("https://ma.linkedin.com/jobs/view/devops-at-acme-4242424242?trk=x")).toBe(canonicalLink("https://www.linkedin.com/jobs/search/?currentJobId=4242424242"));
  expect(canonicalLink("https://ma.indeed.com/viewjob?jk=abc&from=share")).toBe("indeed:abc");
  expect(canonicalLink("https://acme.example/careers?ref=1")).not.toBe(canonicalLink("https://acme.example/careers?ref=2")); // here the code is the job
});
test("a close title at the same company and city is offered as a duplicate, another role is not", () => {
  const offer = { id: "1", title: "Stage PFE - Développeur Full Stack Java Angular (H/F)", companyId: "acme", city: "Rabat", engagement: "internship", applyUrl: "https://acme.example/1" };
  const typed = { ...offer, id: null, title: "Développeur Full Stack Java/Angular, Rabat", applyUrl: "https://other.example/9" };
  expect(similarOffers(typed, [offer]).map((o) => o.id)).toEqual(["1"]);
  for (const change of [{ companyId: "other" }, { city: "Tanger" }, { engagement: "job" }, { title: "Data analyst" }]) expect(similarOffers({ ...typed, ...change }, [offer]), JSON.stringify(change)).toEqual([]);
  expect(similarOffers({ ...typed, title: "Anything", applyUrl: "https://acme.example/1?utm_medium=x" }, [offer])).toHaveLength(1);
  expect(alike("Stage PFE 2027", "Stage PFE 2026")).toBe(0); // words every offer has prove nothing
});
test("two editions of one event are two events", () => {
  expect(similarEvents({ id: null, title: "Example Hackathon Maroc", startsOn: "2027-02-11", endsOn: null, url: "https://a.example" }, [event()])).toHaveLength(1);
  expect(similarEvents({ id: null, title: "Example Hackathon", startsOn: "2027-06-11", endsOn: null, url: "https://a.example" }, [event()])).toEqual([]);
});

const input = { title: "New Hackathon", kind: "hackathon", organizer: "", about: "", topics: ["ai", "ai"], startsOn: "2027-05-01", endsOn: "", registerBy: "", place: "online", city: "Rabat", country: "France", url: "https://new.example/hack", logo: "", different: false };
const rows: [string, unknown][] = [];
beforeEach(() => {
  rows.length = 0;
  const list = { select: () => ({ order: async () => ({ data: [{ id: "00000000-0000-4000-8000-000000000001", title: "Example Hackathon", kind: "hackathon", organizer: null, about: null, topics: [], starts_on: "2027-02-10", ends_on: null, register_by: null, place: "online", city: null, country: null, url: "https://example.org/hack", logo: null }], error: null }), gte: async () => ({ count: 0, error: null }) }) };
  session.mockResolvedValue({ user: { id: viewer.userId }, client: { from: () => list } });
  admin.mockReturnValue({ from: (table: string) => ({ insert: async (row: unknown) => { rows.push([table, row]); return { error: null }; } }) });
});
test("a student's event is saved unpublished with its owner, and a place that doesn't apply is dropped", async () => {
  const id = await addEvent(viewer, input);
  expect(rows).toEqual([["events", expect.objectContaining({ id, title: "New Hackathon", topics: ["ai"], city: null, country: null, ends_on: null })], ["event_submissions", { event_id: id, user_id: viewer.userId }]]);
  expect(rows[0][1]).not.toHaveProperty("published");
});
test("a likely copy needs the student's word, and wrong facts are refused", async () => {
  await expect(addEvent(viewer, { ...input, title: "Example Hackathon", startsOn: "2027-02-10" })).rejects.toMatchObject({ code: "invalid", message: expect.stringContaining("already have") });
  await addEvent(viewer, { ...input, title: "Example Hackathon", startsOn: "2027-02-10", different: true });
  expect(rows).toHaveLength(2);
  for (const wrong of [{ url: "http://new.example" }, { url: "https://lnkd.in/x" }, { url: "javascript:alert(1)" }, { startsOn: "2020-01-01" }, { endsOn: "2027-04-01" }, { place: "abroad", country: "" }, { kind: "party" }, { topics: ["cooking"] }, { published: true }, { logo: "https://x.example/logo.png" }])
    expect(EventInput.safeParse({ ...input, ...wrong }).success, JSON.stringify(wrong)).toBe(false);
});

test("one line with two dates keeps the event's day apart from the last day to register", () => {
  const today = "2026-12-24";
  expect(readEvent("Hackathon IA à Casablanca le 20 février 2027, inscription avant le 10 février 2027. https://example.org/h", today)).toMatchObject({ title: "Hackathon IA à Casablanca", startsOn: "2027-02-20", endsOn: "", registerBy: "2027-02-10" });
  expect(readEvent("Example Hackathon\nApply before 10 February 2027; finals on 20 February 2027 in Rabat", today)).toMatchObject({ startsOn: "2027-02-20", registerBy: "2027-02-10" });
  expect(readEvent("Example Hackathon, 5 March 2027\nRegistration deadline extended from 1 to 12 February 2027", today)).toMatchObject({ startsOn: "2027-03-05", registerBy: "2027-02-12" });
});
