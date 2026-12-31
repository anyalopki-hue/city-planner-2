import { addDays, addMonths, daysBetween, periodAt, weekDays } from "./dates";
import { forecast, goalAlive, progressAt } from "./goals";
import { active, met, plannedOn, doneOn, weekTally, habitsOf } from "./habits";
import { energyIn, mean } from "./metrics";
import { inOrder, open, overdue, periodOf, tasksOn } from "./tasks";
import type { Data, Day, Task } from "./types";

/** A change that is only offered. It happens after the user agrees to it. */
export interface Move { id: string; title: string; from: Day | null; to: Day; why: "energy" | "overdue" | "full" | "free" }
export const load = (l: Task[]) => l.filter((t) => !t.doneOn).reduce((n, t) => n + (t.minutes ?? 30), 0);
/** How much fits into a day: from three hours on a day without strength to eight on the best one. */
export const room = (energy: number | null) => (energy === null ? 360 : Math.round(180 + (energy / 100) * 300));
/** The usual energy of a weekday, from the last twelve weeks; the overall mean when that weekday was never noted. */
export function usual(d: Data, day: Day, today: Day): number | null { const l: number[] = []; for (let k = 1; k <= 12; k++) { const e = d.energy[addDays(day, -7 * k)]; if (e && addDays(day, -7 * k) <= today) l.push(e.v); } const m = mean(l) ?? mean(energyIn(d, addMonths(today, -2), today).map((e) => e.v)); return m === null ? null : Math.round(m); }
/** What suits this hour and this much energy. */
export function now(d: Data, today: Day, clock: string): Task[] {
  const e = d.energy[today]?.v ?? 60, p = periodAt(clock, d.settings), late = new Set(overdue(d, today).map((t) => t.id)), l = [...tasksOn(d, today, today).filter(open), ...overdue(d, today).filter((t) => t.date !== today)];
  const score = (t: Task) => { const m = t.minutes ?? 30; let s = t.priority * 20 + (late.has(t.id) ? 12 : 0) + (t.deadline && t.deadline <= addDays(today, 1) ? 40 : 0); if (t.date === today && periodOf(t, d.settings) === p) s += 25; if (t.time) { const [h, k] = [t.time, clock].map((x) => +x.slice(0, 2) * 60 + +x.slice(3)) as [number, number]; s += Math.abs(h - k) < 60 ? 45 : h > k ? -25 : 0; } return s + (e <= 40 ? -m / 3 : e >= 75 ? m / 6 : 0); };
  return [...new Map(l.map((t) => [t.id, t])).values()].sort((a, b) => score(b) - score(a) || inOrder(a, b)).slice(0, 3);
}
/** Moves for today: late tasks come in while there is room, and what does not fit goes to tomorrow. Tasks with a time, a high priority or a near deadline stay. */
export function planDay(d: Data, today: Day): Move[] {
  const e = d.energy[today]?.v ?? usual(d, today, today), max = room(e), mine = tasksOn(d, today, today).filter(open), out: Move[] = []; let sum = load(mine);
  const loose = mine.filter((t) => !t.time && t.priority < 3 && !(t.deadline && t.deadline <= addDays(today, 1))).sort((a, b) => a.priority - b.priority || (b.minutes ?? 30) - (a.minutes ?? 30));
  for (const t of loose) { if (sum <= max || mine.length - out.length <= 1) break; out.push({ id: t.id, title: t.title, from: today, to: addDays(today, 1), why: "energy" }); sum -= t.minutes ?? 30; }
  if (!out.length) for (const t of overdue(d, today).filter((x) => x.date && x.date < today)) { const m = t.minutes ?? 30; if (sum + m > max) continue; sum += m; out.push({ id: t.id, title: t.title, from: t.date, to: today, why: "overdue" }); }
  return out;
}
/** Evens out the rest of a week: from days that hold too much to days that have room and usually more energy. */
export function planWeek(d: Data, days: Day[], today: Day): Move[] {
  const left = days.filter((x) => x >= today), st = left.map((x) => { const l = tasksOn(d, x, today).filter(open); return { x, l, sum: load(l), max: room(x === today ? (d.energy[x]?.v ?? usual(d, x, today)) : usual(d, x, today)) }; }), out: Move[] = [];
  const put = (t: Task, from: Day | null, why: Move["why"]) => { const m = t.minutes ?? 30, to = st.filter((s) => s.x !== from && s.sum + m <= s.max && (!t.deadline || s.x <= t.deadline)).sort((a, b) => b.max - b.sum - (a.max - a.sum))[0]; if (!to) return false; to.sum += m; out.push({ id: t.id, title: t.title, from, to: to.x, why }); return true; };
  for (const s of st) for (const t of [...s.l].filter((x) => !x.time && x.priority < 3 && !x.seriesId).sort((a, b) => a.priority - b.priority || (b.minutes ?? 30) - (a.minutes ?? 30))) { if (s.sum <= s.max) break; if (put(t, s.x, "full")) s.sum -= t.minutes ?? 30; }
  for (const t of overdue(d, today).filter((x) => x.date && x.date < today)) put(t, t.date, "overdue"); return out;
}
export interface Look { done: number; total: number; late: number; habits: number; planned: number; energy: number | null; slow: { id: string; title: string; date: Day }[]; missed: { id: string; name: string; done: number; goal: number }[]; full: { day: Day; minutes: number }[] }
/** A short look at the week, only from what is in the planner. */
export function lookWeek(d: Data, today: Day, ws: number): Look {
  const days = weekDays(today, ws), all = days.flatMap((x) => tasksOn(d, x, today)), past = days.filter((x) => x <= today); let habits = 0, planned = 0; for (const h of habitsOf(d)) for (const x of past) if (plannedOn(h, x, d.offDays) && h.plans.every((p) => p.every === "day")) { planned++; if (doneOn(d.entries, h, x)) habits++; }
  const e = mean(energyIn(d, days[0]!, today).map((x) => x.v));
  return { done: all.filter((t) => t.doneOn).length, total: all.length, late: overdue(d, today).length, habits, planned, energy: e === null ? null : Math.round(e), slow: d.goals.filter((g) => goalAlive(g) && !g.doneOn).flatMap((g) => { const f = forecast(d, g, today); return f?.late ? [{ id: g.id, title: g.title, date: f.date }] : []; }).slice(0, 3), missed: active(d, today).map((h) => ({ h, t: weekTally(d.entries, h, days[0]!, d.offDays) })).filter(({ t }) => t.goal > 0 && !met(t)).map(({ h, t }) => ({ id: h.id, name: h.name, done: t.done, goal: t.goal })).sort((a, b) => a.done / a.goal - b.done / b.goal).slice(0, 3), full: days.filter((x) => x >= today).map((day) => ({ day, minutes: load(tasksOn(d, day, today)) })).filter((x) => x.minutes > room(usual(d, x.day, today))) };
}
/** Even steps from now to the end of a goal, one for each week or month that is left. */
export function steps(d: Data, id: string, today: Day): { date: Day; share: number }[] {
  const g = d.goals.find((x) => x.id === id); if (!g?.due || g.due <= today) return []; const p = progressAt(d, g, today), n = daysBetween(today, g.due), k = Math.max(1, Math.min(6, Math.round(n / (n > 70 ? 30 : 7)))); return Array.from({ length: k }, (_, i) => ({ date: addDays(today, Math.round((n * (i + 1)) / k)), share: p + ((1 - p) * (i + 1)) / k }));
}

