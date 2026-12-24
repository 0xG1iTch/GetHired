import type { Metadata } from "next";
import Link from "next/link";
import { Check, Circle } from "lucide-react";
import { PageHeader } from "@/components/shell/page-header";
import { ProfileTabs } from "@/components/profile/profile-tabs";
import { Identicon } from "@/components/ui/identicon";
import { placesText } from "@/lib/cities";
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
// Reopens at once for 30 seconds. Any save clears it. Never add this to a page that shows another student's story (ARCH-60).
export const unstable_dynamicStaleTime = 30;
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
  const setup = [
    { done: projects.length > 0, title: "Add a project", href: "/settings/projects/import" },
    { done: skills.length > 0, title: "Confirm a skill", href: "/settings/projects" },
    { done: !!path, title: "Choose a career path", href: "/roadmap" },
  ];
  const { engagement, cities, remoteOk, startFrom } = choice.preferences;
  const byStatus = Map.groupBy(offers.values(), (o) => o.status);
  type Line = { title: string; value: React.ReactNode; href: string; action: string };
  const groups: { title: string; about: string; lines: Line[] }[] = [
    { title: "What ranks your offers", about: "Every fit score comes from these four.", lines: [
      { title: "Career path", value: path ?? "Not chosen yet, so your fit scores are provisional.", href: "/roadmap", action: path ? "Change it" : "Choose a path" },
      { title: "Looking for", value: `${engagement === "internship" ? "An internship" : "A job"}. ${placesText(cities)}${remoteOk ? ", or remote" : ""}${startFrom ? `, from ${startFrom}` : ""}.`, href: "/settings/career", action: "Change it" },
      { title: "Skills", value: <>{skills.length ? <span className="tags">{skills.slice(0, 12).map((s) => <span key={s}>{skillLabel(s)}</span>)}{skills.length > 12 && <small>and {skills.length - 12} more</small>}</span> : "None confirmed yet."}{waiting > 0 && <span className="mt-2 block">{waiting === 1 ? "One project suggests" : `${waiting} projects suggest`} skills for you to check.</span>}</>, href: "/settings/projects", action: skills.length ? "Edit skills" : "Check my skills" },
      { title: "Projects", value: projects.length ? many(projects.length, "project") : "None yet. Import them from GitHub or 42.", href: projects.length ? "/settings/projects" : "/settings/projects/import", action: projects.length ? "See them" : "Choose GitHub repositories" },
    ] },
    { title: "What you are doing", about: "Your own record. Nothing here changes a score.", lines: [
      { title: "Applications", value: career.applications.length ? `${many(career.applications.length, "offer")} tracked.` : "Nothing tracked yet.", href: "/applications", action: "Applications" },
      { title: "Offers I added", value: offers.size ? (["private", "waiting", "published", "refused"] as const).filter((s) => byStatus.has(s)).map((s) => `${byStatus.get(s)!.length} ${{ private: "only for me", waiting: "waiting for a reviewer", published: "shared", refused: "not shared" }[s]}`).join(", ") + "." : "None yet.", href: offers.size ? "/opportunities?scope=mine" : "/opportunities/new", action: offers.size ? "See them" : "Add an offer" },
      { title: "Experiences and stories", value: experiences.length ? `${many(experiences.filter((e) => e.startedWork).length, "place")} worked, ${many(stories, "story", "stories")}. You are counted at ${many(counted, "place")}.` : "None yet. Adding one is optional.", href: "/settings/experiences", action: "My experiences" },
    ] },
    { title: "What we connect", about: "Where your projects come from, and what picks your events.", lines: [
      { title: "Connected accounts", value: ["GitHub", "42"].map((name) => { const l = login(name === "42" ? "42" : "github"); return `${name}: ${l ?? "not connected"}`; }).join(". ") + ".", href: "/settings/connections", action: "Manage accounts" },
      { title: "Interests", value: interests.length ? interests.map((t) => topics[t]).join(", ") : "None chosen yet. They bring the right events first.", href: "/events", action: "Events" },
    ] },
  ];
  return <>
    <div className="profile-top"><Identicon name={login("github") ?? "GetHired"} className="size-16 shrink-0 rounded-md border bg-white" />
      <PageHeader title={login("github") ?? "My profile"}>{viewer.isReviewer ? "Student and reviewer. " : ""}Only you see this page.</PageHeader></div>
    <ProfileTabs at="me" />
    {setup.some((step) => !step.done) && <section aria-labelledby="setup" className="setup">
      <h2 id="setup">Finish your setup, {setup.filter((step) => step.done).length} of {setup.length} done</h2>
      <ol>{setup.map((step) => <li key={step.title}>{step.done ? <><Check size={18} aria-hidden="true" /><span>{step.title}<span className="sr-only">, done</span></span></>
        : <><Circle size={18} aria-hidden="true" /><Link href={step.href}>{step.title}</Link></>}</li>)}</ol>
    </section>}
    {groups.map((group) => <section key={group.title} className="profile-group"><h2>{group.title}</h2><p>{group.about}</p>
      <dl className="profile-lines">{group.lines.map((l) => <div key={l.title}><dt>{l.title}</dt><dd>{l.value}</dd><dd><Link href={l.href} aria-label={`${l.action}: ${l.title}`} className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">{l.action}</Link></dd></div>)}</dl></section>)}
    <p className="mt-8"><Link href="/settings/privacy" className="text-primary underline">What we keep about you, and who sees it</Link></p>
  </>;
}
