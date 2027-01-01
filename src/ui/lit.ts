/** Tells a panel where it stands in the shared field of light. Measured on layout changes only, never on scroll. */
const seen = new Set<HTMLElement>(), stood = new WeakMap<HTMLElement, string>(); let queued = 0;
function measure() {
  queued = 0; const places = [...seen].map((n) => { let x = 0, y = 0, e: HTMLElement | null = n; const fixed = n.dataset.fixed !== undefined; if (fixed) { const r = n.getBoundingClientRect(); return [n, r.left, r.top] as const; } while (e) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent as HTMLElement | null; } return [n, x, y] as const; });
  const h = `${Math.max(innerHeight, document.documentElement.scrollHeight)}px`;
  // Written only when something moved, and on the panels only: a new value on the root makes the browser look at every element again.
  for (const [n, x, y] of places) { const at = `${x} ${y} ${h}`; if (stood.get(n) === at) continue; stood.set(n, at); n.style.setProperty("--x", String(x)); n.style.setProperty("--y", String(y)); n.style.setProperty("--field-h", h); }
}
export const relight = () => { queued ||= requestAnimationFrame(measure); };
let watch: ResizeObserver | null = null;
export function lit(node: HTMLElement) {
  if (!watch) { watch = new ResizeObserver(relight); watch.observe(document.documentElement); addEventListener("resize", relight); }
  seen.add(node); watch.observe(node); relight(); return { destroy() { seen.delete(node); watch!.unobserve(node); } };
}
/** One small tile of noise. It keeps the wide, soft gradients free of visible steps. */
export function grain() {
  const c = document.createElement("canvas"), n = (c.width = c.height = 128), g = c.getContext("2d"); if (!g) return; const im = g.createImageData(n, n);
  for (let i = 0; i < im.data.length; i += 4) { const v = Math.random(); im.data[i] = im.data[i + 1] = im.data[i + 2] = v < 0.5 ? 0 : 255; im.data[i + 3] = Math.random() * 9; }
  g.putImageData(im, 0, 0); document.documentElement.style.setProperty("--grain", `url(${c.toDataURL()})`);
}
