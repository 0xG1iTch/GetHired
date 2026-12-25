"use client";
import { useState, useTransition } from "react";
import { Copy, Sparkles, Trash2 } from "lucide-react";
import { writeProjectAction } from "@/app/(app)/cv/project-action";
import { Button } from "@/components/ui/button";
import type { Cv } from "@/lib/cv";
import { projectInCv, putProject, type WrittenProject } from "@/lib/cv-project";

export type WriterProject = { id: string; name: string; skills: number; readable: boolean };
const blank = /\[[^\]]+\]/;

/** One project at a time: the AI reads its code and says it for a recruiter, the student corrects it, and it goes in the CV (UX-101). */
export function ProjectWriter({ projects, cv, body, target, asks, french, save, busy }: { projects: WriterProject[]; cv: Cv; body: string; target: string; asks: readonly string[]; french: boolean; save: (body: string) => void; busy: boolean }) {
  const [id, setId] = useState(projects[0]?.id ?? ""), [mine, setMine] = useState(""), [made, setMade] = useState<WrittenProject | null>(null), [lines, setLines] = useState<string[]>([]), [problem, setProblem] = useState(""), [copied, setCopied] = useState(false), [writing, start] = useTransition();
  const chosen = projects.find((one) => one.id === id);
  if (!chosen) return null;
  const now = made && projectInCv(cv, made.name), kept = lines.map((one) => one.trim()).filter(Boolean), open = kept.some((one) => blank.test(one)), done = !!now && now.lines.join("\n") === kept.join("\n");
  const write = () => start(async () => {
    setProblem(""); setCopied(false);
    const result = await writeProjectAction({ projectId: id, target, asks: [...asks], mine, french }).catch(() => ({ error: "That didn't work. Check your connection, then try again." }));
    if ("error" in result) setProblem(result.error); else { setMade(result); setLines(result.lines); }
  });
  const put = () => { const next = putProject(body, made!, kept); if (next) save(next); else setProblem("We can't place these lines safely in your CV. Copy them into your own file."); };
  return <section className="cv-card cv-writer" aria-labelledby="cv-writer"><h2 id="cv-writer"><Sparkles size={20} aria-hidden="true" />Say it so a recruiter understands</h2>
    <p>The AI reads one of your projects, finds what it is really about, and writes it for {target}.</p>
    <form onSubmit={(e) => { e.preventDefault(); write(); }}>
      <label>Project<select value={id} disabled={writing} onChange={(e) => { setId(e.target.value); setMade(null); setProblem(""); }}>{projects.map((one) => <option key={one.id} value={one.id}>{one.name}{one.readable ? "" : " (no code to read)"}</option>)}</select></label>
      <label>What did you build in it yourself?<textarea rows={2} maxLength={500} value={mine} disabled={writing} onChange={(e) => setMine(e.target.value)} placeholder="For example: the live chat and the sign-in. My teammate did the game." /></label>
      <Button type="submit" className="h-11 w-fit px-5" disabled={writing}><Sparkles size={17} aria-hidden="true" />{writing ? `Reading ${chosen.name}…` : made ? "Write it again" : `Write ${chosen.name}`}</Button>
      <small>Uses one of your AI questions for today. We send the project, your confirmed skills and your answer. Your CV is not sent.</small>
    </form>
    <div role="status">{problem && <p className="text-destructive">{problem}</p>}</div>
    {made && <div className="cv-written">
      {now && now.lines.length > 0 && !done && <div><h3>Your CV today</h3><ul className="cv-before">{now.lines.map((one, i) => <li key={i}>{one}</li>)}</ul></div>}
      <div><h3>{made.name}, for a recruiter</h3><small>{made.read ? "Written by AI after reading the code." : "Written by AI from your skills and your answer, without the code."} Keep only what is true.</small>
        <ul className="cv-after">{lines.map((one, i) => <li key={i}><textarea rows={3} aria-label={`Line ${i + 1}`} value={one} data-open={blank.test(one) || undefined} onChange={(e) => setLines(lines.with(i, e.target.value))} />
          <button type="button" aria-label={`Remove line ${i + 1}`} onClick={() => setLines(lines.toSpliced(i, 1))}><Trash2 size={17} aria-hidden="true" /></button></li>)}</ul></div>
      <div className="flex flex-wrap items-center gap-4"><Button type="button" className="h-11 px-5" disabled={busy || open || done || !kept.length} onClick={put}>{busy ? "Saving…" : done ? "It is in your CV" : now ? "Replace it in my CV" : "Add it to my CV"}</Button>
        {open && <p>Replace the [brackets] with what is true, or delete them.</p>}</div>
      {made.questions.length > 0 && <div><h3>Answer these to make it stronger</h3><ul className="cv-asks">{made.questions.map((one) => <li key={one}>{one}</li>)}</ul></div>}
      <div><h3>Say it in 15 seconds</h3><p className="cv-say">{made.pitch}</p><Button type="button" variant="outline" className="mt-3 h-11 px-5" onClick={() => navigator.clipboard.writeText(made.pitch).then(() => setCopied(true), () => setProblem("Your browser blocked the copy."))}><Copy size={16} aria-hidden="true" />{copied ? "Copied" : "Copy"}</Button></div>
      {made.plain.length > 0 && <details><summary>Words a recruiter may not know</summary><dl className="cv-plain">{made.plain.map((one) => <div key={one.term}><dt>{one.term}</dt><dd>{one.means}</dd></div>)}</dl></details>}
    </div>}
  </section>;
}
