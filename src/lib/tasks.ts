import { addDays, dayOf, daysBetween, monthEnd, monthOf, monthStart, periodAt, range, weekday, weekStartOf } from "./dates";
import { newTask, uid } from "./doc";
import type { Blueprint, Data, Day, Period, Rule, Series, Settings, Task } from "./types";

export const alive = (t: Task) => !t.trashedAt && !t.archived;
export const open = (t: Task) => alive(t) && !t.doneOn;
const rank = { morning: 0, afternoon: 1, evening: 2 };
export const periodOf = (t: Pick<Task, "period" | "time">, s: Settings): Period => t.period ?? (t.time ? periodAt(t.time, s) : "morning");
export const inOrder = (a: Task, b: Task) => a.sort - b.sort || (a.createdAt < b.createdAt ? -1 : 1);
export const byTime = (s: Settings) => (a: Task, b: Task) => rank[periodOf(a, s)] - rank[periodOf(b, s)] || inOrder(a, b);

/** Does a repeating task fall on this date? Rules counted from "done" answer only through `madeTo` and the last completion. */
export function falls(s: Series, d: Day): boolean {
  if (d < s.from || (s.until && d > s.until) || s.skips.includes(d)) return false; const r = s.rule, w = weekday(d);
  switch (r.kind) {
    case "daily": case "times": return true; case "weekdays": return w < 5; case "days": return !!(r.days & (1 << w));
    case "every": return daysBetween(s.from, d) % r.n === 0; case "weekly": return w === weekday(s.from);
    case "monthly": return dayOf(d) === Math.min(dayOf(s.from), dayOf(monthEnd(d))); case "lastday": return d === monthEnd(d); case "after": return d === s.from;
  }
}
/** One fixed id for a series and a day: the same occurrence can never be made or done twice. */
export const occurrenceId = (s: Series, d: Day) => `${s.id}@${d}`;
export const occurrence = (s: Series, d: Day): Task => { const { subs, ...b } = s.base; return newTask({ ...b, tags: [...b.tags], subs: subs.map((title, i) => ({ id: `${s.id}-${i}`, title, done: false })), id: occurrenceId(s, d), date: d, box: "anytime", seriesId: s.id, sort: b.time ? +b.time.replace(":", "") : 5000, createdAt: `${d}T00:00:00.000Z` }); };
const doneIn = (tasks: Task[], s: Series, a: Day, b: Day) => tasks.filter((t) => t.seriesId === s.id && t.doneOn && t.doneOn >= a && t.doneOn <= b).length;
/** Turns what is due up to today into real tasks. An older copy nobody finished gives way to the new one, so habits of the calendar never pile up. */
export function roll(d: Data, today: Day): Partial<Data> | null {
  let tasks = d.tasks, changed = false; const series = d.series.map((s) => {
    if (s.madeTo && s.madeTo >= today) return s; if (s.from > today) return s;
    let due: Day | null = null; const from = s.madeTo ? addDays(s.madeTo, 1) : s.from;
    if (s.rule.kind === "after") { const mine = tasks.filter((t) => t.seriesId === s.id && !t.trashedAt); if (!mine.some((t) => !t.doneOn)) { const last = mine.map((t) => t.doneOn!).sort().at(-1); const next = last ? addDays(last, s.rule.n) : s.from; if (next <= today && (!s.until || next <= s.until)) due = next < s.from ? s.from : next; } }
    else if (s.rule.kind === "times") { const a = s.rule.per === "week" ? weekStartOf(today, 1) : monthStart(today); if (falls(s, today) && doneIn(tasks, s, a, today) < s.rule.n) due = today; }
    else for (const x of range(daysBetween(from, today) > 400 ? addDays(today, -400) : from, today)) if (falls(s, x)) due = x;
    if (due) { const id = occurrenceId(s, due); if (!tasks.some((t) => t.id === id)) { tasks = [...tasks.filter((t) => !(t.seriesId === s.id && !t.doneOn && !t.trashedAt && (t.date ?? "") < due!)), occurrence(s, due)]; changed = true; } }
    changed = true; return { ...s, madeTo: today };
  });
  return changed ? { tasks, series } : null;
}
/** Days to come of a repeating task are only drawn, not stored, until someone touches them. */
export function preview(d: Data, day: Day, today: Day): Task[] {
  if (day <= today) return []; return d.series.filter((s) => s.rule.kind !== "times" && s.rule.kind !== "after" && falls(s, day) && !d.tasks.some((t) => t.id === occurrenceId(s, day))).map((s) => occurrence(s, day));
}
export const tasksOn = (d: Data, day: Day, today: Day): Task[] => [...d.tasks.filter((t) => alive(t) && t.date === day), ...preview(d, day, today)].sort(byTime(d.settings));
export const overdue = (d: Data, today: Day) => d.tasks.filter((t) => open(t) && ((t.date && t.date < today) || (t.deadline && t.deadline < today))).sort((a, b) => ((a.date ?? a.deadline)! < (b.date ?? b.deadline)! ? -1 : 1));
/** Only for those who asked for it: what was left open moves to the new day. A repeating task has its own day already. */
export const carry = (d: Data, today: Day): Partial<Data> | null => { const late = (t: Task) => open(t) && !t.seriesId && !!t.date && t.date < today; return d.tasks.some(late) ? { tasks: d.tasks.map((t) => (late(t) ? { ...t, date: today } : t)) } : null; };
export const blueprint = (t: Task): Blueprint => ({ title: t.title, notes: t.notes, period: t.period, time: t.time, minutes: t.minutes, categoryId: t.categoryId, projectId: t.projectId, tags: t.tags, priority: t.priority, goalId: t.goalId, remind: t.remind, subs: t.subs.map((s) => s.title) });
/** Makes a task repeat, starting with itself. */
export function toSeries(t: Task, rule: Rule, from: Day): { series: Series; task: Task } { const series: Series = { id: uid(), rule, from, until: null, skips: [], base: blueprint(t), madeTo: null }; return { series: { ...series, madeTo: from }, task: { ...t, id: occurrenceId(series, from), date: from, seriesId: series.id } }; }

export const VIEWS = ["inbox", "today", "tomorrow", "upcoming", "week", "month", "anytime", "someday", "overdue", "completed", "trash"] as const;
export type View = (typeof VIEWS)[number];
export interface Filter { text: string; category: string; project: string; tag: string; priority: boolean; sort: "plan" | "title" | "priority" | "created" }
export const noFilter = (): Filter => ({ text: "", category: "", project: "", tag: "", priority: false, sort: "plan" });
export function viewTasks(d: Data, v: View, today: Day, ws: number): Task[] {
  const l = d.tasks, days = (a: Day, b: Day) => range(a, b).flatMap((x) => tasksOn(d, x, today).filter((t) => !t.doneOn));
  switch (v) {
    case "inbox": return l.filter((t) => open(t) && !t.date && t.box === "inbox").sort(inOrder); case "anytime": return l.filter((t) => open(t) && !t.date && t.box === "anytime").sort(inOrder); case "someday": return l.filter((t) => open(t) && !t.date && t.box === "someday").sort(inOrder);
    case "today": return days(today, today); case "tomorrow": return days(addDays(today, 1), addDays(today, 1)); case "upcoming": return days(addDays(today, 1), addDays(today, 30));
    case "week": { const s = weekStartOf(today, ws); return days(s, addDays(s, 6)); } case "month": return days(monthStart(today), monthEnd(today)); case "overdue": return overdue(d, today);
    case "completed": return l.filter((t) => alive(t) && t.doneOn).sort((a, b) => ((a.doneAt ?? a.doneOn)! < (b.doneAt ?? b.doneOn)! ? 1 : -1)); case "trash": return l.filter((t) => t.trashedAt).sort((a, b) => (a.trashedAt! < b.trashedAt! ? 1 : -1));
  }
}
export function filterTasks(l: Task[], f: Filter): Task[] {
  const q = f.text.trim().toLowerCase(), r = l.filter((t) => (!q || t.title.toLowerCase().includes(q) || t.notes.toLowerCase().includes(q) || t.tags.some((x) => x.toLowerCase().includes(q))) && (!f.category || t.categoryId === f.category) && (!f.project || t.projectId === f.project) && (!f.tag || t.tags.includes(f.tag)) && (!f.priority || t.priority > 0));
  return f.sort === "plan" ? r : [...r].sort(f.sort === "title" ? (a, b) => a.title.localeCompare(b.title) : f.sort === "priority" ? (a, b) => b.priority - a.priority : (a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}
export const monthOfDay = monthOf;
