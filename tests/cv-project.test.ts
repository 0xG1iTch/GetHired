import { describe, expect, it } from "vitest";
import { readCv } from "@/lib/cv";
import { onlyKnownNumbers, projectInCv, putProject } from "@/lib/cv-project";

const cv = `Sara Example
sara@example.com | +212 600 000 000

Projects
Repa, 2026
- Worked on the app
- Used HTTP
minishell, 2025
- Built a small shell in C

Education
1337 Khouribga, 2024 - 2026`;
const repa = { name: "Repa", url: "https://github.com/example/repa" };

describe("a project written for a recruiter (UX-101)", () => {
  it("replaces the lines of a project the CV has, and nothing else", () => {
    const after = readCv(putProject(cv, repa, ["Built a meal planner for families.", "Kept two devices in sync."])!);
    expect(projectInCv(after, "repa")).toEqual({ head: ["Repa, 2026"], lines: ["Built a meal planner for families.", "Kept two devices in sync."] });
    expect(projectInCv(after, "minishell")?.lines).toEqual(["Built a small shell in C"]);
    expect(after.contact.email).toBe("sara@example.com");
    expect(after.sections.map((one) => one.kind)).toEqual(["projects", "studies"]);
  });
  it("adds a project the CV leaves out, with its link, also without a projects section", () => {
    const other = { name: "Webserv", url: "https://github.com/example/webserv" };
    expect(projectInCv(readCv(putProject(cv, other, ["Built a web server."])!), "webserv")).toEqual({ head: ["Webserv | github.com/example/webserv"], lines: ["Built a web server."] });
    expect(projectInCv(readCv(putProject("Sara Example\n\nEducation\n1337, 2024", other, ["Built a web server."])!), "webserv")?.lines).toEqual(["Built a web server."]);
  });
  it("turns an invented number into a blank, and keeps real numbers and names", () => {
    expect(onlyKnownNumbers("Served 5000 users with OAuth2, HTTP/2 and 12 tests, 40% faster.", "12 tests")).toBe("Served [number] users with OAuth2, HTTP/2 and 12 tests, [number]% faster.");
  });
});
