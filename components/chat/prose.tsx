import Link from "next/link";

const bullet = /^\s*(?:[-*•]|(\d+)[.)])\s+/;

/** Bold and in-app role links only. Everything stays React text, never HTML (UX-38, UX-55). */
function inline(text: string) {
  return text.split(/(\*\*.+?\*\*|\(\/opportunities\/[\w%#.-]+\))/).map((piece, i) =>
    piece.startsWith("**") && piece.length > 4 ? <strong key={i}>{piece.slice(2, -2)}</strong>
      : piece.startsWith("(/opportunities/") ? <Link key={i} href={piece.slice(1, -1)} className="text-primary underline">Open</Link>
        : piece.replace(/`([^`]+)`/g, "$1"));
}

/** Paragraphs and simple lists from the answer's plain text. */
export function Prose({ text }: { text: string }) {
  const blocks: { list: "ul" | "ol" | null; start?: number; lines: string[] }[] = [];
  for (const raw of text.split("\n")) {
    if (!raw.trim()) { blocks.push({ list: null, lines: [] }); continue; }
    const mark = bullet.exec(raw);
    const list = !mark ? null : mark[1] ? "ol" as const : "ul" as const;
    const line = raw.replace(bullet, "").replace(/^#+\s+/, "");
    const last = blocks.at(-1);
    if (last && last.lines.length && last.list === list) last.lines.push(line);
    else blocks.push({ list, start: mark?.[1] ? Number(mark[1]) : undefined, lines: [line] });
  }
  return <>{blocks.filter((b) => b.lines.length).map((b, i) => b.list
    ? <b.list key={i} start={b.start} className={`grid gap-1.5 pl-5 ${b.list === "ol" ? "list-decimal" : "list-disc"}`}>{b.lines.map((line, j) => <li key={j}>{inline(line)}</li>)}</b.list>
    : <p key={i}>{b.lines.map((line, j) => <span key={j}>{j > 0 && <br />}{inline(line)}</span>)}</p>)}</>;
}
