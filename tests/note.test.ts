import { expect, it } from "vitest";
import { detailsIn, filled, missingIn, noDetails, NoteInput } from "@/lib/note";

it("finds what the text says and asks only for the rest", () => {
  const found = detailsIn("He did his PFE there last year, they asked him about SQL and React", 2026);
  expect(found).toMatchObject({ kind: "Internship", year: 2025, route: null });
  expect(found.skills).toEqual(expect.arrayContaining(["sql", "react"]));
  expect(missingIn(found)).toEqual(["route"]);
  expect(missingIn(detailsIn("she liked the team", 2026))).toEqual(["kind", "route", "skills", "year"]);
});
it("reads French, and doesn't take an interview stage for an internship", () => {
  expect(detailsIn("Stage en 2024, il a été recommandé par un ami", 2026)).toMatchObject({ kind: "Internship", route: "Someone I know", year: 2024 });
  expect(detailsIn("refused at the final stage", 2026).kind).toBeNull();
  expect(detailsIn("they plan it for 2031", 2026).year).toBeNull();
});
it("keeps what the student chose over what the text says", () => {
  expect(filled({ ...noDetails, kind: "Job" }, detailsIn("internship in 2025", 2026))).toMatchObject({ kind: "Job", year: 2025 });
});
it("refuses contact details and unknown values", () => {
  const note = { ...noDetails, toldBy: "friend", body: "Good mentor, two interviews" };
  expect(NoteInput.safeParse(note).success).toBe(true);
  expect(NoteInput.safeParse({ ...note, body: "Ask him at someone@example.com" }).success).toBe(false);
  expect(NoteInput.safeParse({ ...note, kind: "CEO" }).success).toBe(false);
  expect(NoteInput.safeParse({ ...note, sharedWith: "all" }).success).toBe(false);
  expect(NoteInput.safeParse({ ...note, toldBy: "me" }).success).toBe(false); // their own story goes through the story form
});
