import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import AccountsPage from "@/app/(app)/settings/connections/page";
import PrivacySettings from "@/app/(app)/settings/privacy/page";
import SettingsPage from "@/app/(app)/settings/page";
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

test("New students can go straight to career guidance without work history", async () => {
  vi.mocked(listMyExperiences).mockResolvedValueOnce([]);
  const html = await page();
  expect(html).toContain('href="/agent">Review my skills');
  expect(html).toContain('href="/stories/new?next=profile"');
  expect(html).toContain("Optional");
  expect(html).toContain('href="/settings/projects/import"');
  expect(html).toContain("<strong>1</strong> project in your profile"); // and nothing about 42, which isn't connected
  vi.mocked(listMyExperiences).mockResolvedValueOnce([{ id: "one" }] as never);
  const returning = await page();
  expect(returning).toContain('href="/agent"');
  expect(returning).not.toContain("next=profile");
});

test("Settings keeps account controls separate from the onboarding step", async () => {
  const general = renderToStaticMarkup(await SettingsPage());
  const privacy = renderToStaticMarkup(PrivacySettings());
  const html = renderToStaticMarkup(await AccountsPage({ searchParams: Promise.resolve({}) }));
  expect(html).toContain("Connected as demo");
  expect(html).toContain('href="/api/connect/42?from=settings"');
  expect(html).toContain('href="/settings/projects/import"');
  expect(general).toContain('aria-label="Color theme"');
  expect(privacy).toContain('href="/settings/experiences"');
  expect(privacy).toContain('href="/privacy"');
  expect(general).toContain('action="/auth/sign-out"');
  expect(privacy).toMatch(/<input[^>]*required[^>]*name="understood"/);
  expect(html).not.toContain('href="/stories/new?next=profile"');
});
