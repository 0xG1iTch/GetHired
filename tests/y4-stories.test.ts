// Y4. Who may read, approve or withdraw is tested in supabase/checks/access.sql. This covers the app side.
import { beforeEach, expect, test, vi } from "vitest";
import { viewer } from "@/fixtures/demo";
import { storyLabel } from "@/lib/story";
import { requireIdentitySession } from "@/services/identity/session";
import { listStoriesToReview, reportStory, reviewStory, storyAuthors, submitStory, withdrawStory } from "@/services/stories";
vi.mock("@/services/identity/session", async original => ({ ...await original<typeof import("@/services/identity/session")>(), requireIdentitySession: vi.fn() }));

const experience = "00000000-0000-4000-8000-0000000000e1", version = "00000000-0000-4000-8000-0000000000f1";
const story = { applicationRoute: "LinkedIn", stages: ["Technical interview"], themes: ["SQL joins"], assessmentFormat: "Live coding", advice: "Practise joins." };
const rpc = vi.fn(), insert = vi.fn(), rows = vi.fn();
beforeEach(() => {
  vi.clearAllMocks();
  for (const write of [rpc, insert]) write.mockResolvedValue({ error: null });
  vi.mocked(requireIdentitySession).mockResolvedValue({ user: { id: viewer.userId }, client: { rpc, from: () => ({ insert, select: () => ({ in: () => ({ order: rows }) }) }) } } as never);
});

test("Y4 what the student typed is what is sent, with their choice of name (ARCH-57, UX-25)", async () => {
  await submitStory(viewer, experience, { ...story, advice: "  Practise joins. " }, false);
  expect(rpc).toHaveBeenLastCalledWith("submit_story", { for_experience: experience, content: story, with_login: false });
  await submitStory(viewer, experience, story, true);
  expect(rpc).toHaveBeenLastCalledWith("submit_story", { for_experience: experience, content: story, with_login: true });
});
test("Y4 a login comes only from the database rule, one per story that shows it", async () => {
  rpc.mockResolvedValue({ error: null, data: [{ version_id: version, login: "student", has_profile: true }] });
  expect([...await storyAuthors(viewer, [version, experience])]).toEqual([[version, { login: "student", hasProfile: true }]]);
  expect(rpc).toHaveBeenCalledWith("story_authors", { versions: [version, experience] });
});
test("Y4 links, emails and phone numbers are refused, normal technical words are not (ARCH-58)", async () => {
  for (const advice of ["See https://x.io/a", "www.site.org", "Ask me at a.b@mail.org", "Call 06 12 34 56 78", "Call +212612345678", "Look at atlaslabs.ma", "Ask @someone_1337"])
    await expect(submitStory(viewer, experience, { ...story, advice }, false), advice).rejects.toThrow("Remove links");
  await expect(submitStory(viewer, experience, { ...story, themes: ["me@mail.org"] }, false)).rejects.toThrow("Remove links");
  expect(rpc).not.toHaveBeenCalled();
  for (const advice of ["Socket.io, Node.js and ASP.NET", "Know HTTP 404 and 500, ports 8080 and 443", "It took 3 weeks in 2025-2026"])
    await submitStory(viewer, experience, { ...story, advice }, false);
  expect(rpc).toHaveBeenCalledTimes(3);
});
test("Y4 an empty story, an unknown choice and extra fields are refused", async () => {
  await expect(submitStory(viewer, experience, { ...story, themes: [], advice: null }, false)).rejects.toThrow("Write your story first");
  for (const bad of [{ stages: ["Bribe"] }, { themes: ["a1", "b2", "c3", "d4", "e5", "f6"] }, { advice: "x".repeat(1201) }, { companyId: "atlas-labs" }, { author: "me" }])
    await expect(submitStory(viewer, experience, { ...story, ...bad }, false)).rejects.toMatchObject({ code: "invalid" });
  expect(rpc).not.toHaveBeenCalled();
});
test("Y4 a refusal by the database reads the same as a missing story (ARCH-E19)", async () => {
  rpc.mockResolvedValue({ error: { code: "42501" } }); insert.mockResolvedValue({ error: { code: "42501" } });
  for (const attempt of [submitStory(viewer, experience, story, true), withdrawStory(viewer, experience), reviewStory(viewer, version), reviewStory(viewer, "not-an-id"),
    reportStory(viewer, version, "It looks false")])
    await expect(attempt).rejects.toMatchObject({ code: "not-found", message: "This story isn't available any more." });
  rpc.mockResolvedValue({ error: { code: "XX000" } });
  await expect(withdrawStory(viewer, experience)).rejects.toMatchObject({ code: "provider-unavailable" });
});
test("Y4 a report carries a listed reason, once per version", async () => {
  await reportStory(viewer, version, "It looks false");
  expect(insert).toHaveBeenCalledWith({ version_id: version, reporter_id: viewer.userId, reason: "It looks false" });
  await expect(reportStory(viewer, version, "I hate them")).rejects.toMatchObject({ code: "invalid" });
  insert.mockResolvedValue({ error: { code: "23505" } });
  await expect(reportStory(viewer, version, "It looks false")).rejects.toThrow("already reported");
});
test("Y4 the reviewer sees the text and the reasons, never an author or a hidden company", async () => {
  rows.mockResolvedValue({ error: null, data: [{ id: version, revision: 2, status: "reported", company_id: "suggested-1", field: "backend", engagement: "job", year: 2026, kind: "work",
    application_route: null, stages: [], themes: ["SQL"], assessment_format: null, advice: null, companies: null, stories: null, story_reports: [{ reason: "It looks false" }] }] });
  const [review] = await listStoriesToReview(viewer);
  expect(review).toMatchObject({ companyName: null, isMine: false, reported: true, reasons: ["It looks false"], themes: ["SQL"] });
  expect(JSON.stringify(review)).not.toMatch(/user_id|userId|reporter/);
});
test("Y4 a refusal needs a listed reason, and the author reads it", async () => {
  await reviewStory(viewer, version);
  expect(rpc).toHaveBeenLastCalledWith("review_story", { version, approve: true, reason: null });
  await reviewStory(viewer, version, "It is hard to understand");
  expect(rpc).toHaveBeenLastCalledWith("review_story", { version, approve: false, reason: "It is hard to understand" });
  for (const bad of ["", "Because", 1]) await expect(reviewStory(viewer, version, bad)).rejects.toThrow("Choose a reason");
  expect(rpc).toHaveBeenCalledTimes(2);
  expect(storyLabel(["withdrawn"], true, "It is hard to understand")).toContain("It is hard to understand");
  expect(storyLabel(["approved", "withdrawn"], true, "It is hard to understand")).toMatch(/^Story published.*It is hard to understand/);
});
test("Y4 the daily report limit is explained", async () => {
  insert.mockResolvedValue({ error: { code: "RL001" } });
  await expect(reportStory(viewer, version, "It looks false")).rejects.toThrow("5 stories a day");
});
test("Y4 the same topic twice is sent once", async () => {
  await submitStory(viewer, experience, { ...story, themes: ["SQL", " sql ", "Docker", "SQL"] }, false);
  expect(rpc.mock.calls[0][1].content.themes).toEqual(["SQL", "Docker"]);
});
test("Y4 the author always knows where the story stands (UX-29)", () => {
  expect(storyLabel([], false)).toBeNull();
  expect(storyLabel([], true)).toContain("Only you can read it");
  expect(storyLabel(["withdrawn", "submitted"], true)).toContain("waiting for review");
  expect(storyLabel(["approved", "submitted"], true)).toContain("new version is waiting");
  expect(storyLabel(["withdrawn", "approved"], true)).toContain("published, without your name");
  expect(storyLabel(["approved"], true, null, true)).toContain("with your 42 login");
  expect(storyLabel(["withdrawn", "reported"], true)).toContain("hidden after a report");
  expect(storyLabel(["withdrawn"], true)).toContain("not published");
});
