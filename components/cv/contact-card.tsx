"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { addContact, type ContactKind } from "@/lib/cv";

const boxes: Record<ContactKind, { label: string; example: string; read: (text: string) => string | null }> = {
  email: { label: "Email", example: "your.name@gmail.com", read: (text) => /^[\w.+-]+@[\w-]+\.[\w.-]*\w$/.test(text) ? text : null },
  phone: { label: "Phone", example: "+212 6 00 00 00 00", read: (text) => /^\+?[\d .()-]{9,20}$/.test(text) ? text : null },
  linkedin: { label: "LinkedIn", example: "linkedin.com/in/your-name", read: (text) => { const name = /^(?:(?:https?:\/\/)?(?:[a-z]{2,3}\.)?linkedin\.com\/in\/)?([\p{L}\d_%-]{3,100})\/?(?:\?.*)?$/iu.exec(text)?.[1]; return name ? `linkedin.com/in/${name}` : null; } },
  github: { label: "GitHub", example: "github.com/your-name", read: (text) => { const name = /^(?:(?:https?:\/\/)?(?:www\.)?github\.com\/)?([a-z\d-]{1,39})\/?$/i.exec(text)?.[1]; return name ? `github.com/${name}` : null; } },
};
/** One box for each contact detail the CV lacks. Empty ones are skipped, so an example never ends up in a CV (UX-70). */
export function ContactCard({ missing, body, save, busy }: { missing: ContactKind[]; body: string; save: (body: string) => void; busy: boolean }) {
  const [typed, setTyped] = useState<Partial<Record<ContactKind, string>>>({}), filled = missing.filter((kind) => typed[kind]?.trim()), wrong = filled.filter((kind) => !boxes[kind].read(typed[kind]!.trim()));
  if (!missing.length) return null;
  return <section className="cv-card" aria-labelledby="cv-contact"><h2 id="cv-contact">Your CV misses {missing.map((kind) => boxes[kind].label).join(", ").replace(/, ([^,]+)$/, " and $1")}</h2>
    <form className="cv-contact" onSubmit={(e) => { e.preventDefault(); if (filled.length && !wrong.length) save(addContact(body, filled.map((kind) => boxes[kind].read(typed[kind]!.trim())!))); }}>
      {missing.map((kind) => <label key={kind}>{boxes[kind].label}<input value={typed[kind] ?? ""} placeholder={boxes[kind].example} autoComplete={kind === "email" ? "email" : kind === "phone" ? "tel" : "off"} inputMode={kind === "phone" ? "tel" : undefined}
        aria-invalid={wrong.includes(kind) || undefined} onChange={(e) => setTyped({ ...typed, [kind]: e.target.value })} />{wrong.includes(kind) && <small>Write it like {boxes[kind].example}</small>}</label>)}
      <Button type="submit" className="h-11 w-fit px-5" disabled={busy || !filled.length || wrong.length > 0}>{busy ? "Saving…" : "Put it in my CV"}</Button></form>
  </section>;
}
