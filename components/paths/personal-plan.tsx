"use client";
import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { BadgeCheck, Copy, ExternalLink, Sparkles, TrendingUp } from "lucide-react";
import { planAction } from "@/app/(app)/roadmap/plan-action";
import { Button } from "@/components/ui/button";
import { marketNow, resourcesFor } from "@/lib/learn";
import type { SavedPlan } from "@/lib/plan";
import { skillLabel } from "@/lib/skills";
import type { PlanProject } from "@/services/plan";
import "./personal-plan.css";

type Kept = SavedPlan & { done: string[]; before: string[] };
const out = (url: string, title: string) => <a key={url} href={url} target="_blank" rel="noreferrer">{title} <ExternalLink size={14} aria-hidden="true" /></a>;

/** UX-100: a four week plan on the student's own project. It stays in this browser, and signing out clears it. */
export function PersonalPlan({ userId, roleId, title, projects, shown }: { userId: string; roleId: string; title: string; projects: PlanProject[]; shown: string[] }) {
  const place = `gethired-plan:${userId}:${roleId}`;
  const [kept, setKept] = useState<Kept | null>(null), [copied, setCopied] = useState(false);
  const keep = (next: Kept) => { setKept(next); try { localStorage.setItem(place, JSON.stringify(next)); } catch { /* a full or blocked storage only loses the copy */ } };
  const [state, action, pending] = useActionState(async (previous: unknown, form: FormData) => {
    const result = await planAction(previous, form);
    if (!("error" in result)) keep({ ...result, done: [], before: [...result.plan.features.map((f) => f.title), ...(kept?.before ?? [])].slice(0, 9) });
    return result;
  }, null);
  useEffect(() => {
    const first = requestAnimationFrame(() => {
      try { const saved = JSON.parse(localStorage.getItem(place) ?? "null") as Kept | null; if (saved?.plan?.weeks && saved.done) setKept((now) => now ?? saved); } catch { /* an unreadable copy is ignored */ }
    });
    return () => cancelAnimationFrame(first);
  }, [place]);
  const error = state && "error" in state ? state.error : null;
  if (!projects.length) return <section className="rounded-lg border p-5"><h2 className="text-2xl font-semibold">Your plan starts from your own work</h2>
    <p className="mt-2">Add a project first. We then plan what to add to it for this role.</p><p className="mt-3"><Link href="/settings/projects" className="text-primary underline underline-offset-4">Add my projects</Link></p></section>;

  const plan = kept?.plan, tasks = plan?.weeks.flatMap((week, w) => week.tasks.map((_, t) => `${w}-${t}`)) ?? [], finished = tasks.filter((id) => kept!.done.includes(id)).length;
  const toggle = (id: string) => kept && keep({ ...kept, done: kept.done.includes(id) ? kept.done.filter((one) => one !== id) : [...kept.done, id] });
  const asks = (skill: string) => kept && kept.of > 0 && kept.asked[skill] ? `${kept.asked[skill]} of ${kept.of} ${kept.of === 1 ? "offer" : "offers"}` : null;
  return <div className="my-plan">
    <form action={action} className="plan-ask">
      <h2>{plan ? "Write another plan" : `Grow a project you already have into proof for ${title}`}</h2>
      {!plan && <p>The AI reads the project you choose and what real offers ask for. It then plans what to add, what to learn and in which order.</p>}
      <input type="hidden" name="roleId" value={roleId} />
      {kept?.before.map((one) => <input key={one} type="hidden" name="before" value={one} />)}
      <div className="plan-fields">
        <label>Project to build on<select name="projectId" defaultValue={projects[0].id}>{projects.map((one) => <option key={one.id} value={one.id}>{one.name}{one.skills ? `, ${one.skills} ${one.skills === 1 ? "skill" : "skills"}` : ""}{one.readable ? "" : " (no code to read)"}</option>)}</select></label>
        <label>What would you like to work on? <small>Optional</small><input name="wish" maxLength={200} placeholder="For example: AI agents, performance, payments" autoComplete="off" /></label>
      </div>
      <Button type="submit" className="h-11 px-5" disabled={pending}><Sparkles aria-hidden="true" />{pending ? "Reading your project…" : plan ? "Write a new plan" : "Write my plan"}</Button>
      <p className="plan-small">Uses one of your AI questions for today. Only the project you choose and your confirmed skills are sent.</p>
      <p role="status">{pending ? "This takes about half a minute." : error}</p>
    </form>
    {plan && kept && <article aria-busy={pending} aria-label="Your plan">
      <header className="plan-top"><p className="micro">Your plan on {kept.project}</p><p className="plan-position">{plan.position}</p>
        <p className="plan-small">Written by AI on {kept.madeOn}{kept.read ? ", after reading the project's files" : ", from your confirmed skills only: this project has no public code we can read"}. Check each idea against your code.</p></header>

      <section aria-labelledby="plan-features"><h2 id="plan-features">Add these to {kept.project}</h2>
        <ol className="plan-features">{plan.features.map((feature, i) => { const wanted = feature.skills.map((skill) => ({ skill, by: asks(skill) })).filter((one) => one.by), fact = feature.trend === null ? null : marketNow[feature.trend];
          return <li key={feature.title}><span className="plan-number" aria-hidden="true">{i + 1}</span><div>
            <h3>{feature.title}</h3><p>{feature.what}</p>
            <p><b>Why it counts:</b> {feature.why}</p>
            <ul className="plan-skills" aria-label="Skills it shows">{feature.skills.map((skill) => <li key={skill} data-have={shown.includes(skill) || undefined}>{skillLabel(skill)}{!shown.includes(skill) && <small> new</small>}</li>)}</ul>
            {wanted[0] && <p className="plan-market"><TrendingUp size={16} aria-hidden="true" />{wanted.slice(0, 2).map((one) => `${one.by} for this role ask for ${skillLabel(one.skill)}`).join(", ")}.</p>}
            {fact && <p className="plan-market"><TrendingUp size={16} aria-hidden="true" /><span>{fact.fact} {out(fact.source.url, fact.source.title)}</span></p>}
            <details open={i === 0}><summary>How to build it</summary><ol>{feature.steps.map((step) => <li key={step}>{step}</li>)}</ol></details>
            <p className="plan-proof"><BadgeCheck size={17} aria-hidden="true" /><span><b>Proof to show:</b> {feature.proof}</span></p>
          </div></li>; })}</ol></section>

      <section aria-labelledby="plan-hard"><h2 id="plan-hard">Skills to learn for it</h2>
        <ul className="plan-cards">{plan.hard.map((one) => <li key={one.skill}><h3>{skillLabel(one.skill)}</h3>{asks(one.skill) && <p className="plan-small">{asks(one.skill)} for this role ask for it</p>}<p>{one.why}</p><p><b>You know it when:</b> {one.done}</p>
          {resourcesFor(one.skill).length > 0 && <p className="plan-links">{resourcesFor(one.skill).slice(0, 2).map((r) => out(r.url, r.title))}</p>}</li>)}</ul></section>

      <section aria-labelledby="plan-soft"><h2 id="plan-soft">Soft skills to practise on it</h2>
        <ul className="plan-cards">{plan.soft.map((one) => <li key={one.name}><h3>{one.name}</h3><p>{one.why}</p><p><b>Practise it:</b> {one.practise}</p></li>)}</ul></section>

      <section aria-labelledby="plan-weeks"><h2 id="plan-weeks">Your four weeks</h2>
        <div className="plan-progress"><progress max={tasks.length} value={finished} aria-label="Tasks done" /><span>{finished} of {tasks.length} done</span></div>
        <ol className="plan-weeks">{plan.weeks.map((week, w) => <li key={w}><h3><span>Week {w + 1}</span>{week.goal}</h3>
          {week.tasks.map((task, t) => <label key={t}><input type="checkbox" checked={kept.done.includes(`${w}-${t}`)} onChange={() => toggle(`${w}-${t}`)} /><span>{task}</span></label>)}</li>)}</ol></section>

      <section className="plan-say" aria-labelledby="plan-say"><h2 id="plan-say">What to say in the interview</h2><blockquote>{plan.say}</blockquote>
        <p className="plan-small">Replace each [number] with your own result. Say only what you built.</p>
        <Button type="button" variant="outline" className="h-11 px-4" onClick={() => void navigator.clipboard.writeText(plan.say).then(() => setCopied(true), () => setCopied(false))}><Copy aria-hidden="true" />{copied ? "Copied" : "Copy"}</Button></section>
    </article>}
  </div>;
}
