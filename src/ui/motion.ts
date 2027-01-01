import { cubicOut } from "svelte/easing";
import { store } from "../lib/store.svelte";
import { placeOf, source, type Source } from "./origin";
import type { TransitionConfig } from "svelte/transition";
/** One place for how long things take. Full moves; Reduced only fades, and briefly; Off changes at once. */
const ms = (n: number) => (store.level === "full" ? n : store.level === "calm" ? Math.min(n, 120) : 1);
const moves = () => store.level === "full";
export const TIME = { view: 260, panelIn: 360, panelOut: 260, fold: 240, flip: 280 };
/** Quick at once, long and soft at the end. */
const settle = (t: number) => 1 - (1 - t) ** 4;
export const phone = () => matchMedia("(max-width: 760px)").matches;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** How a panel comes and goes: out of the element that opened it, and back into it. */
export interface Way { center?: boolean; side?: "left" | "right"; from?: Source | null; /** "down": pushed away with a finger, "swap": another step takes its place. */ how?: () => "" | "down" | "swap" }
export function drawer(n: HTMLElement, o: Way = {}) {
  // Asked again at each start, because the place to return to may have moved meanwhile.
  return ({ direction = "in" }: { direction?: "in" | "out" | "both" } = {}): TransitionConfig => {
    const leaving = direction === "out", how = o.how?.() ?? "", duration = ms(leaving ? (how === "swap" ? 140 : TIME.panelOut) : TIME.panelIn), easing = leaving ? cubicOut : settle;
    if (!moves()) return { duration, css: (t) => `opacity:${t}` };
    if (how === "swap" && leaving) return { duration, easing, css: (t) => `opacity:${t}` };
    // The resting place comes from the layout, so a panel that is still moving is measured correctly.
    const w = n.offsetWidth, h = n.offsetHeight, x = n.offsetLeft, y = n.offsetTop, s = how === "down" ? null : leaving ? placeOf(o.from?.el ?? null) : (o.from?.box ?? null);
    if (s && s.width > 2) {
      const top = Math.max(-20, Math.min(innerHeight - 20, s.top)), high = Math.min(s.height, h, innerHeight), r0 = Math.min(28, high / 2, s.width / 2), r1 = 26, low = phone() ? 0 : r1;
      return { duration, easing, css: (t) => {
        const cw = lerp(s.width, w, t), ch = lerp(high, h, t), out = t > 0.7 ? ((t - 0.7) / 0.3) * -70 : 0;
        return `transform:translate(${lerp(s.left - x, 0, t)}px,${lerp(top - y, 0, t)}px);clip-path:inset(${out}px ${w - cw + out}px ${h - ch + out}px ${out}px round ${out ? r1 - out : lerp(r0, r1, t)}px ${out ? r1 - out : lerp(r0, r1, t)}px ${out ? low - out : lerp(r0, r1, t)}px ${out ? low - out : lerp(r0, r1, t)}px);opacity:${Math.min(1, t * 3.5)}`;
      } };
    }
    if (phone()) return { duration, easing, css: (t) => `transform:translateY(${(1 - t) * 100}%)` };
    if (o.center) return { duration, easing, css: (t) => `opacity:${t};transform:scale(${0.975 + t * 0.025})` };
    return { duration, easing, css: (t) => `opacity:${Math.min(1, t * 1.6)};transform:translateX(${(1 - t) * (o.side === "left" ? -28 : 28)}px)` };
  };
}
export const veil = (_?: Element): TransitionConfig => ({ duration: ms(240), css: (t) => `opacity:${t}` });
/** Rows on their way in, with the room they will take: until they have unfolded, the rows below have not moved. */
const coming = new Map<Element, number>();
export const folding = (n: Element, o: { duration?: number } = {}, { direction = "in" }: { direction?: string } = {}): TransitionConfig => {
  const h = (n as HTMLElement).offsetHeight, s = getComputedStyle(n), pt = parseFloat(s.paddingTop), pb = parseFloat(s.paddingBottom), mb = parseFloat(s.marginBottom);
  // In a column with gaps the gap has to go with the element, or it is left over as a jump at the end.
  const p = n.parentElement ? getComputedStyle(n.parentElement) : null, gap = p && (p.display === "grid" || (p.display === "flex" && p.flexDirection === "column")) ? parseFloat(p.rowGap) || 0 : 0, mt = parseFloat(s.marginTop) + gap;
  // Side by side with others its height is not the height of the row: there it goes at once and the rest glides.
  if (p?.display === "grid" && p.gridTemplateColumns.split(" ").length > 1) return { duration: 0 };
  if (direction !== "out") { coming.set(n, h + mt + mb); requestAnimationFrame(() => coming.delete(n)); }
  return { duration: moves() ? (o.duration ?? TIME.fold) : 1, easing: cubicOut, css: (t) => `overflow:hidden;opacity:${t};height:${t * h}px;min-height:0;padding-top:${t * pt}px;padding-bottom:${t * pb}px;margin-top:${t * mt - gap}px;margin-bottom:${t * mb}px` };
};
/** A row that changed its place glides there. What only makes room for another row, or closes up after it, already moves with the folding. */
export function glide(n: Element, { from, to }: { from: DOMRect; to: DOMRect }): TransitionConfig {
  const x = from.left - to.left; let y = from.top - to.top; for (const [k, h] of coming) if (k.parentNode === n.parentNode && k.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING) y += h;
  return Math.abs(x) + Math.abs(y) < 2 ? { duration: 0 } : { duration: moves() ? TIME.flip : 1, easing: cubicOut, css: (_, u) => `transform:translate(${u * x}px,${u * y}px)` };
}
/** What gets more or less to show grows and shrinks to its new height. The height follows the content, so the content is watched and not the box. */
export function growing(n: HTMLElement, free: () => boolean = () => true): () => void {
  const high = () => parseFloat(getComputedStyle(n).height); let shown = -1, goal = 0, run: Animation | null = null, top = 0; const pane = n.parentElement?.closest<HTMLElement>(".scroll") ?? null, keep = () => (top = pane!.scrollTop);
  const look = () => {
    if (!free() || shown < 0) return;
    const was = run, at = run?.currentTime ?? 0; run?.cancel(); const h = high(); if (run && Math.abs(h - goal) < 1) { run.play(); run.currentTime = at; return; }
    run = null; goal = h; if (!moves() || Math.abs(h - shown) < 3) return;
    const a = (run = n.animate([{ height: `${shown}px`, overflow: "clip" }, { height: `${h}px`, overflow: "clip" }], { duration: TIME.fold, easing: "cubic-bezier(.22, .8, .3, 1)" })); a.onfinish = () => { if (run === a) run = null; };
    // The first picture of new content can take long. The movement waits for it, or it would be half over before it is seen.
    if (!was) { a.pause(); requestAnimationFrame(() => requestAnimationFrame(() => { if (run === a) a.play(); })); }
    if (pane) pane.scrollTop = top;
  };
  const size = new ResizeObserver(() => { if (free()) shown = high(); }), inside = new MutationObserver(look), self = new MutationObserver(look); size.observe(n); inside.observe(n, { childList: true, subtree: true, characterData: true }); self.observe(n, { attributes: true, attributeFilter: ["class"] }); n.addEventListener("input", look); pane?.addEventListener("scroll", keep, { passive: true });
  return () => { size.disconnect(); inside.disconnect(); self.disconnect(); n.removeEventListener("input", look); pane?.removeEventListener("scroll", keep); run?.cancel(); };
}

/** Sections follow the order of the navigation: a later one comes from below (from the right on a phone), an earlier one from above. */
export const travel = { by: 1 };
const shift = (k: number) => (phone() ? `translateX(${k * 18}px)` : `translateY(${k * 14}px)`);
export const arrive = (_: Element): TransitionConfig => ({ duration: ms(TIME.view), easing: cubicOut, css: moves() ? (t) => `opacity:${Math.min(1, t * 1.5)};transform:${shift((1 - t) * travel.by)}` : (t) => `opacity:${t}` });
let left = 0, top = 0; addEventListener("scroll", () => (top = scrollY), { passive: true });
/** Someone leafing quickly does not wait for old sections: these go at once, only the last one fades. */
export const depart = (_: Element): TransitionConfig => { const now = performance.now(), quick = now - left < 240; left = now; return { duration: quick || top > 4 ? 1 : ms(150), delay: moves() && !quick ? 40 : 0, css: (t) => `opacity:${t}` }; };
/** The details of a habit or a goal open at the height of the row they belong to. */
export function unfold(n: HTMLElement): TransitionConfig {
  const s = source()?.box; if (!moves() || !s) return { duration: ms(200), css: (t) => `opacity:${t}` }; const r = n.getBoundingClientRect(), a = Math.max(0, Math.min(r.height - 40, s.top - r.top)), b = Math.max(0, r.height - a - s.height);
  return { duration: 340, easing: settle, css: (t) => `opacity:${Math.min(1, t * 2.5)};clip-path:inset(${a * (1 - t) - 60 * t}px -60px ${b * (1 - t) - 60 * t}px -60px round 23px);transform:translateX(${(1 - t) * -12}px)` };
}
/** One step of a form gives way to the next. */
export const step = (_: Element, o: { by?: number } = {}): TransitionConfig => ({ duration: ms(240), easing: cubicOut, css: moves() ? (t) => `opacity:${t};transform:translateX(${(1 - t) * 14 * (o.by ?? 1)}px)` : (t) => `opacity:${t}` });
/** A digit rolls away while the next one comes from below. */
export const roll = (_: Element, o: { up?: boolean } = {}): TransitionConfig => ({ duration: moves() ? 380 : 1, easing: cubicOut, css: (t) => `opacity:${t};transform:translateY(${(1 - t) * (o.up ? -70 : 70)}%)` });
