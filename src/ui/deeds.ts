import { addDays } from "../lib/dates";
import { t } from "../lib/i18n.svelte";
import { planOn } from "../lib/habits";
import { store } from "../lib/store.svelte";
import type { Goal, Habit, JournalEntry, Task } from "../lib/types";
import { overlays } from "./overlay.svelte";
import type { Item } from "./Pop.svelte";
/** What can be done with a task, a habit, a goal or an entry. The same list everywhere it is shown. */
type Items = (Item | null)[]; const some = (x: Item | false): Item[] => (x ? [x] : []);
export const taskDeeds = (x: Task, o: { rename?: () => void; finish?: () => void } = {}): Items => (x.trashedAt ? [{ name: t("Restore"), icon: "undo", run: () => store.restore([x.id]) }, { name: t("Delete for good"), icon: "trash", warn: true, run: () => store.erase([x.id]) }] : [
  { name: x.doneOn ? t("Not done yet") : t("Mark as done"), icon: "check", run: () => (x.doneOn || !o.finish ? store.complete(x.id, !x.doneOn) : o.finish()) },
  ...some(!!o.rename && { name: t("Rename"), icon: "pencil", run: o.rename }), { name: t("Edit"), icon: "sliders", run: () => overlays.open({ kind: "task", id: x.id }) }, null,
  ...some(!x.doneOn && x.date !== store.today && { name: t("Move to today"), icon: "today", run: () => store.moveTo([x.id], store.today, t("Moved to today")) }), ...some(!x.doneOn && x.date !== addDays(store.today, 1) && { name: t("Move to tomorrow"), icon: "right", run: () => store.tomorrow([x.id]) }),
  { name: x.priority ? t("Not important") : t("Mark as important"), icon: "flag", run: () => store.edit(x.id, { priority: x.priority ? 0 : 3 }) }, ...some(!x.doneOn && { name: t("Focus on it"), icon: "timer", run: () => overlays.open({ kind: "focus", id: x.id }) }), { name: t("Make a copy"), icon: "copy", run: () => store.copyTask(x.id) }, null,
  { name: t("Move to Trash"), icon: "trash", warn: true, run: () => store.trash([x.id]) },
]);
export const habitDeeds = (h: Habit, o: { rename?: () => void; day?: string } = {}): Items => { const day = o.day ?? store.today, paused = store.pausedNow(h), on = store.kept(h, day), one = planOn(h, day).target; return [
  ...some(!h.archivedOn && day >= h.start && { name: on ? t("Not done yet") : t("Mark as done"), icon: "check", run: () => store.setAmount(h, day, on ? 0 : one) }), ...some(!!o.rename && { name: t("Rename"), icon: "pencil", run: o.rename }), { name: t("Edit"), icon: "sliders", run: () => overlays.open({ kind: "habit", id: h.id }) }, null,
  ...some(!h.archivedOn && { name: paused ? t("Go on") : t("Pause"), icon: paused ? "play" : "pause", run: () => store.pauseHabit(h) }), { name: t("Make a copy"), icon: "copy", run: () => store.copyHabit(h) }, { name: h.archivedOn ? t("Take out of the archive") : t("Move to the archive"), icon: "archive", run: () => store.archiveHabit(h) }, null,
  { name: t("Move to Trash"), icon: "trash", warn: true, run: () => store.trashHabit(h) },
]; };
export const goalDeeds = (g: Goal, o: { rename?: () => void } = {}): Items => [
  ...some(["number", "money", "manual", "deadline"].includes(g.type) && !g.doneOn && { name: t("Update the progress"), icon: "bars", run: () => overlays.open({ kind: "goalValue", id: g.id }) }), { name: g.doneOn ? t("Not reached yet") : t("Mark as reached"), icon: "check", run: () => store.editGoal(g.id, { doneOn: g.doneOn ? null : store.today }, g.doneOn ? t("The goal is open again") : t("Goal reached")) }, ...some(!!o.rename && { name: t("Rename"), icon: "pencil", run: o.rename }), { name: t("Edit"), icon: "sliders", run: () => overlays.open({ kind: "goal", id: g.id }) }, null,
  { name: t("Make a copy"), icon: "copy", run: () => store.copyGoal(g) }, { name: g.archivedOn ? t("Take out of the archive") : t("Move to the archive"), icon: "archive", run: () => store.editGoal(g.id, { archivedOn: g.archivedOn ? null : store.today }, g.archivedOn ? t("Back among your goals") : t("Moved to the archive")) }, null,
  { name: t("Move to Trash"), icon: "trash", warn: true, run: () => { store.editGoal(g.id, { trashedAt: new Date().toISOString() }, t("Moved to Trash")); if (store.focusId === g.id) store.go("goals"); } },
];
export const entryDeeds = (j: JournalEntry): Items => [{ name: j.favorite ? t("No longer a favourite") : t("Favourite"), icon: "star", run: () => store.writeEntry(j.date, { favorite: !j.favorite }, j.id) }, null, { name: t("Move to Trash"), icon: "trash", warn: true, run: () => store.trashEntry(j.id) }];
