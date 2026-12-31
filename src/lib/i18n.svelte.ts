import { RU, RU_PLURAL } from "./ru";
import type { Day, Settings } from "./types";

export type Lang = "en" | "ru";
export const LANGS: { id: Lang; name: string }[] = [{ id: "en", name: "English" }, { id: "ru", name: "Русский" }];
const now = $state<{ lang: Lang }>({ lang: "en" });
export const lang = () => now.lang;
export const setLang = (l: Lang) => { now.lang = l; document.documentElement.lang = l; };
const fill = (s: string, v?: Record<string, string | number>) => (v ? s.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? "")) : s);
/** English is the key; a missing translation shows the English words instead of nothing. */
export const t = (en: string, v?: Record<string, string | number>) => fill(now.lang === "ru" ? (RU[en] ?? en) : en, v);
const ODD: Record<string, string> = { "goal moved": "goals moved", "good-energy day": "good-energy days", "day of journaling": "days of journaling", "goal reached": "goals reached", "task done": "tasks done", "habit kept": "habits kept", entry: "entries", glass: "glasses" };
const ruForm = (n: number) => { const a = Math.abs(n) % 100, b = a % 10; return !Number.isInteger(n) ? 1 : a > 10 && a < 20 ? 2 : b === 1 ? 0 : b > 1 && b < 5 ? 1 : 2; };
/** The word that goes with a number: "2 goals", «2 цели». */
export const word = (n: number, one: string) => (now.lang === "ru" ? (RU_PLURAL[one]?.[ruForm(n)] ?? one) : n === 1 ? one : (ODD[one] ?? one + "s"));
export const count = (n: number, one: string) => `${num(n)} ${word(n, one)}`;
export const locale = () => (now.lang === "ru" ? "ru-RU" : "en-US");
const cache = new Map<string, Intl.DateTimeFormat>(), ncache = new Map<string, Intl.NumberFormat>();
const df = (o: Intl.DateTimeFormatOptions) => { const k = now.lang + JSON.stringify(o); let f = cache.get(k); if (!f) cache.set(k, (f = new Intl.DateTimeFormat(locale(), { timeZone: "UTC", ...o }))); return f; };
const nf = (o: Intl.NumberFormatOptions) => { const k = now.lang + JSON.stringify(o); let f = ncache.get(k); if (!f) ncache.set(k, (f = new Intl.NumberFormat(locale(), o))); return f; };
export const num = (n: number) => nf({ maximumFractionDigits: 2 }).format(n);
export const money = (n: number, currency: string) => { try { return nf({ style: "currency", currency, maximumFractionDigits: Number.isInteger(n) ? 0 : 2, minimumFractionDigits: 0 }).format(n); } catch { return `${num(n)} ${currency}`; } };
const at = (d: Day) => new Date(d + "T00:00:00Z");
export const fmt = (d: Day, o: Intl.DateTimeFormatOptions) => df(o).format(at(d));
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const weekdayName = (d: Day, w: "long" | "short" | "narrow" = "short") => cap(fmt(d, { weekday: w }));
export const monthName = (d: Day) => cap(now.lang === "ru" ? df({ month: "long" }).format(at(d)) : fmt(d, { month: "long" }));
export const monthYear = (d: Day) => `${monthName(d)} ${d.slice(0, 4)}`;
/** A date in the order the user chose. */
export function date(d: Day, s: Pick<Settings, "dateFormat">, year = false) {
  if (s.dateFormat === "iso") return year ? d : d.slice(5); const m = fmt(d, { month: "short", day: "numeric" }), day = String(+d.slice(8)), mon = now.lang === "ru" ? m.replace(/^\d+\s*/, "").replace(".", "") : fmt(d, { month: "short" });
  return (s.dateFormat === "mdy" ? `${mon}\u00a0${day}` : `${day}\u00a0${mon}`) + (year ? ` ${d.slice(0, 4)}` : "");
}
export const clock = (time: string, s: Pick<Settings, "clock">) => { if (s.clock === "24") return time; const h = +time.slice(0, 2); return `${h % 12 || 12}:${time.slice(3)} ${h < 12 ? "AM" : "PM"}`; };
export const duration = (m: number) => { const h = Math.floor(m / 60), r = Math.round(m % 60); return h ? (r ? `${h} ${t("h")} ${r} ${t("min")}` : `${h} ${t("h")}`) : `${r} ${t("min")}`; };
