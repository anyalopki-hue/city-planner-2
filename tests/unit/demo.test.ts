import { expect, test } from "vitest";
import { addDays, range, weeksOfYear } from "../../src/lib/dates";
import { demoData, DEMO_DAY as T } from "../../src/lib/demo";
import { normalize } from "../../src/lib/doc";
import { balance } from "../../src/lib/goals";
import { weekTally } from "../../src/lib/habits";
import { bestDay, energyMean, habitLines, metric, taskWeek } from "../../src/lib/metrics";
import { overdue, tasksOn } from "../../src/lib/tasks";

const d = demoData(), Y = ["2026-01-01", "2026-12-31"] as const, M = "2026-12-07";
test("the demo shows the numbers of the video", () => {
  expect(d.settings.metrics.map((m) => metric(d, m, ...Y).value)).toEqual([62, 1, 197, 194, 4600, 2, 36, 18]);
  const w = taskWeek(d, T, T, 1); expect([w.done, w.total, Math.round(w.share * 100)]).toEqual([17, 27, 63]); expect(w.bars.slice(0, 3).map((b) => Math.round(b.share! * 100))).toEqual([100, 100, 53]);
  expect(balance(d, T).map((s) => [s.cat.name, Math.round(s.value * 100), s.goals.length])).toEqual([["Health", 83, 2], ["Travel", 33, 2], ["Life", 78, 2], ["Money", 40, 2], ["Creative", 21, 2]]);
  expect(range(M, T).map((x) => d.energy[x]!.v)).toEqual([80, 65, 95]); expect(energyMean(d, M, addDays(M, 6))).toBe(80); expect(energyMean(d, ...Y)).toBe(70); expect(bestDay(d, M, T)).toBe(T);
  expect(d.habits.map((h) => { const t = weekTally(d.entries, h, M); return `${t.done}/${t.goal}`; })).toEqual(["2/7", "1/3", "2/2", "3/7", "3/3", "2/2", "1/1", "1/2", "2/7", "2/7"]);
  expect(habitLines(d, range(M, addDays(M, 6)), T).map((l) => l.points)).toEqual([[1, 3, 1], [3, 3, 2], [1, 1, 0], [2, 2, 0]]);
  expect(overdue(d, T)).toEqual([]); expect(tasksOn(d, T, T).filter((t) => t.doneOn).length).toBe(9);
});
test("2026 has 53 weeks by the ISO rule, three after the week of 9 December", () => { const w = weeksOfYear(2026, 1); expect(w.length).toBe(53); expect(w.indexOf(M)).toBe(49); expect(weeksOfYear(2025, 1).length).toBe(52); });
test("a saved copy reads back the same", () => { const { data, dropped } = normalize(JSON.parse(JSON.stringify(d))); expect(dropped).toBe(0); expect(data).toEqual(d); });
