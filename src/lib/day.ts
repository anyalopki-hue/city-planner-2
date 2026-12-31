import type { Day } from "./types";

const MS = 86_400_000;
export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const pad = (n: number) => String(n).padStart(2, "0");

/** Days are counted in UTC so that daylight saving can never add or drop one. */
const nums = new Map<Day, number>(), names = new Map<number, Day>();
/** Counting days happens thousands of times per change, so each date is worked out once. */
export const toNum = (d: Day) => { let n = nums.get(d); if (n === undefined) { n = Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / MS; if (nums.size > 20_000) nums.clear(); nums.set(d, n); } return n; };
export const fromNum = (n: number): Day => { let d = names.get(n); if (d === undefined) { d = new Date(n * MS).toISOString().slice(0, 10); if (names.size > 20_000) names.clear(); names.set(n, d); } return d; };
export const addDays = (d: Day, n: number) => fromNum(toNum(d) + n);
export const daysBetween = (a: Day, b: Day) => toNum(b) - toNum(a);
export const makeDay = (y: number, m: number, d: number): Day => `${y}-${pad(m)}-${pad(d)}`;
export const yearOf = (d: Day) => +d.slice(0, 4);
export const monthOf = (d: Day) => +d.slice(5, 7);
export const dayOf = (d: Day) => +d.slice(8, 10);
export const daysInMonth = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();
export const daysInYear = (y: number) => (daysInMonth(y, 2) === 29 ? 366 : 365);
/** Monday = 0, Sunday = 6. */
export const weekday = (d: Day) => (((toNum(d) + 3) % 7) + 7) % 7;
export const monthKey = (d: Day) => d.slice(0, 7);
export const shiftMonth = (key: string, by: number) => {
  const n = +key.slice(0, 4) * 12 + (+key.slice(5, 7) - 1) + by;
  return `${Math.floor(n / 12)}-${pad((n % 12) + 1)}`;
};
export const shortDate = (d: Day) => `${MONTHS[monthOf(d) - 1]!.slice(0, 3)} ${dayOf(d)}`;
export const longDate = (d: Day) => `${MONTHS[monthOf(d) - 1]} ${dayOf(d)}`;
/** The date it is right now in an IANA time zone. */
export const todayIn = (tz: string, now = new Date()): Day =>
  new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
export const isDay = (s: unknown): s is Day => typeof s === "string" && /^\d{4}-\d\d-\d\d$/.test(s) && fromNum(toNum(s)) === s;
export const mondayOf = (d: Day) => addDays(d, -weekday(d));
export const weekOf = (d: Day) => Array.from({ length: 7 }, (_, i) => addDays(mondayOf(d), i));
export const daysOfMonth = (key: string) => Array.from({ length: daysInMonth(+key.slice(0, 4), +key.slice(5, 7)) }, (_, i) => `${key}-${pad(i + 1)}`);
export const dayIndex = (d: Day) => toNum(d) - toNum(d.slice(0, 4) + "-01-01");
/** "Today", "Yesterday", "Tomorrow" or a short date, with the year when it is another one. */
export const nearDate = (d: Day, today: Day) => { const n = daysBetween(today, d); return n === 0 ? "Today" : n === 1 ? "Tomorrow" : n === -1 ? "Yesterday" : shortDate(d) + (yearOf(d) === yearOf(today) ? "" : `, ${yearOf(d)}`); };
/** Hours and minutes on the user's clock. */
export const clockIn = (tz: string, now = new Date()) => new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(now);
