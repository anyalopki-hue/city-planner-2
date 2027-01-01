import { now, planDay, planWeek, lookWeek, type Move, steps } from "./assist";
import { yearOf } from "./dates";
import { goalAlive, goalTotal, progressAt } from "./goals";
import { count, date, duration, t, weekdayName } from "./i18n.svelte";
import { type Parsed, parseTask } from "./parse";
import { sketch } from "./sketch";
import { store } from "./store.svelte";
import { goalValue } from "./words";
/** What an answer can carry. A provider never changes the planner: it returns moves or a task, and the user confirms them. */
export interface Answer { text: string; tasks?: string[]; goals?: string[]; moves?: Move[]; task?: Parsed; lines?: string[]; /** Words that describe several habits, goals or tasks; the panel that reads them opens next. */ fill?: string }
/** Another provider, such as a language model behind the user's own server, can be added to PROVIDERS. It must say what it would send before it sends anything. */
export interface Provider { id: string; name: string; /** True when questions leave this device. */ remote: boolean; ready: () => boolean; ask: (q: string) => Promise<Answer> }
export const ASKS = ["What should I do now?", "Plan my day", "Even out my week", "How is my week going?", "Which goals need attention?"] as const;

export const local: Provider = {
  id: "local", name: "Rules in this browser", remote: false, ready: () => true,
  async ask(q) {
    const s = q.trim().toLowerCase(), d = store.data, day = store.today, e = d.energy[day]?.v ?? null, is = (...w: string[]) => w.some((x) => s.includes(x));
    if (is("what should i do", "do now", "что мне делать", "чем заняться", "что сейчас", "что делать")) { const l = now(d, day, store.clock); return l.length ? { text: e === null ? t("From today's list, by time and importance:") : e <= 40 ? t("Energy is {n}%, so short and simple things first:", { n: e }) : e >= 75 ? t("Energy is {n}%. A good moment for the larger things:", { n: e }) : t("Energy is {n}%. This fits now:", { n: e }), tasks: l.map((x) => x.id) } : { text: t("Nothing is open for today.") }; }
    if (is("plan my day", "plan the day", "спланируй день", "план на день", "разгрузи день")) { const m = planDay(d, day); return m.length ? { text: m[0]!.why === "energy" ? t("Today holds more than your energy allows. These can wait until tomorrow:") : t("There is room today for what was left behind:"), moves: m } : { text: t("Today fits as it is. Nothing to move.") }; }
    if (is("even out", "balance my week", "разгрузи неделю", "выровняй", "спланируй неделю")) { const m = planWeek(d, store.week, day); return m.length ? { text: t("A more even week would look like this:"), moves: m } : { text: t("The rest of the week is even enough.") }; }
    if (is("how is my week", "week going", "как идёт неделя", "как идет неделя", "итоги недели", "моя неделя")) {
      const w = lookWeek(d, day, store.s.weekStart), lines = [t("{a} of {b} tasks done", { a: w.done, b: w.total }), w.planned ? t("{n}% of daily habits kept", { n: Math.round((w.habits / w.planned) * 100) }) : "", w.energy === null ? "" : t("Energy {n}% on average", { n: w.energy }), w.late ? t("{n} unfinished", { n: count(w.late, "task") }) : "", ...w.missed.map((h) => t("{name}: {a} of {b} this week", { name: h.name, a: h.done, b: h.goal })), ...w.full.map((x) => t("{day} is full: {n} planned", { day: weekdayName(x.day, "long"), n: duration(x.minutes) }))].filter(Boolean); return { text: t("So far this week:"), lines };
    }
    if (is("goal", "цел")) { const w = lookWeek(d, day, store.s.weekStart), name = d.goals.find((g) => goalAlive(g) && !g.doneOn && s.includes(g.title.toLowerCase())); if (name) { const l = steps(d, name.id, day); return { text: t("Even steps for “{name}”:", { name: name.title }), goals: [name.id], lines: l.map((x) => `${date(x.date, store.s, yearOf(x.date) !== yearOf(day))}: ${goalValue(name, Math.round((name.start + x.share * (goalTotal(d, name) - name.start)) * 10) / 10, goalTotal(d, name))}`) }; } return w.slow.length ? { text: t("At the current pace these will be late:"), goals: w.slow.map((x) => x.id) } : { text: t("No goal is behind its pace."), goals: d.goals.filter((g) => goalAlive(g) && !g.doneOn && !g.parentId).sort((a, b) => progressAt(d, a, day) - progressAt(d, b, day)).slice(0, 2).map((g) => g.id) }; }
    const add = q.match(/^\s*(?:add|remind me to|remind me|добавь(?:\s+задачу)?|напомни(?:\s+мне)?|создай(?:\s+задачу)?)[:\s]+(.+)$/iu); if (add) { const p = parseTask(add[1]!, day, store.s.dateFormat === "mdy"); return { text: t("Shall I add this?"), task: { ...p, date: p.date ?? day } }; }
    const word = s.replace(/^(?:find|search|show|найди|покажи|поиск)\s+/u, ""), hit = d.tasks.filter((x) => !x.trashedAt && word.length > 1 && x.title.toLowerCase().includes(word)).slice(0, 6), g = d.goals.filter((x) => !x.trashedAt && word.length > 1 && x.title.toLowerCase().includes(word)).slice(0, 4);
    if (hit.length || g.length) return { text: t("Found in your planner:"), tasks: hit.map((x) => x.id), goals: g.map((x) => x.id) };
    const l = sketch(q, { today: day, categories: d.categories }).filter((x) => x.sure); if (l.length > 1 || l.some((x) => x.kind !== "task")) return { text: "", fill: q };
    return { text: t("I can only follow simple rules here: suggest what to do now, plan a day or a week, look at goals, find things, or add a task when you write “add …”.") };
  },
};
export const PROVIDERS: Provider[] = [local];
