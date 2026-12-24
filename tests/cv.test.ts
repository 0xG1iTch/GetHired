import { expect, test } from "vitest";
import { entryText, readCv } from "@/lib/cv";
import { rowsOf } from "@/components/cv/read-file";
import { checkCv, type CvFile } from "@/lib/cv-check";
import { cvText, tailorCv } from "@/lib/cv-tailor";
import { blanksIn, message, type MessageFacts, situations } from "@/lib/messages";

// Fictional people. One CV in English with bullets, one in French with accents, capitals and a wrapped line.
const en = `Sara Example
sara@example.com | +212 600 000 000 | github.com/sara-example
EDUCATION
1337 School, 42 Network
2024 - 2027
PROJECTS
Minishell, 2025
- Built a small shell in C with 2 teammates
- Passed 120 tests
ft_transcendence, 2026
- Developed a REST API with Node.js and PostgreSQL
- Deployed it with Docker, 40 users
Technical Skills:
C, JavaScript, SQL
Languages
French, English`;
const fr = `Youssef Exemple
youssef@example.com
F O R M A T I O N
1337, réseau 42
Depuis 09/2024
PROJETS PERSONNELS
Application de gestion, 03/2026
• Développé une interface avec React
et des tests automatiques
• Beaucoup de travail en équipe
COMPÉTENCES
React, Git`;
const pdf: CvFile = { source: "pdf", columns: 1 }, wanted = ["rest-api", "sql", "docker", "python"];

test("reads sections in English and French, with spaced titles and wrapped lines", () => {
  const a = readCv(en), b = readCv(fr);
  expect(a.sections.map((s) => s.kind)).toEqual(["studies", "projects", "skills", "languages"]);
  expect(a.contact).toMatchObject({ name: "Sara Example", email: "sara@example.com", phone: "+212 600 000 000", links: ["github.com/sara-example"] });
  expect(a.sections[1].entries.map((e) => e.head[0])).toEqual(["Minishell, 2025", "ft_transcendence, 2026"]);
  expect(b.sections.map((s) => s.kind)).toEqual(["studies", "projects", "skills"]);
  expect(b.sections[1].entries[0].lines[0]).toBe("Développé une interface avec React et des tests automatiques");
});
test("the same CV gets the same score, and a fix gives the points it promised", () => {
  const before = checkCv(fr, pdf, wanted), phone = before.fixes.find((f) => f.id === "phone")!;
  expect(checkCv(fr, pdf, wanted)).toEqual(before);
  const after = checkCv(fr.replace("youssef@example.com", "youssef@example.com 0600000000"), pdf, wanted);
  expect(Math.abs(after.score - before.score - phone.points)).toBeLessThanOrEqual(1);
  expect(checkCv(en, pdf, wanted).score).toBeGreaterThan(before.score);
});
test("two columns lose points in a PDF, and pasted text is not judged on them", () => {
  expect(checkCv(en, { source: "pdf", columns: 2 }, wanted).fixes.map((f) => f.id)).toContain("columns");
  expect(checkCv(en, { source: "text", columns: null }, wanted).fixes.map((f) => f.id)).not.toContain("columns");
});
test("a confirmed skill the CV forgets is an easy fix, an unknown one comes last and is never pushed", () => {
  const check = checkCv(fr, pdf, wanted, new Map([["docker", ["Inception"]]]));
  expect(check.fixes.find((f) => f.skill === "docker")!.text).toContain("You confirmed it in Inception");
  expect(check.fixes.at(-1)!.text).toContain("only once you have used it");
});
test("tailoring moves the student's own lines and adds only what they confirmed and accepted", () => {
  const cv = readCv(en), proof = [{ project: "Inception", skills: ["docker", "nginx"] }], before = new Set(cv.sections.flatMap((s) => s.entries.flatMap((e) => entryText(e).split("\n"))));
  const plain = tailorCv(cv, wanted, proof);
  expect(plain.sections[0].entries[0].head[0]).toBe("ft_transcendence, 2026");
  expect(plain.moved[0]).toContain("ft_transcendence");
  const same = (line: string) => line.split(/[\s,]+/).toSorted().join(" "), own = new Set([...before].map(same)); // a list of skills can change order, never words
  for (const line of plain.sections.flatMap((s) => s.entries.flatMap((e) => entryText(e).split("\n")))) expect(own.has(same(line)), line).toBe(true);
  expect(cvText(plain)).toContain("SQL, C, JavaScript");
  expect(plain.suggestions.map((s) => s.id)).toEqual(["project-Inception"]);
  expect(cvText(plain)).not.toContain("Inception");
  expect(cvText(tailorCv(cv, wanted, proof, ["project-Inception"]))).toContain("Inception\n- Docker");
  expect(cvText(tailorCv(cv, wanted, proof, ["made-up"]))).toBe(cvText(plain));
});
test("every message is complete with the facts we have: only what the student alone knows stays blank", () => {
  const facts: MessageFacts = { company: "Acme", offer: "Backend intern", internship: true, role: "Backend developer", proof: [{ project: "ft_transcendence", skills: "REST API, SQL" }, { project: "Inception", skills: "Docker" }], asks: ["SQL", "Docker"], name: "Sara Example", phone: null, links: [] };
  const own = /^\[(date|prénom|first name|un sujet de l'entretien|one topic from the interview)\]$/;
  for (const { id } of situations) for (const language of ["fr", "en"] as const) for (const long of [true, false]) {
    const { subject, body } = message(id, facts, language, long);
    expect(blanksIn(subject + body).filter((blank) => !own.test(blank)), `${id} ${language}`).toEqual([]);
    expect(body).toMatch(/\?/.test(body) || id === "thanks" ? /./ : /never/);
    expect(body.length).toBeLessThan(900);
    expect(body).not.toMatch(/undefined|null|\n\n\n/);
  }
  expect(blanksIn(message("open", { ...facts, role: null, proof: [], name: null }, "en", false).body)).toHaveLength(3);
});
test("bullets drawn as shapes are read from their indent, and a page with real bullets is left alone", () => {
  const at = (x: number, y: number, text: string) => ({ x, y, width: text.length * 5, text });
  const page = [at(6, 100, "PROJECTS"), at(6, 90, "webserv, 2025"), at(36, 80, "Built an HTTP server in C++"), at(36, 70, "Tested it with 200 requests"), at(36, 60, "and a load test"), at(200, 110, "Sara Example")];
  expect(rowsOf(page, 595).lines).toEqual(["Sara Example", "PROJECTS", "webserv, 2025", "• Built an HTTP server in C++", "• Tested it with 200 requests", "and a load test"]);
  expect(rowsOf([...page, at(36, 50, "• A real one")], 595).lines.filter((line) => line.startsWith("•"))).toEqual(["• A real one"]);
});
test("every section is reviewed, and good and weak parts are both named", () => {
  const check = checkCv(en, pdf, wanted), part = (id: string) => check.parts.find((one) => one.part === id)!;
  expect(check.parts.map((one) => one.part)).toEqual(["contact", "summary", "structure", "projects", "skills", "writing", "match"]);
  expect(part("contact").good).toContain("Your phone number is there");
  expect(part("contact").fixes.map((fix) => fix.id)).toEqual(["links"]);
  expect(part("summary").fixes.map((fix) => fix.id)).toContain("summary");
  expect(check.entries[1]).toEqual({ title: "ft_transcendence, 2026", date: true, tools: true, result: true, link: false, lines: 2 });
  const ids = (text: string) => checkCv(text, pdf, wanted).fixes.map((fix) => fix.id);
  expect(ids(en.replace("sara@example.com", "darkgamer99@example.com"))).toContain("email");
  expect(ids(en.replace("C, JavaScript, SQL", "C 80%, JavaScript, SQL"))).toContain("ratings");
  expect(ids(en.replace("EDUCATION", "Motivated team player\nEDUCATION"))).toContain("cliches");
  expect(ids(en)).not.toContain("cliches");
  const backend = (text: string) => checkCv(text, pdf, wanted, new Map(), "Backend developer").fixes.map((fix) => fix.id);
  expect(backend(en)).toContain("aim");
  expect(backend(en.replace("EDUCATION", "Profile\nBackend developer looking for an internship. Used Docker in two projects.\nEDUCATION"))).not.toContain("aim");
});
test("a better line keeps the student's words and leaves what only they know in brackets", () => {
  const cv = en.replace("- Built a small shell in C with 2 teammates\n- Passed 120 tests", "- I worked on the parser").replace("Deployed it with Docker, 40 users", "Deployed it with Docker");
  const lines = checkCv(cv, pdf, wanted).lines;
  expect(lines[0]).toMatchObject({ where: "Minishell, 2025", line: "I worked on the parser" });
  expect(lines[0].better).toBe("[Built, tested or fixed?] the parser with [which tool?], [result: how many users, seconds or tests?]");
  expect(checkCv(fr, pdf, wanted).lines.map((one) => one.better).join()).toContain("[Développé, testé ou corrigé ?]");
});
test("tailoring for a company offers a summary made of confirmed facts only", () => {
  const cv = readCv(en), proof = [{ project: "Inception", skills: ["docker", "nginx"] }], goal = { role: "Backend developer", company: "Acme", internship: true };
  const text = cvText(tailorCv(cv, wanted, proof, ["summary"], [], goal));
  expect(text).toContain("Software engineering student at 1337 (42 Network), looking for an internship as a backend developer at Acme. Used Docker in Inception.");
  expect(cvText(tailorCv(cv, wanted, proof, [], [], goal))).not.toContain("Acme");
  expect(cvText(tailorCv(readCv(fr), wanted, [], ["summary"], [], { ...goal, company: null }))).toContain("Recherche un stage : Backend developer.");
});
