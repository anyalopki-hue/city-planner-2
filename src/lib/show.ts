import { addMonths, monthEnd, monthStart, range } from "./dates";
import { duration, money, monthName, num, t, weekdayName, word } from "./i18n.svelte";
import { metric, type Metric } from "./metrics";
import { store } from "./store.svelte";
import type { Data, Day } from "./types";
export const show = (m: Pick<Metric, "format">, n: number | null) => (n === null ? "–" : m.format === "money" ? money(Math.round(n), store.s.currency) : m.format === "percent" ? Math.round(n) + "%" : m.format === "minutes" ? duration(Math.round(n)) : num(n));
export const metricName = (m: Metric, n = m.value ?? 0) => m.name || (m.one ? word(n, m.one) : t(m.label));
/** The parts of a week, a month or a year that a chart draws side by side. */
export function parts(kind: "week" | "month" | "year", a: Day, b: Day): { label: string; a: Day; b: Day }[] {
  if (kind === "year") return Array.from({ length: 12 }, (_, i) => { const s = addMonths(monthStart(a), i); return { label: monthName(s).slice(0, 3), a: s, b: monthEnd(s) }; });
  return range(a, b).map((x) => ({ label: kind === "week" ? weekdayName(x) : String(+x.slice(8)), a: x, b: x }));
}
export const series = (d: Data, id: string, kind: "week" | "month" | "year", a: Day, b: Day, today: Day) => parts(kind, a, b).map((p) => ({ label: p.label, v: p.a > today ? null : metric(d, id, p.a, p.b < today ? p.b : today).value }));
