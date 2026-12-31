import { describe, expect, it } from "vitest";
import { parseTask } from "../../src/lib/parse";
const today = "2026-12-09"; // Wednesday
const p = (s: string) => { const { title, ...r } = parseTask(s, today); return [title, Object.fromEntries(Object.entries(r).filter(([, v]) => v && !(Array.isArray(v) && !v.length)))]; };
describe("one line into a task", () => {
  it.each<[string, string, object]>([
    ["Call Maria tomorrow at 5pm", "Call Maria", { date: "2026-12-10", time: "17:00" }], ["Yoga, 20 minutes", "Yoga, 20 minutes", {}], ["Dentist Friday 9:30 for 45 min", "Dentist", { date: "2026-12-11", time: "09:30", minutes: 45 }], ["Pay rent every month on Jan 1", "Pay rent", { rule: { kind: "monthly" }, date: "2027-01-01" }],
    ["Report by Friday !!", "Report", { deadline: "2026-12-11", priority: 2 }], ["Gym every mon, wed and fri at 7am #sport", "Gym", { rule: { kind: "days", days: 21 }, time: "07:00", date: "2026-12-09", tags: ["sport"] }], ["Water plants every 3 days", "Water plants", { rule: { kind: "every", n: 3 }, date: today }], ["Read tonight", "Read", { period: "evening", date: today }], ["Trip in 2 weeks", "Trip", { date: "2026-12-23" }],
    ["Read 10 pages", "Read 10 pages", {}], ["Meet at 4", "Meet", { time: "16:00", date: today }], ["Buy 2 tickets for 2 people", "Buy 2 tickets for 2 people", {}], ["Swim 3 times a week", "Swim", { rule: { kind: "times", n: 3, per: "week" }, date: today }],
    ["Позвонить маме завтра в 18:30", "Позвонить маме", { date: "2026-12-10", time: "18:30" }], ["Стоматолог в пятницу в 9 утра на 45 минут", "Стоматолог", { date: "2026-12-11", time: "09:00", minutes: 45 }], ["Сдать отчёт до 15 декабря", "Сдать отчёт", { deadline: "2026-12-15" }], ["Зарядка каждый день утром", "Зарядка", { rule: { kind: "daily" }, period: "morning", date: today }], ["Бассейн по вторникам и четвергам в 19:00", "Бассейн", { rule: { kind: "days", days: 10 }, date: "2026-12-10", time: "19:00" }], ["Полить цветы через 3 дня", "Полить цветы", { date: "2026-12-12" }], ["Ужин с Ниной вечером", "Ужин с Ниной", { period: "evening", date: today }], ["Среднее арифметическое", "Среднее арифметическое", {}], ["Купить 2 билета в театр", "Купить 2 билета в театр", {}],
  ])("%s", (text, title, rest) => { expect(p(text)).toEqual([title, rest]); });
  it("reads 12/15 and 15.12 by their usual order", () => { expect(parseTask("a 12/15", today, true).date).toBe("2026-12-15"); expect(parseTask("a 15.12", today, true).date).toBe("2026-12-15"); expect(parseTask("a 31.02", today).date).toBeNull(); });
});
