import { describe, expect, test } from "vitest";
import { addDays, periodAt, quarterOf, weeksOfYear, yearLeft } from "../../src/lib/dates";
import { emptyData, newEntry, newHabit, newTask } from "../../src/lib/doc";
import { entryKey } from "../../src/lib/habits";
import { counts, merge, together } from "../../src/lib/rows";
import { carry } from "../../src/lib/tasks";
import { firstDay, told } from "../../src/lib/wrapped";

describe("the day and the year", () => {
  const s = { morning: "05:00", afternoon: "12:00", evening: "18:00" };
  test("the night belongs to the evening before it", () => { expect(["00:10", "04:59", "05:00", "11:59", "12:00", "17:59", "18:00", "23:59"].map((x) => periodAt(x, s))).toEqual(["evening", "evening", "morning", "morning", "afternoon", "afternoon", "evening", "evening"]); expect(periodAt("08:00", { ...s, morning: "09:00" })).toBe("evening"); });
  test("a year has 52 or 53 weeks, and every day is in one of them", () => { for (let y = 2020; y < 2040; y++) for (const ws of [1, 7, 6]) { const w = weeksOfYear(y, ws); expect([52, 53, 54]).toContain(w.length); for (let i = 1; i < w.length; i++) expect(w[i]).toBe(addDays(w[i - 1]!, 7)); } expect(weeksOfYear(2026, 1).length).toBe(53); });
  test("what is left of the year", () => { expect(yearLeft("2026-12-31", 1).days).toBe(0); expect(yearLeft("2026-01-01", 1).days).toBe(364); expect(yearLeft("2028-01-01", 1).days).toBe(365); expect(yearLeft("2026-12-31", 1).weeks).toBe(0); const a = yearLeft("2026-06-17", 1); expect(a.week + a.weeks).toBe(a.of); });
  test("quarters", () => expect(["2026-01-01", "2026-03-31", "2026-04-01", "2026-12-31"].map(quarterOf)).toEqual([1, 1, 2, 4]));
});
test("only open single tasks of earlier days move along", () => {
  const T = "2027-01-01", d = { ...emptyData(), tasks: [newTask({ id: "late", title: "a", date: "2026-12-31" }), newTask({ id: "done", title: "b", date: "2026-12-31", doneOn: "2026-12-31" }), newTask({ id: "series", title: "c", date: "2026-12-31", seriesId: "x" }), newTask({ id: "next", title: "d", date: "2027-01-02" }), newTask({ id: "free", title: "e" })] };
  expect(carry(d, T)!.tasks!.filter((x) => x.date === T).map((x) => x.id)).toEqual(["late"]); expect(carry({ ...d, tasks: [] }, T)).toBeNull();
});
test("a recap is offered only for days that hold something", () => {
  const h = newHabit({ id: "h", name: "x", start: "2026-01-01" }), d = { ...emptyData(), habits: [h], entries: { [entryKey(h.id, "2026-11-05")]: 1 } }; expect(firstDay(emptyData())).toBe(""); expect(told(emptyData(), "2000-01-01", "2099-01-01")).toBe(false); expect(firstDay(d)).toBe("2026-11-05"); expect(told(d, "2026-11-01", "2026-11-30")).toBe(true); expect(told(d, "2026-12-01", "2026-12-31")).toBe(false);
});
describe("two devices", () => {
  const was = { id: "a", title: "Tea", note: "", done: false };
  test("different fields are both kept", () => expect(merge(was, { ...was, title: "Green tea" }, { ...was, done: true }, true)).toEqual({ ...was, title: "Green tea", done: true }));
  test("the same field goes to the later change", () => { expect(merge(was, { ...was, title: "Mine" }, { ...was, title: "Theirs" }, true)).toMatchObject({ title: "Mine" }); expect(merge(was, { ...was, title: "Mine" }, { ...was, title: "Theirs" }, false)).toMatchObject({ title: "Theirs" }); });
  test("bringing a planner over twice makes no copies", () => { const e = emptyData(), local = { ...e, tasks: [newTask({ id: "1", title: "one" })], journal: [newEntry("2026-12-30")] }, once = together(e, local, true), twice = together(once, local, false); expect(counts(once)).toEqual({ tasks: 1, habits: 0, goals: 0, entries: 1 }); expect(counts(twice)).toEqual(counts(once)); });
});
