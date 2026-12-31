/** Moves a row with the finger: to the right to finish it, to the left to put it off. */
export function swipe(node: HTMLElement, opts: { right?: () => void; left?: () => void }) {
  let o = opts, x0 = 0, y0 = 0, d = 0, way: "" | "x" | "y" = ""; const inner = () => node.querySelector<HTMLElement>("[data-slide]") ?? node;
  const start = (e: TouchEvent) => { x0 = e.touches[0]!.clientX; y0 = e.touches[0]!.clientY; d = 0; way = ""; inner().style.transition = "none"; };
  const move = (e: TouchEvent) => { if (document.documentElement.classList.contains("dragging")) return; const dx = e.touches[0]!.clientX - x0, dy = e.touches[0]!.clientY - y0; if (!way) { if (Math.hypot(dx, dy) < 10) return; way = Math.abs(dx) > Math.abs(dy) * 1.4 ? "x" : "y"; } if (way !== "x" || (dx > 0 ? !o.right : !o.left)) return; if (e.cancelable) e.preventDefault(); d = dx; inner().style.transform = `translateX(${Math.sign(d) * Math.min(120, Math.abs(d) ** 0.94)}px)`; node.dataset.swipe = d > 0 ? "right" : "left"; node.toggleAttribute("data-far", Math.abs(d) > 78); };
  const end = () => { const n = inner(); n.style.transition = ""; n.style.transform = ""; delete node.dataset.swipe; node.removeAttribute("data-far"); if (d > 78) o.right?.(); else if (d < -78) o.left?.(); d = 0; };
  node.addEventListener("touchstart", start, { passive: true }); node.addEventListener("touchmove", move, { passive: false }); node.addEventListener("touchend", end); node.addEventListener("touchcancel", end);
  return { update(n: typeof opts) { o = n; }, destroy() { node.removeEventListener("touchstart", start); node.removeEventListener("touchmove", move); node.removeEventListener("touchend", end); node.removeEventListener("touchcancel", end); } };
}
