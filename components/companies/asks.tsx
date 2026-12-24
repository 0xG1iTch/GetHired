import Link from "next/link";
import type { Ask } from "@/lib/market";
import { skillLabel } from "@/lib/skills";
import "./people.css";

/** The most asked skills in some offers, and which ones the student already shows. */
export function AskBars({ asks, of, shown, max = 8 }: { asks: Ask[]; of: number; shown: ReadonlySet<string>; max?: number }) {
  return <ul className="asks">{asks.slice(0, max).map(({ skill, offers }) => <li key={skill} data-shown={shown.has(skill) || undefined}>
    <Link href={`/opportunities?q=${encodeURIComponent(skillLabel(skill))}`} className="underline underline-offset-4">{skillLabel(skill)}</Link>
    <i style={{ "--share": `${Math.round((offers / of) * 100)}%` } as React.CSSProperties} />
    <small>{offers} of {of}{shown.has(skill) ? ", you show it" : ""}</small></li>)}</ul>;
}
