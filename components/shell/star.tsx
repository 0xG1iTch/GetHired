// The eight-point zellige star. Tiles of this size meet at their points when placed on a 100-unit grid.
export const starPoints = Array.from({ length: 16 }, (_, i) => {
  const radius = i % 2 ? 38.27 : 50;
  const angle = (i * Math.PI) / 8;
  return `${(50 + radius * Math.cos(angle)).toFixed(2)},${(50 + radius * Math.sin(angle)).toFixed(2)}`;
}).join(" ");

export function Star({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={className}>
      <polygon points={starPoints} fill="currentColor" />
    </svg>
  );
}
