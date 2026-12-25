import Link from "next/link";
import type { Metadata } from "next";
import { ByHand, ConfirmAll, SkillCard } from "@/components/profile/skill-cards";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { skillLabel } from "@/lib/skills";
import { WorkingOn } from "@/components/profile/working-on";
import { projectStages } from "@/services/project-stage";
import { skillBoard } from "@/services/evidence";
import type { ProjectCard } from "@/services/project-skills";
import { requireViewer } from "@/app/(app)/viewer";

export const metadata: Metadata = { title: "Projects & skills" };
// Reopens at once for 30 seconds. Any save clears it. Never add this to a page that shows another student's story (ARCH-60).
export const unstable_dynamicStaleTime = 30;

const SHOWN = 6;

function Cards({ cards }: { cards: ProjectCard[] }) {
  return <ul className="grid gap-4">{cards.map(card =>
    <SkillCard key={card.id + card.chips.map(chip => chip.skill + chip.state).join()} card={card} />)}</ul>;
}

/** A finished project is one line until you want to change it. */
function DoneProjects({ cards }: { cards: ProjectCard[] }) {
  return <ul className="project-rows">{cards.map((card) => {
    const kept = card.chips.filter((chip) => chip.state === "confirmed").map((chip) => skillLabel(chip.skill)).toSorted();
    return <li key={card.id}><details><summary><strong>{card.name}</strong><span>{kept.length ? kept.join(", ") : "No skill confirmed"}</span><b>Edit</b></summary><Cards cards={[card]} /></details></li>;
  })}</ul>;
}

function CardList({ cards }: { cards: ProjectCard[] }) {
  return <>
    <Cards cards={cards.slice(0, SHOWN)} />
    {cards.length > SHOWN && <details className="mt-4"><summary className="w-fit cursor-pointer py-3 underline">Show {cards.length - SHOWN} more</summary>
      <Cards cards={cards.slice(SHOWN)} /></details>}
  </>;
}

// Owner: Mohamed. M3: the app suggests the skills each project shows, the student confirms them (ARCH-34).
export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ saved?: string; added?: string; ai?: string; unread?: string }> }) {
  const { saved, added, ai, unread } = await searchParams;
  const viewer = await requireViewer();
  const [board, staged] = await Promise.all([skillBoard(viewer), projectStages(viewer)]);
  const size = (card: ProjectCard) => card.chips.filter(chip => chip.state === "suggested" || chip.state === "confirmed").length;
  const cards = board.toSorted((a, b) => b.links.length - a.links.length || size(b) - size(a));
  const waiting = cards.filter(card => card.waiting > 0);
  const done = cards.filter(card => !card.waiting && card.chips.length > 0);
  const silent = cards.filter(card => !card.chips.length);
  const shown = new Map<string, string[]>();
  for (const card of cards) for (const chip of card.chips) if (chip.state === "confirmed") shown.set(chip.skill, [...(shown.get(chip.skill) ?? []), card.name]);
  const confirmed = [...shown].toSorted(([a, x], [b, y]) => y.length - x.length || skillLabel(a).localeCompare(skillLabel(b)));
  const count = waiting.reduce((sum, card) => sum + card.waiting, 0);

  return (
    <>
      <PageHeader title="Projects & skills" action={<Button asChild size="lg" variant={count ? "outline" : "default"} className="h-11 px-5"><Link href="/settings/projects/import">Add GitHub projects</Link></Button>}>
        We suggest the skills your projects show. You confirm the ones you really used, and only those count in your job matches.
      </PageHeader>
      {saved === "experience" && <p role="status" className="mb-4">Experience saved. Only you can see it, under <Link href="/settings/experiences" className="text-primary underline">My experiences</Link>. If you worked there, you can choose to be counted.</p>}
      {added && <p role="status" className="mb-4">Your projects are added. Check their skills below.
        {ai === "off" && " The AI wasn't available, so these come from your files only."}
        {unread && " We couldn't read some repositories. Tick their skills yourself, or try again later."}</p>}
      {!cards.length && <p className="mt-6 rounded-lg border border-primary p-5">Add a GitHub repository or connect 42, and we find your skills for you.</p>}

      <WorkingOn projects={cards.filter((card) => card.name !== "Learned elsewhere").map((card) => ({ id: card.id, name: card.name, onGithub: card.links.some((link) => link.url?.startsWith("https://github.com/")), waiting: card.waiting, ...(staged.get(card.id) ?? { stage: null, about: null }) }))} />
      <section aria-labelledby="waiting" className="grid gap-4">
        {count > 0 && <>
          <h2 id="waiting" className="text-xl font-semibold">Are these right?</h2>
          <p>Untick what you didn’t do yourself.</p>
        </>}
        <ConfirmAll count={count} />
        {count > 0 && <CardList cards={waiting} />}
      </section>
      {confirmed.length > 0 && <section aria-labelledby="skills" className="mt-10 first:mt-0">
        <h2 id="skills" className="text-xl font-semibold">{confirmed.length === 1 ? "The skill you can show" : `The ${confirmed.length} skills you can show`}</h2>
        <p className="mt-1 text-muted-foreground">Each one counts in your fit scores, with the project that shows it.</p>
        <dl className="skill-ledger">{confirmed.map(([skill, names]) => <div key={skill}><dt>{skillLabel(skill)}</dt><dd>{names.slice(0, 2).join(", ")}{names.length > 2 && ` and ${names.length - 2} more`}</dd></div>)}</dl>
        <p className="mt-4 flex flex-wrap gap-x-6 text-primary underline underline-offset-4"><Link className="inline-flex min-h-11 items-center" href="/roadmap">See which roles they lead to</Link><Link className="inline-flex min-h-11 items-center" href="/agent">Continue with my career agent</Link></p>
      </section>}
      {done.length > 0 && <section aria-labelledby="done" className="mt-10"><h2 id="done" className="text-xl font-semibold">Confirmed projects</h2><DoneProjects cards={done} /></section>}
      {silent.length > 0 && <details className="mt-10"><summary className="w-fit cursor-pointer py-3 text-xl font-semibold">{silent.length} {silent.length === 1 ? "project" : "projects"} without a suggestion</summary>
        <div className="pt-3"><Cards cards={silent} /></div></details>}
      <details className="mt-6"><summary className="w-fit cursor-pointer py-3 text-xl font-semibold">Add a skill by hand</summary>
        <div className="pt-3"><ByHand /></div></details>
      <p className="mt-6 text-muted-foreground">Your 1337 projects come from your 42 account. <Link href="/settings/connections" className="text-primary underline underline-offset-4">{viewer.has42 ? "Connected accounts" : "Connect 42"}</Link></p>
    </>
  );
}
