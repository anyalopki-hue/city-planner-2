import "./setup";
import { beforeAll, expect, test } from "vitest";
import { db } from "../../src/lib/db";
import { addDays } from "../../src/lib/dates";
import { emptyData, newGoal, newHabit, newTask, normalize } from "../../src/lib/doc";
import { habitsOn } from "../../src/lib/habits";
import { habitDays } from "../../src/lib/metrics";
import type { store as Store } from "../../src/lib/store.svelte";
import { sketch } from "../../src/lib/sketch";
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
test("the Trash keeps a habit with its days, counts it nowhere, and gives everything back", async () => {
  await s.start("own"); const h = newHabit({ name: "Stretch", start: addDays(s.today, -5) }); s.act((d) => ({ habits: [...d.habits, h], entries: { ...d.entries, [`${h.id}|${s.today}`]: 1 } })); s.trashHabit(h);
  expect(habitsOn(s.data, s.today).some((x) => x.id === h.id)).toBe(false); expect(habitDays(s.data, h.id, s.today, s.today)).toBe(0); expect(s.bin.map((x) => x.id)).toContain(h.id); expect(normalize(JSON.parse(JSON.stringify(s.data))).data.habits.find((x) => x.id === h.id)?.trashedAt).toBeTruthy();
  s.bring(h.id); const back = s.data.habits.find((x) => x.id === h.id)!; expect([back.trashedAt, back.archivedOn]).toEqual([null, null]); expect(habitDays(s.data, h.id, s.today, s.today)).toBe(1); s.trashHabit(back); s.scrap([h.id]); expect(Object.keys(s.data.entries).some((k) => k.startsWith(h.id))).toBe(false); s.undo(); expect(s.data.entries[`${h.id}|${s.today}`]).toBe(1);
});
test("an entry that comes back to a day with new words joins them", async () => {
  await s.start("own"); s.writeEntry(s.today, { html: "<p>old</p>" }); s.trashEntry(s.entryOf(s.today)!.id); s.writeEntry(s.today, { html: "<p>new</p>" }); s.bring(s.bin.find((x) => x.kind === "entry")!.id); expect(s.data.journal.filter((x) => x.date === s.today).map((x) => x.html)).toEqual(["<p>new</p><p>old</p>"]);
});
test("copies start clean, remembered views fall back when they make no sense", async () => {
  await s.start("own"); const h = newHabit({ name: "Read", start: "2026-01-01", pauses: [{ from: "2026-02-01", to: null }] }); s.act((d) => ({ habits: [...d.habits, h] })); s.copyHabit(h); const c = s.data.habits.at(-1)!; expect([c.name, c.start, c.pauses.length, c.id === h.id]).toEqual(["Read", s.today, 0, false]);
  s.keepView("todo", { mode: "week", sort: 5 }); expect(s.view("todo", { mode: "list", sort: "plan" })).toEqual({ mode: "week", sort: "plan" });
});
test("an entry deleted for good takes its photo along: undo brings it back, the next start removes the bytes", async () => {
  await s.start("own"); const id = (await s.addFile(new Blob(["x"], { type: "image/png" }), "photo"))!, day = addDays(s.today, -3); s.writeEntry(day, { html: "<p>with a photo</p>", files: [id] }); const e = s.entryOf(day)!, has = () => s.data.attachments.some((a) => a.id === id), key = `own/${id}`;
  s.trashEntry(e.id); s.scrap([e.id]); expect(has()).toBe(false); s.undo(); expect(has()).toBe(true); await s.save(); await s.start("own"); await wait(); expect(await db.get("files", key)).toBeTruthy();
  s.scrap([e.id]); await s.save(); await s.start("own"); await wait(); expect(has()).toBe(false); expect(await db.get("files", key)).toBeUndefined();
});
test("what was read from a few sentences is added as one step and taken back as one", async () => {
  await s.start("own"); const was = s.data, l = sketch("Каждый день пью воду. Накопить 5000 долларов за год. Оплатить квартиру каждый месяц. Завтра позвонить в банк", { today: s.today, categories: s.data.categories, currency: "USD" }); s.fill(l);
  const d = s.data; expect([d.habits.length - was.habits.length, d.goals.length - was.goals.length, d.series.length - was.series.length, d.tasks.length - was.tasks.length]).toEqual([1, 1, 1, 2]); expect(normalize(JSON.parse(JSON.stringify(d))).dropped).toBe(0);
  s.undo(); expect([s.data.habits.length, s.data.goals.length, s.data.series.length, s.data.tasks.length]).toEqual([was.habits.length, was.goals.length, was.series.length, was.tasks.length]);
});
