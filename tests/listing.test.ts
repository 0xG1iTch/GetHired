// Reading a pasted text with plain rules: what it is, what it says, and what it leaves out. Every text here is made up.
import { expect, test } from "vitest";
import { askedFor, factsIn, kindOf, linkIn, missingIn, monthlyPay, rolesIn, withoutContacts, yearsAsked } from "@/lib/listing";

const jobSite = "Développeur web PHP/MySQL – Témara, ACME\nACME\n•\nTémara\nApply on company site\nJob details\nPermanent\nFull job description\nEntreprise\nACME est un partenaire de SAP et de Salesforce.\nProfil\nMaîtrise de PHP, MySQL et JavaScript.\nDocker est un plus.";
test("a page copied from a job site gives its title, company, city and type, without the buttons", () => {
  expect(factsIn(jobSite)).toMatchObject({ title: "Développeur web PHP/MySQL", company: "ACME", city: "Témara", engagement: "job", role: "fullstack" });
});
test("only the part about the job names skills: a partner is not a skill, and a plus is not required", () => {
  const { skills, bonus } = factsIn(jobSite);
  expect(skills).toEqual(expect.arrayContaining(["php", "sql", "javascript"]));
  expect(skills).not.toEqual(expect.arrayContaining(["sap"]));
  expect(skills).not.toContain("docker");
  expect(bonus).toEqual(["docker"]);
  expect(askedFor("Requirements\nPython\nNice to have\nGo\nWhat we offer\nFree Java coffee")).toEqual({ needed: "Requirements\nPython", bonus: "Nice to have\nGo" });
});
test("a post says who it looks for in a sentence", () => {
  const post = "ACME RECRUTE !\nDans le cadre de sa croissance, ACME recrute un(e) Technicien(ne) réseau confirmé(e) (H/F) pour son siège.\nAssurer la maintenance de l'infrastructure informatique.\nExpérience : 2 à 3 ans dans un poste similaire.\nCandidature par email à recrutement@acme.example";
  expect(factsIn(post)).toMatchObject({ title: "Technicien réseau confirmé", company: "ACME", engagement: "job", minYears: "2", email: "recrutement@acme.example" });
  expect(factsIn("OFFRE D'EMPLOI – INGÉNIEUR DEVOPS (H/F)\nAcme Maroc – Aïn Sebaâ Casablanca\nNous recrutons.")).toMatchObject({ title: "Ingénieur devops", company: "Acme Maroc", city: "Casablanca" });
  expect(factsIn("At Example Labs, we build chips.\nWe need a Data Engineer who thrives in small teams.")).toMatchObject({ title: "Data Engineer", company: "Example Labs", role: "data-engineer" });
});
test("a duty or a slogan is never taken for a job title", () => {
  for (const line of ["Respecter les normes d'hygiène et de sécurité en vigueur.", "Garantir la qualité, la sécurité et la performance des développements.", "Have basic knowledge of DevOps and scripting."]) expect(factsIn(`Missions :\n${line}`).title).toBe("");
  expect(factsIn("Restaurant à Rabat recherche un(e) agent(e) de ménage motivé(e) pour rejoindre son équipe.")).toMatchObject({ title: "Agent de ménage", role: "", skills: [] });
  expect(factsIn("Stage PFE – UX Designer, passion IA (H/F)\nVous maîtrisez Figma.").role).toBe(""); // a designer is no AI engineer
});
test("an internship, a job, or both: when a post is for both, the student chooses", () => {
  expect(factsIn("Stage de 6 mois à pourvoir\nJob Title: License service\nPython and Docker.").engagement).toBe("internship");
  expect(factsIn("Vous cherchez un stage PFE, ou vous avez 3 ans d'expérience dans l'IA ? Écrivez-nous.").engagement).toBe("");
  expect(factsIn("Junior DevOps Developer\nHands-on experience with Docker (work, internship or personal projects all count)\nFull-time").engagement).toBe("job");
});
test("years of experience are read next to the word, never from a company's age", () => {
  expect(yearsAsked("Minimum 5 ans d'expérience en développement")).toBe(5);
  expect(yearsAsked("+ 4 years of experience in a similar role")).toBe(4);
  expect(yearsAsked("Présente au Maroc depuis plus de 20 ans, avec une équipe expérimentée")).toBeNull();
  expect(factsIn("Job Title: Senior Backend Engineer\nWe use Java.").minYears).toBe("5");
  expect(factsIn("Job Title: Stage backend\n2 ans d'expérience appréciés").minYears).toBe("");
});
test("pay counts only when it is monthly and in dirhams", () => {
  expect(monthlyPay("Pay: 7,000.00DH - 9,000.00DH per month")).toBe("7000");
  expect(monthlyPay("Indemnité : 4 000 MAD")).toBe("4000");
  for (const other of ["300 DH par jour", "120 000 MAD par an", "2 000 € par mois"]) expect(monthlyPay(other)).toBe("");
});
test("remote counts only from Morocco", () => {
  expect(factsIn("Job Title: DevOps developer\nWork Location: Remote\n2 PM to 10 PM Morocco time").remote).toBe(true);
  expect(factsIn("Job Title: DevOps developer\nWork Location: Remote\nUS only").remote).toBe(false);
});
test("a text that isn't one offer is named for what it is", () => {
  expect(kindOf("The best experiences are not forced.\nThat is the principle behind gamification.\nWhich application do you find most relevant?")).toBe("not-offer");
  expect(kindOf("COMPANIES HIRING AI TRAINERS (HIRING LIST)\nHere are 34 companies hiring.")).toBe("company-list");
  expect(kindOf("🚨 Recrutement | Example : Candidature spontanée, communauté de talents\n🏢 Entreprise : Example\nLaissez votre profil.")).toBe("talent-pool");
  expect(kindOf("Registration is open: Example AI Hackathon\n20 January: online training\nRegister: https://example.org/hack")).toBe("event");
  expect(kindOf("Data engineer\nVous participez aux ateliers avec les clients.\nType de contrat : CDI")).toBe("offer"); // a workshop inside a job is no event
});
test("a post with several roles is split, and each one keeps the company, the city and the link", () => {
  const text = "Example recrute\n🏢 Entreprise : Example Services\n📍Ville : Casablanca\n📄 Contrat : CDI\n🎯 Les postes\n1️⃣ Chargé d'assistance\n→ Profil : bac\n2️⃣ Expert en cybersécurité\n→ Profil : SQL et Azure\n👉 Candidature : https://example.org/jobs";
  expect(kindOf(text)).toBe("several");
  const parts = rolesIn(text);
  expect(parts.map((p) => p.title)).toEqual(["Chargé d'assistance", "Expert en cybersécurité"]);
  expect(factsIn(parts[1].text)).toMatchObject({ title: "Expert en cybersécurité", company: "Example Services", city: "Casablanca", engagement: "job", link: "https://example.org/jobs" });
  expect(factsIn(parts[1].text).skills).toEqual(expect.arrayContaining(["sql", "azure"]));
  expect(rolesIn("Vos missions\n1. Installer les postes\n2. Aider les utilisateurs")).toEqual([]); // numbered duties are not roles
});
test("what is missing is asked for, with how to get it", () => {
  const ask = (text: string, link = "") => missingIn(factsIn(text), text, link);
  expect(ask("ACME recrute des talents en Intelligence Artificielle ! Envoyez votre CV en message privé.").map((m) => m.field)).toEqual(["applyUrl", "title", "engagement", "requiredSkills", "city"]);
  expect(ask("ACME recrute un développeur. Envoyez votre CV en message privé.")[0].text).toContain("link of their post");
  expect(ask("ACME recrute un développeur : https://lnkd.in/abc")[0].text).toContain("short one");
  expect(ask("ACME recrute un développeur. Candidature par email.")[0].text).toContain("gives no address");
  expect(ask("ACME recrute un développeur.", "https://acme.example/jobs/1").some((m) => m.field === "applyUrl")).toBe(false);
});
test("the link beside the call to apply wins, and social channels never do", () => {
  expect(linkIn("Our site: https://acme.example\nApply here: https://acme.example/jobs/7.\nhttps://chat.whatsapp.com/x")).toEqual({ link: "https://acme.example/jobs/7", short: false });
  expect(linkIn("https://www.instagram.com/acme https://lnkd.in/x")).toEqual({ link: "", short: true });
});
test("addresses and phone numbers never leave for the AI, dates and pay do", () => {
  expect(withoutContacts("Écrivez à someone@acme.example ou +212 6 12 34 56 78, 06 12 34 56 78. Début 2027-02-01, 7 000 DH.")).toBe("Écrivez à [email] ou [phone], [phone]. Début 2027-02-01, 7 000 DH.");
});

test("one line can give the role and the company", () => {
  expect(factsIn("Stage PFE Backend Python chez ACME, Rabat. 6 mois. Compétences: Python, SQL. Postuler: https://example.org/pfe")).toMatchObject({ title: "Stage PFE Backend Python", company: "ACME", city: "Rabat", engagement: "internship" });
  expect(factsIn("développeur backend chez Acme (fictional)\nCasablanca, Docker et SQL")).toMatchObject({ title: "Développeur backend", company: "Acme" });
  expect(factsIn("Backend Developer Intern at Acme Labs\nRabat, Morocco")).toMatchObject({ title: "Backend Developer Intern", company: "Acme Labs" });
  expect(factsIn("Venez travailler chez nous, à Rabat.").company).toBe("");
});
