import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/shell/page-header";
import { Identicon } from "@/components/ui/identicon";
import { topics } from "@/lib/events";
import { getInterests } from "@/services/events";
import paths from "@/fixtures/paths.json";
import { skillLabel } from "@/lib/skills";
import { readCareer } from "@/services/career";
import { evidence } from "@/services/evidence";
import { listMyExperiences } from "@/services/experiences";
import { identity } from "@/services/identity";
import { mySubmissions } from "@/services/offers";
import { getPreferences } from "@/services/preferences";
import { skillBoard } from "@/services/evidence";
import { requireViewer } from "@/app/(app)/viewer";

export const metadata: Metadata = { title: "My profile" };
const many = (n: number, one: string, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;

// Everything the app knows about this student on one page, each line with the place to change it.
export default async function MePage() {
  const viewer = await requireViewer();
  const [connections, choice, rows, projects, experiences, career, offers, board, interests] = await Promise.all([identity.listConnections(viewer), getPreferences(viewer), evidence.listEvidence(viewer),
    identity.listProjects(viewer), listMyExperiences(viewer), readCareer(viewer), mySubmissions(viewer), skillBoard(viewer), getInterests(viewer)]);
  const login = (provider: "github" | "42") => connections.find((c) => c.provider === provider && c.status === "connected")?.login;
  const skills = [...new Set(rows.filter((r) => r.status === "confirmed").map((r) => r.skill))];
  const waiting = board.filter((c) => c.waiting).length;
  const path = paths.find((p) => p.id === choice.pathId)?.title;
  const stories = experiences.filter((e) => e.story.label).length, counted = experiences.filter((e) => e.aggregateConsent).length;
  const completed = [projects.length > 0, skills.length > 0, !!path].filter(Boolean).length;
  const summary = [path, skills.slice(0, 4).map(skillLabel).join(", "), many(projects.length, "project")].filter(Boolean).join(" · ");
  const byStatus = Map.groupBy(offers.values(), (o) => o.status);
  const lines: { title: string; value: React.ReactNode; href: string; action: string }[] = [
    { title: "Career path", value: path ?? "Not chosen yet, so your fit scores are provisional.", href: "/settings/career", action: path ? "Change it" : "Choose a path" },
    { title: "Skills", value: <>{skills.length ? `${many(skills.length, "confirmed skill")}: ${skills.slice(0, 8).map(skillLabel).join(", ")}${skills.length > 8 ? " and more" : ""}.` : "None confirmed yet."}{waiting > 0 && ` ${waiting === 1 ? "One project suggests" : `${waiting} projects suggest`} skills for you to check.`}</>, href: "/settings/projects", action: "Projects and skills" },
    { title: "Projects", value: projects.length ? many(projects.length, "project") : "None yet. Import them from GitHub or 42.", href: projects.length ? "/settings/projects" : "/settings/projects/import", action: projects.length ? "See them" : "Choose GitHub repositories" },
    { title: "Applications", value: career.applications.length ? `${many(career.applications.length, "offer")} tracked.` : "Nothing tracked yet.", href: "/applications", action: "Applications" },
    { title: "Offers I added", value: offers.size ? (["private", "waiting", "published", "refused"] as const).filter((s) => byStatus.has(s)).map((s) => `${byStatus.get(s)!.length} ${{ private: "only for me", waiting: "waiting for a reviewer", published: "shared", refused: "not shared" }[s]}`).join(", ") + "." : "None yet.", href: offers.size ? "/opportunities?scope=mine" : "/opportunities/new", action: offers.size ? "See them" : "Add an offer" },
    { title: "Experiences and stories", value: experiences.length ? `${many(experiences.length, "experience")}, ${many(stories, "story", "stories")}. You are counted at ${many(counted, "place")}.` : "None yet. Adding one is optional.", href: "/settings/experiences", action: "My experiences" },
    { title: "Interests", value: interests.length ? interests.map((t) => topics[t]).join(", ") : "None chosen yet. They bring the right events first.", href: "/events", action: "Events" },
    { title: "Connected accounts", value: ["GitHub", "42"].map((name) => { const l = login(name === "42" ? "42" : "github"); return `${name}: ${l ?? "not connected"}`; }).join(". ") + ".", href: "/settings/connections", action: "Manage accounts" },
  ];
  return <>
    <Identicon name={login("github") ?? "GetHired"} className="mb-2 size-16 rounded-md border bg-white" />
    <PageHeader title={login("github") ?? "My profile"}>{viewer.isReviewer ? "Student and reviewer. " : ""}Only you see this page. Other students never see your profile.</PageHeader>
    <p className="mb-4 text-lg font-medium">{summary}</p>
    <div className="flex flex-wrap justify-between gap-2 text-sm">
      <strong>Profile setup · {completed}/3</strong>
      <span className="text-muted-foreground">Add a project, confirm a skill and choose a career path.</span>
    </div>
    <div className="account-progress" aria-hidden="true"><span style={{width: completed / 3 * 100 + "%"}} /></div>
    <dl className="profile-lines">{lines.map((l) => <div key={l.title}><dt>{l.title}</dt><dd>{l.value}</dd><dd><Link href={l.href} className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">{l.action}</Link></dd></div>)}</dl>
    <p className="mt-8"><Link href="/settings/privacy" className="text-primary underline">What we keep about you, and who sees it</Link></p>
  </>;
}
