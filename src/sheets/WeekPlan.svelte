<script lang="ts">
  import { load, type Move, planWeek, room, usual } from "../lib/assist";
  import { addDays, spanOf, weekday, weekDays } from "../lib/dates";
  import { uid } from "../lib/doc";
  import { date, duration, t, weekdayName } from "../lib/i18n.svelte";
  import { taskWeek } from "../lib/metrics";
  import { store } from "../lib/store.svelte";
  import { open, overdue, tasksOn } from "../lib/tasks";
  import type { Task } from "../lib/types";
  import Icon from "../ui/Icon.svelte";
  import Moves from "../ui/Moves.svelte";
  import { overlays } from "../ui/overlay.svelte";
  import Seg from "../ui/Seg.svelte";
  import Sheet from "../ui/Sheet.svelte";
  let { close }: { o: unknown; close: () => void } = $props();
  /** Late in the week the next one is what needs a plan. */
  let next = $state((weekday(store.today) + 1 - store.s.weekStart + 7) % 7 >= 5), hold = $state<string | null>(null), offer = $state<Move[] | null>(null);
  const d = $derived(store.data), days = $derived(weekDays(addDays(store.today, next ? 7 : 0), store.s.weekStart)), last = $derived(taskWeek(d, addDays(days[0]!, -7), store.today, store.s.weekStart)), late = $derived(overdue(d, store.today).filter((x) => x.date !== store.today)), loose = $derived(d.tasks.filter((x) => open(x) && !x.date && x.box !== "someday").sort((a, b) => b.priority - a.priority || a.sort - b.sort)), pool = $derived([...late, ...loose.filter((x) => !late.includes(x))]);
  const cols = $derived(days.map((x) => { const l = tasksOn(d, x, store.today), e = d.energy[x]?.v ?? usual(d, x, store.today); return { x, l, sum: load(l), max: room(e), e, past: x < store.today }; })), key = $derived(`plan:${spanOf("week", days[0]!, store.s.weekStart)[0]}`), rep = $derived(d.reports.find((r) => r.key === key)), aims = $derived(rep?.focus ?? []);
  const put = (day: string) => { if (!hold) return; store.moveTo([hold], day, t("Moved to {day}", { day: weekdayName(day, "long") })); hold = null; };
  function aim(i: number, v: string) { const focus = [0, 1, 2].map((k) => (k === i ? v.trim() : (aims[k] ?? ""))); store.act((x) => ({ reports: rep ? x.reports.map((r) => (r.key === key ? { ...r, focus, updatedAt: new Date().toISOString() } : r)) : [...x.reports, { id: uid(), key, text: "", focus, updatedAt: new Date().toISOString() }] })); }
  const item = (x: Task) => `${x.title}${x.minutes ? ` · ${duration(x.minutes)}` : ""}`;
</script>
<Sheet title={t("Plan the week")} center width={1080} onclose={close}>
  <div class="top"><Seg label={t("Week")} value={next ? 1 : 0} options={[{ id: 0, name: t("This week") }, { id: 1, name: t("Next week") }]} onchange={(v) => { next = !!v; offer = null; }} /><p class="small dim">{t("The week before: {a} of {b} done", { a: last.done, b: last.total })}</p></div>
  <h3 class="cap">{t("What matters most")}</h3><div class="aims">{#each [0, 1, 2] as i}<label><b class="serif">{i + 1}</b><input class="inp" maxlength="120" value={aims[i] ?? ""} aria-label={t("Main thing {n}", { n: i + 1 })} onchange={(e) => aim(i, e.currentTarget.value)} /></label>{/each}</div>
  <h3 class="cap">{t("Waiting for a day")}</h3>{#if pool.length}<p class="small dim">{hold ? t("Now choose a day below.") : t("Pick a task, then a day.")}</p><div class="flex wrap pool">{#each pool.slice(0, 24) as x (x.id)}<button class="tag" class:on={hold === x.id} class:late={late.includes(x)} aria-pressed={hold === x.id} onclick={() => (hold = hold === x.id ? null : x.id)}><span class="clip">{item(x)}</span></button>{/each}</div>{:else}<p class="small dim">{t("Everything has its day.")}</p>{/if}
  <div class="cols">{#each cols as c (c.x)}<section class:past={c.past} class:aim={hold && !c.past}><button class="hd" disabled={!hold || c.past} onclick={() => put(c.x)} aria-label={hold ? t("Put it on {day}", { day: weekdayName(c.x, "long") }) : weekdayName(c.x, "long")}><b>{weekdayName(c.x)} <span class="tn">{+c.x.slice(8)}</span></b><span class="small dim">{c.sum ? duration(c.sum) : t("free")}</span><span class="meter"><i class:over={c.sum > c.max} style:width="{Math.min(100, (c.sum / c.max) * 100)}%"></i></span><span class="small dim">{c.e === null ? t("no energy data") : t("energy {n}%", { n: c.e })}</span></button><ul>{#each c.l as k (k.id)}<li class:dn={k.doneOn}><button onclick={() => overlays.open({ kind: "task", id: k.id })}>{k.title}</button></li>{/each}</ul></section>{/each}</div>
  <div class="row-line ev">{#if offer === null}<button class="btn" onclick={() => (offer = planWeek(d, days, store.today))}><Icon name="sliders" size={17} />{t("Suggest a more even week")}</button><p class="small dim">{t("Uses your usual energy on each weekday. You decide what moves.")}</p>{:else if offer.length}<Moves moves={offer} />{:else}<p class="dim">{t("The rest of the week is even enough.")}</p>{/if}</div>
</Sheet>
<style>.top { display: flex; align-items: center; gap: 18px; flex-wrap: wrap; } .top :global(.seg) { width: 310px; } h3 { font-size: 12.5px; margin: 22px 0 8px; } .aims { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; } .aims label { display: flex; align-items: center; gap: 12px; } .aims b { font-size: 22px; color: var(--mint); } .pool { gap: 7px; margin-top: 8px; } .pool .tag { max-width: 260px; } .late:not(.on) { box-shadow: inset 0 0 0 1px rgb(255 210 196 / .5); }
  .cols { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 10px; margin-top: 22px; } section { border-top: 1px solid var(--line); min-height: 170px; transition: background-color .2s; border-radius: 0 0 14px 14px; } .past { opacity: .5; } .hd { display: block; width: 100%; padding: 10px 4px 8px; } .hd b { font-weight: 600; display: block; } .aim .hd { background: rgb(228 234 217 / .2); border-radius: 0 0 12px 12px; } .meter { display: block; margin: 7px 0 5px; } .over { background: #f0b9a4 !important; } section ul { padding: 0 4px; } li button { padding: 5px 0; font-size: 13.5px; font-weight: 550; line-height: 1.3; width: 100%; overflow-wrap: anywhere; } .dn { opacity: .5; text-decoration: line-through; } .ev { margin-top: 18px; padding-top: 18px; display: grid; gap: 8px; justify-items: start; }
  @media (max-width: 760px) { .aims { grid-template-columns: 1fr; } .cols { grid-template-columns: 1fr; gap: 4px; } section { min-height: 0; } .hd { min-height: 60px; } .top :global(.seg) { width: 100%; } }</style>
