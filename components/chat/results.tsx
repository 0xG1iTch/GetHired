"use client";
import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { z } from "zod";
import { PathSuggestion } from "@/lib/contracts";
import { roleLabels, type RoleLabel } from "@/app/(app)/opportunities/labels";
import { confirmPath } from "@/app/(app)/paths/confirm";

const openings = z.object({ openings: z.array(z.object({
  jobId: z.string(), title: z.string().optional(), companyName: z.string().optional(),
  fit: z.number(), attribution: z.string().optional(), lastCheckedAt: z.string().optional(),
  isFictional: z.boolean().optional(),
})).max(50) });

export function openingIds(output: unknown) {
  return openings.safeParse(output).data?.openings.map(o => o.jobId);
}

function PathChoice({ item }: { item: PathSuggestion }) {
  const [status, setStatus] = useState("idle");
  const [pending, start] = useTransition();
  return <li className="rounded border p-2">
    <strong>{item.pathId} · {item.label}</strong>
    <p>{item.uncertainty}</p><p>{item.clarifyingQuestion}</p>
    {status === "idle" && <button className="underline" onClick={() => setStatus("review")}>Review choice</button>}
    {status === "review" && <>
      <p>Use {item.pathId} to rank your roles? Your other preferences will stay the same.</p>
      <button className="mr-4 underline" disabled={pending} onClick={() => start(async () => {
        try { setStatus(await confirmPath(item.pathId) ? "saved" : "failed"); }
        catch { setStatus("failed"); }
      })}>{pending ? "Saving…" : "Confirm path"}</button>
      <button disabled={pending} onClick={() => setStatus("idle")}>Cancel</button>
    </>}
    {status === "saved" && <p role="status">Path saved. <Link className="underline" href="/opportunities">View updated shortlist</Link></p>}
    {status === "failed" && <p role="alert">Could not confirm. <Link href="/paths" className="underline">Review current suggestions</Link></p>}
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
function Openings({ items }: { items: z.infer<typeof openings>["openings"] }) {
  const labels = useLabels(items.filter(o => !o.title).map(o => o.jobId));
  return <ol className="grid list-decimal gap-2 pl-5">{items.map(o =>
    <li key={o.jobId}>
      <Link className="underline" href={roleHref(o.jobId)}>{o.title ? `${o.title} · ${o.companyName}` : labels[o.jobId]?.title ?? "View role"}</Link> · Fit {o.fit}
      <p className="text-xs">{o.isFictional ? "Fictional · " : ""}{o.attribution} {o.lastCheckedAt?.slice(0,10)}</p>
    </li>)}</ol>;
}
function ListedRole({ jobId, fit }: { jobId: string; fit: number }) {
  const label = useLabels([jobId])[jobId];
  return <div><Link className="underline" href={roleHref(jobId)}>{label?.title ?? "View role"}</Link> · Fit {fit}<p>{label?.detail}</p></div>;
}
export function ToolResult({ name, output }: { name: string; output: unknown }) {
  if (name === "suggestPaths") {
    const paths = z.array(PathSuggestion).safeParse(output);
    if (paths.success) return <ul className="grid gap-2">{paths.data.map(item => <PathChoice key={item.pathId} item={item}/>)}</ul>;
  }
  if (name === "getProfileEvidence") return <Link className="underline" href="/profile">Review project evidence</Link>;
  if (name === "searchStories") {
    const search = z.object({ stories: z.array(z.object({ id: z.string(), companyId: z.string(), companyName: z.string(), year: z.number(), isFictional: z.boolean() })) }).safeParse(output);
    if (!search.success || !search.data.stories.length) return null;
    return <div><p className="text-xs">Stories read for this answer:</p><ul className="grid gap-1">{search.data.stories.map(story =>
      <li key={story.id}><Link className="underline" href={`/companies/${encodeURIComponent(story.companyId)}`}>{story.companyName}, {story.year}</Link>{story.isFictional && " · Fictional"}</li>)}</ul></div>;
  }
  if (name === "explainMatch") {
    const role = z.object({ jobId: z.string(), fit: z.number() }).strict().safeParse(output); // exactly what a restricted role holds
    return role.success ? <ListedRole {...role.data}/> : null;
  }
  if (name !== "findOpenings") return null;
  const result = openings.safeParse(output);
  if (!result.success) return null;
  return <Openings items={result.data.openings}/>;
}
