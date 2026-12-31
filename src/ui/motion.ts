import { cubicOut } from "svelte/easing";
import { store } from "../lib/store.svelte";
import type { TransitionConfig } from "svelte/transition";
const ms = (n: number) => (store.calm ? 1 : n);
export const phone = () => matchMedia("(max-width: 760px)").matches;
/** A side panel from the right; on a phone a sheet from below. */
export const drawer = (_: Element, o: { center?: boolean } = {}): TransitionConfig => ({ duration: ms(o.center && !phone() ? 260 : 360), easing: cubicOut, css: phone() ? (t) => `transform:translateY(${(1 - t) * 100}%)` : o.center ? (t) => `opacity:${t};transform:scale(${0.975 + t * 0.025}) translateY(${(1 - t) * 10}px)` : (t) => `opacity:${Math.min(1, t * 1.6)};transform:translateX(${(1 - t) * 46}px)` });
export const veil = (_?: Element): TransitionConfig => ({ duration: ms(260), css: (t) => `opacity:${t}` });
export const folding = (n: Element, o: { duration?: number } = {}): TransitionConfig => { const h = (n as HTMLElement).offsetHeight, s = getComputedStyle(n), pt = parseFloat(s.paddingTop), pb = parseFloat(s.paddingBottom), mt = parseFloat(s.marginTop), mb = parseFloat(s.marginBottom); return { duration: ms(o.duration ?? 280), easing: cubicOut, css: (t) => `overflow:hidden;opacity:${t};height:${t * h}px;min-height:0;padding-top:${t * pt}px;padding-bottom:${t * pb}px;margin-top:${t * mt}px;margin-bottom:${t * mb}px` }; };
export const flipMs = () => ({ duration: ms(300), easing: cubicOut });
