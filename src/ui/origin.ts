/** Remembers which element the person used last, so that what opens can grow out of it and go back into it. */
export interface Source { el: Element | null; /** Where it stood at that moment. */ box: DOMRect }
let last: { el: Element; box: DOMRect; at: number } | null = null;
const note = (e: Event) => {
  if (e instanceof KeyboardEvent && e.key !== "Enter" && e.key !== " ") return; const n = e.target instanceof Element ? e.target : null; if (!n) return;
  // A line of a menu disappears with the menu; what it opens belongs to the button of the menu, which is remembered already.
  if (n.closest("[role=menu]")) { if (last) last.at = performance.now(); return; }
  const el = n.closest("[data-origin]") ?? n.closest("button, a, [role=button], [role=slider]"); if (el) last = { el, box: (el.querySelector("[data-face]") ?? el).getBoundingClientRect(), at: performance.now() };
};
addEventListener("click", note, true); addEventListener("keydown", note, true);
/** The element behind the action that is happening right now; none for a shortcut or for something that opens by itself. */
export const source = (): Source | null => (last && performance.now() - last.at < 600 ? { el: last.el, box: last.box } : null);
/** Where the element stands now, or null when it is gone, hidden or outside the window. */
export function placeOf(el: Element | null): DOMRect | null {
  if (!el?.isConnected) return null; const b = (el.querySelector("[data-face]") ?? el).getBoundingClientRect(); if (b.width < 2 || b.height < 2 || b.bottom < 4 || b.right < 4 || b.top > innerHeight - 4 || b.left > innerWidth - 4) return null; return b;
}
