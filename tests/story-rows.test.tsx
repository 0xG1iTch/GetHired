import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { StoryRow, StoryRows } from "@/components/stories/story-row";

const rows = (n: number) => Array.from({ length: n }, (_, i) => <StoryRow key={i} id={`story-${i}`} company={`Company ${i}`} companyId={null} about="Applied" fact={["Asked about:", "SQL"]}>text {i}</StoryRow>);

it("shows the first stories and keeps the rest in the page behind one button, so a link to any of them works", () => {
  const html = renderToStaticMarkup(<StoryRows>{rows(8)}</StoryRows>), [first, rest] = html.split("Show 2 more");
  expect(first.match(/id="story-/g)).toHaveLength(6);
  expect(rest.match(/id="story-/g)).toHaveLength(2);
  expect(rest).toContain("text 7");
});
it("has no button when every story fits, and follows a smaller first part", () => {
  expect(renderToStaticMarkup(<StoryRows>{rows(6)}</StoryRows>)).not.toContain("more");
  expect(renderToStaticMarkup(<StoryRows first={3}>{rows(6)}</StoryRows>)).toContain("Show 3 more");
});
