import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { PageTabs } from "@/components/shell/page-tabs";
import { marketNow, patterns, projectIdeas } from "@/lib/learn";

it("shows one part, says which one, and keeps the others in the page so a link inside them works (UX-77)", () => {
  const html = renderToStaticMarkup(<PageTabs label="Test" tabs={[{ id: "a", title: "One", body: "first" }, { id: "b", title: "Two", count: 0, body: <p id="deep">second</p> }]} />);
  expect(html).toMatch(/aria-current="page"[^>]*>One</);
  expect(html.match(/aria-current/g)).toHaveLength(1);
  expect(html).toMatch(/data-part="b" hidden=""[^>]*><p id="deep">/);
  expect(html).toContain("<small>0</small>");
});
it("every project ends with something to measure and a place to start, and every market claim has its source (UX-78)", () => {
  for (const idea of Object.values(projectIdeas).flat()) { expect(idea.proof.length, idea.title).toBeGreaterThan(20); expect(idea.start.url, idea.title).toMatch(/^https:/); }
  for (const { source } of marketNow) expect(source.url).toMatch(/^https:/);
  expect(patterns.every((one) => one.problems.length > 0 && one.use)).toBe(true);
});
