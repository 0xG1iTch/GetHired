import { expect, test } from "vitest";
import { emailIn, emailLink, emailRoute, isSharedMailbox, letter, mailApps } from "@/lib/apply";

test("an email route keeps its address and subject, and anything else isn't one", () => {
  const link = emailLink(" Careers@Example.com ", "PFE Backend & API");
  expect(emailRoute(link)).toEqual({ address: "careers@example.com", subject: "PFE Backend & API" });
  for (const url of ["https://example.com/job", "mailto:", "mailto:not-an-address", "mailto:a@b.com,c@d.com"]) expect(emailRoute(url), url).toBeNull();
});

test("a mailbox a team shares can be public, one person's address can't", () => {
  for (const to of ["recrutement@example.ma", "careers@example.com", "rh@example.ma", "stage.pfe@example.ma"]) expect(isSharedMailbox(to), to).toBe(true);
  for (const to of ["sara.alami@example.ma", "s.alami@example.ma", "careers"]) expect(isSharedMailbox(to), to).toBe(false);
  expect(emailIn("Contact sara.alami@example.ma or send your CV to recrutement@example.ma.")).toBe("recrutement@example.ma");
  expect(emailIn("Apply on our site.")).toBeNull();
});

test("the draft names only confirmed work and leaves the rest to the student", () => {
  const about = { title: "PFE Backend", company: "Example Works", internship: true, proof: [{ skills: "Docker, SQL", projects: "Inception" }] };
  const fr = letter(about, "fr"), en = letter(about, "en");
  expect(fr.body).toContain("- Docker, SQL : Inception");
  expect(en.body).toContain("- Docker, SQL: Inception");
  expect(letter({ ...about, proof: [] }, "en").body).not.toContain("already built");
  for (const { body } of [fr, en]) expect(body.match(/\[[^\]]+\]/g)).toHaveLength(4);
});

test("each button opens a ready message, with every special character kept", () => {
  const text = { subject: "PFE & C++", body: "Bonjour,\nVoilà 100% prêt #1" }, apps = mailApps("careers@example.com", text);
  const gmail = new URL(apps.gmail);
  expect([gmail.host, gmail.searchParams.get("to"), gmail.searchParams.get("su"), gmail.searchParams.get("body")]).toEqual(["mail.google.com", "careers@example.com", text.subject, text.body]);
  expect(new URL(apps.outlook).searchParams.get("body")).toBe(text.body);
  expect(decodeURIComponent(apps.other)).toContain("Bonjour,\r\nVoilà 100% prêt #1");
});
