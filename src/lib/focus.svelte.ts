import { uid } from "./doc";
import { disk } from "./db";
import { t } from "./i18n.svelte";
import { store } from "./store.svelte";
interface Run { taskId: string | null; title: string; minutes: number; startedAt: string; /** Milliseconds already counted before the last start. */ spent: number; /** When the clock was started; null while it is paused. */ since: number | null; mode: string }
/** One block of quiet work. The time is counted from the clock, so a sleeping tab or a reload cannot lose it. */
class Focus {
  run = $state<Run | null>(null); now = $state(Date.now()); done = $state(false); private timer = 0;
  constructor() { try { const r = JSON.parse(disk.get("focus") ?? "null") as Run | null; if (r && typeof r.spent === "number") { this.run = r; this.tick(); if (r.since) this.beat(); } } catch { /* nothing was running */ } }
  passed = $derived(this.run ? this.run.spent + (this.run.since ? Math.max(0, this.now - this.run.since) : 0) : 0); left = $derived(this.run ? Math.max(0, this.run.minutes * 60_000 - this.passed) : 0);
  private keep() { if (this.run) disk.set("focus", JSON.stringify(this.run)); else disk.drop("focus"); }
  private beat() { clearInterval(this.timer); this.timer = window.setInterval(() => this.tick(), 500); }
  private tick() { this.now = Date.now(); if (this.run?.since && this.run.spent + this.now - this.run.since >= this.run.minutes * 60_000 && !this.done) { this.done = true; this.pause(); this.run = { ...this.run!, spent: this.run!.minutes * 60_000 }; this.keep(); void this.bell(); } }
  private async bell() { if (store.s.notify && "Notification" in window && Notification.permission === "granted" && document.hidden) new Notification(t("The focus block is over"), { body: this.run?.title || "" }); }
  start(taskId: string | null, title: string, minutes: number) { this.done = false; this.run = { taskId, title, minutes, startedAt: new Date().toISOString(), spent: 0, since: Date.now(), mode: store.space }; this.now = Date.now(); this.keep(); this.beat(); }
  pause() { if (!this.run?.since) return; clearInterval(this.timer); this.run = { ...this.run, spent: this.run.spent + Date.now() - this.run.since, since: null }; this.keep(); }
  resume() { if (!this.run || this.run.since) return; this.done = false; this.now = Date.now(); this.run = { ...this.run, since: this.now }; this.keep(); this.beat(); }
  more(min: number) { if (!this.run) return; this.run = { ...this.run, minutes: this.run.minutes + min }; this.done = false; this.resume(); this.keep(); }
  /** Another planner is open now: this block does not belong to it. */
  drop() { clearInterval(this.timer); this.run = null; this.done = false; this.keep(); }
  /** Writes the block down, unless it was shorter than a minute. */
  finish(result = "", taskDone = false) { const r = this.run; if (!r) return; this.pause(); const minutes = Math.round((this.run?.spent ?? 0) / 60_000); clearInterval(this.timer); this.run = null; this.done = false; this.keep(); if (minutes >= 1) store.act((d) => ({ focus: [...d.focus, { id: uid(), taskId: r.taskId, title: r.title, date: store.today, startedAt: r.startedAt, minutes, finished: minutes >= r.minutes, result }] })); if (taskDone && r.taskId) store.complete(r.taskId); return minutes; }
}
export const focus = new Focus();
export const mmss = (ms: number) => { const s = Math.ceil(ms / 1000); return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; };
