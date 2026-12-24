"use client";
import { useState } from "react";
import { MapBoard, places } from "./role-map";
import Link from "next/link";
import { z } from "zod";

const Roles = z.object({ roles: z.array(z.object({ id: z.string(), title: z.string(), score: z.number(), isTheirPath: z.boolean(),
  shown: z.array(z.object({ skill: z.string(), projects: z.array(z.string()) })), addNext: z.array(z.object({ skill: z.string(), scoreAfter: z.number(), secondProject: z.boolean() })) })) });
type Row = z.infer<typeof Roles>["roles"][number];

/** The career map inside the chat: every role with its score and why. */
export function RoleResult({ output }: { output: unknown }) {
  const roles = Roles.safeParse(output).data?.roles ?? [];
  const [selected, select] = useState<string>();
  const chosen = roles.find(role => role.isTheirPath)?.id ?? null;
  const active = roles.find(r => r.id === (selected ?? chosen)) ?? roles[0];
  const complete = Object.keys(places).every(id => roles.some(r => r.id === id)) && roles.length === Object.keys(places).length;
  const row = (role: Row) => <li key={role.id}><div className="min-w-0">
    <Link href={`/settings/career/${encodeURIComponent(role.id)}`}>{role.title}</Link>{role.isTheirPath && <p>Your path</p>}
    <p>{role.shown.length ? `You show ${role.shown.slice(0, 3).map((s) => s.skill).join(", ")}` : "Nothing confirmed for it yet"}</p>
    {role.addNext[0] && <p>Add {role.addNext[0].skill}{role.addNext[0].secondProject && " in a second project"} to reach {role.addNext[0].scoreAfter}</p>}
  </div><span className="chat-fit"><strong>{role.score}</strong>/100<span className="meter" aria-hidden="true"><span style={{ flexGrow: 1 }}><i style={{ width: `${role.score}%` }} /></span></span></span></li>;
  if (!roles.length) return null;
  return <>
    {complete && <details className="chat-map">
      <summary className="cursor-pointer py-3 font-medium underline underline-offset-4">Explore the interactive career map</summary>
      <div className="overflow-x-auto">
        <div className="min-w-[620px]"><MapBoard roles={roles} chosen={chosen} selected={active.id} select={select}/></div>
      </div>
      <ol aria-live="polite" className="chat-roles">{row(active)}</ol>
    </details>}
    <Link className="text-primary underline" href="/settings/career">Edit career preferences</Link>
    <ol className="chat-roles">{roles.slice(0, 5).map(row)}</ol>
    {roles.length > 5 && <details><summary className="cursor-pointer py-2 text-sm underline underline-offset-4">Show the other {roles.length - 5} roles</summary><ol className="chat-roles" start={6}>{roles.slice(5).map(row)}</ol></details>}</>;
}
