"use client";

import { useActionState, useState, useTransition } from "react";
import { CheckIcon, PlusIcon, SparklesIcon, XIcon } from "lucide-react";
import type { Evidence, Project } from "@/lib/contracts";
import { Button } from "@/components/ui/button";
import {
  addManualEvidenceAction,
  proposeEvidenceAction,
  setEvidenceStatusAction,
  type ActionState,
} from "@/app/(app)/profile/actions";

type Props = {
  projects: Project[];
  evidence: Evidence[];
  skills: string[];
};

const GROUPS: { status: Evidence["status"]; title: string; hint: string }[] = [
  { status: "proposed", title: "To review", hint: "Not used in matching until you confirm." },
  { status: "confirmed", title: "Confirmed", hint: "Used for your career paths and job ranking." },
  { status: "rejected", title: "Rejected", hint: "Ignored everywhere." },
];

export function EvidenceManager({ projects, evidence, skills }: Props) {
  const [feedback, setFeedback] = useState<ActionState>(null);
  const [isPending, startTransition] = useTransition();
  const [manualState, manualAction, manualPending] = useActionState(addManualEvidenceAction, null);

  const projectNames = new Map(projects.map((p) => [p.id, p.name]));

  function handleStatus(id: string, status: "confirmed" | "rejected") {
    startTransition(async () => {
      const result = await setEvidenceStatusAction(id, status);
      setFeedback(result);
    });
  }

  function handleSuggest(projectId: string) {
    startTransition(async () => {
      const result = await proposeEvidenceAction(projectId);
      setFeedback(result);
    });
  }

  return (
    <div className="flex flex-col gap-10">
      <section aria-labelledby="projects-heading" className="flex flex-col gap-3">
        <h2 id="projects-heading" className="text-xl font-semibold">
          Projects
        </h2>
        <ul className="divide-y rounded-md border bg-card">
          {projects.map((project) => (
            <li key={project.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div>
                <p className="font-medium">{project.name}</p>
                <p className="text-xs text-muted-foreground">Source: {project.source}</p>
              </div>
              {/* Only GitHub projects have source files the AI can read. */}
              {project.source === "github" ? <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isPending}
                onClick={() => handleSuggest(project.id)}
              >
                <SparklesIcon data-icon="inline-start" />
                Suggest skills (AI)
              </Button> : <a href="#manual-heading" className="text-sm text-primary underline">Add a skill by hand</a>}
            </li>
          ))}
        </ul>
        {feedback ? (
          <p
            role="status"
            className={feedback.ok ? "text-sm text-primary" : "text-sm text-destructive"}
          >
            {feedback.message}
          </p>
        ) : null}
      </section>

      {GROUPS.map((group) => {
        const items = evidence.filter((row) => row.status === group.status);
        return (
          <section key={group.status} aria-labelledby={`group-${group.status}`} className="flex flex-col gap-3">
            <div>
              <h2 id={`group-${group.status}`} className="text-xl font-semibold">
                {group.title} ({items.length})
              </h2>
              <p className="text-sm text-muted-foreground">{group.hint}</p>
            </div>
            {items.length === 0 ? (
              <p className="rounded-md border border-dashed px-4 py-4 text-sm text-muted-foreground">
                Nothing here yet.
              </p>
            ) : (
              <ul className="divide-y rounded-md border bg-card">
                {items.map((item) => (
                  <li key={item.id} className="flex flex-wrap items-start justify-between gap-3 px-4 py-4">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">
                        {item.skill}{" "}
                        <span className="text-xs font-normal text-muted-foreground">
                          · {projectNames.get(item.projectId) ?? item.projectId}
                        </span>
                      </p>
                      <p className="mt-1 text-sm">{item.claim}</p>
                      <p className="mt-1 text-xs text-muted-foreground">Source: {item.sourceRef}</p>
                    </div>
                    <div className="flex gap-2">
                      {item.status !== "confirmed" ? (
                        <Button
                          type="button"
                          size="sm"
                          disabled={isPending}
                          onClick={() => handleStatus(item.id, "confirmed")}
                        >
                          <CheckIcon data-icon="inline-start" />
                          Confirm
                        </Button>
                      ) : null}
                      {item.status !== "rejected" ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isPending}
                          onClick={() => handleStatus(item.id, "rejected")}
                        >
                          <XIcon data-icon="inline-start" />
                          Reject
                        </Button>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}

      <section aria-labelledby="manual-heading" className="flex flex-col gap-3">
        <div>
          <h2 id="manual-heading" className="text-xl font-semibold">
            Add a skill by hand
          </h2>
          <p className="text-sm text-muted-foreground">
            Works even when the AI model is unavailable.
          </p>
        </div>
        <form action={manualAction} className="grid gap-4 rounded-md border bg-card p-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm">
            Project
            <select
              name="projectId"
              required
              defaultValue={projects[0]?.id}
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
            >
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Skill
            <select
              name="skill"
              required
              defaultValue={skills[0]}
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
            >
              {skills.map((skill) => (
                <option key={skill} value={skill}>
                  {skill}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm sm:col-span-2">
            What you personally built
            <input
              name="claim"
              required
              minLength={3}
              maxLength={300}
              placeholder="e.g. Wrote the SQL schema and migrations for the API"
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm sm:col-span-2">
            Source file or note (optional)
            <input
              name="sourceRef"
              maxLength={200}
              placeholder="e.g. db/schema.sql or leave blank for student-reported"
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
            />
          </label>
          <div className="flex items-center gap-3 sm:col-span-2">
            <Button type="submit" disabled={manualPending}>
              <PlusIcon data-icon="inline-start" />
              Add &amp; confirm
            </Button>
            {manualState ? (
              <p
                role="status"
                className={manualState.ok ? "text-sm text-primary" : "text-sm text-destructive"}
              >
                {manualState.message}
              </p>
            ) : null}
          </div>
        </form>
      </section>
    </div>
  );
}
