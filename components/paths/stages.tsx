import Link from "next/link";
import { Check } from "lucide-react";
import type { Stage } from "@/lib/stages";

export function Stages({ stages }: { stages: Stage[] }) {
  const next = stages.findIndex((stage) => !stage.done);
  return <nav aria-label="Your steps"><ol className="stages">{stages.map((stage, i) => <li key={stage.title}>
    <Link href={stage.href} aria-current={i === next ? "step" : undefined}>
      <span className="stage-mark" data-done={stage.done || undefined}>{stage.done ? <Check size={15} aria-label="Done" /> : i + 1}</span>
      <strong>{stage.title}</strong><small>{stage.now}</small>
      {i === next && <em>Your next step</em>}
    </Link></li>)}</ol></nav>;
}
