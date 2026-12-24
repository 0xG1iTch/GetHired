"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, MessagesSquare } from "lucide-react";
import { deleteNoteAction, saveNoteAction } from "@/app/(app)/companies/actions";
import { AskCard, type AskOption } from "@/components/ui/ask-card";
import { Button } from "@/components/ui/button";
import { type DetailKey, detailsIn, filled, missingIn, noDetails, type Note, type NoteDetails, noteKinds, noteSkills, routeText } from "@/lib/note";
import { skillLabel, toSkill } from "@/lib/skills";
import { hasContact, storyLength, storyRoutes, toldText } from "@/lib/story";

const names: Record<DetailKey, string> = { kind: "Work", route: "How they got in", skills: "Skills", year: "Year" };
const usual = ["git", "sql", "javascript", "java", "python", "linux"]; // when we know no offer of this company
const said = (details: NoteDetails, key: DetailKey): string | null => key === "skills" ? details.skills.map(skillLabel).join(", ") || null
  : key === "route" ? details.route && routeText(details.route) : details[key]?.toString() ?? null;

/** What the student knows about a company. Their own story goes to the story form. What they heard is free text first, then one question for each thing the text leaves out. It stays private until they choose to share it. */
export function KnowSomeone({ companyId, company, note, asked, thisYear }: { companyId: string; company: string; note: Note | null; asked: string[]; thisYear: number }) {
  const [stage, setStage] = useState<"view" | "write" | "check">("view");
  const router = useRouter(), [toldBy, setToldBy] = useState<Note["toldBy"]>("friend");
  const [body, setBody] = useState(""), [details, setDetails] = useState<NoteDetails>(noDetails);
  const [questions, setQuestions] = useState<DetailKey[]>([]), [at, setAt] = useState(0);
  const [problem, setProblem] = useState<string | null>(null), [saving, start] = useTransition();
  const question = questions[at] as DetailKey | undefined;
  const write = (from: Note["toldBy"]) => { setToldBy(from); setBody(note?.body ?? ""); setDetails(note ?? noDetails); setProblem(null); setStage("write"); };
  const check = () => {
    if (body.trim().length < 2) return setProblem("Write what they told you first.");
    if (hasContact(body)) return setProblem("Remove links, emails, @names and phone numbers.");
    const next = filled(details, detailsIn(body, thisYear));
    setProblem(null); setDetails(next); setQuestions(missingIn(next)); setAt(0); setStage("check");
  };
  const save = () => start(async () => {
    const failed = await saveNoteAction(companyId, { toldBy, body, kind: details.kind, route: details.route, skills: details.skills, year: details.year });
    setProblem(failed); if (!failed) setStage("view");
  });
  const answer = (change: Partial<NoteDetails>, stay = false) => { setDetails((now) => ({ ...now, ...change })); if (!stay) setAt(at + 1); };
  const toggle = (skill: string) => answer({ skills: details.skills.includes(skill) ? details.skills.filter((s) => s !== skill) : [...details.skills, skill].slice(0, noteSkills) }, true);
  const offered = [...new Set([...details.skills, ...asked, ...usual])].slice(0, 6);
  const cards: Record<DetailKey, { question: string; hint?: string; options: AskOption[]; onPick: (id: string) => void; write?: { label: string; send: (text: string) => void } }> = {
    kind: { question: "What did they do there?", options: noteKinds.map((id) => ({ id, label: id })), onPick: (id) => answer({ kind: id as Note["kind"] }) },
    route: { question: "How did they get in?", options: storyRoutes.map((id) => ({ id, label: routeText(id) })), onPick: (id) => answer({ route: id as Note["route"] }) },
    skills: { question: "Which skills did they use or get asked about?", hint: "Choose all that fit.", options: offered.map((id) => ({ id, label: skillLabel(id) })), onPick: toggle,
      write: { label: "Another skill", send: (text) => { const skill = toSkill(text); if (skill && !details.skills.includes(skill)) toggle(skill); } } },
    year: { question: "When was it?", options: [0, 1, 2, 3].map((ago) => ({ id: String(thisYear - ago), label: ago === 0 ? `This year (${thisYear})` : ago === 1 ? `Last year (${thisYear - 1})` : String(thisYear - ago) })), onPick: (id) => answer({ year: Number(id) }),
      write: { label: "Another year", send: (text) => { const year = Number(text); if (year >= 1990 && year <= thisYear) answer({ year }); else setProblem(`Write a year up to ${thisYear}.`); } } },
  };
  const facts = (of: NoteDetails, change?: boolean) => <ul className="note-facts">{(["kind", "route", "skills", "year"] as const).map((key) => { const value = said(of, key);
    if (!value && !change) return null;
    const inside = <><small>{names[key]}</small><b data-none={value ? undefined : ""}>{value ?? "Add it"}</b></>;
    return <li key={key}>{change ? <button type="button" aria-label={`${names[key]}: ${value ?? "nothing yet"}. Change`} onClick={() => { setQuestions([key]); setAt(0); }}>{inside}</button> : inside}</li>; })}</ul>;
  return <section id="note" aria-labelledby="note-title" className="scroll-mt-5 rounded-lg border p-5">
    <h2 id="note-title" className="flex items-center gap-3 text-2xl font-semibold"><MessagesSquare size={22} className="shrink-0 text-saffron" aria-hidden="true" />Know something about {company}?</h2>
    <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground"><Lock size={14} className="shrink-0" aria-hidden="true" />{note ? "Only you see this note, until you share it." : "Even a few words help. Nothing is shared until you say so."}</p>
    {stage === "view" && (note ? <>
      <p className="mt-4 text-sm font-semibold">{toldText[note.toldBy]}</p><p className="mt-1 whitespace-pre-line">{note.body}</p>{facts(note)}
      <Button asChild variant="outline" className="mt-3 h-11 px-5"><Link href={`/stories/new?company=${encodeURIComponent(companyId)}&note=1`}>Share it with other students</Link></Button>
      <div className="mt-3 flex flex-wrap items-start gap-x-6"><button type="button" className="min-h-11 underline underline-offset-4" onClick={() => write(note.toldBy)}>Change my note</button>
        <details><summary className="min-h-11 cursor-pointer py-2.5 underline underline-offset-4">Delete</summary><button type="button" disabled={saving} className="min-h-11 text-destructive underline underline-offset-4" onClick={() => start(async () => setProblem(await deleteNoteAction(companyId)))}>Delete for good, you can&apos;t undo it</button></details></div>
    </> : <div className="mt-4"><AskCard question="Who is it about?" options={[{ id: "me", label: "Me", hint: "I worked or applied here" }, { id: "friend", label: "A friend", hint: "They told me themselves" }, { id: "heard", label: "I heard it", hint: "At an event, in a group, from someone" }]}
      onPick={(id) => id === "me" ? router.push(`/stories/new?company=${encodeURIComponent(companyId)}`) : write(id as Note["toldBy"])} /></div>)}
    {stage === "write" && <div className="mt-4 grid gap-3">
      <label htmlFor="note-body" className="font-medium">{toldBy === "friend" ? "What did your friend tell you?" : "What did you hear?"}</label>
      <textarea id="note-body" autoFocus rows={5} maxLength={storyLength} value={body} onChange={(e) => setBody(e.target.value)} aria-describedby="note-help" className="w-full rounded border border-input bg-background p-3"
        placeholder="For example: did an internship last year, two interviews, they asked a lot about SQL and his projects…" />
      <p id="note-help" className="text-sm text-muted-foreground">Any language, no names or contact details. We check what is missing and ask you.</p>
      <div className="flex flex-wrap gap-3"><Button type="button" className="h-11 px-5" onClick={check}>Continue</Button><Button type="button" variant="ghost" className="h-11 px-5" onClick={() => setStage("view")}>Cancel</Button></div>
    </div>}
    {stage === "check" && <div className="mt-4 grid gap-4">
      {question ? <AskCard key={question} {...cards[question]} focus picked={question === "skills" ? details.skills : undefined} onDone={question === "skills" ? () => setAt(at + 1) : undefined}
          onBack={() => { setProblem(null); if (at) setAt(at - 1); else setStage("write"); }} onSkip={() => { setProblem(null); setAt(at + 1); }} />
        : <><p className="whitespace-pre-line">{body}</p>{facts(details, true)}</>}
      <div className="flex flex-wrap items-center gap-3"><Button type="button" variant={question ? "outline" : "default"} className="h-11 px-5" disabled={saving} onClick={save}>{saving ? "Saving…" : question ? "Save it as it is" : "Save my note"}</Button>
        {!question && <Button type="button" variant="ghost" className="h-11 px-5" onClick={() => setStage("write")}>Back to the text</Button>}</div>
    </div>}
    {problem && <p role="alert" className="mt-3 text-destructive">{problem}</p>}
  </section>;
}
