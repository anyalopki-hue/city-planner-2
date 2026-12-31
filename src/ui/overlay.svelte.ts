/** Panels and sheets that can be open. One place, so that the browser's back button and Escape close them in order. */
export type Overlay =
  | { kind: "task"; id: string; draft?: Partial<import("../lib/types").Task> } | { kind: "habit"; id: string; category?: string } | { kind: "goal"; id: string; draft?: Partial<import("../lib/types").Goal> } | { kind: "goalValue"; id: string }
  | { kind: "unfinished" } | { kind: "done" } | { kind: "energy" } | { kind: "metric"; id: string } | { kind: "metrics" } | { kind: "phrases" } | { kind: "sphere"; id: string } | { kind: "day"; day: string }
  | { kind: "wrapped"; span?: "day" | "week" | "month" | "year"; day?: string } | { kind: "settings"; tab?: string } | { kind: "assistant" } | { kind: "inbox" } | { kind: "focus"; id: string } | { kind: "plan" } | { kind: "command"; text?: string } | { kind: "more" } | { kind: "offday"; day: string };
class Overlays {
  list = $state<(Overlay & { key: number })[]>([]); private n = 0;
  open(o: Overlay) { this.list = [...this.list, { ...o, key: ++this.n }]; }
  /** Replaces the top one, for steps inside the same task. */
  swap(o: Overlay) { this.list = [...this.list.slice(0, -1), { ...o, key: ++this.n }]; }
  close(key?: number) { this.list = key === undefined ? this.list.slice(0, -1) : this.list.filter((x) => x.key !== key); }
  clear() { this.list = []; }
}
export const overlays = new Overlays();
