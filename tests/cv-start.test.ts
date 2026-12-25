import { readdirSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { readCv, shownIn } from "@/lib/cv";
import { starterCv } from "@/lib/cv-start";

const proof = [{ project: "Minishell", skills: ["c", "git"] }, { project: "Shop API", skills: ["sql", "docker"] }];
it("makes a first CV our own reader understands, the closest project first (UX-107)", () => {
  const text = starterCv({ name: "Sara Example", links: ["https://github.com/sara-example"], proof, asks: ["docker"], has42: true }), cv = readCv(text);
  expect(cv.contact).toMatchObject({ name: "Sara Example", links: ["https://github.com/sara-example"] });
  expect(cv.sections.map((s) => s.kind)).toEqual(["studies", "projects", "skills"]);
  expect(cv.sections[1].entries.map((e) => e.head[0])).toEqual(["Shop API", "Minishell"]);
  expect(text).toContain("- Skills shown: C, Git"); // our reader never counts a bare "C" (lib/skills.ts, everyday)
  expect([...shownIn(text)]).toEqual(expect.arrayContaining(["docker", "sql", "git"]));
});
it("says nothing the student didn't confirm", () => {
  expect(starterCv({ name: "Sara Example", links: [], proof: [], asks: ["docker"], has42: false })).toBe("Sara Example");
});
it("uses each animation name once, so no stylesheet replaces another's (UX-108)", () => {
  const files = ["app", "components"].flatMap((dir) => readdirSync(dir, { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".css")).map((f) => `${dir}/${f}`));
  const names = files.flatMap((f) => [...readFileSync(f, "utf8").matchAll(/@keyframes ([\w-]+)/g)].map((m) => m[1]));
  expect(names.filter((name, i) => names.indexOf(name) !== i)).toEqual([]);
});
