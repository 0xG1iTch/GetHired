import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import ConnectionsPage from "@/app/(app)/connections/page";
import { viewer } from "@/fixtures/demo";
import { listMyExperiences } from "@/services/experiences";

vi.mock("@/app/(app)/viewer", () => ({ requireViewer: async () => viewer }));
vi.mock("@/app/(app)/connections/actions", () => ({ deleteAccountAction: vi.fn(), disconnectIntraAction: vi.fn() }));
vi.mock("@/app/(app)/profile/import-actions", () => ({ importRepositoriesAction: vi.fn(), refreshGithubAction: vi.fn(), addProjectAction: vi.fn() }));
vi.mock("@/services/experiences", () => ({ listMyExperiences: vi.fn() }));
vi.mock("@/services/identity", () => ({ identity: { listConnections: async () => [
  { provider: "github", status: "connected", login: "demo" }, { provider: "42", status: "not-connected" },
], listProjects: async () => [{ id: "p", source: "github", name: "webserv", url: null }] } }));

const page = async () => renderToStaticMarkup(await ConnectionsPage({ searchParams: Promise.resolve({}) }));

test("Y2 the page loads, and Continue asks new students about their experience first", async () => {
  vi.mocked(listMyExperiences).mockResolvedValueOnce([]);
  const html = await page();
  expect(html).toMatch(/href="\/experiences\/new"[^>]*>Continue</);
  expect(html).toContain('href="/profile/import"');
  expect(html).toContain("<strong>1</strong> project in your profile"); // and nothing about 42, which isn't connected
  vi.mocked(listMyExperiences).mockResolvedValueOnce([{ id: "one" }] as never);
  expect(await page()).toMatch(/href="\/profile"[^>]*>Continue to my profile</);
});
