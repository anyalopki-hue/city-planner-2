import { SvelteMap } from "svelte/reactivity";
import { store } from "../lib/store.svelte";
import type { Task } from "../lib/types";
import { disintegrate } from "./disintegrate";
/** Rows of tasks that were just finished. The task itself is saved as done at once; only its row stays until the dust has settled. */
export class Leaving {
  private rows = new SvelteMap<string, { cancel: () => void }>();
  get size() { return this.rows.size; }
  has = (id: string) => this.rows.has(id);
  start(task: Task, title: HTMLElement, box: HTMLElement) {
    if (this.rows.has(task.id) || task.doneOn) return; let off = false, timer = 0, dust: ReturnType<typeof disintegrate> | null = null; const end = () => { if (!off) this.rows.delete(task.id); };
    this.rows.set(task.id, { cancel: () => { off = true; clearTimeout(timer); dust?.cancel(); title.classList.remove("dust"); box.classList.remove("dust"); this.rows.delete(task.id); } }); store.complete(task.id);
    if (store.calm) { timer = window.setTimeout(end, 260); return; }
    timer = window.setTimeout(() => { if (!title.isConnected) return end(); dust = disintegrate(title, box); title.classList.add("dust"); box.classList.add("dust"); title.closest("li")?.classList.add("bare"); void dust.finished.then(() => { title.closest("li")?.classList.remove("bare"); end(); }); }, 270);
  }
  /** Undo while the row is still falling apart puts it back whole. */
  check(tasks: Task[]) { for (const [id, r] of [...this.rows]) { const x = tasks.find((k) => k.id === id); if (!x || !x.doneOn) r.cancel(); } }
  clear() { for (const r of [...this.rows.values()]) r.cancel(); }
}
