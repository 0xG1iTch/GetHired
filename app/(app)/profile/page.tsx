import Link from "next/link";
import type { Metadata } from "next";
import { ByHand, ConfirmAll, SkillCard } from "@/components/profile/skill-cards";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { skillLabel } from "@/lib/skills";
import { getAllowedSkillList, skillBoard } from "@/services/evidence";
import type { ProjectCard } from "@/services/project-skills";
import { requireViewer } from "../viewer";

export const metadata: Metadata = { title: "Projects & skills" };

const SHOWN = 6;

function Cards({ cards, skills }: { cards: ProjectCard[]; skills: string[] }) {
  return <ul className="grid gap-4">{cards.map(card =>
    <SkillCard key={card.id + card.chips.map(chip => chip.skill + chip.state).join()} card={card} skills={skills} />)}</ul>;
}

function CardList({ cards, skills }: { cards: ProjectCard[]; skills: string[] }) {
  return <>
    <Cards cards={cards.slice(0, SHOWN)} skills={skills} />
    {cards.length > SHOWN && <details className="mt-4"><summary className="w-fit cursor-pointer py-3 underline">Show {cards.length - SHOWN} more</summary>
      <Cards cards={cards.slice(SHOWN)} skills={skills} /></details>}
  </>;
}

// Owner: Mohamed. M3: the app suggests the skills each project shows, the student confirms them (ARCH-34).
export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ saved?: string; added?: string; ai?: string; unread?: string }> }) {
  const { saved, added, ai, unread } = await searchParams;
  const viewer = await requireViewer();
  const board = await skillBoard(viewer);
  const skills = getAllowedSkillList().toSorted((a, b) => skillLabel(a).localeCompare(skillLabel(b)));
  const size = (card: ProjectCard) => card.chips.filter(chip => chip.state === "suggested" || chip.state === "confirmed").length;
  const cards = board.toSorted((a, b) => b.links.length - a.links.length || size(b) - size(a));
  const waiting = cards.filter(card => card.waiting > 0);
  const done = cards.filter(card => !card.waiting && card.chips.length > 0);
  const silent = cards.filter(card => !card.chips.length);
  const confirmed = [...new Set(cards.flatMap(card => card.chips.filter(chip => chip.state === "confirmed").map(chip => chip.skill)))];
  const count = waiting.reduce((sum, card) => sum + card.waiting, 0);

  return (
    <>
      <PageHeader title="Projects & skills">
        We suggest the skills your projects show. You confirm the ones you really used, and only those count in your job matches.
      </PageHeader>
      {saved === "experience" && <p role="status" className="mb-4">Experience saved. Only you can see it, under <Link href="/experiences" className="text-primary underline">My experiences</Link>. If you worked there, you can choose to be counted.</p>}
      {added && <p role="status" className="mb-4">Your projects are added. Check their skills below.
        {ai === "off" && " The AI wasn't available, so these come from your files only."}
        {unread && " We couldn't read some repositories. Tick their skills yourself, or try again later."}</p>}
      <div className="flex flex-wrap gap-3">
        <Button asChild size="lg" variant={count ? "outline" : "default"} className="h-11 px-5"><Link href="/profile/import">Add GitHub projects</Link></Button>
        <Button asChild size="lg" variant="outline" className="h-11 px-5"><Link href="/connections">{viewer.has42 ? "Connected accounts" : "Connect 42"}</Link></Button>
      </div>
      {confirmed.length > 0 && <p className="mt-6"><strong>Your confirmed skills:</strong> {confirmed.map(skillLabel).toSorted((a, b) => a.localeCompare(b)).join(", ")}</p>}
      {confirmed.length > 0 && <Link className="solid mt-4" href="/agent">Continue with my career agent ↗</Link>}
      {!cards.length && <p className="mt-6 rounded-lg border border-primary p-5">Add a GitHub repository or connect 42, and we find your skills for you.</p>}

      <section aria-labelledby="waiting" className="mt-10 grid gap-4">
        {count > 0 && <>
          <h2 id="waiting" className="text-xl font-semibold">Are these right?</h2>
          <p>Untick what you didn’t do yourself.</p>
        </>}
        <ConfirmAll count={count} />
        {count > 0 && <CardList cards={waiting} skills={skills} />}
      </section>
      {done.length > 0 && <section aria-labelledby="done" className="mt-10"><h2 id="done" className="mb-4 text-xl font-semibold">Confirmed projects</h2><CardList cards={done} skills={skills} /></section>}
      {silent.length > 0 && <details className="mt-10"><summary className="w-fit cursor-pointer py-3 text-xl font-semibold">{silent.length} {silent.length === 1 ? "project" : "projects"} without a suggestion</summary>
        <div className="pt-3"><Cards cards={silent} skills={skills} /></div></details>}
      <details className="mt-6"><summary className="w-fit cursor-pointer py-3 text-xl font-semibold">Add a skill by hand</summary>
        <div className="pt-3"><ByHand skills={skills} /></div></details>
    </>
  );
}
