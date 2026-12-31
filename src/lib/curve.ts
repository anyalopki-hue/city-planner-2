/** A smooth line that never swings past its own points (monotone cubic, Fritsch–Carlson). */
export function curve(p: [number, number][]): string {
  const n = p.length; if (!n) return ""; if (n === 1) return `M${p[0]![0]} ${p[0]![1]}`; const h: number[] = [], m: number[] = [], s: number[] = [];
  for (let i = 0; i < n - 1; i++) { h[i] = p[i + 1]![0] - p[i]![0]; s[i] = (p[i + 1]![1] - p[i]![1]) / h[i]!; }
  m[0] = s[0]!; m[n - 1] = s[n - 2]!; for (let i = 1; i < n - 1; i++) m[i] = s[i - 1]! * s[i]! <= 0 ? 0 : (3 * (h[i - 1]! + h[i]!)) / ((2 * h[i]! + h[i - 1]!) / s[i - 1]! + (h[i]! + 2 * h[i - 1]!) / s[i]!);
  let d = `M${p[0]![0].toFixed(1)} ${p[0]![1].toFixed(1)}`; for (let i = 0; i < n - 1; i++) { const [x0, y0] = p[i]!, [x1, y1] = p[i + 1]!, k = h[i]! / 3; d += `C${(x0 + k).toFixed(1)} ${(y0 + m[i]! * k).toFixed(1)} ${(x1 - k).toFixed(1)} ${(y1 - m[i + 1]! * k).toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`; } return d;
}
/** A slice of a disc, from the centre to a radius; angles in degrees, clockwise from the top. */
export function slice(r: number, a: number, b: number): string { const p = (x: number) => [r * Math.sin((x * Math.PI) / 180), -r * Math.cos((x * Math.PI) / 180)].map((v) => v.toFixed(2)).join(" "); return b - a >= 359.99 ? `M0 ${-r}A${r} ${r} 0 1 1 -.01 ${-r}Z` : `M0 0L${p(a)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${p(b)}Z`; }
