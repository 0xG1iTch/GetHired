"use client";
import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { z } from "zod";
import { PathSuggestion } from "@/lib/contracts";
import { day } from "@/lib/day";
import { skillLabel } from "@/lib/skills";
import paths from "@/fixtures/paths.json";
import { roleLabels, type RoleLabel } from "@/app/(app)/opportunities/labels";
import { confirmPath } from "@/app/(app)/paths/confirm";
import { RoleResult } from "@/components/paths/role-result";

const openings = z.object({ openings: z.array(z.object({
  jobId: z.string(), title: z.string().optional(), companyName: z.string().optional(),
  city: z.string().nullish(), metSkills: z.array(z.string()).optional(), missingSkills: z.array(z.string()).optional(),
  fit: z.number().nullable(), attribution: z.string().optional(), lastCheckedAt: z.string().optional(),
  isFictional: z.boolean().optional(),
})).max(50) });

export function openingIds(output: unknown) {
  return openings.safeParse(output).data?.openings.map(o => o.jobId);
}

function PathChoice({ item }: { item: PathSuggestion }) {
  const title = paths.find(p => p.id === item.pathId)?.title ?? item.pathId;
  const [status, setStatus] = useState("idle");
  const [pending, start] = useTransition();
  return <li className="rounded border p-2">
    <strong>{title}</strong> <span className="text-xs text-muted-foreground">{item.label === "strong" ? "Your skills support it" : "Some of your skills support it"}</span>
    <p>{item.uncertainty}</p><p>{item.clarifyingQuestion}</p>
    {status === "idle" && <button className="underline" onClick={() => setStatus("review")}>Choose this path</button>}
    {status === "review" && <>
      <p>Rank your roles for {title}? Your other preferences stay the same.</p>
      <button className="mr-4 underline" disabled={pending} onClick={() => start(async () => {
        try { setStatus(await confirmPath(item.pathId) ? "saved" : "failed"); }
        catch { setStatus("failed"); }
      })}>{pending ? "Saving…" : "Confirm path"}</button>
      <button disabled={pending} onClick={() => setStatus("idle")}>Cancel</button>
    </>}
    {status === "saved" && <p role="status">Path saved. <Link className="underline" href="/opportunities">See your new ranking</Link></p>}
    {status === "failed" && <p role="alert">That didn&apos;t save. <Link href="/paths" className="underline">Choose it on Career paths</Link></p>}
  </li>;
}
/** Titles the AI never received, read with the student's own access. */
function useLabels(ids: string[]) {
  const [labels, setLabels] = useState<Record<string, RoleLabel>>({});
  const key = JSON.stringify(ids);
  useEffect(() => {
    const wanted: string[] = JSON.parse(key);
    if (wanted.length) roleLabels(wanted).then(setLabels, () => {}); // the link still opens the role
  }, [key]);
  return labels;
}
const roleHref = (id: string) => `/opportunities/${encodeURIComponent(id)}`;
const list = (skills: string[]) => skills.slice(0, 3).map(skillLabel).join(", ") + (skills.length > 3 ? ` and ${skills.length - 3} more` : "");
/** null = the listing names no required skills, so it has no score. */
function Fit({ value }: { value: number | null }) {
  return <span className="chat-fit">{value === null ? "Not scored" : <><strong>{value}</strong>/100<span className="meter" aria-hidden="true"><span style={{ flexGrow: 1 }}><i style={{ width: `${value}%` }} /></span></span></>}</span>;
}
type Opening = z.infer<typeof openings>["openings"][number];
function Openings({ items }: { items: Opening[] }) {
  const labels = useLabels(items.filter(o => !o.title).map(o => o.jobId));
  const row = (o: Opening) => <li key={o.jobId}>
    <div className="min-w-0">
      <Link href={roleHref(o.jobId)}>{o.title ?? labels[o.jobId]?.title ?? "View role"}</Link>
      {o.title && <p>{o.isFictional && "Fictional · "}{o.companyName}{o.city && ` · ${o.city}`}</p>}
      {!!o.metSkills?.length && <p>You show {list(o.metSkills)}</p>}
      {!!o.missingSkills?.length && <p>Still missing: {list(o.missingSkills)}</p>}
      {o.attribution && <p className="text-xs">{o.attribution}, checked {o.lastCheckedAt && day(o.lastCheckedAt)}</p>}
    </div><Fit value={o.fit}/></li>;
  if (!items.length) return <p className="chat-none">No offer matches your career preferences right now. <Link href="/paths" className="underline">Change them</Link></p>;
  return <>
    <ol className="chat-roles">{items.slice(0, 5).map(row)}</ol>
    {items.length > 5 && <details><summary className="cursor-pointer py-2 text-sm underline underline-offset-4">Show the other {items.length - 5}</summary><ol className="chat-roles" start={6}>{items.slice(5).map(row)}</ol></details>}
  </>;
}
function ListedRole({ jobId, fit }: { jobId: string; fit: number | null }) {
  const label = useLabels([jobId])[jobId];
  return <ol className="chat-roles"><li><div className="min-w-0"><Link href={roleHref(jobId)}>{label?.title ?? "View role"}</Link><p>{label?.detail}</p></div><Fit value={fit}/></li></ol>;
}
export function ToolResult({ name, output }: { name: string; output: unknown }) {
  if (name === "suggestPaths") {
    const paths = z.array(PathSuggestion).safeParse(output);
    if (paths.success) return <ul className="grid gap-2">{paths.data.map(item => <PathChoice key={item.pathId} item={item}/>)}</ul>;
  }
  if (name === "careerRoles") return <RoleResult output={output}/>;
  if (name === "getProfileEvidence") return <Link className="text-sm underline" href="/profile">Open Projects & skills</Link>;
  if (name === "searchStories") {
    const search = z.object({ stories: z.array(z.object({ id: z.string(), companyId: z.string(), companyName: z.string(), year: z.number(), isFictional: z.boolean() })) }).safeParse(output);
    if (!search.success || !search.data.stories.length) return null;
    return <div><p className="text-xs">Stories read for this answer:</p><ul className="grid gap-1">{search.data.stories.map(story =>
      <li key={story.id}><Link className="underline" href={`/companies/${encodeURIComponent(story.companyId)}`}>{story.companyName}, {story.year}</Link>{story.isFictional && " · Fictional"}</li>)}</ul></div>;
  }
  if (name === "explainMatch") {
    const role = z.object({ jobId: z.string(), fit: z.number().nullable() }).strict().safeParse(output); // exactly what a restricted role holds
    return role.success ? <ListedRole {...role.data}/> : null;
  }
  if (name !== "findOpenings") return null;
  const result = openings.safeParse(output);
  if (!result.success) return null;
  return <Openings items={result.data.openings}/>;
}
