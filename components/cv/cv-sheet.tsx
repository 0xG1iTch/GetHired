"use client";
import { Fragment, type Ref, useEffect, useRef, useState } from "react";
import { address, type Entry, entryText, isContact, type Section, splitDate } from "@/lib/cv";

/** Links work in the PDF too. In a title, a repository reads "source": its address would push the date away. */
function Linked({ text, short }: { text: string; short?: boolean }) {
  return text.split(address).map((part, i) => i % 2 ? <a key={i} href={part.includes("@") ? `mailto:${part}` : /^https?:/.test(part) ? part : `https://${part}`}>{short && /git(hub|lab)\.com\/[^/]+\/./.test(part) ? "source" : part.replace(/^https?:\/\/(www\.)?/, "")}</a> : <Fragment key={i}>{part}</Fragment>);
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
export function CvSheet({ contact, sections, ref }: { contact: string[]; sections: Section[]; ref?: Ref<HTMLElement> }) {
  return <article className="cv-sheet" aria-label="Tailored CV" ref={ref}>
    <header>{contact.map((line, i) => i ? <p key={i} data-role={(i === 1 && !isContact(line)) || undefined}><Linked text={line} /></p> : <h2 key={i}>{line}</h2>)}</header>
    {sections.map((section, i) => <section key={i}><h3>{section.title}</h3>{section.entries.map((entry, j) => {
      // One skill per line wastes half a page.
      const short = (section.kind === "skills" || section.kind === "languages") && entry.lines.length > 3 && entry.lines.every((line) => line.length < 40 && !line.includes(":"));
      return <Item key={j} entry={short ? { ...entry, lines: [entry.lines.join(", ")] } : entry} listed={section.kind === "projects" || section.kind === "experience"} grouped={section.kind === "skills" || section.kind === "languages"} />; })}</section>)}
  </article>;
}

const A4 = { width: 794, height: 1123, margins: 91 }, sizes = [10.4, 10, 9.6, 9.3, 9];
/** The CV as the paper it becomes: the whole page at once, or full size. Text shrinks to 9pt at most to stay on one page, and prints the same. */
export function CvPage({ contact, sections }: { contact: string[]; sections: Section[] }) {
  const frame = useRef<HTMLDivElement>(null), sheet = useRef<HTMLElement>(null), [full, setFull] = useState(false), [pages, setPages] = useState(1);
  useEffect(() => {
    const box = frame.current!, page = sheet.current!, fit = () => {
      page.style.zoom = "1";
      const at = (size: number) => { page.style.setProperty("--cv-size", `${size}pt`); return page.scrollHeight; }, size = sizes.find((one) => at(one) <= A4.height + 1), height = size ? A4.height : at(sizes[0]), wide = box.clientWidth / A4.width;
      page.style.zoom = String(full ? Math.min(wide, 1.15) : Math.min(wide, Math.max(480, innerHeight - 260) / A4.height));
      setPages(size ? 1 : Math.max(2, Math.ceil((height - A4.margins) / (A4.height - A4.margins))));
    };
    const watch = new ResizeObserver(fit); // it also runs once at the start
    watch.observe(box);
    return () => watch.disconnect();
  }, [contact, sections, full]);
  const longest = sections.filter((one) => one.kind === "projects" || one.kind === "experience").flatMap((one) => one.entries).sort((a, b) => entryText(b).length - entryText(a).length)[0]?.head[0];
  return <div className="cv-page">
    <div className="cv-page-bar">{pages > 1 ? <p role="status">It takes {pages} pages, and recruiters expect one from a student.{longest && ` Shorten ${splitDate(longest).title.split(/ [·|–—] |: /)[0]} first, it is the longest.`}</p> : <p role="status">One page, ready to print.</p>}
      <button type="button" onClick={() => setFull(!full)}>{full ? "See the whole page" : "See it full size"}</button></div>
    <div ref={frame} className="cv-frame"><CvSheet ref={sheet} contact={contact} sections={sections} /></div></div>;
}
