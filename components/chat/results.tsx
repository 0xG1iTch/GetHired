"use client";
import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { z } from "zod";
import { labels as actionLabels } from "@/lib/opportunity-advice";
import { PathSuggestion } from "@/lib/contracts";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import "./job-cards.css";
import { skillLabel } from "@/lib/skills";
import paths from "@/fixtures/paths.json";
import { roleLabels, type RoleLabel } from "@/app/(app)/opportunities/labels";
import { confirmPath } from "@/app/(app)/paths/confirm";
import { RoleResult } from "@/components/paths/role-result";

const openings = z.object({ intra: z.boolean().optional(), openings: z.array(z.object({
  jobId: z.string(), title: z.string().optional(), companyName: z.string().optional(),
  advice: z.object({ kind: z.enum(["apply","investigate","prepare","skip"]), reason:z.string() }).optional(),
  engagement: z.string().optional(),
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
    {status === "failed" && <p role="alert">That didn&apos;t save. <Link href="/settings/career" className="underline">Choose it in Career preferences</Link></p>}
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
const roleHref = (id: string) => `/opportunities/${encodeURIComponent(id)}?back=/agent`;
type Opening = z.infer<typeof openings>["openings"][number];

function sourceLine(item: Opening) {
  return [item.attribution, item.lastCheckedAt && `Checked ${item.lastCheckedAt.slice(0,10)}`].filter(Boolean).join(" · ");
}

function JobCard({item, rank, label, sharedSource}: {
  item: Opening; rank?: number; label?: RoleLabel; sharedSource?: string;
}) {
  const title = item.title || label?.title || "View role";
  const company = [item.companyName, item.city].filter(Boolean).join(" · ");
  const skills = [...new Set(item.metSkills)].map(skillLabel);
  const missing = item.missingSkills?.map(skillLabel);
  return <Link className="chat-job" href={roleHref(item.jobId)} prefetch={false}>
    <span className="chat-job-meta">
      <span>{rank && `#${rank} · `}{item.isFictional && "Fictional · "}{item.engagement || "Role"}</span>
      <span>{item.fit === null ? "Not scored" : !item.fit ? "No match yet" : <>Fit <strong>{Math.round(item.fit)}%</strong></>}</span>
    </span>
    {item.advice && <span className="chat-job-note"><b>{actionLabels[item.advice.kind]}</b> · {item.advice.reason}</span>}
    <strong className="chat-job-title">{title}<ArrowUpRight size={18} aria-hidden="true"/></strong>
    {company && <span className="chat-job-company">{company}</span>}
    {!!skills.length && <span className="chat-job-skills">
      <span className="sr-only">Confirmed skills</span>
      {skills.slice(0,4).map(skill => <span key={skill}>{skill}</span>)}
      {skills.length > 4 && <span>+{skills.length - 4}</span>}
    </span>}
    {!!missing?.length && <span className="chat-job-note">You don’t show yet · {missing.slice(0,2).join(", ")}{missing.length > 2 && ` +${missing.length - 2}`}</span>}
    {label && <span className="chat-job-note">{label.detail}</span>}
    {!sharedSource && sourceLine(item) && <small>{sourceLine(item)}</small>}
  </Link>;
}

function Openings({ items }: { items: Opening[] }) {
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? items : items.slice(0,3);
  const labels = useLabels(visible.filter(o => !o.title).map(o => o.jobId));
  if (!items.length) return <p className="chat-none">No offer matches your career preferences right now. <Link href="/settings/career" className="underline">Change them</Link></p>;
  const source = sourceLine(visible[0]);
  const shared = visible.every(item => sourceLine(item) === source) ? source : undefined;
  return <div className="chat-jobs" data-job-cards="">
    <ol aria-label="Matching roles">
      {visible.map((item, i) => <li key={item.jobId}>
        <JobCard item={item} rank={i+1} label={labels[item.jobId]} sharedSource={shared}/>
        <Link className="chat-job-track" href={roleHref(item.jobId) + "#application"} prefetch={false} aria-label={`Track ${item.title || labels[item.jobId]?.title || "this role"}`}>Track</Link>
      </li>)}
    </ol>
    {shared && <small>{shared}</small>}
    {items.length > 3 && <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
      {expanded ? "Show top 3" : `Show ${items.length - 3} more ${items.length === 4 ? "role" : "roles"}`}
      <ChevronDown size={16} aria-hidden="true"/>
    </button>}
  </div>;
}

function ListedRole({ jobId, fit }: { jobId: string; fit: number | null }) {
  const label = useLabels([jobId])[jobId];
  return <JobCard item={{jobId, fit}} label={label}/>;
}
export function ToolResult({ name, output }: { name: string; output: unknown }) {
  if (name === "suggestPaths") {
    const paths = z.array(PathSuggestion).safeParse(output);
    if (paths.success) return <ul className="grid gap-2">{paths.data.map(item => <PathChoice key={item.pathId} item={item}/>)}</ul>;
  }
  if (name === "careerRoles") return <RoleResult output={output}/>;
  if (name === "getProfileEvidence") return <Link className="text-sm underline" href="/settings/projects">Open Projects & skills</Link>;
  if (name === "searchStories") {
    const form = z.object({ formStories: z.array(z.object({ id: z.string(), where: z.string() })) }).safeParse(output).data?.formStories ?? [];
    const search = z.object({ stories: z.array(z.object({ id: z.string(), companyId: z.string(), companyName: z.string(), year: z.number(), isFictional: z.boolean() })) }).safeParse(output);
    if (!search.success || !(search.data.stories.length + form.length)) return null;
    return <div><p className="text-xs">Stories read for this answer:</p><ul className="grid gap-1">{search.data.stories.map(story =>
      <li key={story.id}><Link className="underline" href={`/companies/${encodeURIComponent(story.companyId)}`}>{story.companyName}, {story.year}</Link>{story.isFictional && " · Fictional"}</li>)}
      {form.map(story => <li key={story.id}><Link className="underline" href={`/stories#${story.id}`}>{story.where}</Link> · From our student form</li>)}</ul></div>;
  }
  if (name === "explainMatch") {
    const role = z.object({ jobId: z.string(), fit: z.number().nullable() }).strict().safeParse(output); // exactly what a restricted role holds
    return role.success ? <ListedRole {...role.data}/> : null;
  }
  if (name !== "findOpenings") return null;
  const result = openings.safeParse(output);
  if (!result.success) return null;
  if (result.data.intra && !result.data.openings.length) return <p className="chat-none">
    No 42 offers are available in this search. <Link href="/opportunities?scope=42" className="underline">Check access or browse on Intra</Link>
  </p>;
  return <Openings items={result.data.openings}/>;
}
