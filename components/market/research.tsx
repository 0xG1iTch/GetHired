import { ExternalLink } from "lucide-react";
import type { Research } from "@/lib/research";
import { skillLabel } from "@/lib/skills";
import "./research.css";

const when = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
/** One published fact with its bars, and always its source, its age and the day we read it (UX-105). */
export function ResearchItem({ item, shown }: { item: Research; shown?: ReadonlySet<string> }) {
  const most = Math.max(...item.points.flatMap((p) => [p.value, p.other ?? 0]), 0) || 1, bar = (n: number) => ({ "--share": `${(n / most) * 100}%` }) as React.CSSProperties, said = (n: number) => `${n.toLocaleString("en")}${item.unit === "%" ? "%" : item.unit && ` ${item.unit}`}`;
  return <article className="research"><h3>{item.title}</h3><p>{item.detail}</p>
    {item.series.length === 2 && <p className="research-key"><span>{item.series[0]}</span><span data-other="">{item.series[1]}</span></p>}
    {item.points.length > 0 && <ul className="research-bars">{item.points.map((p) => <li key={p.label}><b>{p.label}</b>
      <span><i style={bar(p.value)} /><small><span className="sr-only">{item.series[0]} </span>{said(p.value)}</small></span>
      {p.other !== null && <span data-other=""><i style={bar(p.other)} /><small><span className="sr-only">{item.series[1]} </span>{said(p.other)}</small></span>}</li>)}</ul>}
    {shown && item.skills.length > 0 && <ul className="research-skills" aria-label="Skills it names">{item.skills.map((skill) => <li key={skill} data-have={shown.has(skill) || undefined}>{skillLabel(skill)}{shown.has(skill) && <span className="sr-only">, you show it</span>}</li>)}</ul>}
    <footer><a href={item.url} target="_blank" rel="noreferrer">{item.source}<span className="sr-only">, opens in a new tab</span> <ExternalLink size={14} aria-hidden="true" /></a><small>{when(item.published_on)}{item.data_from && `. Data: ${item.data_from}`}</small></footer></article>;
}
