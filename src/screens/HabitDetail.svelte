<script lang="ts">
  import { addDays, monthEnd, monthStart, spanOf } from "../lib/dates";
  import { amountOn, doneOn, pausedOn, plannedOn, planOn, rate, streaks } from "../lib/habits";
  import { count, date, duration, money, num, t, weekdayName } from "../lib/i18n.svelte";
  import { store } from "../lib/store.svelte";
  import type { Day, Habit } from "../lib/types";
  import { planName, unitWord } from "../lib/words";
  import Heat from "../ui/Heat.svelte";
  import Icon from "../ui/Icon.svelte";
  import Menu from "../ui/Menu.svelte";
  import Month from "../ui/Month.svelte";
  import { overlays } from "../ui/overlay.svelte";
  import Panel from "../ui/Panel.svelte";
  let { habit: h }: { habit: Habit } = $props();
  let cursor = $state<Day>(store.today), pick = $state<Day>("");
  const d = $derived(store.data), s = $derived(streaks(d, h, store.today, store.s.weekStart)), year = $derived(cursor.slice(0, 4)), all = $derived(rate(d, h, h.start, store.today, store.today)), month = $derived(rate(d, h, monthStart(cursor), monthEnd(cursor), store.today)), plan = $derived(planOn(h, store.today)), simple = $derived(h.type === "check" || h.type === "avoid" || h.type === "flex"), paused = $derived(pausedOn(h, store.today)), cat = $derived(d.categories.find((c) => c.id === h.categoryId)), goal = $derived(d.goals.find((g) => g.id === h.goalId));
  const amount = (n: number) => (h.type === "money" ? money(n, store.s.currency) : h.type === "duration" ? duration(n) : `${num(n)} ${unitWord(n, h.unit)}`);
  const edit = (v: Partial<Habit>, text = "") => store.act((x) => ({ habits: x.habits.map((y) => (y.id === h.id ? { ...y, ...v } : y)) }), text);
  const pause = () => edit(paused ? { pauses: h.pauses.map((p) => (p.from <= store.today && (!p.to || p.to >= store.today) ? { ...p, to: addDays(store.today, -1) } : p)).filter((p) => !p.to || p.to >= p.from) } : { pauses: [...h.pauses, { from: store.today, to: null }] }, paused ? t("The habit goes on") : t("Paused. These days will not count as missed."));
  const archive = () => { edit({ archivedOn: h.archivedOn ? null : store.today }, h.archivedOn ? t("Back among your habits") : t("Moved to the archive")); };
  const remove = () => { store.act((x) => { const entries = { ...x.entries }; for (const k in entries) if (k.startsWith(h.id + "|")) delete entries[k]; return { habits: x.habits.filter((y) => y.id !== h.id), entries }; }, t("Habit deleted")); store.go("habits"); };
  const tap = (x: Day) => { if (simple || plan.target === 1) store.toggleHabit(h, x); else pick = pick === x ? "" : x; };
  const last = $derived(Array.from({ length: 12 }, (_, i) => { const k = 11 - i, a = addDays(store.week[0]!, -7 * k), r = rate(d, h, a, spanOf("week", a, store.s.weekStart)[1], store.today); return { a, p: r.percent }; }));
</script>

<Panel class="hd">
  <header><button class="orb bare back" aria-label={t("Back to the list")} onclick={() => store.go("habits")}><Icon name="prev" size={19} stroke={2} /></button><span class="tile"><Icon name={h.icon} size={24} stroke={1.8} /></span><div class="grow"><h2 class="serif">{h.name}</h2><p class="small dim">{planName(plan)}{#if !simple}{" · "}{amount(plan.target)}{/if}{#if h.time}{" · "}{h.time}{/if}{#if cat}{" · "}{t(cat.name)}{/if}</p></div>
    <Menu label={t("More actions")} items={[{ name: t("Edit"), icon: "pencil", run: () => overlays.open({ kind: "habit", id: h.id }) }, { name: paused ? t("Go on") : t("Pause"), icon: paused ? "play" : "pause", run: pause }, { name: h.archivedOn ? t("Take out of the archive") : t("Move to the archive"), icon: "archive", run: archive }, null, { name: t("Delete"), icon: "trash", warn: true, run: remove }]}><Icon name="more" size={19} /></Menu></header>
  {#if paused || h.archivedOn}<p class="state">{h.archivedOn ? t("In the archive since {day}", { day: date(h.archivedOn, store.s, true) }) : t("On pause")}<button class="btn sm" onclick={h.archivedOn ? archive : pause}>{h.archivedOn ? t("Bring back") : t("Go on")}</button></p>{/if}
  <dl><div><dt>{t("Now in a row")}</dt><dd class="serif">{count(s.current, s.unit)}</dd></div><div><dt>{t("Best run")}</dt><dd class="serif">{count(s.best, s.unit)}</dd></div><div><dt>{t("Kept in all")}</dt><dd class="serif">{all.percent === null ? "–" : all.percent + "%"}</dd></div><div><dt>{simple ? t("Days done") : t("In all")}</dt><dd class="serif">{simple ? num(all.count) : amount(all.sum)}</dd></div></dl>
  <Month bind:cursor limit={store.today}>{#snippet cell(x: Day, inside: boolean)}{@const ok = doneOn(d.entries, h, x)}{@const n = amountOn(d.entries, h, x)}<button class="day" class:out={!inside} class:ok class:part={!ok && n > 0} class:idle={!plannedOn(h, x, d.offDays) && !ok} class:now={x === store.today} class:sel={pick === x} disabled={x > store.today || x < h.start} aria-pressed={ok} aria-label={date(x, store.s)} onclick={() => tap(x)}><span class="tn">{+x.slice(8)}</span></button>{/snippet}</Month>
  {#if pick}<form class="amount" onsubmit={(e) => { e.preventDefault(); pick = ""; }}><span class="grow">{weekdayName(pick, "long")}, {date(pick, store.s)}</span><button type="button" class="orb" aria-label={t("Less")} onclick={() => store.setAmount(h, pick, amountOn(d.entries, h, pick) - h.step)}><Icon name="minus" size={16} stroke={2} /></button><input class="inp tn" type="number" inputmode="decimal" min="0" step="any" aria-label={t("How much")} value={amountOn(d.entries, h, pick)} onchange={(e) => store.setAmount(h, pick, +e.currentTarget.value || 0)} /><button type="button" class="orb" aria-label={t("More of it")} onclick={() => store.setAmount(h, pick, amountOn(d.entries, h, pick) + h.step)}><Icon name="plus" size={16} stroke={2} /></button></form>{/if}
  <p class="small dim note">{month.percent === null ? t("Nothing was planned this month.") : t("{p}% of this month’s plan · {n}", { p: month.percent, n: count(month.count, "day") })}</p>
  <h3 class="cap">{t("Last 12 weeks")}</h3>
  <div class="weeks">{#each last as w}<span title={date(w.a, store.s)}><i style:height="{w.p === null ? 0 : Math.max(4, w.p)}%" class:none={w.p === null}></i></span>{/each}</div>
  <h3 class="cap">{year}</h3>
  <Heat year={+year} value={(x) => (x < h.start ? null : doneOn(d.entries, h, x) ? 1 : amountOn(d.entries, h, x) ? amountOn(d.entries, h, x) / planOn(h, x).target : plannedOn(h, x, d.offDays) && planOn(h, x).every === "day" ? 0 : null)} onpick={(x) => (cursor = x)} say={(x) => `${date(x, store.s)}${amountOn(d.entries, h, x) && !simple ? `: ${amount(amountOn(d.entries, h, x))}` : ""}`} />
  {#if goal}<button class="link row-line" onclick={() => store.go("goals", goal.id)}><Icon name="target" size={18} /><span class="grow">{goal.title}</span><Icon name="right" size={16} /></button>{/if}
  {#if h.notes}<p class="notes row-line">{h.notes}</p>{/if}
  {#if h.plans.length > 1}<h3 class="cap">{t("Plan over time")}</h3><ul class="small">{#each h.plans as p}<li>{t("From {day}", { day: date(p.from, store.s, true) })}: {planName(p)}{simple ? "" : `, ${amount(p.target)}`}</li>{/each}</ul>{/if}
</Panel>

<style>
  :global(.panel.hd) { padding: 20px 24px 22px; animation: rise .32s var(--ease); } header { display: flex; align-items: center; gap: 14px; } h2 { font-size: 24px; } .back { display: none; } .tile { flex: none; display: grid; place-items: center; width: 50px; height: 50px; border-radius: 16px; background: #dfe9da; color: var(--ink); }
  .state { display: flex; align-items: center; justify-content: space-between; margin-top: 14px; font-weight: 550; } dl { display: grid; grid-template-columns: repeat(4, auto); justify-content: space-between; gap: 12px 18px; margin: 20px 0 22px; } dt { font-size: 12px; font-weight: 550; color: var(--t2); } dd { margin: 1px 0 0; font-size: 21px; white-space: nowrap; }
  .day { display: grid; place-items: center; aspect-ratio: 1; max-height: 44px; width: 100%; font-weight: 550; font-size: 14px; } .day span { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; box-shadow: inset 0 0 0 1px rgb(255 255 255 / .32); transition: background-color .2s, color .2s; } .day.idle span { box-shadow: none; color: var(--t2); } .day.ok span { background: var(--accent); color: var(--ink); box-shadow: none; } .day.part span { background: rgb(228 234 217 / .3); } .day.now span { box-shadow: 0 0 0 1.3px rgb(255 255 255 / .9); } .day:disabled { opacity: .36; } .day.out { opacity: .3; } .day.sel span { box-shadow: 0 0 0 2px var(--accent); }
  .amount { display: flex; align-items: center; gap: 8px; margin: 10px 0 2px; font-weight: 550; } .amount .inp { width: 84px; text-align: center; } .note { margin: 10px 0 0; } h3 { margin: 24px 0 10px; font-size: 12px; }
  .weeks { display: flex; gap: 6px; height: 64px; } .weeks span { flex: 1; display: flex; align-items: flex-end; border-radius: 5px; background: rgb(255 255 255 / .07); overflow: hidden; } .weeks i { display: block; width: 100%; background: linear-gradient(180deg, #dde8d8, rgb(193 211 200 / .8)); border-radius: 5px; transition: height .5s var(--ease); }
  .link { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 50px; margin-top: 14px; font-weight: 550; } .notes { padding-top: 14px; margin-top: 14px; line-height: 1.5; white-space: pre-wrap; overflow-wrap: anywhere; } @media (hover: hover) { .day:hover:not(:disabled):not(.ok) span { background: rgb(255 255 255 / .18); } }
  @media (max-width: 1240px) { .back { display: grid; margin: 0 -8px 0 -8px; } } @media (max-width: 760px) { :global(.panel.hd) { padding: 16px 16px 20px; } dl { grid-template-columns: 1fr 1fr; } .day span { width: 38px; height: 38px; } h2 { font-size: 21px; } }
</style>
