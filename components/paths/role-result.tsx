import Link from "next/link";
import { z } from "zod";

const Roles = z.object({ roles: z.array(z.object({ id: z.string(), title: z.string(), score: z.number(), isTheirPath: z.boolean(),
  shown: z.array(z.object({ skill: z.string(), projects: z.array(z.string()) })), addNext: z.array(z.object({ skill: z.string(), scoreAfter: z.number(), secondProject: z.boolean() })) })) });
type Row = z.infer<typeof Roles>["roles"][number];

/** The career map inside the chat: every role with its score and why. */
export function RoleResult({ output }: { output: unknown }) {
  const roles = Roles.safeParse(output).data?.roles ?? [];
  const row = (role: Row) => <li key={role.id}><div className="min-w-0">
    <Link href={`/paths/${encodeURIComponent(role.id)}`}>{role.title}</Link>{role.isTheirPath && <p>Your path</p>}
    <p>{role.shown.length ? `You show ${role.shown.slice(0, 3).map((s) => s.skill).join(", ")}` : "Nothing confirmed for it yet"}</p>
    {role.addNext[0] && <p>Add {role.addNext[0].skill}{role.addNext[0].secondProject && " in a second project"} to reach {role.addNext[0].scoreAfter}</p>}
  </div><span className="chat-fit"><strong>{role.score}</strong>/100<span className="meter" aria-hidden="true"><span style={{ flexGrow: 1 }}><i style={{ width: `${role.score}%` }} /></span></span></span></li>;
  if (!roles.length) return null;
  return <><ol className="chat-roles">{roles.slice(0, 5).map(row)}</ol>
    {roles.length > 5 && <details><summary className="cursor-pointer py-2 text-sm underline underline-offset-4">Show the other {roles.length - 5} roles</summary><ol className="chat-roles" start={6}>{roles.slice(5).map(row)}</ol></details>}</>;
}
