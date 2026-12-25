import { expect, it } from "vitest";
import { filterOffers, sortOf } from "@/lib/offer-filter";

const now = Date.parse("2026-12-25T10:00:00Z");
const job = (id: string, title: string, postedOn: string) => ({ id, job: { title, postedOn, field: "backend" as const, requiredSkills: [], tasks: [] } });
const all = [job("a", "Backend developer", "2026-11-01"), job("b", "Frontend developer", "2026-12-24"), job("c", "Backend developer", "2026-12-20")];
const ids = (list: { id: string }[]) => list.map((one) => one.id).join("");

it("UX-103: offers keep the recommended order until the student asks for the newest", () => {
  expect(ids(filterOffers(all, { role: "", since: "", sort: "history" }, now).found)).toBe("abc");
  expect(ids(filterOffers(all, { role: "", since: "", sort: "date" }, now).found)).toBe("bca");
  expect(sortOf("anything")).toBe("history");
});
it("UX-103: field and date work together, and each choice counts what it would leave", () => {
  const { found, roles, sinces } = filterOffers(all, { role: "backend", since: "7", sort: "history" }, now);
  expect(ids(found)).toBe("c");
  expect(roles.map((one) => [one.id, one.count])).toEqual(expect.arrayContaining([["backend", 1], ["frontend", 1]]));
  expect(sinces.map((one) => one.count)).toEqual([0, 1, 1]);
});
