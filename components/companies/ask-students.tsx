import Link from "next/link";
import { withdrawQuestionAction } from "@/app/(app)/companies/question-actions";
import { RefreshOnReturn } from "@/components/shell/refresh-on-return";
import { Button } from "@/components/ui/button";
import { DemoMark } from "@/components/ui/marks";
import { fieldLabels } from "@/lib/experience";
import { type MyQuestion, questionLabel } from "@/lib/questions";
import type { Answer, CompanyPerson, Question } from "@/services/questions";
import { QuestionForm, Reportable } from "./question-forms";
import "./questions.css";

const Withdraw = ({ id, label }: { id: string; label: string }) => <form action={withdrawQuestionAction}><input type="hidden" name="id" value={id} />
  <Button type="submit" variant="outline" className="h-11 px-4" aria-label={`Withdraw: ${label.slice(0, 80)}`}>Withdraw</Button></form>;

/** Students who worked here and switched on "ask me". Their contact links stay on their own profile (UX-90). */
export const PeopleToAsk = ({ people, company }: { people: CompanyPerson[]; company: string }) => <ul className="ask-people">{people.map(({ login, work }) => <li key={login}>
  <div><b>{login}</b><span>{work.map((w) => `${fieldLabels[w.field]}, ${w.engagement}`).join("; ")}</span></div>
  <Link href={`/people/${encodeURIComponent(login)}`} aria-label={`Contact ${login} about ${company}`}>See how to contact them</Link></li>)}</ul>;

function One({ question, mine, sent, wasHere, demo, companyId, company }: { question: Question; demo: boolean; mine: Set<string>; sent?: MyQuestion; wasHere: boolean; companyId: string; company: string }) {
  const answer = (a: Answer) => <><p className="whitespace-pre-line">{a.body}</p>
    <p className="text-sm text-muted-foreground">{!a.login ? "A student who worked or applied here" : a.hasProfile ? <>By <Link href={`/people/${encodeURIComponent(a.login)}`}>{a.login}</Link>, who worked or applied here</> : `By ${a.login}, who worked or applied here`}</p></>;
  return <li>
    {demo || mine.has(question.id) ? <h4>{question.body}</h4> : <Reportable id={question.id} what="question"><h4>{question.body}</h4></Reportable>}
    {question.answers.length > 0 && <ul>{question.answers.map((a) => <li key={a.id}>{demo || mine.has(a.id) ? answer(a) : <Reportable id={a.id} what="answer">{answer(a)}</Reportable>}</li>)}</ul>}
    {sent ? sent.status !== "approved" && <p role="status" className="text-sm">Your answer: {questionLabel(sent)}</p> : wasHere ? <details className="report"><summary>Answer it</summary><QuestionForm companyId={companyId} company={company} questionId={question.id} /></details>
      : !question.answers.length && <p className="text-sm text-muted-foreground">No answer yet.</p>}
  </li>;
}

const FIRST = 4; // the rest is one tap away (UX-85)
/** People and questions, one part of the company page (UX-90, UX-91). `board` is null when it can't be loaded. */
export function AskStudents({ companyId, company, people, board, wasHere, demo = false }: { companyId: string; company: string; demo?: boolean; people: CompanyPerson[] | null; board: { questions: Question[]; mine: MyQuestion[] } | null; wasHere: boolean }) {
  const own = board?.mine ?? [], mine = new Set(own.map((m) => m.id));
  const list = (questions: Question[]) => <ul className="questions">{questions.map((q) => <One key={q.id} question={q} mine={mine} sent={own.find((m) => m.questionId === q.id && m.status !== "refused")} wasHere={wasHere} demo={demo} companyId={companyId} company={company} />)}</ul>;
  return <section id="questions" className="rounded-lg border p-5" aria-labelledby="questions-title"><RefreshOnReturn />
    <h2 id="questions-title" className="text-2xl font-semibold">People and questions {demo && <DemoMark />}</h2>
    <h3>Students you can ask</h3>
    {people?.length ? <PeopleToAsk people={people} company={company} /> : <p className="text-muted-foreground">{people ? <>Nobody is listed yet. Only students who worked here can choose it, in <Link href="/settings/experiences">My experiences</Link>.</> : "The list didn't load. Reload the page to try again."}</p>}
    <h3>Questions</h3>
    <p className="text-muted-foreground">{demo ? "An example. At a real company you can ask here, and students who worked or applied there answer." : "Students who worked or applied here can answer. A reviewer reads every text first."}</p>
    {!board ? <p className="mt-2">The questions didn&apos;t load. Reload the page to try again.</p> : <>
      {!demo && <details className="more"><summary>Ask a question</summary><QuestionForm companyId={companyId} company={company} /></details>}
      {board.questions.length > 0 && list(board.questions.slice(0, FIRST))}
      {board.questions.length > FIRST && <details className="more"><summary>Show {board.questions.length - FIRST} more</summary>{list(board.questions.slice(FIRST))}</details>}
      {own.length > 0 && <details className="more"><summary>What you sent ({own.length})</summary>
        <p className="text-sm text-muted-foreground">Withdrawing erases your text at once. A question takes its answers off the page too.</p>
        <ul className="own-questions">{own.map((m) => <li key={m.id}><div><p>{m.body}</p><small>{m.questionId ? "Your answer. " : "Your question. "}{questionLabel(m)}</small></div><Withdraw id={m.id} label={m.body} /></li>)}</ul></details>}
    </>}
  </section>;
}
