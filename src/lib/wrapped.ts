import { addDays, addMonths, monthEnd, range, type Span, spanOf, weekday, weeksOfYear, yearOf } from "./dates";
import { balance, goalAlive, progressAt, spheres } from "./goals";
import { active, plannedOn, rate, streaks, doneOn, habitsOf } from "./habits";
import { count, date, duration, money, monthName, monthYear, num, t, weekdayName } from "./i18n.svelte";
import { doneTasks, energyIn, energyMean, focusSum, habitDays, journalDays, mean, perfectDays, reached, saved } from "./metrics";
import { tasksOn } from "./tasks";
import type { Data, Day } from "./types";

export type Kind = Extract<Span, "day" | "week" | "month" | "year">;
export type Chart =
  | { kind: "bars" | "line"; labels: string[]; values: (number | null)[]; max: number; unit: "%" | "" } | { kind: "ring"; share: number } | { kind: "list"; rows: { name: string; note: string; share: number | null }[] }
  | { kind: "weeks"; values: (number | null)[]; now: number } | { kind: "wheel"; parts: { name: string; v: number; color: string }[] };
export interface Slide { id: string; kicker: string; big: string; line: string; chart?: Chart; foot?: string }

export const spanName = (k: Kind, a: Day, b: Day, s: Data["settings"]) => (k === "day" ? `${weekdayName(a, "long")}, ${date(a, s)}` : k === "week" ? `${date(a, s)} – ${date(b, s)}` : k === "month" ? monthYear(a) : a.slice(0, 4));
/** The earliest day that anything was noted on; "" for an empty planner. */
export function firstDay(d: Data): Day | "" { let a = ""; const see = (x: string | null | undefined) => { if (x && (!a || x < a)) a = x; }; for (const t of d.tasks) see(t.doneOn); for (const x of Object.keys(d.energy)) see(x); for (const k of Object.keys(d.entries)) see(k.slice(-10)); for (const j of d.journal) see(j.date); return a; }
/** Is there anything to tell about these days? */
export const told = (d: Data, a: Day, b: Day) => { const r = (x: string | null | undefined) => !!x && x >= a && x <= b; return d.tasks.some((t) => r(t.doneOn)) || Object.keys(d.energy).some(r) || Object.keys(d.entries).some((k) => r(k.slice(-10))) || d.journal.some((j) => r(j.date)); };
/** Splits a period into the parts that a chart shows side by side. */
function cells(k: Kind, a: Day, b: Day): { label: string; a: Day; b: Day }[] {
  if (k === "year") return Array.from({ length: 12 }, (_, i) => { const s = addMonths(a, i); return { label: monthName(s).slice(0, 1), a: s, b: monthEnd(s) }; });
  return range(a, b).map((x) => ({ label: k === "week" ? weekdayName(x).slice(0, 2) : +x.slice(8) % 5 === 0 || x.endsWith("-01") ? String(+x.slice(8)) : "", a: x, b: x }));
}
const before = (now: number, was: number, unit: (n: number) => string) => (now === was ? t("As many as the time before.") : t(now > was ? "{n} more than the time before." : "{n} fewer than the time before.", { n: unit(Math.abs(now - was)) }));
/** The story of a period. A part without data is left out instead of being filled with zeros. */
export function story(d: Data, k: Kind, day: Day, today: Day): Slide[] {
  const s = d.settings, ws = s.weekStart, [a, z] = spanOf(k, day, ws), b = z < today ? z : today, [pa, pb] = spanOf(k, addDays(a, -1), ws), out: Slide[] = [], name = spanName(k, a, z, s), parts = cells(k, a, z), tasks = doneTasks(d, a, b), hadBefore = doneTasks(d, pa, pb).length > 0;
  const energy = energyMean(d, a, b), kept = habitsOf(d).reduce((n, h) => n + habitDays(d, h.id, a, b), 0), goals = reached(d, a, b), put = saved(d, a, b), focus = focusSum(d, a, b), days = journalDays(d, a, b);
  const facts = [tasks.length ? count(tasks.length, "task done") : "", kept ? count(kept, "habit kept") : "", goals.length ? count(goals.length, "goal reached") : "", put > 0 ? t("{n} saved", { n: money(Math.round(put), s.currency) }) : "", days ? count(days, "day of journaling") : ""].filter(Boolean);
  out.push({ id: "open", kicker: t({ day: "The day", week: "The week", month: "The month", year: "The year" }[k]), big: name, line: facts.length ? facts.join("\n") : t("Nothing was noted in this time.") }); if (!facts.length && energy === null) return out;

  if (k === "day") {
    const all = tasksOn(d, a, today), done = all.filter((x) => x.doneOn), hs = habitsOf(d).filter((h) => plannedOn(h, a, d.offDays) || doneOn(d.entries, h, a));
    if (all.length) out.push({ id: "tasks", kicker: t("Tasks"), big: t("{a} of {b}", { a: done.length, b: all.length }), line: done.length === all.length ? t("Everything planned is done.") : t("{n} left open.", { n: count(all.length - done.length, "task") }), chart: { kind: "list", rows: all.slice(0, 8).map((x) => ({ name: x.title, note: x.doneOn ? "✓" : "", share: null })) } });
    if (hs.length) { const n = hs.filter((h) => doneOn(d.entries, h, a)); out.push({ id: "habits", kicker: t("Habits"), big: t("{a} of {b}", { a: n.length, b: hs.length }), line: n.length ? n.slice(0, 6).map((h) => h.name).join(", ") : t("None on this day."), chart: { kind: "ring", share: n.length / hs.length } }); }
    const e = d.energy[a]; if (e) { const week = range(addDays(a, -6), a); out.push({ id: "energy", kicker: t("Energy"), big: `${e.v}%`, line: t("The last seven days"), chart: { kind: "bars", labels: week.map((x) => weekdayName(x).slice(0, 2)), values: week.map((x) => d.energy[x]?.v ?? null), max: 100, unit: "%" } }); }
    const next = tasksOn(d, addDays(a, 1), today).filter((x) => !x.doneOn); if (next.length) out.push({ id: "next", kicker: t("Tomorrow"), big: count(next.length, "task"), line: t("Already on the list"), chart: { kind: "list", rows: next.slice(0, 7).map((x) => ({ name: x.title, note: x.time ?? "", share: null })) } }); return out;
  }
  if (tasks.length) {
    const v = parts.map((p) => (p.a > today ? null : tasks.filter((x) => x.doneOn! >= p.a && x.doneOn! <= p.b).length)), full = perfectDays(d, a, b, today); out.push({ id: "tasks", kicker: t("Tasks"), big: num(tasks.length), line: [t("done"), hadBefore ? before(tasks.length, doneTasks(d, pa, pb).length, num) : ""].filter(Boolean).join(". ").replace(/\.\./g, "."), chart: { kind: "bars", labels: parts.map((p) => p.label), values: v, max: Math.max(1, ...v.map((x) => x ?? 0)), unit: "" }, ...(full ? { foot: t("{n} with everything done", { n: count(full, "day") }) } : {}) });
    const by = Array.from({ length: 7 }, () => 0); for (const x of tasks) by[weekday(x.doneOn!)]!++; const top = by.indexOf(Math.max(...by)); if (k !== "week") out.push({ id: "weekday", kicker: t("Your strongest day"), big: weekdayName(addDays("2026-01-05", top), "long"), line: t("{n} were finished on this weekday", { n: count(by[top]!, "task") }), chart: { kind: "bars", labels: by.map((_, i) => weekdayName(addDays("2026-01-05", i)).slice(0, 2)), values: by, max: Math.max(...by), unit: "" } });
  }
  const best = active(d, b).concat(habitsOf(d).filter((h) => h.archivedOn && h.archivedOn > a)).map((h) => ({ h, r: rate(d, h, a, b, today), n: habitDays(d, h.id, a, b) })).filter((x) => x.n > 0).map((x) => ({ ...x, p: x.r.percent === null ? null : x.r.percent / 100 })).sort((x, y) => (y.p ?? 0) - (x.p ?? 0) || y.n - x.n);
  if (best.length) { const l = streaks(d, best[0]!.h, today, ws); out.push({ id: "habits", kicker: t("Habits"), big: best[0]!.h.name, line: t("was the steadiest, {n}", { n: count(best[0]!.n, "day") }), chart: { kind: "list", rows: best.slice(0, 7).map((x) => ({ name: x.h.name, note: x.p === null ? String(x.n) : `${Math.round(x.p * 100)}%`, share: x.p })) }, ...(l.best > 2 && k !== "week" ? { foot: t("Longest run: {n}", { n: count(l.best, l.unit) }) } : {}) }); }
  if (energy !== null) {
    const l = energyIn(d, a, b), top = l.reduce((x, y) => (y.v > x.v ? y : x)), was = energyMean(d, pa, pb), foot = t("Best day: {day}, {n}%", { day: `${weekdayName(top.day)}, ${date(top.day, s)}`, n: top.v }), line = was === null ? t("on average") : was === energy ? t("on average, as before") : t(energy > was ? "on average, {n} points higher than before" : "on average, {n} points lower than before", { n: Math.abs(energy - was) });
    if (k === "year") { const w = weeksOfYear(yearOf(a), ws); out.push({ id: "energy", kicker: t("Energy"), big: `${energy}%`, line, foot, chart: { kind: "weeks", values: w.map((x) => mean(range(x, addDays(x, 6)).flatMap((y) => (d.energy[y] ? [d.energy[y].v] : [])))), now: w.findIndex((x) => x <= today && today <= addDays(x, 6)) } }); }
    else out.push({ id: "energy", kicker: t("Energy"), big: `${energy}%`, line, foot, chart: { kind: k === "week" ? "bars" : "line", labels: parts.map((p) => p.label), values: parts.map((p) => energyMean(d, p.a, p.b)), max: 100, unit: "%" } });
  }
  const moved = d.goals.filter((g) => goalAlive(g) && !g.parentId).map((g) => ({ g, now: progressAt(d, g, b), was: g.from > a ? 0 : progressAt(d, g, addDays(a, -1)) })).filter((x) => x.now - x.was > 0.004).sort((x, y) => y.now - y.was - (x.now - x.was));
  if (goals.length || moved.length) out.push({ id: "goals", kicker: t("Goals"), big: goals.length ? count(goals.length, "goal reached") : count(moved.length, "goal moved"), line: goals.length ? goals.map((g) => g.title).slice(0, 3).join(", ") : t("These came closer:"), ...(moved.length ? { chart: { kind: "list", rows: moved.slice(0, 7).map((x) => ({ name: x.g.title, note: `+${Math.round((x.now - x.was) * 100)}%`, share: x.now })) } as Chart } : {}) });
  if (put > 0) { const v = parts.map((p) => (p.a > today ? null : Math.max(0, saved(d, p.a, p.b < b ? p.b : b)))); out.push({ id: "saved", kicker: t("Money"), big: money(Math.round(put), s.currency), line: t("put aside"), ...(k === "week" ? {} : { chart: { kind: "bars", labels: parts.map((p) => p.label), values: v, max: Math.max(1, ...v.map((x) => x ?? 0)), unit: "" } as Chart }) }); }
  if (focus) out.push({ id: "focus", kicker: t("Focus"), big: duration(focus), line: t("of quiet work in {n}", { n: count(d.focus.filter((f) => f.date >= a && f.date <= b).length, "block") }) });
  if (k !== "week" && spheres(d).length > 2 && balance(d, b).some((x) => x.value > 0)) { const l = balance(d, b), top = l.reduce((x, y) => (y.value > x.value ? y : x)), low = l.filter((x) => x.goals.length).reduce((x, y) => (y.value < x.value ? y : x)); out.push({ id: "balance", kicker: t("Life Balance"), big: t(top.cat.name), line: low === top ? t("is furthest along") : t("is furthest along. {name} waits for you.", { name: t(low.cat.name) }), chart: { kind: "wheel", parts: l.map((x) => ({ name: t(x.cat.name), v: x.value, color: x.cat.color })) } }); }
  return out;
}
