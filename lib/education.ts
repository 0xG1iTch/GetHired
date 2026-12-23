import type { Qualification } from "./mission";

// PROD-14. Only recognize reviewed, unambiguous phrases. No inference from school or history.
export function education(text: string | null, degree: Qualification = "unknown") {
  const wording = text?.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[’']/g,"").replace(/\s+/g," ").trim().replace(/[.!]$/, "");
  if (!wording) return { result: "eligible", reason: "No degree stated" } as const;
  if (/^(no degree required|degree not required|self-taught candidates welcome|aucun diplome (requis|exige)|sans diplome accepte)$/.test(wording))
    return { result: "eligible", reason: "Degree optional" } as const;
  const unclear = { result: "needs-confirmation", reason: "Check the education requirement" } as const;
  const match = /^(bac\s*\+\s*[35]|bachelors?( degree)?|masters?( degree)?|licence|master) (.+)$/.exec(wording);
  if (!match) return unclear;
  const condition = match[4];
  if (/^(preferred|a plus|souhaite[e]?|de preference|optional)$/.test(condition))
    return { result: "eligible", reason: "Degree preferred, optional" } as const;
  const equivalent = /^(or equivalent( (work |practical )?experience)?|ou (experience )?equivalent[e]?)$/.test(condition);
  if (!equivalent && !/^(required|mandatory|obligatoire|requis[e]?|exige[e]?|minimum)$/.test(condition)) return unclear;
  const master = /master|5/.test(match[1]);
  if (degree === "master" || (!master && degree === "bachelor"))
    return { result: "eligible", reason: "Your reported degree meets the stated level" } as const;
  if (equivalent) return { result: "needs-confirmation", reason: "Ask what counts as equivalent experience" } as const;
  if (degree === "unknown") return unclear;
  return { result: "excluded", reason: "Required degree exceeds your reported level" } as const;
}
