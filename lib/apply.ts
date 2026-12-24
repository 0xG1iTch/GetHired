// Two ways to apply: on a web page, or by email when the employer asks for it. An email route is stored as a mailto: link.
export type EmailRoute = { address: string; subject: string };
const address = /^[a-z0-9._%+-]{1,64}@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i;
export const isEmail = (text: string) => text.length <= 120 && address.test(text);
export const emailLink = (to: string, subject: string) => `mailto:${to.trim().toLowerCase()}?subject=${encodeURIComponent(subject)}`;
export function emailRoute(applyUrl: string): EmailRoute | null {
  if (!applyUrl.startsWith("mailto:")) return null;
  const url = new URL(applyUrl), to = decodeURIComponent(url.pathname);
  return isEmail(to) ? { address: to, subject: url.searchParams.get("subject") ?? "" } : null;
}
// One person's address is personal data. We publish only mailboxes a team shares, like careers@ or recrutement@.
const shared = /^(recrut|recruit|career|carriere|job|emploi|stage|stagiaire|interns?(hips?)?$|talent|candidature|cv|rh|hr|drh|hiring|join|pfe|contact|info|hello|apply|people)/i;
export const isSharedMailbox = (to: string) => isEmail(to) && shared.test(to);
/** The first address in a pasted offer, shared mailboxes first. */
export function emailIn(text: string): string | null {
  const all = (text.match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi) ?? []).map((found) => found.replace(/^[.\-]+|[.\-]+$/g, "").toLowerCase()).filter(isEmail);
  return all.find(isSharedMailbox) ?? all[0] ?? null;
}
export type Letter = { subject: string; body: string };
/** `title` is null when the company has no open role and takes applications at any time. */
type About = { title: string | null; company: string | null; internship: boolean; proof: readonly { skills: string; projects: string }[] };
/** A first draft from confirmed skills only. The brackets are what only the student knows. */
export function letter({ title, company, internship, proof }: About, language: "fr" | "en"): Letter {
  const fr = language === "fr", lines = proof.map((p) => `- ${p.skills}${p.projects ? ` : ${p.projects}` : ""}`);
  return fr ? { subject: title ? `Candidature : ${title}` : "Candidature spontanée", body: ["Bonjour,", "", `${title ? `Je postule à votre offre « ${title} »${company ? ` chez ${company}` : ""}` : `Je souhaite rejoindre ${company ?? "votre équipe"} comme [rôle visé]`}. J'étudie l'informatique à 1337 (réseau 42)${internship ? " et je cherche un stage" : ""}.`,
    ...(lines.length ? ["", title ? "Ce que j'ai déjà réalisé, avec ce que vous demandez :" : "Ce que j'ai déjà réalisé :", ...lines] : []), "", "Mon CV est en pièce jointe. Je peux commencer le [date].", "", "Cordialement,", "[Prénom Nom]", "[Téléphone]", "[Lien GitHub]"].join("\n") }
    : { subject: title ? `Application: ${title}` : "Application for a future opening", body: ["Hello,", "", `${title ? `I am applying for your offer "${title}"${company ? ` at ${company}` : ""}` : `I would like to join ${company ?? "your team"} as [role you want]`}. I study software engineering at 1337 (42 Network)${internship ? " and I am looking for an internship" : ""}.`,
      ...(lines.length ? ["", title ? "What I have already built with what you ask for:" : "What I have already built:", ...lines.map((l) => l.replace(" : ", ": "))] : []), "", "My CV is attached. I can start on [date].", "", "Kind regards,", "[First and last name]", "[Phone]", "[GitHub link]"].join("\n") };
}
const query = (values: Record<string, string>) => Object.entries(values).map(([key, value]) => `${key}=${encodeURIComponent(value)}`).join("&");
/** Opens a ready message in the student's own mailbox. Nothing is sent from GetHired. */
export const mailApps = (to: string, { subject, body }: Letter) => ({
  gmail: `https://mail.google.com/mail/?${query({ view: "cm", fs: "1", to, su: subject, body })}`,
  outlook: `https://outlook.office.com/mail/deeplink/compose?${query({ to, subject, body })}`,
  other: `mailto:${to}?${query({ subject, body: body.replaceAll("\n", "\r\n") })}`,
});
