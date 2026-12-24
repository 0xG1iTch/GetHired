import { expect, test } from "vitest";
import { addContact, entryText, missingContact, readCv, splitDate } from "@/lib/cv";
import { nameFirst, rowsOf, withHidden, withLink } from "@/components/cv/read-file";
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
  expect(cvText(tailorCv(cv, wanted, proof, ["project-Inception"])), "a project without a word on it proves nothing").toBe(cvText(plain));
  const added = tailorCv(cv, wanted, proof, [], [], null, { Inception: "Runs 3 services behind Nginx " }).sections[0].entries;
  expect(added.map((entry) => entry.head[0]), "after the student's own projects").toEqual(["ft_transcendence, 2026", "Minishell, 2025", "Inception"]);
  expect(entryText(added[2])).toContain("Runs 3 services behind Nginx");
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

test("a real one-page CV keeps each project whole: a title, two lines about it, wrapped bullets and a hackathon", () => {
  const cv = readCv(["Youssef Example", "PFE Internship: Full-stack development", "youssef@example.com | youssef.example.com", "Profile",
    "Software engineering student looking for a final-year internship in full-stack development. Hands-on", "experience with React and PostgreSQL in teams, during three years of", "school projects and a hackathon.", "Technical Skills",
    "Frontend: React, Next.js, HTML, CSS, Tailwind CSS, Vite, Astro, Three.js, Storybook, Playwright", "Backend: Node.js, REST APIs", "Education", "1337 School — Software Engineering 2024–Present",
    "Common Core completed (Dec 2026). Project-based training: web development, Docker, Unix programming,", "C and C++; teamwork with Git.", "Projects", "Fitlog: workouts for gym users · github.com/youssef/fitlog Nov 2026",
    "Helps gym users plan their workouts.", "School project, team of 5 · TypeScript, React, PostgreSQL", "• Project structure. Designed the architecture and the database, then split the code into parts with clear",
    "interfaces: five members could start at once, without waiting on each other and with few conflicts; wrote", "Reviews for 46 of the pull requests.", "• One tap. Users confirm each set.", "ft_irc: instant messaging May–Jul 2026", "School project · C++", "• Held 1,000 users in a test.",
    "Hackathon", `ClaimBot: claim checker · github.com/youssef/${"hackathon-2026-".repeat(8)}claims Dec 2026`, "Helps an insurance company.", "• Settles simple claims in a second."].join("\n"));
  expect(cv.sections.map((s) => [s.title, s.entries.length])).toEqual([["Profile", 1], ["Technical Skills", 1], ["Education", 1], ["Projects", 2], ["Hackathon", 1]]);
  expect(cv.sections[0].entries[0].lines).toHaveLength(1);
  expect(cv.sections[1].entries[0].lines).toHaveLength(2);
  expect(cv.sections[3].entries.map((e) => [e.head.length, e.lines.length])).toEqual([[3, 2], [2, 1]]);
  expect(cv.sections[4].entries[0].head).toHaveLength(2);
  expect(cv.sections[2].entries[0].lines).toEqual([expect.stringMatching(/Unix programming, C and C\+\+; teamwork/)]);
  expect(["Minishell, 2025", "ft_irc May–Jul 2026", "1337 School from 2024 to 2027", "Intern (06/2025 - 09/2025)", "Built a shell"].map((t) => Object.values(splitDate(t)))).toEqual([["Minishell", "2025"], ["ft_irc", "May–Jul 2026"], ["1337 School", "2024 to 2027"], ["Intern", "06/2025 - 09/2025"], ["Built a shell", null]]);
  // For another role, only the line under the name changes, and their own profile stays.
  const goal = { role: "Backend developer", company: null, internship: true }, tailored = tailorCv(cv, ["sql"], [], ["title", "summary"], [], goal);
  expect(tailored.contact.slice(0, 3)).toEqual(["Youssef Example", "PFE Internship: Backend developer", "youssef@example.com | youssef.example.com"]);
  expect(cvText(tailored)).toContain("Hands-on experience with React");
  expect(readCv(cvText(tailored)).sections.map((s) => s.entries.length)).toEqual(tailored.sections.map((s) => s.entries.length));
});
test("the role under the name is offered in the CV's language, and not when it already says it", () => {
  const offer = (headline: string, skills: string, role: string) => tailorCv(readCv(`Sara Example\n${headline}\nsara@example.com\n${skills}\nReact, SQL`), [], [], [], [], { role, company: null, internship: true }).suggestions.find((one) => one.id === "title")?.add;
  expect(offer("Stage PFE : Développement back-end", "Compétences", "Backend developer")).toBeUndefined();
  expect(offer("Stage PFE : Développement full-stack", "Compétences", "Backend developer")).toEqual({ section: "title", line: "Stage PFE : Développement backend" });
  expect(offer("PFE Internship: Data analyst", "Skills", "Data engineer")).toEqual({ section: "title", line: "PFE Internship: Data engineer" });
});
test("a link hidden behind a word is read, and other words are left alone", () => {
  const marks = [{ url: "https://github.com/youssef/fitlog/", rect: [200, 500, 232, 512] }];
  expect(withLink("Fitlog: a website for gyms · source", 58, 502, 175, marks)).toBe("Fitlog: a website for gyms · github.com/youssef/fitlog");
  expect(withLink("Fitlog: a website for gyms · source", 58, 540, 175, marks)).toBe("Fitlog: a website for gyms · source");
  expect(withLink("github.com/youssef", 200, 502, 32, marks)).toBe("github.com/youssef");
});
test("one link per site: the profile's LinkedIn is never added next to the one in the CV", () => {
  const profile = ["https://linkedin.com/in/other", "https://sara.example.com"], ids = (text: string) => tailorCv(readCv(text), wanted, [], [], profile).suggestions.map((one) => one.id).filter((id) => id.startsWith("link-"));
  expect(ids(en)).toHaveLength(2);
  expect(ids(en.replace("github.com/sara-example", "github.com/sara-example | www.linkedin.com/in/sara"))).toEqual(["link-sara.example.com"]);
});
test("missing contact details are named, and go on the contact line of the CV", () => {
  expect(missingContact(readCv(en))).toEqual(["linkedin"]);
  expect(missingContact(readCv(fr))).toEqual(["phone", "linkedin", "github"]);
  expect(missingContact(readCv(en.replace("github.com/sara-example", "github.com/sara-example/minishell"))), "a repository is no profile").toContain("github");
  const after = addContact(en, ["linkedin.com/in/sara"]);
  expect(after.split("\n")[1]).toBe("sara@example.com | +212 600 000 000 | github.com/sara-example | linkedin.com/in/sara");
  expect(missingContact(readCv(after))).toEqual([]);
  expect(addContact("Sara Example\nPROJECTS", ["sara@example.com"])).toBe("Sara Example\nsara@example.com\nPROJECTS");
});
test("a profile behind a name or an icon is read from the file, once", () => {
  const lines = ["Sara Example", "sara@example.com", "PROJECTS"], urls = ["https://www.linkedin.com/in/sara/?locale=en", "mailto:sara@example.com", "https://github.com/sara/minishell", "https://www.linkedin.com/in/sara/", "https://bad.example/%E0"];
  expect(withHidden(lines, urls)).toEqual(["Sara Example", "sara@example.com", "linkedin.com/in/sara", "PROJECTS"]);
  expect(withHidden(["Sara Example", "linkedin.com/in/sara"], urls.slice(0, 1))).toHaveLength(2);
  expect(withHidden(["Sara Example", "linkedin.com/in/sara", "Thesis with a teacher"], ["https://linkedin.com/in/teacher"]), "someone else's profile").toHaveLength(3);
  expect(readCv("Sara Example Email: sara@example.com\nPROJECTS").contact.name).toBe("Sara Example");
});
test("the target role replaces the role under the name, and never a city", () => {
  const goal = { role: "Backend developer", company: null, internship: true }, top = (line: string) => tailorCv(readCv(en.replace("sara@", `${line}\nsara@`)), wanted, [], ["title"], [], goal).contact.slice(1, 3);
  expect(top("Applied AI Engineer | LLMs, RAG & Agentic Systems")).toEqual(["Internship: Backend developer", expect.stringContaining("sara@example.com")]);
  expect(top("Khouribga, Morocco").join()).toContain("Khouribga, Morocco");
});
test("a dated line that describes the project above it is no new project, and no section title", () => {
  const cv = readCv("Sara Example\nPROJECTS\nFitlog: workouts for gym users · fitlog.example.com · github.com/sara/fitlog Nov 2025\nSchool project, team of 5 (May 2026)\n• Built the API\nft_irc, 2025\n• Chat server");
  expect(cv.sections[0].entries.map((entry) => [entry.head.length, entry.lines.length])).toEqual([[2, 1], [1, 1]]);
});
test("a line that already starts with what they did is not told to, and reads well with what is missing", () => {
  const [line] = checkCv(en.replace("- Built a small shell in C with 2 teammates\n- Passed 120 tests", "- Delivered a new way of working."), pdf, wanted).lines;
  expect(line).toMatchObject({ better: "Delivered a new way of working with [which tool?], [result: how many users, seconds or tests?]", why: "No tool is named. No result is given." });
});
test("a CV with a side column keeps its name on top, and a label is never the name", () => {
  const lines = ["CONTACT", "sara@example.com", "SKILLS", "Java", "Sara Example", "PROJECTS"], pieces = [{ text: "CONTACT", y: 700, size: 13 }, { text: "Sara", y: 720, size: 26 }, { text: "Example", y: 720, size: 26 }];
  expect(nameFirst(lines, pieces)[0]).toBe("Sara Example");
  expect(readCv(nameFirst(lines, pieces).join("\n")).contact).toMatchObject({ name: "Sara Example", lines: ["Sara Example", "sara@example.com"] });
  expect(nameFirst(["Sara Example", "Java"], pieces)).toEqual(["Sara Example", "Java"]);
  expect(nameFirst(["CV", "Java 17"], [{ text: "Java 17", y: 1, size: 30 }]), "only words can be a name").toEqual(["CV", "Java 17"]);
});
