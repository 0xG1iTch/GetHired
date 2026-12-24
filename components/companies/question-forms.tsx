"use client";
import { startTransition, useActionState } from "react";
import { reportQuestionAction, sendQuestionAction } from "@/app/(app)/companies/question-actions";
import { Button } from "@/components/ui/button";
import { Choice } from "@/components/ui/choice";
import { questionLength } from "@/lib/questions";
import { reportReasons } from "@/lib/story";

/** One text box: a question, or an answer when `questionId` is set. */
export function QuestionForm({ companyId, company, questionId }: { companyId: string; company: string; questionId?: string }) {
  const [state, action, pending] = useActionState(sendQuestionAction, null), kind = questionId ? "answer" : "question", help = `help-${questionId ?? "new"}`;
  if (state?.sent) return <p role="status" className="py-2">{state.message}</p>;
  // onSubmit instead of action: React clears a form after its action, and a refused text must stay to be fixed.
  return <form data-use="question" className="grid gap-3 pb-3 pt-1" onSubmit={(e) => { e.preventDefault(); const data = new FormData(e.currentTarget); startTransition(() => action(data)); }}>
    <input type="hidden" name="companyId" value={companyId} />{questionId && <input type="hidden" name="questionId" value={questionId} />}
    <label>Your {kind}<textarea name="text" required minLength={10} maxLength={questionLength[kind]} rows={questionId ? 4 : 3} aria-describedby={help} placeholder={questionId ? undefined : "What does an intern do in the first month?"} className="mt-1 block w-full rounded-md border bg-background p-3 text-base" /></label>
    <p id={help} className="text-sm text-muted-foreground">Leave out names, phone numbers and emails, and never share the content of a confidential test. {questionId ? `It shows as "a student who worked or applied here", as long as ${company} stays in your experiences.` : "Readers never see who asked."}</p>
    {questionId && <Choice type="checkbox" name="showLogin" title="Show my 42 login" hint="Without it, your answer is anonymous" />}
    <div className="flex flex-wrap items-center gap-4"><Button type="submit" className="h-11 px-5" disabled={pending}>{pending ? "Sending…" : "Send to a reviewer"}</Button>
      {state && <p role="alert" className="text-destructive">{state.message}</p>}</div>
  </form>;
}

/** Any signed-in reader can report a text, and stops seeing it at once (UX-28). */
export function Reportable({ id, what, children }: { id: string; what: "question" | "answer"; children: React.ReactNode }) {
  const [state, action, pending] = useActionState(reportQuestionAction, null);
  if (state?.hidden) return <p role="status">{state.hidden}</p>;
  return <>{children}
    <details className="report"><summary>Report this {what}</summary>
      <form action={action} className="flex flex-wrap items-end gap-3 pb-2">
        <input type="hidden" name="id" value={id} />
        <label className="min-w-0 max-w-full">What is wrong?
          <select name="reason" required defaultValue="" className="mt-1 block"><option value="" disabled>Choose a reason</option>{reportReasons.map((r) => <option key={r}>{r}</option>)}</select></label>
        <Button type="submit" variant="outline" className="h-11 px-4" disabled={pending}>{pending ? "Sending…" : "Report and hide"}</Button>
        {state?.message && <p role="alert" className="w-full">{state.message}</p>}
      </form></details></>;
}
