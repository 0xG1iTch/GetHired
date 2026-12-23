// Fictional demo data. Every name is invented. Parsed on load, so a fixture that breaks the contract fails loudly.
import { z } from "zod";
import { Company, Connection, Evidence, Job, Match, PathSuggestion, PlacementSummary, Practice, Project, PublicStory, Viewer } from "@/lib/contracts";

export const viewer = Viewer.parse({ userId: "00000000-0000-4000-8000-000000000001", isReviewer: false, has42: false });

export const connections = z.array(Connection).parse([
  { provider: "github", status: "connected", login: "demo-student" },
  { provider: "42", status: "not-connected", login: null },
]);

export const projects = z.array(Project).parse([
  { id: "webserv", source: "manual", name: "Webserv", url: null },
  { id: "inception", source: "manual", name: "Inception", url: null },
]);

export const evidence = z.array(Evidence).parse([
  { id: "ev-http", projectId: "webserv", skill: "http", claim: "Wrote the HTTP request parser", sourceRef: "student-reported", status: "confirmed" },
  { id: "ev-docker", projectId: "inception", skill: "docker", claim: "Configured the Docker services", sourceRef: "student-reported", status: "confirmed" },
  { id: "ev-sql", projectId: "inception", skill: "sql", claim: "Set up the database container", sourceRef: "student-reported", status: "proposed" },
]);

export const companies = z.array(Company).parse([
  { id: "atlas-labs", name: "Atlas Labs", aliases: ["atlas"], isFictional: true },
  { id: "cedar-tech", name: "Cedar Tech", aliases: ["cedar"], isFictional: true },
  { id: "north-stack", name: "North Stack", aliases: ["northstack"], isFictional: true },
]);

/** Fictional people behind each demo company. Atlas is one short of 3, so one contribution shows the effect (TASKS.md, "Demo data"). */
export const demoPeople: Record<string, number> = { "atlas-labs/backend": 2, "north-stack/backend": 8 };

export const placements = z.array(PlacementSummary).parse([
  { visible: true, companyId: "atlas-labs", field: "backend", count: 3 },
  { visible: false, companyId: "cedar-tech", field: "backend" },
  { visible: true, companyId: "north-stack", field: "backend", count: 8 },
]);

export const stories = z.array(PublicStory).parse([
  {
    id: "story-atlas", revision: 1, companyId: "atlas-labs", field: "backend", engagement: "internship", year: 2026, kind: "application",
    applicationRoute: "Company website", stages: ["Call", "Technical interview"], themes: ["SQL joins"], assessmentFormat: "Live coding", advice: "Practise SQL joins.",
  },
]);

const job = (id: string, companyId: string, title: string) =>
  Job.parse({
    id, sourceId: "demo-catalogue", companyId, title, field: "backend", engagement: "internship", country: "MA", city: "Casablanca", remote: "no",
    requiredSkills: ["http", "docker", "sql"], preferredSkills: [], tasks: ["http"], educationText: null, monthlyMad: null, startsOn: null,
    postedOn: "2026-12-20", expiresOn: null, lastCheckedAt: "2026-12-22T12:00:00Z", applyUrl: `https://example.com/jobs/${id}`, isFictional: true,
  });

const match = (listing: Job, fit: number) =>
  Match.parse({
    job: listing, eligibility: "eligible", fit, band: Math.floor(fit / 5), parts: { path: 1, skills: null, evidence: null, preferences: null },
    met: [{ skill: "http", evidenceIds: ["ev-http"] }, { skill: "docker", evidenceIds: ["ev-docker"] }], missing: ["sql"],
    insufficientDetail: false, placement: placements.find((p) => p.companyId === listing.companyId),
  });

// The agreed example (TASKS.md, A2), already in its expected order. Fit values are fixed here; A2 computes them.
export const matches = [
  match(job("atlas-backend", "atlas-labs", "Backend intern"), 82.9),
  match(job("cedar-api", "cedar-tech", "API intern"), 84),
  match(job("north-backend", "north-stack", "Backend intern"), 78),
];

export const pathSuggestions = z.array(PathSuggestion).parse([
  { pathId: "backend", label: "strong", evidenceIds: ["ev-http", "ev-docker"], uncertainty: "No confirmed database work yet.", clarifyingQuestion: null },
]);

export const practice = Practice.parse({
  action: "Practise SQL joins.", why: "A 1337 applicant met them in the interview.", sources: [{ kind: "story", id: "story-atlas" }],
});
