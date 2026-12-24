// Ready messages for one company, with or without an open offer. Every fact comes from the student's confirmed skills, their CV and the company's page. GetHired never sends them.
import type { Letter } from "./apply";
import { skillLabel } from "./skills";

export const situations = [
  { id: "open", label: "Ask for a place", hint: "No open offer needed", to: "company", offer: false },
  { id: "apply", label: "Apply to an offer", hint: "Email with your CV", to: "company", offer: true },
  { id: "school", label: "Ask how they got in", hint: "Someone from your school", to: "person", offer: false },
  { id: "refer", label: "Ask to be referred", hint: "Someone who works there", to: "person", offer: true },
  { id: "follow", label: "Follow up", hint: "No answer after a week", to: "company", offer: true },
  { id: "thanks", label: "Say thank you", hint: "After an interview", to: "company", offer: true },
  { id: "refused", label: "Stay in touch", hint: "After a refusal", to: "company", offer: true },
] as const;
export type Situation = (typeof situations)[number]["id"];
export type MessageFacts = { company: string; offer: string | null; internship: boolean; role: string | null; proof: { project: string; skills: string }[]; asks: string[]; name: string | null; phone: string | null; links: string[] };

export function message(id: Situation, f: MessageFacts, language: "fr" | "en", long: boolean): Letter {
  const fr = language === "fr", role = f.role?.replace(/^[A-Z](?=[a-z])/, (first) => first.toLowerCase()) ?? (fr ? "[poste visé]" : "[role you want]"), as = `as ${/^\[?[aeiou]/i.test(role) ? "an" : "a"} ${role}`, what = fr ? (f.internship ? "un stage" : "un poste") : (f.internship ? "an internship" : "a job");
  const offer = f.offer ? (fr ? `l'offre « ${f.offer} »` : `the "${f.offer}" offer`) : fr ? "[titre de l'offre]" : "[offer title]";
  const [best] = f.proof, asks = f.asks.slice(0, 3).join(", ");
  const proof = best ? fr ? `J'ai déjà utilisé ${best.skills} dans mon projet ${best.project}.` : `I have already used ${best.skills} in my project ${best.project}.` : fr ? "[Un projet que tu as fait, en une phrase]" : "[One project you built, in one sentence]";
  const more = long && f.proof.length > 1 ? [fr ? "Mes projets les plus proches de ce que vous cherchez :" : "My projects closest to what you look for:", ...f.proof.map((p) => `- ${p.project}${fr ? " :" : ":"} ${p.skills}`)] : [proof];
  const why = long && asks ? [fr ? `J'ai vu que vos offres récentes demandent souvent ${asks}. C'est ce que je veux approfondir.` : `I saw that your recent offers often ask for ${asks}. That is what I want to get better at.`] : [];
  const me = fr ? "J'étudie l'informatique à 1337 (réseau 42)" : "I study software engineering at 1337 (42 Network)", name = f.name ?? (fr ? "[Prénom Nom]" : "[First and last name]");
  const sign = [fr ? "Cordialement," : "Kind regards,", name, ...[f.phone, ...f.links.slice(0, 2)].filter((x): x is string => !!x)];
  const formal = (subject: string, ...parts: string[][]): Letter => ({ subject, body: [[fr ? "Bonjour," : "Hello,"], ...parts, sign].filter((part) => part.length).map((part) => part.join("\n")).join("\n\n") });
  const direct = (...parts: string[]): Letter => ({ subject: `${f.company}, 1337`, body: [fr ? "Bonjour [prénom]," : "Hi [first name],", ...parts.filter(Boolean), fr ? `Merci !\n${name}` : `Thank you!\n${name}`].join("\n\n") });
  switch (id) {
    case "open": return formal(fr ? `Candidature spontanée : ${role}` : `Looking for ${what}: ${role}`,
      [fr ? `${me} et je cherche ${what} comme ${role} chez ${f.company}.` : `${me} and I am looking for ${what} ${as} at ${f.company}.`], why, more,
      [fr ? "Prenez-vous des candidatures pour ce type de poste en ce moment ? Mon CV est en pièce jointe." : "Do you take applications for this kind of role at the moment? My CV is attached."]);
    case "apply": return formal(fr ? `Candidature : ${f.offer ?? "[titre de l'offre]"}` : `Application: ${f.offer ?? "[offer title]"}`,
      [fr ? `Je postule à ${offer} chez ${f.company}. ${me}.` : `I am applying for ${offer} at ${f.company}. ${me}.`], more,
      [fr ? "Mon CV est en pièce jointe. Quand pourrions-nous en parler ?" : "My CV is attached. When could we talk about it?"]);
    case "school": return direct(fr ? `J'étudie à 1337 et je vise ${what} comme ${role} chez ${f.company}.` : `I study at 1337 and I am aiming for ${what} ${as} at ${f.company}.`,
      long ? proof : "", fr ? "Comment es-tu entré(e), et qu'est-ce qu'on t'a demandé en entretien ?" : "How did you get in, and what did they ask you in the interview?");
    case "refer": return direct(fr ? `J'étudie à 1337 et je postule à ${offer} chez ${f.company}.` : `I study at 1337 and I am applying for ${offer} at ${f.company}.`, proof,
      long ? fr ? "Je t'envoie mon CV si tu veux le lire d'abord." : "I can send you my CV if you want to read it first." : "", fr ? "Est-ce que tu accepterais de me recommander ?" : "Would you be willing to refer me?");
    case "follow": return formal(fr ? `Suite à ma candidature : ${f.offer ?? "[titre de l'offre]"}` : `Following up: ${f.offer ?? "[offer title]"}`,
      [fr ? `Je vous ai écrit le [date] pour ${offer}. Ma candidature vous intéresse-t-elle toujours ?` : `I wrote to you on [date] about ${offer}. Is my application still being considered?`], long ? [proof] : []);
    case "thanks": return formal(fr ? "Merci pour notre échange" : "Thank you for your time",
      [fr ? `Merci pour l'entretien du [date] à propos de ${offer}. J'ai aimé parler de [un sujet de l'entretien].` : `Thank you for the interview on [date] about ${offer}. I enjoyed talking about [one topic from the interview].`], long ? [proof] : [],
      [fr ? "Quelle est la prochaine étape ?" : "What is the next step?"]);
    case "refused": return formal(fr ? "Merci pour votre réponse" : "Thank you for your answer",
      [fr ? `Merci de m'avoir répondu à propos de ${offer}. ${f.company} m'intéresse toujours.` : `Thank you for your answer about ${offer}. I am still interested in ${f.company}.`],
      [fr ? "Qu'est-ce que je devrais améliorer avant de postuler à nouveau ?" : "What should I improve before I apply again?"], long && asks ? [fr ? `Je continue à travailler sur ${asks}.` : `I keep working on ${asks}.`] : []);
  }
}
/** The two projects that show most of what this company asks for, in words. */
export function proofFor(proof: readonly { project: string; skills: readonly string[] }[], wanted: readonly string[]): MessageFacts["proof"] {
  return proof.map((one) => ({ ...one, hits: one.skills.filter((skill) => wanted.includes(skill)) })).filter((one) => one.skills.length).sort((a, b) => b.hits.length - a.hits.length || b.skills.length - a.skills.length)
    .slice(0, 2).map((one) => ({ project: one.project, skills: (one.hits.length ? one.hits : one.skills).slice(0, 3).map(skillLabel).join(", ") }));
}
/** The blanks only the student can fill. A message with one left is not ready. */
export const blanksIn = (text: string): string[] => [...new Set(text.match(/\[[^\]\n]{2,60}\]/g) ?? [])];
