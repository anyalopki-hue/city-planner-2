import { addDays, dayIndex, daysInMonth, daysInYear, fromNum, makeDay, monthOf, toNum, weekday, yearOf } from "./day";
import type { Day, Settings } from "./types";
export * from "./day";

export const range = (a: Day, b: Day): Day[] => { const out: Day[] = []; for (let n = toNum(a), e = toNum(b); n <= e; n++) out.push(fromNum(n)); return out; };
/** Days since the week began, for any first day of the week. */
export const sinceStart = (d: Day, ws: number) => (weekday(d) + 1 - ws + 7) % 7;
export const weekStartOf = (d: Day, ws: number) => addDays(d, -sinceStart(d, ws));
export const weekDays = (d: Day, ws: number) => { const s = weekStartOf(d, ws); return Array.from({ length: 7 }, (_, i) => addDays(s, i)); };
/** A week belongs to the year that holds its fourth day, as in ISO 8601. That gives 52 or 53 weeks. */
export function weeksOfYear(year: number, ws: number): Day[] {
  const first = weekStartOf(makeDay(year, 1, 4), ws), out: Day[] = [];
  for (let s = first; yearOf(addDays(s, 3)) === year; s = addDays(s, 7)) out.push(s);
  return out;
}
export const monthStart = (d: Day) => d.slice(0, 8) + "01";
export const monthEnd = (d: Day) => makeDay(yearOf(d), monthOf(d), daysInMonth(yearOf(d), monthOf(d)));
export const addMonths = (d: Day, n: number): Day => { const m = yearOf(d) * 12 + monthOf(d) - 1 + n, y = Math.floor(m / 12), k = (m % 12) + 1; return makeDay(y, k, Math.min(+d.slice(8), daysInMonth(y, k))); };
export type Span = "day" | "week" | "month" | "quarter" | "year";
/** First and last day of the period that holds this date. */
export function spanOf(kind: Span, d: Day, ws: number): [Day, Day] {
  if (kind === "day") return [d, d]; if (kind === "week") { const s = weekStartOf(d, ws); return [s, addDays(s, 6)]; }
  if (kind === "month") return [monthStart(d), monthEnd(d)]; if (kind === "year") return [`${d.slice(0, 4)}-01-01`, `${d.slice(0, 4)}-12-31`];
  const q = Math.floor((monthOf(d) - 1) / 3) * 3 + 1, s = makeDay(yearOf(d), q, 1); return [s, monthEnd(addMonths(s, 2))];
}
export const shiftSpan = (kind: Span, d: Day, by: number, ws: number): Day => (kind === "day" ? addDays(d, by) : kind === "week" ? addDays(weekStartOf(d, ws), by * 7) : addMonths(monthStart(d), by * (kind === "month" ? 1 : kind === "quarter" ? 3 : 12)));
export const minutesOf = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3, 5);
export const timeOf = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(Math.round(m) % 60).padStart(2, "0")}`;
/** The hours after midnight still belong to the evening. */
export const periodAt = (time: string, s: Pick<Settings, "morning" | "afternoon" | "evening">) => (time < s.morning ? "evening" : time < s.afternoon ? "morning" : time < s.evening ? "afternoon" : "evening") as "morning" | "afternoon" | "evening";
export const yearPart = (d: Day) => (dayIndex(d) + 1) / daysInYear(yearOf(d));
export const quarterOf = (d: Day) => Math.ceil(monthOf(d) / 3);
/** How much of the year is still ahead: days after today, and whole or begun weeks after this one. */
export const yearLeft = (d: Day, ws: number) => { const y = yearOf(d), w = weeksOfYear(y, ws), at = w.findIndex((s) => d >= s && d <= addDays(s, 6)), days = daysInYear(y) - dayIndex(d) - 1; return { days, week: at < 0 ? (d < w[0]! ? 1 : w.length) : at + 1, weeks: at < 0 ? (d < w[0]! ? w.length : 0) : w.length - at - 1, of: w.length }; };
