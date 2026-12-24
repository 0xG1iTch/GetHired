import { Fragment } from "react";
import { type Entry, type Section, splitDate } from "@/lib/cv";

const link = /(https?:\/\/[^\s|,;)]+|[\w.+-]+@[\w-]+\.[\w.-]*\w|\b(?!socket\.io|asp\.net)(?:[a-z0-9-]+\.)+(?:com|dev|io|fr|ma|org|net|me|app|tech)\b(?:\/[^\s|,;)]*)?)/;
/** Links work in the PDF too. In a title, a repository reads "source": its address would push the date away. */
function Linked({ text, short }: { text: string; short?: boolean }) {
  return text.split(link).map((part, i) => i % 2 ? <a key={i} href={part.includes("@") ? `mailto:${part}` : /^https?:/.test(part) ? part : `https://${part}`}>{short && /git(hub|lab)\.com\/[^/]+\/./.test(part) ? "source" : part.replace(/^https?:\/\/(www\.)?/, "")}</a> : <Fragment key={i}>{part}</Fragment>);
}
/** "Frontend: React" and "Reliable history. Protected…" open with two to six words that say what follows. */
function Lead({ text }: { text: string }) {
  const lead = /^(\p{Lu}[^:.,]{1,38}[:.])\s+\S/u.exec(text)?.[1];
  return lead && lead.split(" ").length < 7 ? <><b>{lead}</b>{text.slice(lead.length)}</> : text;
}
function Item({ entry, listed, grouped }: { entry: Entry; listed: boolean; grouped: boolean }) {
  const [first = "", ...more] = entry.head, own = splitDate(first), dateLine = own.date ? -1 : more.findIndex((line) => splitDate(` ${line}`).date === line || splitDate(line).date), other = dateLine < 0 ? null : splitDate(` ${more[dateLine]}`);
  const under = more.flatMap((line, i) => i === dateLine ? (other!.title.trim() ? [other!.title.trim()] : []) : [line]), date = own.date ?? other?.date;
  return <div>
    {first && <div className="cv-row"><h4><Linked text={own.title} short /></h4>{date && <span>{date}</span>}</div>}
    {under.map((line, i) => <p key={i} data-facts={/ [·|] /.test(line) || line.split(",").length > 2 || undefined}><Linked text={line} short /></p>)}
    {entry.lines.length > 0 && (listed ? <ul>{entry.lines.map((line, i) => <li key={i}><Lead text={line} /></li>)}</ul> : entry.lines.map((line, i) => <p key={i}>{grouped ? <Lead text={line} /> : line}</p>))}
  </div>;
}
/** The CV a recruiter gets: one column, real text, dates on the right (UX-79). */
export function CvSheet({ contact, sections }: { contact: string[]; sections: Section[] }) {
  return <article className="cv-sheet" aria-label="Tailored CV">
    <header>{contact.map((line, i) => i ? <p key={i} data-role={(i === 1 && !/[@|]|\d{4}|\.\w+\//.test(line)) || undefined}><Linked text={line} /></p> : <h2 key={i}>{line}</h2>)}</header>
    {sections.map((section, i) => <section key={i}><h3>{section.title}</h3>{section.entries.map((entry, j) => {
      // One skill per line wastes half a page.
      const short = (section.kind === "skills" || section.kind === "languages") && entry.lines.length > 3 && entry.lines.every((line) => line.length < 40 && !line.includes(":"));
      return <Item key={j} entry={short ? { ...entry, lines: [entry.lines.join(", ")] } : entry} listed={section.kind === "projects" || section.kind === "experience"} grouped={section.kind === "skills" || section.kind === "languages"} />; })}</section>)}
  </article>;
}
