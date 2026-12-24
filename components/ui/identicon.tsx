// A small pattern made from a name, like the default pictures on GitHub. The same name always gives the same one, so nothing is stored.
const colours = ["#b8431f", "#0f766e", "#1d4ed8", "#7e22ce", "#92610a", "#be185d", "#15803d", "#334155"];
function hash(text: string): number {
  let h = 2166136261;
  for (const char of text) h = Math.imul(h ^ char.codePointAt(0)!, 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507); // similar names must not give similar patterns
  return (h ^ (h >>> 13)) >>> 0;
}
export function Identicon({ name, className = "size-10" }: { name: string; className?: string }) {
  const h = hash(name.trim().toLowerCase()), colour = colours[h % colours.length], bits = h >>> 8;
  const on = (column: number, row: number) => (bits >> (row * 3 + column)) & 1;
  const cells = [0, 1, 2, 3, 4].flatMap((row) => [0, 1, 2].filter((column) => on(column, row) || (row === 2 && column === 2)).flatMap((column) => column === 2 ? [[2, row]] : [[column, row], [4 - column, row]]));
  return <svg viewBox="-.5 -.5 6 6" aria-hidden="true" className={className} shapeRendering="crispEdges">
    <rect x="-.5" y="-.5" width="6" height="6" fill={colour} opacity=".13" />{cells.map(([x, y]) => <rect key={`${x}${y}`} x={x} y={y} width="1" height="1" fill={colour} />)}
  </svg>;
}
