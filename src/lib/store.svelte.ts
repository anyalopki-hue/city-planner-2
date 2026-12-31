import { addDays, clockIn, todayIn, weekDays } from "./dates";
import { db, disk } from "./db";
import { demoData, DEMO_DAY, DEMO_TIME } from "./demo";
import { APP, emptyData, newEntry, newTask, normalize, readBackup, uid, Unreadable, VERSION } from "./doc";
import { amountOn, entryKey, planOn } from "./habits";
import { lang, type Lang, setLang, t } from "./i18n.svelte";
import type { Parsed } from "./parse";
import type { FileRow } from "./sync";
import { carry, occurrenceId, preview, roll, toSeries } from "./tasks";
import { type Attachment, type Data, type Day, type Goal, type Habit, type JournalEntry, type Key, KEYS, type Settings, type Task } from "./types";
import { fromBase64, keyFrom, type Lock, newSalt, openBytes, seal, sealBytes, toBase64, unseal } from "./vault";

export const SCREENS = ["vision", "today", "habits", "todo", "goals", "journal"] as const;
export type Screen = (typeof SCREENS)[number];
/** "own" lives in this browser only, "cloud" belongs to an account and is kept here as a copy. */
export type Mode = "own" | "demo" | "cloud";
export type Level = "full" | "calm" | "off";
/** What an account does with the open planner. */
export interface Link { touched(before: Data, after: Data, keys: Key[]): void; changed(): void; fetch(id: string): Promise<FileRow | null>; unlocked(): Promise<void> }
type Patch = Partial<Data>;
interface Step { id: number; before: Patch; after: Patch }
const zone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
const quiet = matchMedia("(prefers-reduced-motion: reduce)");
const parse = (): { screen: Screen; id: string } => { const [s, id] = location.hash.slice(2).split("/"); return { screen: SCREENS.find((x) => x === s) ?? "today", id: id ? decodeURIComponent(id) : "" }; };
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const rowId = (r: unknown) => (isObj(r) ? (r.id as string) : undefined);

/** Takes one change back without touching anything that was done after it. */
export function revert(now: Data, step: Pick<Step, "before" | "after">): Patch {
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(step.before) as Key[]) {
    const a = step.before[k], b = step.after[k], cur = now[k] as unknown;
    if (Array.isArray(a) && Array.isArray(b) && Array.isArray(cur)) {
      const was = new Map(a.map((r) => [rowId(r), r])), became = new Map(b.map((r) => [rowId(r), r])), list: unknown[] = [];
      for (const r of cur) { const id = rowId(r); if (became.has(id) && became.get(id) !== was.get(id)) { if (was.has(id)) list.push(was.get(id)); } else list.push(r); }
      for (const [id, r] of was) if (!became.has(id) && !list.some((x) => rowId(x) === id)) list.push(r); out[k] = list;
    } else if (isObj(a) && isObj(b) && isObj(cur)) { const next = { ...cur }; for (const x of new Set([...Object.keys(a), ...Object.keys(b)])) if (a[x] !== b[x]) { if (x in a) next[x] = a[x]; else delete next[x]; } out[k] = next; }
  }
  return out as Patch;
}

class Store {
  mode = $state<Mode | "">(""); ready = $state(false); /** The name under which this planner is stored: "own", "demo" or "u/<account>". */ space = $state(""); link: Link | null = null;
  data = $state.raw<Data>(emptyData());
  screen = $state<Screen>(parse().screen); focusId = $state(parse().id);
  tz = $state(zone()); clock = $state("00:00"); today = $state<Day>("2000-01-01"); /** The date shown in Today and in the habits column. */ day = $state<Day>("2000-01-01");
  toast = $state<{ id: number; text: string; step: number } | null>(null);
  /** False when the browser refuses to keep anything. */ keeps = $state(true); trouble = $state("");
  /** "" open, "locked" sealed and not opened yet, "unlocked" sealed on disk and open here. */ lock = $state<"" | "locked" | "unlocked">("");
  systemCalm = $state(quiet.matches);
  s = $derived(this.data.settings); /** The system setting can only make it quieter. */ level = $derived<Level>(this.s.motion === "off" ? "off" : this.systemCalm ? "calm" : this.s.motion); calm = $derived(this.level !== "full"); demo = $derived(this.mode === "demo"); cloud = $derived(this.mode === "cloud");
  week = $derived(weekDays(this.today, this.s.weekStart));

  private past: Step[] = []; private stepId = 0; private toastTimer = 0; private saveTimer = 0; private dirty = new Set<Key>(); private started = Date.now(); private left = 0;
  private saving: Promise<void> = Promise.resolve(); private changes = 0; private stale = false; private reading = false;
  private key: CryptoKey | null = null; private seal: Lock | null = null; private channel = "BroadcastChannel" in window ? new BroadcastChannel("planner2") : null;

  constructor() {
    const l = disk.get("lang"); setLang(l === "ru" || l === "en" ? l : "en");
    quiet.addEventListener("change", (e) => (this.systemCalm = e.matches));
    addEventListener("hashchange", () => { const p = parse(); this.screen = p.screen; this.focusId = p.id; });
    addEventListener("pagehide", () => this.flush()); document.addEventListener("visibilitychange", () => { if (document.hidden) { this.flush(); this.left = Date.now(); } else { this.tick(); if (this.s.lockAway && this.lock === "unlocked" && this.left && Date.now() - this.left > 300_000) void this.lockNow(); } }); addEventListener("focus", () => this.tick()); addEventListener("pageshow", () => this.tick());
    if (this.channel) this.channel.onmessage = (e: MessageEvent<{ space: string; gone?: boolean }>) => { if (!this.mode || e.data.space !== this.space) return; if (e.data.gone) this.forget(); else void this.refresh(); };
    const next = () => { this.tick(); setTimeout(next, 60_000 - (Date.now() % 60_000) + 30); }; setTimeout(next, 60_000 - (Date.now() % 60_000) + 30);
  }
  async boot() { const m = disk.get("mode"); if (m === "own" || m === "demo") await this.open(m); this.ready = true; }
  setLang(l: Lang) { setLang(l); disk.set("lang", l); if (this.cloud && this.s.lang !== l) this.set({ lang: l }); }
  private speak() { const l = this.s.lang; if (this.cloud && l && l !== lang()) { setLang(l); disk.set("lang", l); } }

  // ————— time —————
  /** Follows the real clock: midnight, another time zone, waking up. The demo stands on the day of the video. */
  tick(now = new Date()) {
    if (this.mode === "demo") { const m = +DEMO_TIME.slice(0, 2) * 60 + +DEMO_TIME.slice(3) + Math.floor((Date.now() - this.started) / 60_000); this.clock = `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; this.today = DEMO_DAY; if (this.day < "2001") this.day = DEMO_DAY; return; }
    this.tz = this.s.tz === "auto" ? zone() : this.s.tz; let today: Day; try { today = todayIn(this.tz, now); this.clock = clockIn(this.tz, now); } catch { this.tz = zone(); today = todayIn(this.tz, now); this.clock = clockIn(this.tz, now); }
    if (today !== this.today) { if (this.day === this.today || this.day < "2001") this.day = today; this.today = today; if (this.mode) this.newDay(); }
  }
  private newDay() { if (this.s.carry) { const c = carry(this.data, this.today); if (c) this.put(c); } const r = roll(this.data, this.today); if (r) this.put(r); if (this.s.rotate && !this.s.pinned && this.s.phrases.length > 1) { const l = this.s.phrases, n = Math.floor(Date.parse(this.today) / 86_400_000) % l.length; if (l[n]!.id !== this.s.phraseId) this.put({ settings: { ...this.s, phraseId: l[n]!.id } }); } }

  // ————— keeping —————
  private async read(space: string, first = true): Promise<Data | null> {
    const raw: Record<string, unknown> = {}; let any = false;
    try { for (const k of KEYS) { const v = await db.get("kv", `${space}/${k}`); if (v !== undefined) { raw[k] = v; any = true; } } } catch { const f = disk.get(`${space}/all`); if (f) try { Object.assign(raw, JSON.parse(f)); any = true; } catch { /* nothing readable */ } }
    // What the last moment before closing left behind. Only a page that has just been opened takes it in: another open tab writes its own part itself.
    const left = first ? disk.get(`${space}/pending`) : null; if (left) { let rows: Record<string, unknown> | null = null; try { rows = JSON.parse(left); } catch { disk.drop(`${space}/pending`); } if (rows) { Object.assign(raw, rows); any = true; if (disk.get(`${space}/pending`) === left) try { await db.put("kv", Object.fromEntries(Object.entries(rows).map(([k, v]) => [`${space}/${k}`, v]))); if (disk.get(`${space}/pending`) === left) disk.drop(`${space}/pending`); } catch { /* it stays for the next time */ } } }
    if (!any) return null; const sealed = raw.journal; this.seal = null;
    if (isObj(sealed) && typeof sealed.salt === "string") { this.seal = sealed as unknown as Lock; raw.journal = []; if (this.key) try { raw.journal = await unseal(this.key, this.seal); this.lock = "unlocked"; } catch { this.key = null; } if (!this.key) this.lock = "locked"; } else { this.lock = ""; this.key = null; }
    const { data, dropped } = normalize(raw); if (dropped && space !== "demo") { this.trouble = t("{n} damaged entries were left out. A copy of the file is kept.", { n: dropped }); void db.put("copies", { [`${space === "own" ? "" : space + "/"}damaged/${new Date().toISOString()}`]: raw }).catch(() => {}); } return data;
  }
  /** Opens a planner. One that is not on this device yet begins empty, or with what the caller gives. */
  async open(mode: Mode, space: string = mode, ready = true) {
    this.flush(); await this.saving; this.key = null; const d = await this.read(space); this.past = []; this.toast = null; this.trouble = ""; this.started = Date.now(); this.space = space; this.link = null; if (!ready) this.mode = "";
    if (d) this.data = d; else { this.lock = ""; this.key = this.seal = null; this.data = mode === "demo" ? demoData() : this.fresh(); if (ready) this.begin(mode, true); return; }
    if (ready) this.begin(mode);
  }
  begin(mode: Mode, fresh = false) { if (fresh) this.mark(KEYS); this.mode = mode; this.speak(); this.today = this.day = "2000-01-01"; this.tick(); if (mode !== "demo") { this.newDay(); void this.copyDay(); } }
  /** Another tab has saved something. This tab first finishes its own writing, then reads; if it was changed meanwhile, it writes and reads once more. */
  private async refresh() {
    this.stale = true; if (this.reading) return; this.reading = true;
    try { while (this.stale && this.mode) { this.stale = false; const space = this.space; await this.save(); const at = this.changes, d = await this.read(space, false); if (this.space !== space || !this.mode) break; if (this.changes !== at) { this.stale = true; continue; } if (d) this.data = d; this.tick(); if (!this.demo) this.newDay(); } } finally { this.reading = false; }
  }
  /** A new planner starts with the habits of the chosen language: clock, currency and the first phrase. */
  private fresh(): Data { const d = emptyData(); if (lang() === "ru") d.settings = { ...d.settings, clock: "24", currency: "RUB", phrases: d.settings.phrases.map((p) => ({ ...p, text: t(p.text) })) }; return d; }
  private mark(keys: Key[]) { for (const k of keys) if (!(k === "journal" && this.lock === "locked")) this.dirty.add(k); clearTimeout(this.saveTimer); this.saveTimer = window.setTimeout(() => void this.save(), 180); }
  private async rows(keys: Key[]): Promise<Record<string, unknown>> { const data = this.data, out: Record<string, unknown> = {}; for (const k of keys) out[k] = k === "journal" && this.key && this.seal ? (this.seal = await seal(this.key, this.seal.salt, data.journal)) : data[k]; return out; }
  /** Writes follow one another, so an older state never lands on top of a newer one. */
  save(): Promise<void> { const space = this.space; return (this.saving = this.saving.then(() => this.write(space))); }
  private async write(space: string) {
    clearTimeout(this.saveTimer); this.saveTimer = 0; if (!space || space !== this.space || !this.dirty.size) return; const keys = [...this.dirty], left = disk.get(`${space}/pending`); this.dirty.clear();
    const rows = await this.rows(keys);
    if (space !== this.space) return; try { await db.put("kv", Object.fromEntries(Object.entries(rows).map(([k, v]) => [`${space}/${k}`, v]))); if (disk.get(`${space}/pending`) === left) disk.drop(`${space}/pending`); this.keeps = true; this.channel?.postMessage({ space }); }
    catch { this.keeps = disk.set(`${space}/all`, JSON.stringify({ ...this.data, ...rows })); }
  }
  /** Closing the page gives no time to wait, so the unsaved part is also written at once to localStorage. A sealed journal never goes there in the open. */
  flush() { if (!this.dirty.size || !this.mode) return; const rows: Record<string, unknown> = {}; for (const k of this.dirty) if (!(k === "journal" && this.key)) rows[k] = this.data[k]; if (Object.keys(rows).length) disk.set(`${this.space}/pending`, JSON.stringify(rows)); void this.save(); }
  /** Daily copies of the planner without an account keep the names they always had. */
  private get shelf() { return this.space === "own" ? "day/" : `${this.space}/day/`; }
  private async copyDay() { try { const k = this.shelf + this.today, have = (await db.keys("copies")).map(String).filter((x) => x.startsWith(this.shelf)).sort(); if (have.includes(k)) return; await db.put("copies", { [k]: this.lock ? { ...this.data, journal: this.seal } : this.data }); if (have.length >= 7) await db.drop("copies", have.slice(0, have.length - 6)); } catch { /* copies are an extra */ } }
  copies = async () => { try { return (await db.keys("copies")).map(String).filter((k) => k.startsWith(this.shelf)).map((k) => k.slice(this.shelf.length)).sort().reverse(); } catch { return []; } };
  async restoreCopy(day: Day) { const raw = await db.get<Record<string, unknown>>("copies", this.shelf + day); if (!raw) return; const { data } = normalize({ ...raw, journal: Array.isArray(raw.journal) ? raw.journal : this.data.journal }); this.act(() => data, t("Copy from {day} opened", { day })); }

  // ————— changing —————
  private put(p: Patch) { const before = this.data, keys = Object.keys(p) as Key[]; this.changes++; this.data = { ...before, ...p }; this.mark(keys); if (this.link) { this.link.touched(before, this.data, keys); this.link.changed(); } }
  /** What came from another device. It is kept like any change, but it is not a step to take back. */
  adopt(next: Data) { const keys = KEYS.filter((k) => next[k] !== this.data[k]); if (!keys.length) return; this.changes++; this.data = next; this.mark(keys); if (this.mode) { this.speak(); if (keys.includes("settings")) this.tick(); } }
  /** Every change goes through here: it is saved, and it can be taken back on its own. */
  act(fn: (d: Data) => Patch, text = "") {
    const before = this.data, p = fn(before), keys = (Object.keys(p) as Key[]).filter((k) => p[k] !== before[k]); if (!keys.length) return 0;
    const step: Step = { id: ++this.stepId, before: Object.fromEntries(keys.map((k) => [k, before[k]])) as Patch, after: Object.fromEntries(keys.map((k) => [k, p[k]])) as Patch };
    this.past.push(step); if (this.past.length > 60) this.past.shift(); this.put(p); if (text) this.say(text, step.id); return step.id;
  }
  undo(id = this.past.at(-1)?.id ?? 0) { const i = this.past.findIndex((s) => s.id === id); if (i < 0) return; const [s] = this.past.splice(i, 1); this.put(revert(this.data, s!)); if (this.toast?.step === id) this.toast = null; }
  say(text: string, step = 0) { const id = Date.now() + Math.random(); this.toast = { id, text, step }; clearTimeout(this.toastTimer); this.toastTimer = window.setTimeout(() => { if (this.toast?.id === id) this.toast = null; }, step ? 6000 : 3800); }
  go(screen: Screen, id = "") { const h = `#/${screen}${id ? "/" + encodeURIComponent(id) : ""}`; if (location.hash !== h) history.pushState(null, "", h); this.screen = screen; this.focusId = id; }
  set(p: Partial<Settings>) { this.put({ settings: { ...this.s, ...p } }); }

  // ————— tasks —————
  /** The stored task, or a coming day of a repeating one that is stored from now on. */
  private real(d: Data, id: string): { tasks: Task[]; task: Task } | null {
    const task = d.tasks.find((x) => x.id === id); if (task) return { tasks: d.tasks, task }; const s = d.series.find((x) => id.startsWith(x.id + "@")), day = id.slice(id.lastIndexOf("@") + 1); if (!s) return null; const p = preview(d, day, this.today).find((x) => x.id === occurrenceId(s, day)); return p ? { tasks: [...d.tasks, p], task: p } : null;
  }
  task = (id: string) => this.real(this.data, id)?.task ?? null;
  addTask(v: Partial<Task>, text = "") { const n = newTask(v); this.act((d) => ({ tasks: [...d.tasks, n] }), text); return n.id; }
  /** Saves a line that was read by the parser, with the place it was typed in as the default. */
  quick(p: Parsed, place: Partial<Task> = {}, text = "") {
    const task = newTask({ ...place, title: p.title, ...(p.date ? { date: p.date } : {}), ...(p.time ? { time: p.time, period: null } : {}), ...(p.minutes ? { minutes: p.minutes } : {}), ...(p.period ? { period: p.period } : {}), ...(p.deadline ? { deadline: p.deadline } : {}), ...(p.priority ? { priority: p.priority } : {}), tags: [...new Set([...(place.tags ?? []), ...p.tags])] });
    if (p.rule) { const r = toSeries(task, p.rule, task.date ?? this.today); this.act((d) => ({ tasks: [...d.tasks, r.task], series: [...d.series, r.series] }), text); return r.task.id; }
    this.act((d) => ({ tasks: [...d.tasks, task] }), text); return task.id;
  }
  edit(id: string, v: Partial<Task>, text = "") { return this.act((d) => { const r = this.real(d, id); return r ? { tasks: r.tasks.map((x) => (x.id === id ? { ...x, ...v } : x)) } : {}; }, text); }
  editMany(ids: string[], v: Partial<Task> | ((t: Task) => Partial<Task>), text = "") { this.act((d) => { let tasks = d.tasks; for (const id of ids) { const r = this.real({ ...d, tasks }, id); if (r) tasks = r.tasks.map((x) => (x.id === id ? { ...x, ...(typeof v === "function" ? v(x) : v) } : x)); } return { tasks }; }, text); }
  /** Marks a task done once. A second call for the same task changes nothing. */
  complete(id: string, done = true): number {
    const now = new Date().toISOString();
    return this.act((d) => {
      const r = this.real(d, id); if (!r || !!r.task.doneOn === done) return {}; const cur = r.task; const p: Patch = { tasks: r.tasks.map((x) => (x.id === id ? { ...x, doneOn: done ? this.today : null, doneAt: done ? now : null, date: x.date ?? (done ? this.today : null) } : x)) };
      const g = cur.goalId ? d.goals.find((x) => x.id === cur.goalId) : null; if (g && g.perTask && (g.type === "number" || g.type === "money" || g.type === "manual" || g.type === "deadline")) p.goals = d.goals.map((x) => (x.id === g.id ? this.moved(x, x.current + (done ? 1 : -1) * g.perTask, cur.title) : x));
      return p;
    }, done ? t("Task done") : "");
  }
  trash(ids: string[]) { const now = new Date().toISOString(); this.editMany(ids, { trashedAt: now }, ids.length > 1 ? t("{n} tasks moved to Trash", { n: ids.length }) : t("Moved to Trash")); }
  restore(ids: string[]) { this.editMany(ids, { trashedAt: null }, t("Restored")); }
  erase(ids: string[]) { this.act((d) => ({ tasks: d.tasks.filter((x) => !ids.includes(x.id)) }), t("Deleted for good")); }
  /** Moves tasks to a date. A repeating task leaves its row for this one day. */
  moveTo(ids: string[], date: Day | null, text = "") { this.editMany(ids, (x) => ({ date, box: date ? x.box : "anytime" }), text); }
  tomorrow(ids: string[]) { this.moveTo(ids, addDays(this.today, 1), ids.length > 1 ? t("{n} tasks moved to tomorrow", { n: ids.length }) : t("Moved to tomorrow")); }

  // ————— habits, energy, mood —————
  setAmount(h: Habit, day: Day, n: number) { if (day > this.today) return; const v = Math.max(0, Math.round(n * 100) / 100); this.act((d) => { const entries = { ...d.entries }, k = entryKey(h.id, day); if (v) entries[k] = v; else delete entries[k]; return { entries }; }); this.closeRegular(); }
  toggleHabit(h: Habit, day: Day) { const target = planOn(h, day).target; this.setAmount(h, day, amountOn(this.data.entries, h, day) >= target ? 0 : target); }
  setEnergy(day: Day, v: number) { const at = new Date().toISOString(); this.act((d) => { const was = d.energy[day], log = was?.log ?? [], last = log.at(-1), quick = last && Date.parse(at) - Date.parse(last.at) < 60_000; return { energy: { ...d.energy, [day]: { v, log: [...(quick ? log.slice(0, -1) : log), { at, v }].slice(-24) } } }; }); }
  setMood(day: Day, v: number | null) { this.act((d) => { const mood = { ...d.mood }; if (v) mood[day] = v; else delete mood[day]; return { mood }; }); }

  // ————— goals —————
  private moved(g: Goal, value: number, note = ""): Goal { const history = [...g.history.filter((x) => x.at !== this.today), { at: this.today, value, note }], hit = g.target > g.start ? value >= g.target : value <= g.target; return { ...g, current: value, history, doneOn: hit ? (g.doneOn ?? this.today) : null }; }
  setGoalValue(id: string, value: number, note = "") { this.act((d) => ({ goals: d.goals.map((g) => (g.id === id ? this.moved(g, Math.round(value * 100) / 100, note) : g)) }), t("Progress saved")); }
  toggleMilestone(id: string) { this.act((d) => { const milestones = d.milestones.map((m) => (m.id === id ? { ...m, doneOn: m.doneOn ? null : this.today } : m)), gid = milestones.find((m) => m.id === id)!.goalId, all = milestones.filter((m) => m.goalId === gid), full = all.every((m) => m.doneOn); return { milestones, goals: d.goals.map((g) => (g.id === gid && g.type === "steps" && full !== !!g.doneOn ? { ...g, doneOn: full ? this.today : null } : g)) }; }); }
  /** Goals about regularity finish by themselves when their habits reach the number. */
  private closeRegular() { const d = this.data; for (const g of d.goals) if (g.type === "regular" && !g.trashedAt) { let n = 0; for (const h of d.habits) if (h.goalId === g.id) for (const k in d.entries) { const i = k.lastIndexOf("|"), at = k.slice(i + 1); if (k.slice(0, i) === h.id && at >= g.from && (!g.due || at <= g.due) && d.entries[k]! >= planOn(h, at).target) n++; } const full = n >= g.target; if (full !== !!g.doneOn) this.put({ goals: this.data.goals.map((x) => (x.id === g.id ? { ...x, doneOn: full ? this.today : null } : x)) }); } }

  // ————— journal and files —————
  entryOf = (day: Day) => this.data.journal.find((j) => j.date === day && !j.trashedAt) ?? null;
  writeEntry(day: Day, v: Partial<JournalEntry>, id = "") { if (this.lock === "locked") return ""; const at = new Date().toISOString(), was = id ? this.data.journal.find((j) => j.id === id) : this.entryOf(day), next = { ...(was ?? newEntry(day)), ...v, updatedAt: at }; this.act((d) => ({ journal: was ? d.journal.map((j) => (j.id === was.id ? next : j)) : [...d.journal, next] })); return next.id; }
  async addFile(blob: Blob, kind: Attachment["kind"], seconds?: number): Promise<string | null> {
    const id = uid(), data = await blob.arrayBuffer(); let row: FileRow = { type: blob.type, data }; if (this.key) { const s = await sealBytes(this.key, data); row = { type: blob.type, data: s.data, iv: s.iv }; }
    try { await db.put("files", { [`${this.space}/${id}`]: row }); } catch { this.say(t("There is no room to keep this file")); return null; }
    this.act((d) => ({ attachments: [...d.attachments, { id, kind, type: blob.type, size: blob.size, createdAt: new Date().toISOString(), ...(seconds ? { seconds } : {}) }] })); return id;
  }
  async file(id: string): Promise<Blob | null> { try { const r = await this.fileRow(id); if (!r) return null; if (r.iv) { if (!this.key) return null; return new Blob([await openBytes(this.key, r.iv, r.data)], { type: r.type }); } return new Blob([r.data], { type: r.type }); } catch { return null; } }
  /** From this device, or once from the account, and from then on from here. */
  private async fileRow(id: string): Promise<FileRow | null> { const k = `${this.space}/${id}`, r = await db.get<FileRow>("files", k); if (r || !this.link) return r ?? null; const far = await this.link.fetch(id); if (far) await db.put("files", { [k]: far }).catch(() => {}); return far; }
  /** A file of the planner without an account, readable. */
  async ownFile(id: string, pass: string, salt: string): Promise<Blob | null> { const r = await db.get<FileRow>("files", `own/${id}`); if (!r) return null; return new Blob([r.iv ? await openBytes(await keyFrom(pass, salt), r.iv, r.data) : r.data], { type: r.type }); }
  /** Keeps a file under an id that is already known. */
  async takeFile(id: string, blob: Blob) { const data = await blob.arrayBuffer(), s = this.key ? await sealBytes(this.key, data) : null; await db.put("files", { [`${this.space}/${id}`]: s ? { type: blob.type, data: s.data, iv: s.iv } : { type: blob.type, data } }); }
  private async recrypt(from: CryptoKey | null, to: CryptoKey | null) { const all: [string, FileRow][] = []; for (const a of this.data.attachments) { const r = await this.fileRow(a.id); if (r) all.push([`${this.space}/${a.id}`, r]); } for (const [k, r] of all) { const plain = r.iv && from ? await openBytes(from, r.iv, r.data) : r.data; const s = to ? await sealBytes(to, plain) : null; await db.put("files", { [k]: s ? { type: r.type, data: s.data, iv: s.iv } : { type: r.type, data: plain } }); } }
  async setPasscode(pass: string) { const salt = newSalt(), key = await keyFrom(pass, salt); await this.recrypt(this.key, key); this.key = key; this.seal = await seal(key, salt, this.data.journal); this.lock = "unlocked"; this.past = []; this.mark(["journal"]); await this.save(); try { await db.drop("copies", (await db.keys("copies")).map(String).filter((k) => k.startsWith(this.shelf) || (this.space === "own" ? k.startsWith("damaged/") : k.startsWith(`${this.space}/`)))); } catch { /* no copies */ } this.link?.changed(); }
  async removePasscode() { if (!this.key) return; await this.recrypt(this.key, null); this.key = this.seal = null; this.lock = ""; this.mark(["journal"]); await this.save(); this.link?.changed(); }
  async unlock(pass: string): Promise<boolean> { if (!this.seal) return true; try { const key = await keyFrom(pass, this.seal.salt), journal = await unseal(key, this.seal); this.key = key; this.data = { ...this.data, journal: normalize({ journal }).data.journal }; this.lock = "unlocked"; } catch { return false; } await this.link?.unlocked(); this.link?.changed(); return true; }
  /** The mark of the passcode in use; the passcode itself is never known to anyone. */
  salt = () => (this.lock ? (this.seal?.salt ?? "") : "");
  sealRow = async (v: unknown) => { const { iv, data } = await seal(this.key!, this.seal!.salt, v); return { iv, data }; };
  openRow = (v: { iv: string; data: string }) => unseal(this.key!, { salt: "", ...v });
  vault = async (): Promise<Lock | null> => (!this.lock || !this.seal ? null : this.key ? seal(this.key, this.seal.salt, []) : this.seal);
  /** Another device has set, changed or removed the passcode. */
  async setVault(v: Lock | null) { await this.save(); if (this.lock && this.seal) await db.put("copies", { [`${this.space}/sealed/${new Date().toISOString()}`]: this.seal }).catch(() => {}); this.key = null; this.seal = v; this.lock = v ? "locked" : ""; this.past = []; this.dirty.delete("journal"); this.data = { ...this.data, journal: [] }; await db.put("kv", { [`${this.space}/journal`]: v ?? [] }); }
  async lockNow() { await this.save(); if (this.seal) this.key = null; this.lock = "locked"; this.past = []; this.data = { ...this.data, journal: [] }; }

  // ————— starting, backup —————
  async start(mode: Mode) { disk.set("mode", mode); /* the section is chosen before the planner shows, so no other one flashes by */ if (this.mode) { this.flush(); this.ready = false; } await this.saving; this.mode = ""; this.go(mode === "demo" ? "vision" : "today"); await this.open(mode); this.ready = true; if (mode !== "demo") void navigator.storage?.persist?.().catch(() => false); }
  /** Back to the first screen. The planner is written down first and then taken out of memory. */
  leave() { this.flush(); disk.drop("mode"); this.mode = ""; void this.save().then(() => { if (!this.mode) this.forget(); }); }
  /** Nothing of this planner stays on the screen or in memory, and nothing more is written. */
  forget() { clearTimeout(this.saveTimer); this.dirty.clear(); this.link = null; this.mode = ""; this.space = ""; this.past = []; this.toast = null; this.trouble = ""; this.key = this.seal = null; this.lock = ""; this.data = emptyData(); this.focusId = ""; }
  /** Removes one stored planner from this device, in every open tab. */
  async erasePlanner(space: string) { await this.saving; for (const s of ["kv", "files", "copies"] as const) await db.drop(s, (await db.keys(s)).map(String).filter((k) => k.startsWith(space + "/") || (space === "own" && s === "copies" && /^(day|damaged)\//.test(k)))); disk.drop(`${space}/pending`); disk.drop(`${space}/all`); this.channel?.postMessage({ space, gone: true }); }
  /** The planner without an account, read without opening it. */
  async peekOwn(pass = ""): Promise<{ data: Data; sealed: boolean; wrong: boolean } | null> { const raw: Record<string, unknown> = {}; try { for (const k of KEYS) raw[k] = await db.get("kv", `own/${k}`); } catch { return null; } const left = disk.get("own/pending"); if (left) try { Object.assign(raw, JSON.parse(left)); } catch { /* unreadable */ } if (raw.settings === undefined) return null; const l = raw.journal, sealed = isObj(l) && typeof l.salt === "string"; let wrong = false; if (sealed) { raw.journal = []; if (pass) try { raw.journal = await unseal(await keyFrom(pass, l.salt as string), l as unknown as Lock); } catch { wrong = true; } } return { data: normalize(raw).data, sealed, wrong }; }
  hasOwn = async () => { try { return (await db.get("kv", "own/settings")) !== undefined; } catch { return !!disk.get("own/all"); } };
  resetDemo() { this.data = demoData(); this.past = []; this.day = DEMO_DAY; this.mark(KEYS); this.say(t("The demo is as it was")); }
  async exportText(withFiles = true) {
    const files: Record<string, { type: string; base64: string }> = {}; if (withFiles) for (const a of this.data.attachments) { const b = await this.file(a.id); if (b) files[a.id] = { type: b.type, base64: toBase64(await b.arrayBuffer()) }; }
    return JSON.stringify({ app: APP, version: VERSION, savedAt: new Date().toISOString(), data: this.data, files });
  }
  /** Puts a backup in place of the planner that is open. Undo brings the old one back. Returns an error to show, or "". */
  async importText(text: string): Promise<string> {
    let raw: unknown; try { raw = JSON.parse(text); } catch { return t("This file is not a Project You backup."); }
    try { const { data, dropped, files } = readBackup(raw); if (!this.mode || this.demo) await this.start("own"); if (this.lock === "locked") return t("Open the journal with your passcode first."); for (const id in files) { const f = files[id]!, bytes = fromBase64(f.base64), s = this.key ? await sealBytes(this.key, bytes) : null; await db.put("files", { [`${this.space}/${id}`]: s ? { type: f.type, data: s.data, iv: s.iv } : { type: f.type, data: bytes.buffer } }); } this.act(() => data, dropped ? t("Backup opened, {n} damaged entries left out", { n: dropped }) : t("Backup opened")); this.newDay(); return ""; }
    catch (e) { return e instanceof Unreadable ? t(e.message) : t("This file could not be read."); }
  }
  replace(data: Data, text: string) { this.act(() => data, text); this.newDay(); }
  wipe() { this.act(() => ({ ...emptyData(), settings: this.s, ...(this.lock === "locked" ? { journal: this.data.journal } : {}) }), t("Planner emptied")); }
}
export const store = new Store();
