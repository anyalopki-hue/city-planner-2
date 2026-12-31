import { describe, expect, test } from "vitest";
import { addDays, addMonths, monthEnd, range, spanOf, todayIn, weekStartOf } from "../../src/lib/dates";
import { emptyData, newEntry, newGoal, newHabit, newTask, normalize, readBackup, Unreadable } from "../../src/lib/doc";
import { forecast, progressAt, valueAt } from "../../src/lib/goals";
import { doneOn, entryKey, plannedOn, rate, streaks, weekTally, withPlan } from "../../src/lib/habits";
import { convert } from "../../src/lib/legacy";
import { falls, occurrenceId, preview, roll, tasksOn, toSeries, viewTasks } from "../../src/lib/tasks";
import type { Data, Habit, Rule } from "../../src/lib/types";
import { keyFrom, newSalt, openBytes, seal, sealBytes, unseal } from "../../src/lib/vault";
import { load, planDay, planWeek } from "../../src/lib/assist";
import { story } from "../../src/lib/wrapped";
import { clean } from "../../src/lib/rich";

const T = "2026-12-09"; // a Wednesday
const plan = (v: Partial<Habit["plans"][number]>, from = "2026-01-01") => [{ from, every: "day" as const, days: 127, times: 1, target: 1, ...v }];
const withDays = (h: Habit, days: string[], n = 1): Data => ({ ...emptyData(), habits: [h], entries: Object.fromEntries(days.map((d) => [entryKey(h.id, d), n])) });

describe("days", () => {
  test("today follows the time zone, not the clock of the server", () => { const at = new Date("2026-12-31T22:30:00Z"); expect(todayIn("Europe/Moscow", at)).toBe("2027-01-01"); expect(todayIn("America/New_York", at)).toBe("2026-12-31"); });
  test("a change of the clock in spring and autumn loses no day", () => { expect(range("2026-03-27", "2026-03-31").length).toBe(5); expect(addDays("2026-10-24", 2)).toBe("2026-10-26"); });
  test("months keep their last day", () => { expect(addMonths("2026-01-31", 1)).toBe("2026-02-28"); expect(monthEnd("2028-02-10")).toBe("2028-02-29"); });
  test("weeks can start on Monday, Sunday or Saturday", () => { expect(weekStartOf(T, 1)).toBe("2026-12-07"); expect([0, 7].map((x) => weekStartOf(T, x))).toEqual(["2026-12-06", "2026-12-06"]); expect(weekStartOf(T, 6)).toBe("2026-12-05"); expect(spanOf("quarter", T, 1)).toEqual(["2026-10-01", "2026-12-31"]); });
});
describe("repeating tasks", () => {
  const make = (rule: Rule, from = "2026-12-01") => toSeries(newTask({ title: "x", date: from }), rule, from);
  const data = (rule: Rule, from?: string): Data => { const r = make(rule, from); return { ...emptyData(), tasks: [r.task], series: [r.series] }; };
  test("rules fall on the right days", () => {
    const on = (rule: Rule, from = "2026-12-01") => range("2026-12-01", "2027-02-28").filter((d) => falls(make(rule, from).series, d));
    expect(on({ kind: "weekdays" }).slice(0, 5)).toEqual(["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-07"]); expect(on({ kind: "every", n: 3 }).slice(0, 3)).toEqual(["2026-12-01", "2026-12-04", "2026-12-07"]);
    expect(on({ kind: "monthly" }, "2026-12-31")).toEqual(["2026-12-31", "2027-01-31", "2027-02-28"]); expect(on({ kind: "lastday" })).toEqual(["2026-12-31", "2027-01-31", "2027-02-28"]); expect(on({ kind: "weekly" }).slice(0, 2)).toEqual(["2026-12-01", "2026-12-08"]);
  });
  test("missed days do not pile up", () => { const d0 = data({ kind: "daily" }), d = { ...d0, ...roll(d0, T) } as Data; const open = d.tasks.filter((t) => !t.doneOn); expect(open.map((t) => t.date)).toEqual([T]); expect(roll(d, T)).toBeNull(); });
  test("a finished day stays when the next one comes", () => { const d0 = data({ kind: "daily" }, T), d1 = { ...d0, tasks: d0.tasks.map((t) => ({ ...t, doneOn: T })) }, d = { ...d1, ...roll(d1, addDays(T, 1)) } as Data; expect(d.tasks.map((t) => [t.date, t.doneOn])).toEqual([[T, T], [addDays(T, 1), null]]); });
  test("two days after it is done", () => { const d0 = data({ kind: "after", n: 2 }, T); expect(tasksOn({ ...d0, ...roll(d0, addDays(T, 5)) } as Data, T, addDays(T, 5)).length).toBe(1); const d1 = { ...d0, tasks: d0.tasks.map((t) => ({ ...t, doneOn: T })) }, a = { ...d1, ...roll(d1, addDays(T, 1)) } as Data, b = { ...a, ...roll(a, addDays(T, 2)) } as Data; expect(a.tasks.length).toBe(1); expect(b.tasks.at(-1)!.date).toBe(addDays(T, 2)); });
  test("coming days are shown and not stored", () => { const d = data({ kind: "daily" }, T); expect(preview(d, addDays(T, 3), T).map((t) => t.id)).toEqual([occurrenceId(d.series[0]!, addDays(T, 3))]); expect(d.tasks.length).toBe(1); });
});
describe("lists", () => {
  const d: Data = { ...emptyData(), tasks: [newTask({ id: "a", title: "late", date: "2026-12-01" }), newTask({ id: "b", title: "now", date: T }), newTask({ id: "c", title: "in" }), newTask({ id: "d", title: "bin", date: T, trashedAt: "x" }), newTask({ id: "e", title: "some", box: "someday" }), newTask({ id: "f", title: "done", date: T, doneOn: T, doneAt: `${T}T10:00:00Z` })] };
  const ids = (v: Parameters<typeof viewTasks>[1]) => viewTasks(d, v, T, 1).map((t) => t.id);
  test("each view holds its own tasks", () => { expect(ids("inbox")).toEqual(["c"]); expect(ids("someday")).toEqual(["e"]); expect(ids("overdue")).toEqual(["a"]); expect(ids("trash")).toEqual(["d"]); expect(ids("completed")).toEqual(["f"]); expect(ids("today")).toContain("b"); expect(ids("today")).not.toContain("d"); });
});
describe("habits", () => {
  test("a run survives rest days and today's empty box, and breaks on a miss", () => {
    const h = newHabit({ id: "h", name: "x", start: "2026-12-01", plans: plan({}) }), kept = ["2026-12-04", "2026-12-05", "2026-12-07", "2026-12-08"];
    expect(streaks(withDays(h, kept), h, T).current).toBe(2); expect(streaks({ ...withDays(h, kept), offDays: { "2026-12-06": "rest" } }, h, T).current).toBe(4);
  });
  test("three times a week is never missed on a single day", () => { const h = newHabit({ id: "h", name: "x", start: "2026-11-23", plans: plan({ every: "week", times: 3 }) }), d = withDays(h, ["2026-11-23", "2026-11-24", "2026-11-29", "2026-12-01", "2026-12-02", "2026-12-06", "2026-12-07"]); expect(streaks(d, h, T)).toMatchObject({ current: 2, unit: "week" }); expect(weekTally(d.entries, h, "2026-12-07")).toMatchObject({ done: 1, goal: 3 }); });
  test("a pause is not a miss", () => { const h = newHabit({ id: "h", name: "x", start: "2026-12-01", plans: plan({}), pauses: [{ from: "2026-12-03", to: "2026-12-07" }] }); expect(plannedOn(h, "2026-12-05")).toBe(false); expect(streaks(withDays(h, ["2026-12-01", "2026-12-02", "2026-12-08"]), h, T).current).toBe(3); expect(rate(withDays(h, ["2026-12-01", "2026-12-02", "2026-12-08"]), h, "2026-12-01", T, T).percent).toBe(100); });
  test("a new target leaves the past alone", () => { let h = newHabit({ id: "h", name: "x", start: "2026-12-01", plans: plan({ target: 4 }) }); const d = withDays(h, ["2026-12-08"], 5); h = withPlan(h, { from: T, every: "day", days: 127, times: 1, target: 8 }); expect(doneOn(d.entries, h, "2026-12-08")).toBe(true); expect(doneOn({ [entryKey("h", T)]: 5 }, h, T)).toBe(false); });
});
describe("goals", () => {
  test("progress is counted from the start value", () => { const g = newGoal({ id: "g", type: "number", start: 10, current: 15, target: 20, from: "2026-01-01" }); expect(progressAt({ ...emptyData(), goals: [g] }, g, T)).toBe(0.5); });
  test("a goal of a list counts its steps", () => { const g = newGoal({ id: "g", type: "steps", from: "2026-01-01" }), d: Data = { ...emptyData(), goals: [g], milestones: ["2026-02-01", null, null, null].map((doneOn, i) => ({ id: "m" + i, goalId: "g", title: "", due: null, doneOn, sort: i })) }; expect(progressAt(d, g, T)).toBe(0.25); expect(valueAt(d, g, "2026-01-15")).toBe(0); });
  test("the forecast says when the pace is too slow", () => { const g = newGoal({ id: "g", type: "number", start: 0, current: 10, target: 100, from: "2026-01-01", due: "2026-12-31", history: [{ at: "2026-06-01", value: 5, note: "" }, { at: "2026-12-01", value: 10, note: "" }] }), f = forecast({ ...emptyData(), goals: [g] }, g, T); expect(f?.late).toBe(true); });
});
describe("keeping", () => {
  test("a sealed journal opens with its passcode only", async () => { const salt = newSalt(), key = await keyFrom("long pass", salt), l = await seal(key, salt, [{ a: "дневник" }]); expect(JSON.stringify(l)).not.toContain("дневник"); expect(await unseal(key, l)).toEqual([{ a: "дневник" }]); await expect(unseal(await keyFrom("other", salt), l)).rejects.toThrow(); const b = await sealBytes(key, new Uint8Array([1, 2, 3])); expect([...new Uint8Array(await openBytes(key, b.iv, b.data))]).toEqual([1, 2, 3]); });
  test("a foreign or newer file is refused", () => { expect(() => readBackup({ hello: 1 })).toThrow(Unreadable); expect(() => readBackup({ app: "project-you", version: 99, data: {} })).toThrow(Unreadable); });
  test("damaged entries are left out, the rest is kept", () => { const { data, dropped } = normalize({ tasks: [newTask({ id: "ok", title: "fine" }), { id: 5 }, null], journal: "nonsense" }); expect(data.tasks.map((t) => t.id)).toEqual(["ok"]); expect(dropped).toBeGreaterThan(0); expect(data.journal).toEqual([]); });
  test("a script in the journal is taken out", () => { if (typeof DOMParser === "undefined") return; expect(clean('<p onclick="x()">a<script>1</script></p>')).toBe("<p>a</p>"); });
  test("the earlier planner is copied with its habits, notes and money", () => {
    const d = convert({ habits: [{ id: "h", name: "Water", createdOn: "2026-11-01", sort: 1, icon: "nope", remindAt: null, archivedOn: null }], schedules: [{ habitId: "h", from: "2026-11-01", every: "day", days: 127, times: 1, amount: 1 }], checks: { h: ["2026-11-02", "2026-11-03"] }, tasks: [{ id: "t", title: "Call", date: T, at: "10:00", done: true, sort: 1 }], notes: [{ date: T, mood: 0, line: "a < b" }], savingsGoals: [{ id: "s", name: "Trip", target: 100000, deadline: null, currency: "EUR" }], savingsEntries: [{ goalId: "s", date: "2026-11-05", amount: 25000 }] }, T);
    expect(d.habits[0]!.name).toBe("Water"); expect(Object.keys(d.entries).length).toBe(2); expect(d.tasks[0]).toMatchObject({ title: "Call", time: "10:00", doneOn: T }); expect(d.goals.find((g) => g.id === "s")).toMatchObject({ current: 250, target: 1000 }); expect(d.journal[0]!.html).toContain("a &lt; b"); expect(d.settings.currency).toBe("EUR");
  });
});
describe("planning and the story", () => {
  const long = (id: string, v = {}) => newTask({ id, title: id, date: T, minutes: 120, ...v });
  test("a tired day gives away what is not important, and only as a proposal", () => { const d: Data = { ...emptyData(), energy: { [T]: { v: 10, log: [] } }, tasks: [long("a", { priority: 3 }), long("b"), long("c"), long("d")] }, was = JSON.stringify(d.tasks), moves = planDay(d, T); expect(moves.length).toBeGreaterThan(0); expect(moves.some((m) => m.id === "a")).toBe(false); expect(JSON.stringify(d.tasks)).toBe(was); expect(load(d.tasks)).toBe(480); });
  test("a week is evened out between the days that are left", () => { const d: Data = { ...emptyData(), tasks: ["a", "b", "c", "d", "e"].map((x) => long(x, { minutes: 180 })) }, moves = planWeek(d, range("2026-12-07", "2026-12-13"), T); expect(moves.length).toBeGreaterThan(0); expect(moves.every((m) => m.to > T && m.to <= "2026-12-13")).toBe(true); });
  test("an empty period tells no story of zeros", () => { const s = story(emptyData(), "month", T, T); expect(s.length).toBe(1); });
  test("the story counts only what is there", () => { const d: Data = { ...emptyData(), tasks: [newTask({ title: "x", date: T, doneOn: T })], journal: [newEntry(T)] }, s = story(d, "week", T, T); expect(s[0]!.line).toContain("1 task done"); expect(s.some((x) => x.id === "money")).toBe(false); });
});
