"use client";
import { useEffect, type RefObject } from "react";

// A half-filled form stays in this browser tab until it is sent (UX-13, UX-E18). Signing out clears it: app/auth/sign-out.
// A confirmation is never restored: the student gives it again (UX-17).
const confirmations = new Set(["confirmedCompany", "startedWork"]);

export function keepAnswers(form: HTMLFormElement, key: string) {
  sessionStorage.setItem(key, new URLSearchParams([...new FormData(form)].map(([name, value]) => [name, String(value)])).toString());
}
export const forgetAnswers = (key: string) => sessionStorage.removeItem(key);

export function useKeptAnswers(form: RefObject<HTMLFormElement | null>, key: string) {
  useEffect(() => {
    const node = form.current;
    if (!node) return;
    let stopped = false;
    const keep = () => keepAnswers(node, key);
    const restore = async (kept: URLSearchParams) => {
      // One field at a time: answering one can make the next ones appear. Events tell React about each change.
      for (let i = 0; i < node.elements.length && !stopped; i++) {
        const field = node.elements[i];
        if (!(field instanceof HTMLInputElement || field instanceof HTMLSelectElement || field instanceof HTMLTextAreaElement)) continue;
        if (!field.name || field.type === "hidden" || confirmations.has(field.name)) continue;
        if (field.type === "radio" || field.type === "checkbox") {
          const wanted = kept.getAll(field.name).includes(field.value);
          if ((field as HTMLInputElement).checked === wanted || (field.type === "radio" && !wanted)) continue;
          field.click();
        } else {
          const value = kept.get(field.name);
          if (value === null || value === field.value) continue;
          Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), "value")?.set?.call(field, value);
          field.dispatchEvent(new Event(field instanceof HTMLSelectElement ? "change" : "input", { bubbles: true }));
        }
        await new Promise((done) => setTimeout(done));
      }
    };
    const kept = sessionStorage.getItem(key);
    void (kept ? restore(new URLSearchParams(kept)) : Promise.resolve()).then(() => { if (!stopped) node.addEventListener("input", keep); });
    return () => { stopped = true; node.removeEventListener("input", keep); };
  }, [form, key]);
}
