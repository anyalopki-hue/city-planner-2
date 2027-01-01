import { tick } from "svelte";
/** The browser's own history. A section is one step, and so is every panel that opens, so the system's back button closes the top panel first.
    A panel closed on the page leaves its step behind; that step is used again by the next panel or section and is skipped on the way back. */
const read = () => (typeof history === "undefined" ? 0 : Number((history.state as { layer?: number } | null)?.layer) || 0);
const places = new Map<string, number>(); let at = read(), top = 0, here = typeof location === "undefined" ? "" : location.hash;
if (typeof history !== "undefined") { history.scrollRestoration = "manual"; addEventListener("scroll", () => (top = scrollY), { passive: true }); }
export const trail = {
  /** Makes sure that `n` panels have `n` steps. */
  layer(n: number) { if (n > read()) history.pushState({ layer: n }, ""); at = read(); here = location.hash; },
  /** Another section, or something inside one. */
  go(h: string) { places.set(location.hash, scrollY); if (location.hash === h) return; if (read()) history.replaceState(null, "", h); else history.pushState(null, "", h); at = 0; here = h; },
  /** Where the page was when this place was last left. */
  place: (h: string) => places.get(h) ?? 0,
  leaving(h: string) { places.set(h, top); },
  scroll(y: number) { void tick().then(() => { if (Math.abs(scrollY - y) > 1) scrollTo({ top: y, behavior: "instant" }); }); },
  /** `closeOne` takes the back button when a panel is open and returns how many are left; without one it returns -1. */
  listen(closeOne: () => number) {
    addEventListener("popstate", () => { const now = read(), was = at, same = location.hash === here; at = now; here = location.hash; const left = closeOne(); if (left >= 0) { if (left > now) this.layer(left); } /* A left over step stands at the same address as the one before it. Another address was typed or followed, and is not skipped. */ else if (was > 0 && now < was && same) history.go(-(now + 1)); });
  },
};
