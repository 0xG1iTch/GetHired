"use client";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { previewStoryAction, submitStoryAction } from "@/app/(app)/experiences/story-actions";
import { forgetAnswers, keepAnswers, useKeptAnswers } from "@/components/keep-answers";
import { Button } from "@/components/ui/button";
import type { StoryContent } from "@/lib/contracts";
import { storyFormats, storyRoutes, storyStages } from "@/lib/story";
import { StoryText } from "./story-text";

const input = "mt-1 block w-full rounded-md border bg-background p-3";
// Outside the component, so React calls it when the preview opens and not on every render.
const focusOnce = (heading: HTMLElement | null) => heading?.focus();

export function StoryForm({ experienceId, draft, about }: { experienceId: string; draft: StoryContent | null; about: string }) {
  const [preview, showPreview, checking] = useActionState(previewStoryAction, null);
  const [sent, send, sending] = useActionState(submitStoryAction, null);
  const [editing, setEditing] = useState(true);
  const form = useRef<HTMLFormElement>(null), draftKey = `story-${experienceId}`;
  useKeptAnswers(form, draftKey);
  useEffect(() => { if (sent && form.current) keepAnswers(form.current, draftKey); }, [sent, draftKey]); // refused: keep them again
  const content = !editing && !checking ? preview?.content : undefined;

  return (
    <>
      {/* Hidden, not removed, during the preview: "Change it" must bring every answer back. */}
      <form
        ref={form}
        hidden={!!content}
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          setEditing(false);
          startTransition(() => showPreview(data));
        }}
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <input type="hidden" name="experienceId" value={experienceId} />
          <label>How did you apply?
            <select name="applicationRoute" defaultValue={draft?.applicationRoute ?? ""} className={input}>
              <option value="">I&apos;d rather not say</option>
              {storyRoutes.map((r) => <option key={r}>{r}</option>)}
            </select>
          </label>
          <label>What was the technical test?
            <select name="assessmentFormat" defaultValue={draft?.assessmentFormat ?? ""} className={input}>
              <option value="">I&apos;d rather not say</option>
              {storyFormats.map((f) => <option key={f}>{f}</option>)}
            </select>
          </label>
          <fieldset className="sm:col-span-2">
            <legend>Which steps did you go through?</legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {storyStages.map((s) => (
                <label key={s} className="flex min-h-11 items-center gap-3">
                  <input type="checkbox" name="stages" value={s} defaultChecked={draft?.stages.includes(s)} /> {s}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="sm:col-span-2">What topics came up? Up to 5, with commas between them
            <input name="themes" maxLength={320} defaultValue={draft?.themes.join(", ")} placeholder="SQL joins, Docker networks" className={input} />
          </label>
          <label className="sm:col-span-2">What would you tell a friend who applies there?
            <textarea name="advice" rows={4} maxLength={600} defaultValue={draft?.advice ?? ""} className={input} />
          </label>
          <p className="text-sm text-muted-foreground sm:col-span-2">
            Describe topics in your own words. Leave out names, links, and the exact questions or solutions.
          </p>
          <Button type="submit" size="lg" className="h-11 w-fit px-5" disabled={checking}>{checking ? "Preparing…" : "Preview"}</Button>
          {preview?.message && <p role="alert" className="sm:col-span-2">{preview.message}</p>}
        </div>
      </form>

      {content && (
        <section aria-labelledby="preview-title" className="grid gap-4">
          <h2 id="preview-title" tabIndex={-1} ref={focusOnce} className="text-2xl font-semibold outline-none">This is all readers will see</h2>
          <div className="rounded-lg border p-5">
            <p className="text-sm text-muted-foreground">{about}</p>
            <StoryText story={content} />
          </div>
          <form action={(data) => { forgetAnswers(draftKey); send(data); }} className="grid gap-4">
            <input type="hidden" name="experienceId" value={experienceId} />
            <input type="hidden" name="previewed" value={JSON.stringify(content)} />
            <label className="flex items-start gap-3 [&_input]:mt-1">
              <input type="checkbox" name="confirmed" required /> It names nobody, and has no confidential question or solution.
            </label>
            <p className="text-sm text-muted-foreground">A reviewer reads it first. Your name is never shown, but someone who knows you could still guess.</p>
            <div className="flex flex-wrap gap-3">
              <Button type="submit" size="lg" className="h-11 px-5" disabled={sending}>{sending ? "Sending…" : "Send for review"}</Button>
              <Button type="button" variant="outline" size="lg" className="h-11 px-5" disabled={sending} onClick={() => setEditing(true)}>Change it</Button>
            </div>
            {sent && <p role="alert">{sent.message}</p>}
          </form>
        </section>
      )}
    </>
  );
}
