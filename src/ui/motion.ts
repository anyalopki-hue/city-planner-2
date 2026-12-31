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
export const folding = (n: Element, o: { duration?: number } = {}): TransitionConfig => { const h = (n as HTMLElement).offsetHeight, s = getComputedStyle(n), pt = parseFloat(s.paddingTop), pb = parseFloat(s.paddingBottom), mt = parseFloat(s.marginTop), mb = parseFloat(s.marginBottom); return { duration: moves() ? (o.duration ?? TIME.fold) : 1, easing: cubicOut, css: (t) => `overflow:hidden;opacity:${t};height:${t * h}px;min-height:0;padding-top:${t * pt}px;padding-bottom:${t * pb}px;margin-top:${t * mt}px;margin-bottom:${t * mb}px` }; };
export const flipMs = () => ({ duration: moves() ? TIME.flip : 1, easing: cubicOut });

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
