import { store } from "../lib/store.svelte";
const mouse = matchMedia("(hover: hover) and (pointer: fine)");
/** The drawing of a button leans a few pixels towards the pointer. Only `[data-face]` moves; the place that can be pressed stays where it is. */
export function magnet(n: HTMLElement, by = 3) {
  const face = n.querySelector<HTMLElement>("[data-face]"); if (!face) return {}; face.style.transition = "translate .32s cubic-bezier(.22,.8,.26,1)";
  const move = (e: PointerEvent) => { if (e.pointerType !== "mouse" || !mouse.matches || store.level !== "full") return; const r = n.getBoundingClientRect(), k = (v: number) => Math.max(-1, Math.min(1, v)) * by; face.style.translate = `${k((e.clientX - r.left - r.width / 2) / (r.width / 2)).toFixed(2)}px ${k((e.clientY - r.top - r.height / 2) / (r.height / 2)).toFixed(2)}px`; }, leave = () => { face.style.translate = ""; };
  n.addEventListener("pointermove", move); n.addEventListener("pointerleave", leave); return { destroy() { n.removeEventListener("pointermove", move); n.removeEventListener("pointerleave", leave); } };
}
/** A very faint light on the panel under the pointer. One listener for the whole page, at most one update per frame, and only a ready picture moves: nothing is painted again. */
export function lantern() {
  let on: HTMLElement | null = null, lamp: HTMLElement | null = null, frame = 0, x = 0, y = 0, at: Element | null = null;
  const out0 = (l: HTMLElement) => { l.classList.remove("lit"); setTimeout(() => l.remove(), 520); };
  const put = () => {
    frame = 0; const p = store.level === "full" ? (at?.closest<HTMLElement>(".panel") ?? null) : null, r = p?.getBoundingClientRect();
    if (p !== on || (p && !lamp?.isConnected)) { if (lamp) out0(lamp); lamp = null; on = p; if (p) { lamp = document.createElement("span"); lamp.className = "lamp"; lamp.setAttribute("aria-hidden", "true"); lamp.append(document.createElement("i")); p.append(lamp); void lamp.offsetWidth; lamp.classList.add("lit"); } }
    if (r && lamp) (lamp.firstChild as HTMLElement).style.transform = `translate(${(x - r.left).toFixed(0)}px,${(y - r.top).toFixed(0)}px)`;
  };
  const move = (e: PointerEvent) => { if (e.pointerType !== "mouse" || !mouse.matches) return; x = e.clientX; y = e.clientY; at = e.target as Element; frame ||= requestAnimationFrame(put); }, out = () => { at = null; frame ||= requestAnimationFrame(put); };
  addEventListener("pointermove", move, { passive: true }); document.documentElement.addEventListener("pointerleave", out); return () => { removeEventListener("pointermove", move); document.documentElement.removeEventListener("pointerleave", out); cancelAnimationFrame(frame); };
}
