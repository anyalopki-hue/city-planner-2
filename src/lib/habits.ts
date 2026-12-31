import { addDays, daysInMonth, monthEnd, monthOf, monthStart, range, weekday, weekStartOf, yearOf } from "./dates";
import { type Data, type Day, EVERY_DAY, type Habit, type HabitPlan } from "./types";

export const entryKey = (id: string, d: Day) => `${id}|${d}`;
/** The dates that have an entry, by habit. The entries are replaced as a whole on every change, so the list is made once for each state. */
const kept = new WeakMap<Data["entries"], Map<string, Day[]>>();
export function daysOf(e: Data["entries"], id: string): Day[] {
  let m = kept.get(e); if (!m) { m = new Map(); for (const k in e) { const i = k.lastIndexOf("|"), h = k.slice(0, i), l = m.get(h); if (l) l.push(k.slice(i + 1)); else m.set(h, [k.slice(i + 1)]); } kept.set(e, m); } return m.get(id) ?? [];
}
const there = new WeakMap<Habit[], Habit[]>();
/** Every habit that is not in the Trash. */
export const habitsOf = (d: Pick<Data, "habits">): Habit[] => { let l = there.get(d.habits); if (!l) there.set(d.habits, (l = d.habits.some((h) => h.trashedAt) ? d.habits.filter((h) => !h.trashedAt) : d.habits)); return l; };
export const planOn = (h: Habit, d: Day): HabitPlan => { if (h.plans.length === 1) return h.plans[0]!; let p = h.plans[0]!; for (const x of h.plans) if (x.from <= d && x.from >= p.from) p = x; return p; };
export const amountOn = (e: Data["entries"], h: Habit, d: Day) => e[entryKey(h.id, d)] ?? 0;
export const doneOn = (e: Data["entries"], h: Habit, d: Day) => amountOn(e, h, d) >= planOn(h, d).target;
export const pausedOn = (h: Habit, d: Day) => h.pauses.some((p) => p.from <= d && (!p.to || d <= p.to));
/** The habit exists on this date: started, not ended, not archived, not paused. */
export const livesOn = (h: Habit, d: Day) => !h.trashedAt && d >= h.start && (!h.end || d <= h.end) && (!h.archivedOn || d < h.archivedOn) && !pausedOn(h, d);
/** Planned for this very day. Days off count only when the habit was done anyway. */
export const plannedOn = (h: Habit, d: Day, off: Data["offDays"] = {}) => livesOn(h, d) && !off[d] && (planOn(h, d).every !== "day" || !!(planOn(h, d).days & (1 << weekday(d))));
export const bits = (n: number) => { let c = 0; for (; n; n &= n - 1) c++; return c; };
export interface Tally { done: number; goal: number; days: boolean[] }
/** How a week went: days done against the plan. "2 of 7", "1 of 3". */
export function weekTally(e: Data["entries"], h: Habit, start: Day, off: Data["offDays"] = {}): Tally {
  const days = Array.from({ length: 7 }, (_, i) => doneOn(e, h, addDays(start, i))), p = planOn(h, addDays(start, 6)); let done = days.filter(Boolean).length, goal = p.times;
  if (p.every === "day") goal = Array.from({ length: 7 }, (_, i) => addDays(start, i)).filter((d) => plannedOn(h, d, off)).length;
  if (p.every === "month") { const a = monthStart(addDays(start, 3)); done = range(a, monthEnd(a)).filter((d) => doneOn(e, h, d)).length; }
  return { done, goal, days };
}
export const met = (t: Tally) => t.goal > 0 && t.done >= t.goal;
/** Everything asked and everything done between two dates, never counting days that have not come yet, pauses or days off. Flexible plans ask for their share of the period. */
export function rate(data: Pick<Data, "entries" | "offDays">, h: Habit, a: Day, b: Day, today: Day) {
  let done = 0, asked = 0, count = 0, sum = 0; const last = b < today ? b : today;
  const flex = new Map<string, { done: number; live: number; days: number; times: number }>();
  for (const d of a <= last ? range(a < h.start ? h.start : a, last) : []) {
    const p = planOn(h, d), ok = doneOn(data.entries, h, d); sum += amountOn(data.entries, h, d); if (ok) count++;
    if (p.every === "day") { const planned = plannedOn(h, d, data.offDays); if (d === today && !ok) continue; if (planned || (ok && livesOn(h, d))) { asked++; if (ok) done++; } }
    else { const k = p.every + (p.every === "week" ? weekStartOf(d, 1) : d.slice(0, 7)), f = flex.get(k) ?? { done: 0, live: 0, days: p.every === "week" ? 7 : daysInMonth(yearOf(d), monthOf(d)), times: p.times }; if (livesOn(h, d) && !data.offDays[d]) f.live++; if (ok) f.done++; f.times = p.times; flex.set(k, f); }
  }
  for (const f of flex.values()) { const want = Math.floor((f.times * f.live) / f.days + 1e-9), w = Math.max(want, Math.min(f.done, f.times)); asked += w; done += Math.min(f.done, w); }
  return { done, asked, count, sum, percent: asked ? Math.round((done / asked) * 100) : null };
}
/** Runs of kept days, or of kept weeks and months for flexible plans. A day still going on never breaks a run. */
export function streaks(data: Pick<Data, "entries" | "offDays">, h: Habit, today: Day, ws = 1) {
  const every = planOn(h, today).every; let run = 0, best = 0;
  if (every === "day") for (const d of h.start <= today ? range(h.start, h.end && h.end < today ? h.end : today) : []) { if (doneOn(data.entries, h, d)) best = Math.max(best, ++run); else if (plannedOn(h, d, data.offDays) && d !== today) run = 0; }
  else {
    let s = every === "week" ? weekStartOf(h.start, ws) : monthStart(h.start);
    while (s <= today) { const e = every === "week" ? addDays(s, 6) : monthEnd(s), n = range(s, e).filter((d) => doneOn(data.entries, h, d)).length, live = range(s, e).some((d) => plannedOn(h, d, data.offDays)); if (n >= planOn(h, e).times) best = Math.max(best, ++run); else if (live && e < today) run = 0; s = addDays(e, 1); }
  }
  return { current: run, best, unit: every };
}
/** Habits to show on a date: planned ones, flexible ones, and anything already done. */
export const habitsOn = (d: Data, day: Day) => habitsOf(d).filter((h) => plannedOn(h, day) || (day >= h.start && amountOn(d.entries, h, day) > 0)).sort((a, b) => a.sort - b.sort);
export const active = (d: Data, day: Day) => habitsOf(d).filter((h) => !h.archivedOn && (!h.end || h.end >= day)).sort((a, b) => a.sort - b.sort);
/** Changes how often or how much from a date on; earlier days keep what they had. */
export const withPlan = (h: Habit, p: HabitPlan): Habit => { const same = (a: HabitPlan) => a.every === p.every && a.days === p.days && a.times === p.times && a.target === p.target; if (same(planOn(h, p.from))) return h; const plans = [...h.plans.filter((x) => x.from < p.from), p]; return { ...h, plans: h.plans.some((x) => x.from < p.from) ? plans : [{ ...p, from: h.start < p.from ? h.start : p.from }] }; };
export const everyday = (p: HabitPlan) => p.every === "day" && p.days === EVERY_DAY;
