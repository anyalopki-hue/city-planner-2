import { addDays, daysBetween, yearOf } from "./dates";
import { amountOn, doneOn } from "./habits";
import type { Category, Data, Day, Goal } from "./types";

const clamp = (n: number) => Math.max(0, Math.min(1, n));
export const goalAlive = (g: Goal) => !g.trashedAt && !g.archivedOn;
export const milestonesOf = (d: Data, id: string) => d.milestones.filter((m) => m.goalId === id).sort((a, b) => a.sort - b.sort);
export const stagesOf = (d: Data, id: string) => d.goals.filter((g) => g.parentId === id && !g.trashedAt).sort((a, b) => a.sort - b.sort);
/** The number a goal stood at on a date. Regular goals count the days of their linked habits. */
export function valueAt(d: Data, g: Goal, day: Day): number {
  if (g.type === "steps") return milestonesOf(d, g.id).filter((m) => m.doneOn && m.doneOn <= day).length;
  if (g.type === "regular") { const end = g.due && g.due < day ? g.due : day; let n = 0; for (const h of d.habits) if (h.goalId === g.id) for (const k in d.entries) { const i = k.lastIndexOf("|"), at = k.slice(i + 1); if (k.slice(0, i) === h.id && at >= g.from && at <= end && doneOn(d.entries, h, at)) n++; } return n; }
  let v = g.start, at = ""; for (const x of g.history) if (x.at <= day && x.at >= at) { v = x.value; at = x.at; } return at ? v : g.history.length ? g.start : g.current;
}
export const goalTotal = (d: Data, g: Goal) => (g.type === "steps" ? milestonesOf(d, g.id).length : g.target);
/** 0–1. Finished linked tasks count only when the goal itself says how much one of them adds. */
export function progressAt(d: Data, g: Goal, day: Day): number {
  if (g.doneOn && g.doneOn <= day) return 1; const v = valueAt(d, g, day), total = goalTotal(d, g); if (g.type === "steps" || g.type === "regular") return total ? clamp(v / total) : 0; return total === g.start ? 0 : clamp((v - g.start) / (total - g.start));
}
export const yearGoals = (d: Data, year: number, cat?: string) => d.goals.filter((g) => goalAlive(g) && !g.parentId && (g.horizon === "year" || g.horizon === "custom") && yearOf(g.from) <= year && (!g.due || yearOf(g.due) >= year) && (!cat || g.categoryId === cat)).sort((a, b) => a.sort - b.sort);
export interface Sphere { cat: Category; goals: Goal[]; value: number }
export const spheres = (d: Data) => d.categories.filter((c) => c.sphere && !c.archived).sort((a, b) => a.sort - b.sort);
export function balance(d: Data, day: Day): Sphere[] { return spheres(d).map((cat) => { const goals = yearGoals(d, yearOf(day), cat.id); return { cat, goals, value: goals.length ? goals.reduce((n, g) => n + progressAt(d, g, day), 0) / goals.length : 0 }; }); }
export function satisfactionAt(d: Data, cat: string, day: Day): number | null { let best = "", v: number | null = null; for (const k in d.satisfaction) { const i = k.lastIndexOf("|"), at = k.slice(i + 1); if (k.slice(0, i) === cat && at <= day && at >= best) { best = at; v = d.satisfaction[k]!; } } return v; }
/** The date the goal would be reached at the pace so far, or null while there is no pace yet. */
export function forecast(d: Data, g: Goal, today: Day): { date: Day; late: boolean } | null {
  const p = progressAt(d, g, today), days = daysBetween(g.from, today); if (g.doneOn || p <= 0 || p >= 1 || days < 3) return null; const left = Math.ceil((days / p) * (1 - p)); if (left > 3650) return null; const date = addDays(today, left); return { date, late: !!g.due && date > g.due };
}
export const linkedTasks = (d: Data, id: string) => d.tasks.filter((t) => t.goalId === id && !t.trashedAt);
export const linkedHabits = (d: Data, id: string) => d.habits.filter((h) => h.goalId === id);
export const habitSum = (d: Data, id: string, day: Day) => linkedHabits(d, id).reduce((n, h) => n + amountOn(d.entries, h, day), 0);
