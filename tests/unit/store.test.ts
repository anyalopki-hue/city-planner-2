import "./setup";
import { beforeAll, expect, test } from "vitest";
import { db } from "../../src/lib/db";
import { emptyData, newGoal, newHabit, newTask } from "../../src/lib/doc";
import type { store as Store } from "../../src/lib/store.svelte";
import { toSeries } from "../../src/lib/tasks";

let s: typeof Store; const wait = (n = 260) => new Promise((r) => setTimeout(r, n));
beforeAll(async () => { s = (await import("../../src/lib/store.svelte")).store; await s.start("own"); });

test("a task can be done only once, and taken back", () => {
  const id = s.addTask({ title: "One", date: s.today }); expect(s.complete(id)).toBeGreaterThan(0); expect(s.complete(id)).toBe(0); expect(s.data.tasks.filter((t) => t.doneOn).length).toBe(1); s.complete(id, false); expect(s.task(id)!.doneOn).toBeNull();
});
test("undo takes back one step and leaves later work alone", () => {
  const a = s.addTask({ title: "A", date: s.today }), step = s.edit(a, { title: "A2" }), b = s.addTask({ title: "B" }); s.undo(step); expect(s.task(a)!.title).toBe("A"); expect(s.task(b)!.title).toBe("B");
});
test("a linked task moves the goal only when that was asked for", () => {
  const g1 = newGoal({ id: "g1", type: "number", target: 10, from: s.today }), g2 = { ...g1, id: "g2", perTask: 2 }; s.act((d) => ({ goals: [...d.goals, g1, g2] })); const a = s.addTask({ title: "a", goalId: "g1" }), b = s.addTask({ title: "b", goalId: "g2" }); s.complete(a); s.complete(b);
  const v = (id: string) => s.data.goals.find((g) => g.id === id)!.current; expect(v("g1")).toBe(0); expect(v("g2")).toBe(2); s.complete(b, false); expect(v("g2")).toBe(0);
});
test("a habit is ticked and unticked, never in the future", () => { const h = newHabit({ id: "h", name: "Water", start: "2026-01-01" }); s.act((d) => ({ habits: [h] })); s.toggleHabit(h, s.today); expect(s.data.entries[`h|${s.today}`]).toBe(1); s.toggleHabit(h, s.today); expect(s.data.entries[`h|${s.today}`] ?? 0).toBe(0); s.toggleHabit(h, "2999-01-01"); expect(s.data.entries["h|2999-01-01"]).toBeUndefined(); });
test("everything is there after the page is opened again", async () => { await wait(); const tasks = s.data.tasks; expect(await db.get("kv", "own/tasks")).toEqual(tasks); s.leave(); await s.start("own"); expect(s.data.tasks).toEqual(tasks); });
test("the demo and your own planner never mix", async () => { const mine = s.data.tasks.length; await wait(); await s.start("demo"); s.addTask({ title: "only in the demo" }); await wait(); await s.start("own"); expect(s.data.tasks.length).toBe(mine); expect(s.data.tasks.some((t) => t.title === "only in the demo")).toBe(false); });
test("a backup is saved, emptied and opened again", async () => {
  const id = await s.addFile(new Blob(["picture"], { type: "image/png" }), "photo"); s.writeEntry(s.today, { html: "<p>hello</p>", files: [id!] }); const before = structuredClone({ tasks: s.data.tasks, journal: s.data.journal }), text = await s.exportText(); s.wipe(); expect(s.data.tasks).toEqual([]); await s.importText(text); expect(s.data.tasks).toEqual(before.tasks); expect(s.data.journal).toEqual(before.journal);
  expect(await (await s.file(id!))!.text()).toBe("picture"); expect(await s.importText("{}")).toContain("not a Project You backup");
});
test("a passcode seals the journal on the disk", async () => {
  await s.setPasscode("secret words"); await wait(400); const row = await db.get<Record<string, unknown>>("kv", "own/journal"); expect(Array.isArray(row)).toBe(false); expect(JSON.stringify(row)).not.toContain("hello"); await s.lockNow(); expect(s.data.journal).toEqual([]); expect(await s.unlock("wrong")).toBe(false); expect(await s.unlock("secret words")).toBe(true); expect(s.data.journal[0]!.html).toContain("hello"); await s.removePasscode(); await wait(400); expect(Array.isArray(await db.get("kv", "own/journal"))).toBe(true);
}, 20_000);
test("quick changes and leaving at once lose nothing, sealed journal included", async () => { await s.setPasscode("secret words"); const n = s.data.tasks.length; for (let i = 0; i < 5; i++) { s.addTask({ title: "fast " + i }); s.writeEntry("2026-01-0" + (i + 1), { html: `<p>fast ${i}</p>` }); if (i % 2) s.flush(); } s.leave(); await s.start("own"); expect(s.data.tasks.length).toBe(n + 5); expect(s.data.journal.filter((j) => j.html.includes("fast")).length + (s.lock === "locked" ? 5 : 0)).toBe(5); if (s.lock === "locked") await s.unlock("secret words"); expect(s.data.journal.filter((j) => j.html.includes("fast")).length).toBe(5); await s.removePasscode(); }, 20_000);
test("midnight brings the next day of a repeating task", () => { const r = toSeries(newTask({ title: "Daily", date: s.today }), { kind: "daily" }, s.today); s.act(() => ({ ...emptyData(), tasks: [r.task], series: [r.series], settings: { ...s.s, tz: "UTC" } })); s.tick(); const day = s.today; s.complete(r.task.id); s.tick(new Date(Date.parse(day + "T00:00:10Z") + 86_400_000)); expect(s.today > day).toBe(true); expect(s.day).toBe(s.today); expect(s.data.tasks.filter((t) => !t.doneOn).map((t) => t.date)).toEqual([s.today]); s.tick(); });
test("storage keys use this app's own prefix only", () => { const keys = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)!); expect(keys.length).toBeGreaterThan(0); expect(keys.every((k) => k.startsWith("planner2/"))).toBe(true); });
