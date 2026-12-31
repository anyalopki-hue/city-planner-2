import { buzz } from "./buzz";
import type { Item } from "./Pop.svelte";
type Items = (Item | null)[];
/** The list of actions of a row: the right button of the mouse, the menu key, or a finger that stays on it. */
export const context = $state<{ now: { items: Items; at: HTMLElement; place: string; focus: boolean; n: number } | null }>({ now: null });
let n = 0, last = 0;
function show(at: HTMLElement, items: Items, x: number, y: number, touch: boolean, focus = false) {
  /* A long press tells about itself twice on some phones. */ if (performance.now() - last < 350) return; if (touch) last = performance.now(); if (!items.length) return;
  const w = 250, h = Math.min(420, items.reduce((s, i) => s + (i ? (innerWidth > 760 ? 40 : 46) : 13), 12)), left = Math.max(10, Math.min(touch ? x - w / 2 : x + 2, innerWidth - w - 10)), under = y + h + (touch ? 26 : 10) < innerHeight;
  context.now = { items, at, focus, n: ++n, place: `left:${left}px;${under ? `top:${y + (touch ? 16 : 2)}px` : y > h + 20 ? `bottom:${innerHeight - y + (touch ? 16 : 2)}px` : `top:${Math.max(10, innerHeight - h - 10)}px`}` };
}
/** Swallows the click that follows a long press. */
export function eatClick() { const eat = (e: Event) => { e.preventDefault(); e.stopPropagation(); }, off = () => setTimeout(() => removeEventListener("click", eat, true), 80); addEventListener("click", eat, { capture: true, once: true }); addEventListener("pointerup", off, { once: true }); addEventListener("pointercancel", off, { once: true }); }
export function actions(node: HTMLElement, get: () => Items) {
  let items = get, timer = 0, x = 0, y = 0; const dragging = () => document.documentElement.classList.contains("dragging"), field = (e: Event) => !!(e.target as Element).closest?.("input, textarea, [contenteditable='true']");
  const menu = (e: MouseEvent) => { if (field(e)) return; e.preventDefault(); e.stopPropagation(); clearTimeout(timer); if (dragging()) return; const key = e.button !== 2 && !e.clientX && !e.clientY, r = node.getBoundingClientRect(); show(node, items(), key ? r.left + 40 : e.clientX, key ? r.top + r.height / 2 : e.clientY, (e as PointerEvent).pointerType === "touch", key || (e as PointerEvent).pointerType === ""); };
  const down = (e: PointerEvent) => { if (e.pointerType !== "touch" || !e.isPrimary || field(e) || node.closest("[data-sortable]")) return; x = e.clientX; y = e.clientY; clearTimeout(timer); timer = window.setTimeout(() => { eatClick(); buzz(12); show(node, items(), x, y, true); }, 460); };
  const move = (e: PointerEvent) => { if (Math.hypot(e.clientX - x, e.clientY - y) > 8) clearTimeout(timer); }, up = () => clearTimeout(timer);
  /** A row that was lifted for dragging and put down on the spot. */
  const held = (e: Event) => { e.stopPropagation(); const d = (e as CustomEvent<{ x: number; y: number }>).detail; show(node, items(), d.x, d.y, true); };
  node.setAttribute("data-ctx", ""); node.addEventListener("contextmenu", menu); node.addEventListener("pointerdown", down); node.addEventListener("pointermove", move); node.addEventListener("pointerup", up); node.addEventListener("pointercancel", up); node.addEventListener("held", held);
  return { update(g: typeof get) { items = g; }, destroy() { clearTimeout(timer); node.removeEventListener("contextmenu", menu); node.removeEventListener("pointerdown", down); node.removeEventListener("pointermove", move); node.removeEventListener("pointerup", up); node.removeEventListener("pointercancel", up); node.removeEventListener("held", held); if (context.now?.at === node) context.now = null; } };
}
