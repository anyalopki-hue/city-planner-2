import { addDays, daysBetween, range, spanOf, weekDays, weekStartOf } from "./dates";
import { goalAlive, valueAt } from "./goals";
import { doneOn } from "./habits";
import { alive, tasksOn } from "./tasks";
import type { Data, Day } from "./types";

export const mean = (l: number[]) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : null);
export const energyIn = (d: Data, a: Day, b: Day) => Object.entries(d.energy).filter(([k]) => k >= a && k <= b).sort(([x], [y]) => (x < y ? -1 : 1)).map(([day, e]) => ({ day, v: e.v }));
export const energyMean = (d: Data, a: Day, b: Day) => { const m = mean(energyIn(d, a, b).map((e) => e.v)); return m === null ? null : Math.round(m); };
export const doneTasks = (d: Data, a: Day, b: Day) => d.tasks.filter((t) => alive(t) && t.doneOn && t.doneOn >= a && t.doneOn <= b);
/** Goals finished between two dates. */
export const reached = (d: Data, a: Day, b: Day) => d.goals.filter((g) => !g.trashedAt && g.doneOn && g.doneOn >= a && g.doneOn <= b);
/** Put aside between two dates, over all goals about saving money. */
export const saved = (d: Data, a: Day, b: Day) => d.goals.filter((g) => goalAlive(g) && g.type === "money").reduce((n, g) => n + valueAt(d, g, b) - (g.from >= a ? g.start : valueAt(d, g, addDays(a, -1))), 0);
export const journalDays = (d: Data, a: Day, b: Day) => new Set(d.journal.filter((j) => !j.trashedAt && j.date >= a && j.date <= b).map((j) => j.date)).size;
export const focusSum = (d: Data, a: Day, b: Day) => d.focus.filter((f) => f.date >= a && f.date <= b).reduce((n, f) => n + f.minutes, 0);
export function habitDays(d: Data, id: string, a: Day, b: Day) { const h = d.habits.find((x) => x.id === id); if (!h) return 0; let n = 0; for (const k in d.entries) { const i = k.lastIndexOf("|"), at = k.slice(i + 1); if (at >= a && at <= b && k.slice(0, i) === id && doneOn(d.entries, h, at)) n++; } return n; }

export type Format = "number" | "money" | "percent" | "minutes";
export interface Metric { id: string; /** Words to translate; empty when `name` holds the user's own words. */ label: string; one?: string; name: string; format: Format; value: number | null }
/** One number of the "in numbers" panel, always counted from the planner itself. */
export function metric(d: Data, id: string, a: Day, b: Day): Metric {
  const m = (label: string, value: number | null, format: Format = "number", one?: string, name = ""): Metric => ({ id, label, value, format, name, ...(one ? { one } : {}) });
  if (id.startsWith("habit:")) return m("", habitDays(d, id.slice(6), a, b), "number", undefined, d.habits.find((h) => h.id === id.slice(6))?.name ?? "–");
  if (id.startsWith("goal:")) { const g = d.goals.find((x) => x.id === id.slice(5)); return m("", g ? valueAt(d, g, b) - (g.from >= a ? g.start : valueAt(d, g, addDays(a, -1))) : 0, g?.type === "money" ? "money" : g && (g.type === "manual" || g.type === "deadline") ? "percent" : "number", undefined, g ? g.unit || g.title : "–"); }
  switch (id) {
    case "tasks": return m("tasks done", doneTasks(d, a, b).length, "number", "task done"); case "goals": return m("goals reached", reached(d, a, b).length, "number", "goal reached"); case "saved": return m("saved", saved(d, a, b), "money");
    case "energyDays": return m("good-energy days", energyIn(d, a, b).filter((e) => e.v >= d.settings.goodEnergy).length, "number", "good-energy day"); case "journal": return m("days of journaling", journalDays(d, a, b), "number", "day of journaling");
    case "avgEnergy": return m("average energy", energyMean(d, a, b), "percent"); case "focus": return m("in focus", focusSum(d, a, b), "minutes");
    default: { let n = 0; for (const h of d.habits) n += habitDays(d, h.id, a, b); return m("habits kept", n, "number", "habit kept"); }
  }
}
export const metricIds = (d: Data) => ["tasks", "goals", "saved", "energyDays", "journal", "avgEnergy", "focus", "habits", ...d.habits.filter((h) => !h.archivedOn).map((h) => "habit:" + h.id), ...d.goals.filter((g) => goalAlive(g) && g.type !== "steps").map((g) => "goal:" + g.id)];

export interface DayBar { day: Day; done: number; total: number; share: number | null }
/** Tasks of each day of a week and how many of them are done. */
export function taskWeek(d: Data, day: Day, today: Day, ws: number) {
  const bars: DayBar[] = weekDays(day, ws).map((x) => { const l = tasksOn(d, x, today), done = l.filter((t) => t.doneOn).length; return { day: x, done, total: l.length, share: l.length ? done / l.length : null }; });
  const done = bars.reduce((n, b) => n + b.done, 0), total = bars.reduce((n, b) => n + b.total, 0); return { bars, done, total, share: total ? done / total : 0 };
}
export interface Line { id: string; name: string; color: string; points: number[] }
/** The chart has colours of its own: two categories never look alike there. */
export const LINES = ["#fde3c8", "#8fb4ec", "#ecb54b", "#9ed0a0", "#ea9076", "#c3b4dc", "#8fc3c0"];
/** How many habits of each category were done on each day. */
export function habitLines(d: Data, days: Day[], today: Day): Line[] {
  return d.categories.filter((c) => !c.archived && d.habits.some((h) => h.categoryId === c.id && !h.archivedOn)).sort((a, b) => a.sort - b.sort).map((c, i) => { const hs = d.habits.filter((h) => h.categoryId === c.id && !h.archivedOn); return { id: c.id, name: c.name, color: LINES[i % LINES.length]!, points: days.filter((x) => x <= today).map((x) => hs.filter((h) => doneOn(d.entries, h, x)).length) }; });
}
/** The weekday with the best energy of the last days, as in "best day Wed". */
export function bestDay(d: Data, a: Day, b: Day) { const l = energyIn(d, a, b); return l.length ? l.reduce((x, y) => (y.v >= x.v ? y : x)).day : null; }
export const previous = (kind: "week" | "month" | "year", d: Day, ws: number): [Day, Day] => spanOf(kind, addDays(spanOf(kind, d, ws)[0], -1), ws);
export const perfectDays = (d: Data, a: Day, b: Day, today: Day) => range(a, b < today ? b : today).filter((x) => { const l = d.tasks.filter((t) => alive(t) && t.date === x); return l.length > 0 && l.every((t) => t.doneOn); }).length;
export const weekIndex = (starts: Day[], day: Day, ws: number) => starts.indexOf(weekStartOf(day, ws));
export const daysLeft = (a: Day, b: Day) => daysBetween(a, b);
