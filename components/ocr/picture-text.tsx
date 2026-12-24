"use client";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { ImageUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { pictureTypes } from "@/lib/picture-text";
import { CannotReadPicture, readPicture } from "./read-picture";

/** A second way to fill the text box inside it: choose a screenshot, or paste one in the box. Its text goes under what is already there. */
export function PictureText({ children, onText }: { children: ReactNode; onText: (text: string) => void }) {
  const [step, setStep] = useState(""), [busy, setBusy] = useState(false), [problem, setProblem] = useState(""), now = useRef<AbortController>(null);
  useEffect(() => () => now.current?.abort(), []);
  async function read(file: File) {
    now.current?.abort();
    const mine = now.current = new AbortController(), tell = (words: string) => { if (!mine.signal.aborted) setStep(words); };
    setProblem(""); setBusy(true); tell("Opening the picture…");
    try {
      const text = await readPicture(file, tell, mine.signal);
      if (!mine.signal.aborted) { onText(text); tell("Done. The text is in the box above. Check it before you continue."); }
    } catch (e) {
      if (mine.signal.aborted) return;
      setStep(""); setProblem(e instanceof CannotReadPicture ? e.message : "We couldn't read this picture. Try another one, or paste the text.");
    } finally { if (now.current === mine) setBusy(false); }
  }
  return <div className="grid gap-3" onPaste={(e) => {
    const file = [...e.clipboardData.files].find((one) => one.type.startsWith("image/"));
    if (!file || e.clipboardData.getData("text/plain")) return; // Word and Excel copy a picture of the text too: the real text wins
    e.preventDefault(); read(file);
  }}>
    {children}
    <div className="flex flex-wrap items-center gap-3">
      <Button asChild variant="outline" className="h-11 cursor-pointer px-5 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50"><label><ImageUp size={17} aria-hidden="true" />Or use a screenshot
        <input type="file" className="sr-only" accept={pictureTypes.join()} onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) read(file); }} /></label></Button>
      {busy && <Button type="button" variant="outline" className="h-11 px-5" onClick={() => { now.current?.abort(); setStep("Stopped."); }}>Cancel</Button>}
      <p role="status" className="min-w-0">{step}</p>
    </div>
    {problem && <p role="alert">{problem}</p>}
    <p className="text-sm text-muted-foreground">You can also paste a picture in the box. Read on your device, never uploaded. Check the text before you continue.</p>
  </div>;
}
