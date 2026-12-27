/** Pixels do Cris (x, y, largura, altura, cor), numa grade de 12 × 14. */
export const PIXELS: [number, number, number, number, string][] = [
  [5, 0, 2, 1, "#3a1d0a"],
  [4, 1, 1, 1, "#3a1d0a"],
  [5, 1, 2, 1, "#ffe3b0"],
  [7, 1, 1, 1, "#3a1d0a"],
  [3, 2, 1, 1, "#3a1d0a"],
  [4, 2, 2, 1, "#ffe3b0"],
  [6, 2, 2, 1, "#ffb347"],
  [8, 2, 1, 1, "#3a1d0a"],
  [2, 3, 1, 1, "#3a1d0a"],
  [3, 3, 2, 1, "#ffe3b0"],
  [5, 3, 4, 1, "#ffb347"],
  [9, 3, 1, 1, "#3a1d0a"],
  [1, 4, 1, 1, "#3a1d0a"],
  [2, 4, 2, 1, "#ffe3b0"],
  [4, 4, 6, 1, "#ffb347"],
  [10, 4, 1, 1, "#3a1d0a"],
  [0, 5, 1, 1, "#3a1d0a"],
  [1, 5, 2, 1, "#ffe3b0"],
  [3, 5, 8, 1, "#ffb347"],
  [11, 5, 1, 1, "#3a1d0a"],
  [0, 6, 1, 1, "#3a1d0a"],
  [1, 6, 1, 1, "#ffe3b0"],
  [2, 6, 1, 1, "#ffb347"],
  [3, 6, 1, 1, "#1a1230"],
  [4, 6, 4, 1, "#ffb347"],
  [8, 6, 1, 1, "#1a1230"],
  [9, 6, 2, 1, "#ffb347"],
  [11, 6, 1, 1, "#3a1d0a"],
  [0, 7, 1, 1, "#3a1d0a"],
  [1, 7, 2, 1, "#ffb347"],
  [3, 7, 1, 1, "#1a1230"],
  [4, 7, 4, 1, "#ffb347"],
  [8, 7, 1, 1, "#1a1230"],
  [9, 7, 2, 1, "#ffb347"],
  [11, 7, 1, 1, "#3a1d0a"],
  [1, 8, 1, 1, "#3a1d0a"],
  [2, 8, 3, 1, "#ffb347"],
  [5, 8, 2, 1, "#3a1d0a"],
  [7, 8, 3, 1, "#ffb347"],
  [10, 8, 1, 1, "#3a1d0a"],
  [2, 9, 1, 1, "#3a1d0a"],
  [3, 9, 6, 1, "#ffb347"],
  [9, 9, 1, 1, "#3a1d0a"],
  [3, 10, 1, 1, "#3a1d0a"],
  [4, 10, 4, 1, "#e8862b"],
  [8, 10, 1, 1, "#3a1d0a"],
  [4, 11, 1, 1, "#3a1d0a"],
  [5, 11, 2, 1, "#e8862b"],
  [7, 11, 1, 1, "#3a1d0a"],
  [5, 12, 2, 1, "#3a1d0a"],
  [3, 13, 2, 1, "#3a1d0a"],
  [7, 13, 2, 1, "#3a1d0a"],
];

/** O Cris, o cristal de save em pixel art: o mascote do site. Decorativo. */
export function Cris({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 12 14" shapeRendering="crispEdges" aria-hidden="true" className={className}>
      {PIXELS.map(([x, y, w, h, fill]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={w} height={h} fill={fill} />
      ))}
    </svg>
  );
}

