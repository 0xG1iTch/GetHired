import type { LucideIcon } from "lucide-react";
import "./choice.css";

type Input = Pick<React.ComponentProps<"input">, "name" | "value" | "checked" | "defaultChecked" | "onChange" | "required" | "disabled">;
/** One tile: a radio by default, or a checkbox. */
export function Choice({ title, hint, icon: Icon, type = "radio", ...input }: Input & { title: string; hint?: string; icon?: LucideIcon; type?: "radio" | "checkbox" }) {
  return <label className="choice"><input type={type} {...input} />{Icon && <Icon size={20} aria-hidden="true" />}<span className="min-w-0"><b>{title}</b>{hint && <small>{hint}</small>}</span></label>;
}
export function Choices({ legend, hint, small, id, children }: { legend: React.ReactNode; hint?: string; small?: boolean; id?: string; children: React.ReactNode }) {
  return <fieldset id={id} tabIndex={id ? -1 : undefined} className="choices scroll-mt-5"><legend>{legend}</legend>{hint && <p>{hint}</p>}<div className="choice-grid" data-small={small || undefined}>{children}</div></fieldset>;
}
