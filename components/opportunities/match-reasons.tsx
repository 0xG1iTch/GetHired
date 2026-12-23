import type { Match } from "@/lib/contracts";
import { skillLabel } from "@/lib/skills";

/** Why a role sits where it does, in words. Never the raw fractions (ARCH-42). */
export function MatchReasons({ match }: { match: Match }) {
  const { path } = match.parts;
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
      {path !== null && (
        <>
          <dt className="text-muted-foreground">Path</dt>
          <dd>{path === 1 ? "Your chosen path" : path > 0 ? "Close to your path" : "Outside your path"}</dd>
        </>
      )}
      <dt className="text-muted-foreground">You can show</dt>
      <dd>{match.met.map((m) => skillLabel(m.skill)).join(", ") || "Nothing confirmed for this role yet"}</dd>
      <dt className="text-muted-foreground">Missing</dt>
      <dd>{match.missing.map(skillLabel).join(", ") || "No required skill"}</dd>
    </dl>
  );
}
