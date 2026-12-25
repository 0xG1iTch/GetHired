// UX-107: a first CV text for a student who has none, from confirmed facts only. It never says what the student did in a project: they write that next.
import type { Proof } from "./cv-tailor";
import { skillLabel } from "./skills";

const MOST = 4; // one page
export function starterCv({ name, links, proof, asks, has42 }: { name: string; links: readonly string[]; proof: readonly Proof[]; asks: readonly string[]; has42: boolean }): string {
  const fit = (skills: readonly string[]) => skills.filter((skill) => asks.includes(skill)).length;
  const asked = (skills: readonly string[]) => skills.toSorted((a, b) => Number(asks.includes(b)) - Number(asks.includes(a)));
  const best = proof.toSorted((a, b) => fit(b.skills) - fit(a.skills)).slice(0, MOST);
  return [name.trim(), ...links, ...(has42 ? ["EDUCATION", "1337, 42 Network"] : []),
    ...(best.length ? ["PROJECTS", ...best.flatMap((one) => [one.project, `- Skills shown: ${asked(one.skills).map(skillLabel).join(", ")}`])] : []),
    ...(proof.length ? ["SKILLS", asked([...new Set(proof.flatMap((one) => one.skills))]).map(skillLabel).join(", ")] : [])].join("\n");
}
