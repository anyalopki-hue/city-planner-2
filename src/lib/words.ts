import { count, t, weekdayName, word } from "./i18n.svelte";
import type { HabitPlan, Period, Rule } from "./types";
export const PERIOD_NAME: Record<Period, string> = { morning: "Morning", afternoon: "Afternoon", evening: "Evening" };
export const PRIORITY = ["None", "Low", "Medium", "High"];
/** Monday is bit 1; 5 January 2026 was a Monday. */
export const dayNames = (mask: number) => Array.from({ length: 7 }, (_, i) => (mask & (1 << i) ? weekdayName(`2026-01-${String(5 + i).padStart(2, "0")}`) : "")).filter(Boolean).join(", ");
export function ruleName(r: Rule): string {
  switch (r.kind) {
    case "daily": return t("Every day"); case "weekdays": return t("On weekdays"); case "days": return dayNames(r.days); case "every": return t("Every {n}", { n: count(r.n, "day") }); case "weekly": return t("Every week"); case "monthly": return t("Every month"); case "lastday": return t("Last day of the month");
    case "times": return r.per === "week" ? t("{n} a week", { n: count(r.n, "time") }) : t("{n} a month", { n: count(r.n, "time") }); case "after": return t("{n} after it is done", { n: count(r.n, "day") });
  }
}
export const planName = (p: HabitPlan) => (p.every === "day" ? (p.days === 127 ? t("Every day") : p.days === 31 ? t("On weekdays") : dayNames(p.days)) : p.every === "week" ? t("{n} a week", { n: count(p.times, "time") }) : t("{n} a month", { n: count(p.times, "time") }));
export const energyWords = (v: number) => t(v <= 20 ? "Take it slow. Essentials are enough." : v <= 40 ? "One small thing at a time." : v <= 60 ? "Keep a comfortable pace." : v <= 75 ? "Steady. Three things, done well." : "Full tank. A good day for the hard thing.");
export const MOODS = ["Hard", "Down", "Even", "Good", "Bright"];
export const unitWord = (n: number, unit: string) => (unit === "glasses" || unit === "glass" ? word(n, "glass") : t(unit));
import type { Goal } from "./types";
import { money, num } from "./i18n.svelte";
import { store } from "./store.svelte";
/** "$4,600 of $6,000", "2 of 3 steps", "48 of 60 days". */
export function goalValue(g: Goal, v: number, total: number): string {
  if (g.type === "money") return t("{a} of {b}", { a: money(v, store.s.currency), b: money(total, store.s.currency) }); if (g.type === "steps") return total ? t("{a} of {b}", { a: num(v), b: count(total, "step") }) : t("no steps yet");
  if (g.type === "regular") return t("{a} of {b}", { a: num(v), b: count(total, "day") }); if ((g.type === "manual" || g.type === "deadline") && !g.unit) return `${num(v)}%`; return `${t("{a} of {b}", { a: num(v), b: num(total) })}${g.unit ? " " + g.unit : ""}`;
}
