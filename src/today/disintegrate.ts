/** A finished task falls into the dust of its own letters: the title and its box are drawn once, read back pixel by pixel, and every pixel drifts off.
    The canvas and the frame loop exist only while there is dust to show; several rows can share them. */
interface Dust { x: Float32Array; y: Float32Array; vx: Float32Array; vy: Float32Array; at: Float32Array; life: Float32Array; tone: Uint8Array; n: number; size: number; t0: number; end: number; tick: { x: number; y: number; s: number } | null; done: () => void; alive: boolean }
let canvas: HTMLCanvasElement | null = null, g: CanvasRenderingContext2D | null = null, frame = 0; const live = new Set<Dust>();
const COLORS = ["#fdfaf1", "#e4eee6", "#efe7da"];

function tickPath(c: CanvasRenderingContext2D, x: number, y: number, s: number) { c.beginPath(); c.moveTo(x + s * 0.29, y + s * 0.52); c.lineTo(x + s * 0.43, y + s * 0.66); c.lineTo(x + s * 0.71, y + s * 0.36); c.lineWidth = s * 0.085; c.lineCap = c.lineJoin = "round"; c.strokeStyle = "#1b211d"; c.stroke(); }
/** Lines of a wrapped title with the place of each one on the screen. */
function linesOf(el: HTMLElement) {
  const out: { text: string; x: number; y: number; w: number; h: number }[] = [], r = document.createRange(), w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode() as Text | null; n; n = w.nextNode() as Text | null) for (let i = 0; i < n.length; i++) { r.setStart(n, i); r.setEnd(n, i + 1); const b = r.getBoundingClientRect(); if (!b.width) continue; const last = out.at(-1); if (last && Math.abs(last.y - b.top) < 3) { last.text += n.data[i]; last.w = b.right - last.x; } else out.push({ text: n.data[i]!, x: b.left, y: b.top, w: b.width, h: b.height }); }
  return out;
}
function size() { if (!canvas || !g) return; const k = Math.min(2, devicePixelRatio || 1); canvas.width = innerWidth * k; canvas.height = innerHeight * k; g.setTransform(k, 0, 0, k, 0, 0); }
function stop() { cancelAnimationFrame(frame); frame = 0; canvas?.remove(); canvas = g = null; removeEventListener("resize", size); }
function draw(now: number) {
  if (!g) return; const c = g; c.clearRect(0, 0, innerWidth, innerHeight);
  for (const d of live) {
    const t = now - d.t0, dy = scrollStart(d); let last = -1;
    for (let i = 0; i < d.n; i++) {
      const p = t - d.at[i]!; if (p >= d.life[i]!) continue; let x = d.x[i]!, y = d.y[i]!, a = 1, s = d.size;
      if (p > 0) { const k = p / d.life[i]!, u = p / 1000; x += d.vx[i]! * u * (0.45 + 0.55 * k) + Math.sin(p / 130 + i) * 1.6 * k; y += d.vy[i]! * u * (0.6 + 0.4 * k); a = k < 0.35 ? 1 : 1 - (k - 0.35) / 0.65; s = d.size * (1 - 0.42 * k); }
      if (d.tone[i] !== last) c.fillStyle = COLORS[(last = d.tone[i]!)]!; c.globalAlpha = a; c.fillRect(x, y - dy, s, s);
    }
    if (d.tick) { const a = t < 480 ? 1 : 1 - (t - 480) / 130; if (a > 0) { c.globalAlpha = a; tickPath(c, d.tick.x, d.tick.y - dy, d.tick.s); } } c.globalAlpha = 1;
    if (t > d.end) { live.delete(d); d.done(); }
  }
  if (live.size) frame = requestAnimationFrame(draw); else stop();
}
/** The canvas is fixed to the window, so dust follows the page when it is scrolled. */
const from = new WeakMap<Dust, number>(), scrollStart = (d: Dust) => scrollY - from.get(d)!;

/** Starts the effect for a title and its checkbox. Resolves when the last grain is gone; `cancel` takes the dust away at once. */
export function disintegrate(title: HTMLElement, box: HTMLElement): { finished: Promise<void>; cancel: () => void } {
  const lines = linesOf(title), b = box.getBoundingClientRect(), css = getComputedStyle(title), pad = 4, x0 = Math.min(b.left, ...lines.map((l) => l.x)) - pad, y0 = Math.min(b.top, ...lines.map((l) => l.y)) - pad, x1 = Math.max(b.right, ...lines.map((l) => l.x + l.w)) + pad, y1 = Math.max(b.bottom, ...lines.map((l) => l.y + l.h)) + pad, w = Math.ceil(x1 - x0), h = Math.ceil(y1 - y0);
  const off = document.createElement("canvas"), k = 2; off.width = w * k; off.height = h * k; const o = off.getContext("2d", { willReadFrequently: true }); if (!o || !w || !h) return { finished: Promise.resolve(), cancel: () => {} };
  o.scale(k, k); o.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`; if ("letterSpacing" in o) o.letterSpacing = css.letterSpacing === "normal" ? "0px" : css.letterSpacing; o.textBaseline = "alphabetic"; o.fillStyle = "#f00";
  for (const l of lines) { const m = o.measureText("x"), base = l.y - y0 + (l.h + (m.fontBoundingBoxAscent ?? 14) - (m.fontBoundingBoxDescent ?? 4)) / 2; o.fillText(l.text, l.x - x0, base); o.fillRect(l.x - x0, base - parseFloat(css.fontSize) * 0.27, l.w, 1.4); }
  o.fillStyle = "#0f0"; o.beginPath(); o.roundRect(b.left - x0, b.top - y0, b.width, b.height, b.width * 0.32); o.fill();
  const px = o.getImageData(0, 0, off.width, off.height).data, area = w * h, step = area > 26_000 ? 2.5 : 1.7, max = 5200, X: number[] = [], Y: number[] = [], T: number[] = [];
  for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) { const i = ((Math.round(y * k) * off.width + Math.round(x * k)) | 0) * 4; if (px[i + 3]! > 90) { X.push(x0 + x); Y.push(y0 + y); T.push(px[i + 1]! > px[i]! ? 0 : Math.random() < 0.6 ? 0 : Math.random() < 0.5 ? 1 : 2); } }
  const skip = Math.max(1, Math.ceil(X.length / max)), n = Math.floor(X.length / skip), f = () => new Float32Array(n), d: Dust = { x: f(), y: f(), vx: f(), vy: f(), at: f(), life: f(), tone: new Uint8Array(n), n, size: step, t0: performance.now(), end: 0, tick: { x: b.left, y: b.top, s: b.width }, done: () => {}, alive: true };
  for (let i = 0; i < n; i++) { const j = i * skip, r = Math.random(), up = (Y[j]! - y0) / h; d.x[i] = X[j]!; d.y[i] = Y[j]!; d.tone[i] = T[j]!; d.vx[i] = 18 + r * 105; d.vy[i] = -(34 + Math.random() * 74); d.at[i] = 30 + ((X[j]! - x0) / Math.max(220, w)) * 150 + up * 90 + Math.random() * 90; d.life[i] = 300 + Math.random() * 430; d.end = Math.max(d.end, d.at[i]! + d.life[i]!); }
  from.set(d, scrollY); if (!canvas) { canvas = document.createElement("canvas"); canvas.setAttribute("aria-hidden", "true"); canvas.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:30"; document.body.append(canvas); g = canvas.getContext("2d"); size(); addEventListener("resize", size); }
  live.add(d); const finished = new Promise<void>((ok) => (d.done = ok)); if (!frame) frame = requestAnimationFrame(draw); return { finished, cancel: () => { if (live.delete(d)) d.done(); } };
}
/** For tests: nothing is left running. */
export const idle = () => !frame && !canvas;
