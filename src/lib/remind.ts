import { addDays, minutesOf } from "./dates";
import { doneOn, plannedOn, habitsOf } from "./habits";
import { clock, t } from "./i18n.svelte";
import { store } from "./store.svelte";
import { tasksOn } from "./tasks";

export interface Due { key: string; title: string; body: string }
/** Everything that asks for a reminder at this minute of this day. */
export function dueAt(day: string, now: string): Due[] {
  const out: Due[] = [], at = minutesOf(now), d = store.data;
  for (const [x, shift] of [[day, 0], [addDays(day, 1), 1440]] as const) for (const k of tasksOn(d, x, day)) if (k.time && k.remind !== null && !k.doneOn) { const when = minutesOf(k.time) + shift - k.remind; if (at >= when && at < when + 5) out.push({ key: `${k.id}|${k.date}|${k.time}`, title: k.title, body: k.remind ? t("Starts at {time}", { time: clock(k.time, d.settings) }) : t("Now") }); }
  for (const h of habitsOf(d)) if (h.remind && h.time && plannedOn(h, day, d.offDays) && !doneOn(d.entries, h, day)) { const when = minutesOf(h.time); if (at >= when && at < when + 5) out.push({ key: `${h.id}|${day}`, title: h.name, body: t("Habit for today") }); }
  if (d.settings.dayReview) { const when = minutesOf(d.settings.dayReview); if (at >= when && at < when + 5) out.push({ key: `review|${day}`, title: t("Look back at the day"), body: t("Your daily review is ready.") }); }
  return out;
}
const told = new Set<string>();
/** Notifications work while the app is open in a tab or installed and running. A web page without a server cannot wake up on its own. */
export function remind() {
  const look = () => { if (!store.s.notify || store.demo || !("Notification" in window) || Notification.permission !== "granted") return; for (const x of dueAt(store.today, store.clock)) if (!told.has(x.key)) { told.add(x.key); void show(x); } };
  look(); const id = setInterval(look, 20_000); return () => clearInterval(id);
}
async function show(x: Due) { const o = { body: x.body, tag: x.key, icon: "./icon-192.png" }; try { const r = await navigator.serviceWorker?.getRegistration(); if (r) await r.showNotification(x.title, o); else new Notification(x.title, o); } catch { store.say(`${x.title}. ${x.body}`); } }
export async function askToNotify(): Promise<boolean> { if (!("Notification" in window)) return false; return (await Notification.requestPermission()) === "granted"; }
