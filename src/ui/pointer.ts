import { store } from "../lib/store.svelte";
const mouse = matchMedia("(hover: hover) and (pointer: fine)");
/** The drawing of a button leans a few pixels towards the pointer. Only `[data-face]` moves; the place that can be pressed stays where it is. */
export function magnet(n: HTMLElement, by = 3) {
  const face = n.querySelector<HTMLElement>("[data-face]"); if (!face) return {}; face.style.transition = "translate .32s cubic-bezier(.22,.8,.26,1)";
  const move = (e: PointerEvent) => { if (e.pointerType !== "mouse" || !mouse.matches || store.level !== "full") return; const r = n.getBoundingClientRect(), k = (v: number) => Math.max(-1, Math.min(1, v)) * by; face.style.translate = `${k((e.clientX - r.left - r.width / 2) / (r.width / 2)).toFixed(2)}px ${k((e.clientY - r.top - r.height / 2) / (r.height / 2)).toFixed(2)}px`; }, leave = () => { face.style.translate = ""; };
  n.addEventListener("pointermove", move); n.addEventListener("pointerleave", leave); return { destroy() { n.removeEventListener("pointermove", move); n.removeEventListener("pointerleave", leave); } };
}
/** A very faint light on the panel under the pointer. One listener for the whole page, at most one update per frame. */
export function lantern() {
  let on: HTMLElement | null = null, frame = 0, x = 0, y = 0, at: Element | null = null;
  const put = () => { frame = 0; const p = store.level === "full" ? (at?.closest<HTMLElement>(".panel") ?? null) : null; if (p !== on) { on?.classList.remove("near"); on = p; p?.classList.add("near"); } if (!p) return; const r = p.getBoundingClientRect(); p.style.setProperty("--lx", `${(x - r.left).toFixed(0)}px`); p.style.setProperty("--ly", `${(y - r.top).toFixed(0)}px`); };
  const move = (e: PointerEvent) => { if (e.pointerType !== "mouse" || !mouse.matches) return; x = e.clientX; y = e.clientY; at = e.target as Element; frame ||= requestAnimationFrame(put); }, out = () => { at = null; frame ||= requestAnimationFrame(put); };
  addEventListener("pointermove", move, { passive: true }); document.documentElement.addEventListener("pointerleave", out); return () => { removeEventListener("pointermove", move); document.documentElement.removeEventListener("pointerleave", out); cancelAnimationFrame(frame); };
}
