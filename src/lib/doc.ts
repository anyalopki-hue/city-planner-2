import { isDay } from "./dates";
import { type Box, type Category, type Data, EVERY_DAY, GOAL_TYPES, type Goal, HABIT_TYPES, type Habit, HORIZONS, type JournalEntry, KEYS, type Milestone, OFF_KINDS, PERIODS, type Rule, type Series, type Settings, type Task } from "./types";

export const APP = "project-you", VERSION = 1;
export const uid = () => crypto.randomUUID?.() ?? "id-" + Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) => n.toString(36)).join("");
export const PALETTE = ["#fbd5a0", "#a4bdee", "#f2bd55", "#a9cd9b", "#ea9076", "#c3b4dc", "#8fc3c0", "#e3b7bd", "#d5d3b2"];
const cat = (id: string, name: string, color: string, sort: number, sphere: boolean, habits: boolean): Category => ({ id, name, color, sort, sphere, habits, archived: false });
export const baseCategories = (): Category[] => [
  cat("health", "Health", PALETTE[0]!, 0, true, true), cat("travel", "Travel", PALETTE[1]!, 2, true, false), cat("life", "Life", PALETTE[2]!, 3, true, false), cat("money", "Money", PALETTE[3]!, 4, true, true), cat("creative", "Creative", PALETTE[4]!, 5, true, false),
  cat("mind", "Mind", "#8fb4ec", 1, false, true), cat("vitamins", "Vitamins supplements", "#9ed0a0", 6, false, true),
];
export const METRICS = ["tasks", "goals", "saved", "energyDays", "journal", "avgEnergy", "focus", "habits"] as const;
export const baseSettings = (): Settings => ({
  name: "", tz: "auto", dateFormat: "dmy", clock: "12", weekStart: 1, currency: "USD", morning: "05:00", afternoon: "12:00", evening: "18:00", notify: false, dayReview: null, motion: "full", field: "dusk", depth: 1,
  phrases: [{ id: "p1", text: "I deserve to *enjoy* the life I am building." }], phraseId: "p1", pinned: true, rotate: false, hidden: [], metrics: ["tasks", "goals", "habits", "saved", "avgEnergy", "energyDays", "focus", "journal"], wheel: "progress", goodEnergy: 75, focusMinutes: 25, avatar: "", lang: "", carry: false, lockAway: false,
});
export const emptyData = (): Data => ({ settings: baseSettings(), categories: baseCategories(), projects: [], tasks: [], series: [], habits: [], entries: {}, goals: [], milestones: [], energy: {}, mood: {}, journal: [], attachments: [], notes: [], focus: [], reports: [], satisfaction: {}, offDays: {} });
export const newTask = (v: Partial<Task> = {}): Task => ({ id: uid(), title: "", notes: "", date: null, box: "inbox", period: null, time: null, minutes: null, deadline: null, categoryId: null, projectId: null, tags: [], priority: 0, subs: [], goalId: null, remind: null, sort: Date.now(), createdAt: new Date().toISOString(), doneOn: null, doneAt: null, trashedAt: null, archived: false, seriesId: null, ...v });
export const newHabit = (v: Partial<Habit> & { start: string }): Habit => ({ id: uid(), name: "", icon: "circle", categoryId: "health", type: "check", unit: "", step: 1, plans: [{ from: v.start, every: "day", days: EVERY_DAY, times: 1, target: 1 }], time: null, remind: false, end: null, goalId: null, notes: "", sort: Date.now(), archivedOn: null, pauses: [], trashedAt: null, ...v });
export const newGoal = (v: Partial<Goal> & { from: string }): Goal => ({ id: uid(), title: "", categoryId: "life", description: "", why: "", type: "steps", horizon: "year", parentId: null, start: 0, target: 100, current: 0, unit: "", due: null, perTask: 0, notes: "", history: [], doneOn: null, archivedOn: null, trashedAt: null, sort: Date.now(), ...v });
export const newEntry = (date: string): JournalEntry => { const now = new Date().toISOString(); return { id: uid(), date, title: "", html: "", answers: {}, tags: [], favorite: false, sleep: null, files: [], createdAt: now, updatedAt: now, trashedAt: null }; };

type Raw = Record<string, unknown>;
export class Unreadable extends Error {}
const str = (v: unknown, max = 4000): v is string => typeof v === "string" && v.length <= max, id = (v: unknown): v is string => typeof v === "string" && v.length > 0 && v.length <= 200, num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v), bool = (v: unknown): v is boolean => typeof v === "boolean";
const time = (v: unknown) => typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v), or = (f: (v: unknown) => boolean) => (v: unknown) => v === null || f(v), one = <T>(l: readonly T[]) => (v: unknown) => l.includes(v as T), list = (f: (v: unknown) => boolean) => (v: unknown) => Array.isArray(v) && v.every((x) => f(x)), obj = (v: unknown): v is Raw => !!v && typeof v === "object" && !Array.isArray(v);
const text = (v: unknown) => str(v, 200_000), day = isDay as (v: unknown) => boolean, color = (v: unknown) => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);
const rule = (v: unknown) => { const r = v as Rule; if (!obj(v)) return false; const n = (x: unknown) => num(x) && x >= 1 && x <= 999; return r.kind === "daily" || r.kind === "weekdays" || r.kind === "weekly" || r.kind === "monthly" || r.kind === "lastday" || (r.kind === "days" && num(r.days) && r.days > 0 && r.days <= EVERY_DAY) || ((r.kind === "every" || r.kind === "after") && n(r.n)) || (r.kind === "times" && n(r.n) && (r.per === "week" || r.per === "month")); };
const sub = (v: unknown) => obj(v) && id(v.id) && str(v.title) && bool(v.done);
const plan = (v: unknown) => obj(v) && isDay(v.from) && one(["day", "week", "month"])(v.every) && num(v.days) && num(v.times) && v.times >= 1 && num(v.target) && v.target > 0;
/** Reads a saved planner. Fields that make no sense fall back to their defaults; rows without the essentials are left out and counted. */
export function normalize(raw: unknown): { data: Data; dropped: number } {
  const out = emptyData(); let dropped = 0; if (!obj(raw)) return { data: out, dropped };
  const rows = <T extends { id: string }>(key: string, need: Record<string, (v: unknown) => boolean>, more: Record<string, (v: unknown) => boolean>, base: () => T): T[] | null => {
    const l = raw[key]; if (l === undefined) return null; if (!Array.isArray(l)) { dropped++; return null; } const seen = new Set<string>(), res: T[] = [];
    for (const r of l) { if (!obj(r) || !id(r.id) || seen.has(r.id) || !Object.entries(need).every(([k, f]) => f(r[k]))) { dropped++; continue; } seen.add(r.id); const b = base() as unknown as Raw; b.id = r.id; for (const k in need) b[k] = r[k]; for (const k in more) if (r[k] !== undefined && more[k]!(r[k])) b[k] = r[k]; res.push(b as unknown as T); }
    return res;
  };
  const table = <T>(key: string, okKey: (k: string) => boolean, ok: (v: unknown) => boolean): Record<string, T> => { const r = raw[key], res: Record<string, T> = {}; if (r === undefined) return res; if (!obj(r)) { dropped++; return res; } for (const k in r) if (okKey(k) && ok(r[k])) res[k] = r[k] as T; else dropped++; return res; };
  const pair = (k: string) => { const i = k.lastIndexOf("|"); return i > 0 && isDay(k.slice(i + 1)); };
  if (obj(raw.settings)) {
    const s = raw.settings, d = out.settings as unknown as Raw, f: Record<string, (v: unknown) => boolean> = { name: (v) => str(v, 80), tz: (v) => str(v, 80), dateFormat: one(["dmy", "mdy", "iso"]), clock: one(["12", "24"]), weekStart: one([0, 1, 6]), currency: (v) => typeof v === "string" && /^[A-Z]{3}$/.test(v), morning: time, afternoon: time, evening: time, notify: bool, dayReview: or(time), motion: one(["full", "calm", "off"]), field: one(["dusk", "ember", "slate"]), depth: (v) => num(v) && v >= 0.5 && v <= 1.3, phrases: list((v) => obj(v) && id(v.id) && str(v.text, 400)), phraseId: (v) => str(v, 200), pinned: bool, rotate: bool, hidden: list((v) => str(v, 40)), metrics: (v) => list((x) => str(x, 200))(v) && (v as unknown[]).length <= 8, wheel: one(["progress", "satisfaction"]), goodEnergy: (v) => num(v) && v >= 0 && v <= 100, focusMinutes: (v) => num(v) && v >= 1 && v <= 240, avatar: (v) => v === "" || (str(v, 120_000) && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v)), lang: one(["", "en", "ru"]), carry: bool, lockAway: bool };
    for (const k in f) if (s[k] !== undefined && f[k]!(s[k])) d[k] = s[k]; const o = out.settings, b = baseSettings();
    // Before there was a border for the morning, the evening began at 17:00 unless someone had moved it.
    if (s.morning === undefined && s.afternoon === "12:00" && s.evening === "17:00") o.evening = b.evening;
    if (!(o.morning < o.afternoon && o.afternoon < o.evening)) { o.morning = b.morning; if (!(o.morning < o.afternoon && o.afternoon < o.evening)) { o.afternoon = b.afternoon; o.evening = b.evening; } }
  }
  out.categories = rows<Category>("categories", { name: (v) => str(v, 80) }, { color, sort: num, sphere: bool, habits: bool, archived: bool }, () => cat("", "", PALETTE[0]!, 0, true, true)) ?? out.categories; const cats = new Set(out.categories.map((c) => c.id)), anyCat = out.categories[0]?.id ?? "life";
  out.projects = rows("projects", { name: (v) => str(v, 120) }, { sort: num, archived: bool }, () => ({ id: "", name: "", sort: 0, archived: false })) ?? [];
  const blueprint: Record<string, (v: unknown) => boolean> = { notes: text, period: or(one(PERIODS)), time: or(time), minutes: or((v) => num(v) && v > 0 && v <= 1440), categoryId: or(id), projectId: or(id), tags: list((v) => str(v, 60)), priority: one([0, 1, 2, 3]), goalId: or(id), remind: or((v) => num(v) && v >= 0) };
  out.tasks = rows<Task>("tasks", { title: str }, { ...blueprint, date: or(day), box: one<Box>(["inbox", "anytime", "someday"]), deadline: or(day), subs: list(sub), sort: num, createdAt: str, doneOn: or(day), doneAt: or(str), trashedAt: or(str), archived: bool, seriesId: or(id) }, () => newTask()) ?? [];
  out.series = (rows<Series>("series", { rule, from: day, base: (v) => obj(v) && str(v.title) }, { until: or(day), skips: list(day), madeTo: or(day) }, () => ({ id: "", rule: { kind: "daily" }, from: "", until: null, skips: [], base: null as never, madeTo: null })) ?? []).map((s) => { const b = s.base as unknown as Raw, t = newTask() as unknown as Raw, base: Raw = { title: b.title, subs: list(str)(b.subs) ? b.subs : [] }; for (const k in blueprint) base[k] = b[k] !== undefined && blueprint[k]!(b[k]) ? b[k] : t[k]; return { ...s, base: base as unknown as Series["base"] }; });
  out.habits = (rows<Habit>("habits", { name: (v) => str(v, 200), plans: (v) => list(plan)(v) && (v as unknown[]).length > 0, start: day }, { icon: (v) => str(v, 40), categoryId: id, type: one(HABIT_TYPES), unit: (v) => str(v, 40), step: (v) => num(v) && v > 0, time: or(time), remind: bool, end: or(day), goalId: or(id), notes: text, sort: num, archivedOn: or(day), trashedAt: or(str), pauses: list((v) => obj(v) && isDay(v.from) && (v.to === null || isDay(v.to))) }, () => newHabit({ start: "2000-01-01" })) ?? []).map((h) => (cats.has(h.categoryId) ? h : { ...h, categoryId: anyCat }));
  const known = new Set(out.habits.map((h) => h.id)); out.entries = table("entries", (k) => pair(k) && known.has(k.slice(0, k.lastIndexOf("|"))), (v) => num(v) && v > 0);
  out.goals = (rows<Goal>("goals", { title: str, from: day }, { categoryId: id, description: text, why: text, type: one(GOAL_TYPES), horizon: one(HORIZONS), parentId: or(id), start: num, target: num, current: num, unit: (v) => str(v, 40), due: or(day), perTask: num, notes: text, history: list((v) => obj(v) && isDay(v.at) && num(v.value) && str(v.note)), doneOn: or(day), archivedOn: or(day), trashedAt: or(str), sort: num }, () => newGoal({ from: "" })) ?? []).map((g) => (cats.has(g.categoryId) ? g : { ...g, categoryId: anyCat }));
  const goals = new Set(out.goals.map((g) => g.id)); out.milestones = rows<Milestone>("milestones", { goalId: (v) => goals.has(v as string), title: str }, { due: or(day), doneOn: or(day), sort: num }, () => ({ id: "", goalId: "", title: "", due: null, doneOn: null, sort: 0 })) ?? [];
  out.energy = table("energy", isDay, (v) => obj(v) && num(v.v) && v.v >= 0 && v.v <= 100 && list((x) => obj(x) && str(x.at) && num(x.v))(v.log)); out.mood = table("mood", isDay, (v) => num(v) && v >= 1 && v <= 5);
  out.journal = rows<JournalEntry>("journal", { date: day }, { title: (v) => str(v, 400), html: (v) => str(v, 2_000_000), answers: (v) => obj(v) && Object.values(v).every((x) => str(x, 20_000)), tags: list((v) => str(v, 60)), favorite: bool, sleep: or((v) => num(v) && v >= 0 && v <= 1440), files: list(id), createdAt: str, updatedAt: str, trashedAt: or(str) }, () => newEntry("")) ?? [];
  out.attachments = rows("attachments", { kind: one(["photo", "voice"]), type: (v) => str(v, 100) }, { size: num, createdAt: str, seconds: num }, () => ({ id: "", kind: "photo" as const, type: "", size: 0, createdAt: "" })) ?? [];
  out.notes = rows("notes", { text: str }, { kind: one(["thought", "idea", "note", "link"]), createdAt: str }, () => ({ id: "", text: "", kind: "thought" as const, createdAt: "" })) ?? [];
  out.focus = rows("focus", { date: day, minutes: (v) => num(v) && v >= 0 }, { taskId: or(id), title: str, startedAt: str, finished: bool, result: str }, () => ({ id: "", taskId: null, title: "", date: "", startedAt: "", minutes: 0, finished: true, result: "" })) ?? [];
  out.reports = rows("reports", { key: (v) => str(v, 60) }, { text: str, focus: list(str), updatedAt: str }, () => ({ id: "", key: "", text: "", focus: [], updatedAt: "" })) ?? [];
  out.satisfaction = table("satisfaction", pair, (v) => num(v) && v >= 0 && v <= 100); out.offDays = table("offDays", isDay, one(OFF_KINDS));
  return { data: out, dropped };
}
export interface Backup { app: string; version: number; savedAt: string; data: Partial<Data>; files?: Record<string, { type: string; base64: string }> }
export function readBackup(raw: unknown): { data: Data; dropped: number; files: Backup["files"] } {
  if (!obj(raw) || raw.app !== APP || !obj(raw.data)) throw new Unreadable("This is not a Project You backup."); if (!num(raw.version) || raw.version > VERSION) throw new Unreadable("This backup comes from a newer version.");
  const files: NonNullable<Backup["files"]> = {}; if (obj(raw.files)) for (const k in raw.files) { const f = raw.files[k]; if (obj(f) && str(f.type, 100) && typeof f.base64 === "string") files[k] = { type: f.type, base64: f.base64 }; }
  return { ...normalize(raw.data), files };
}
export const pick = (d: Data) => Object.fromEntries(KEYS.map((k) => [k, d[k]])) as unknown as Data;
