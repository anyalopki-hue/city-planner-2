import { trail } from "../lib/trail";
import { source, type Source } from "./origin";
/** Panels and sheets that can be open. One place, so that the browser's back button and Escape close them in order. */
export type Overlay =
  | { kind: "task"; id: string; draft?: Partial<import("../lib/types").Task> } | { kind: "habit"; id: string; category?: string } | { kind: "goal"; id: string; draft?: Partial<import("../lib/types").Goal> } | { kind: "goalValue"; id: string }
  | { kind: "unfinished" } | { kind: "done" } | { kind: "energy" } | { kind: "metric"; id: string } | { kind: "metrics" } | { kind: "phrases" } | { kind: "sphere"; id: string } | { kind: "day"; day: string }
  | { kind: "wrapped"; span?: "day" | "week" | "month" | "year"; day?: string } | { kind: "settings"; tab?: string } | { kind: "assistant" } | { kind: "fill"; text?: string; hint?: import("../lib/sketch").Kind } | { kind: "inbox" } | { kind: "focus"; id: string } | { kind: "plan" } | { kind: "command"; text?: string } | { kind: "more" } | { kind: "offday"; day: string } | { kind: "profile" } | { kind: "transfer" };
export type Open = Overlay & { key: number; /** What it grew out of. */ from: Source | null; /** The step before this one, when it took its place. */ prev?: Overlay };
/** A form that can hold changes nobody has saved yet. */
export interface Guard { dirty: () => boolean; /** False while something needed is still missing. */ ready: () => boolean; save: () => void }
const same = (a: Overlay, b: Overlay) => { const { kind, id = "", day = "" } = a as { kind: string; id?: string; day?: string }, x = b as { kind: string; id?: string; day?: string }; return kind === x.kind && id === (x.id ?? "") && day === (x.day ?? ""); };
class Overlays {
  list = $state.raw<Open[]>([]); /** The panel whose place the next step of the same task takes. */ swapped = 0; private n = 0;
  /** A form was about to close with unsaved changes; `rest` closes the others once that is settled. */ asking = $state.raw<{ key: number; ready: boolean; rest: () => void } | null>(null);
  private guards = new Map<number, Guard>(); private changed = 0;
  constructor() {
    trail.listen(() => { if (this.asking) { this.asking = null; return this.list.length; } if (!this.list.length) return -1; this.back(); return this.list.length; });
    if (typeof document === "undefined") return;
    // The second half of a double click must not press what appears under the pointer when a panel comes or goes.
    addEventListener("click", (e) => { if (e.detail > 1 && performance.now() - this.changed < 400) { e.preventDefault(); e.stopPropagation(); } }, true);
    addEventListener("beforeunload", (e) => { if (this.list.some((o) => this.guards.get(o.key)?.dirty())) e.preventDefault(); });
  }
  private put(l: Open[]) { this.list = l; this.changed = performance.now(); trail.layer(l.length); }
  /** The same panel never opens twice: a second request leads back to the one that is there. */
  open(o: Overlay) { const i = this.list.findIndex((x) => same(x, o)); if (i >= 0) { this.leave(i + 1); return; } this.put([...this.list, { ...o, key: ++this.n, from: source() }]); }
  /** Replaces the top one, for steps inside the same task. With `keep` the arrow leads back to it. */
  swap(o: Overlay, keep = false, prev?: Overlay) { const was = this.list.at(-1), box = [...document.querySelectorAll("[role=dialog]")].at(-1)?.getBoundingClientRect(); this.swapped = was?.key ?? 0; this.put([...this.list.slice(0, -1), { ...o, key: ++this.n, from: box ? { el: was?.from?.el ?? null, box } : source(), ...(keep && was ? { prev: was } : prev ? { prev } : {}) }]); }
  close(key?: number) { this.put(key === undefined ? this.list.slice(0, -1) : this.list.filter((x) => x.key !== key)); }
  clear() { if (this.list.length) this.put([]); this.asking = null; }
  watch(key: number, g: Guard) { this.guards.set(key, g); return () => void this.guards.delete(key); }
  /** Closes panels from the top until `n` are left. A form with unsaved changes stops it and asks first. */
  leave(n = 0, then?: () => void) {
    while (this.list.length > n) { const top = this.list.at(-1)!, g = this.guards.get(top.key); if (g?.dirty()) { this.asking = { key: top.key, ready: g.ready(), rest: () => this.leave(n, then) }; return; } this.close(top.key); }
    then?.();
  }
  /** One step back: to the panel before this one, or out of it. */
  back() { const top = this.list.at(-1); if (!top) return; if (top.prev) this.swap(top.prev, false, (top.prev as Open).prev); else this.leave(this.list.length - 1); }
  deep = (key: number) => this.list.findIndex((x) => x.key === key);
  answer(how: "save" | "drop" | "stay") { const a = this.asking, g = a && this.guards.get(a.key); this.asking = null; if (!a || how === "stay") return; if (how === "save") { g?.save(); if (this.deep(a.key) >= 0) return; } else this.close(a.key); a.rest(); }
}
export const overlays = new Overlays();
