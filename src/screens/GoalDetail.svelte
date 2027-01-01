<script lang="ts">
  import { addDays, daysBetween, yearOf } from "../lib/dates";
  import { forecast, goalTotal, linkedHabits, linkedTasks, milestonesOf, progressAt, stagesOf, valueAt } from "../lib/goals";
  import { count, date, t } from "../lib/i18n.svelte";
  import { store } from "../lib/store.svelte";
  import type { Goal, Horizon } from "../lib/types";
  import { uid } from "../lib/doc";
  import { goalValue } from "../lib/words";
  import Check from "../ui/Check.svelte";
  import Icon from "../ui/Icon.svelte";
  import Menu from "../ui/Menu.svelte";
  import Num from "../ui/Num.svelte";
  import { actions } from "../ui/context.svelte";
  import { goalDeeds, habitDeeds, taskDeeds } from "../ui/deeds";
  import Rename from "../ui/Rename.svelte";
  import { overlays } from "../ui/overlay.svelte";
  import Panel from "../ui/Panel.svelte";
  import { hint } from "../ui/Tip.svelte";
  import { size } from "../ui/size";
  let { goal: g }: { goal: Goal } = $props(); let naming = $state(false), step = $state(""), w = $state(400);
  const HNAME: Record<Horizon, string> = { day: "Day", week: "Week", month: "Month", quarter: "Quarter", year: "Year", custom: "Own dates" }, NEXT: Partial<Record<Horizon, Horizon>> = { year: "quarter", custom: "month", quarter: "month", month: "week", week: "day" };
  const d = $derived(store.data), p = $derived(progressAt(d, g, store.today)), f = $derived(forecast(d, g, store.today)), cat = $derived(d.categories.find((c) => c.id === g.categoryId)), parent = $derived(d.goals.find((x) => x.id === g.parentId)), steps = $derived(milestonesOf(d, g.id)), stages = $derived(stagesOf(d, g.id)), tasks = $derived(linkedTasks(d, g.id).sort((a, b) => +!!a.doneOn - +!!b.doneOn || ((a.date ?? "9") < (b.date ?? "9") ? -1 : 1))), habits = $derived(linkedHabits(d, g.id));
  const H = 96; const line = $derived.by(() => { const n = Math.max(1, daysBetween(g.from, store.today)), k = Math.min(48, n), pts: [number, number][] = []; for (let i = 0; i <= k; i++) pts.push([(i / k) * w, H - 2 - progressAt(d, { ...g, doneOn: g.doneOn && g.doneOn <= addDays(g.from, Math.round((i / k) * n)) ? g.doneOn : null }, addDays(g.from, Math.round((i / k) * n))) * (H - 6)]); return pts; });
  const path = $derived(line.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(""));
  function add(e: Event) { e.preventDefault(); const title = step.trim(); if (!title) return; store.act((x) => ({ milestones: [...x.milestones, { id: uid(), goalId: g.id, title, due: null, doneOn: null, sort: (steps.at(-1)?.sort ?? 0) + 10 }] })); step = ""; }
  const own = $derived(g.type === "number" || g.type === "money" || g.type === "manual" || g.type === "deadline");
</script>

<Panel class="gd">
  <header><button class="orb bare back" aria-label={t("Back to the list")} onclick={() => store.go("goals")}><Icon name="prev" size={19} stroke={2} /></button><div class="grow"><p class="small dim">{t(cat?.name ?? "")} · {t(HNAME[g.horizon])}{#if parent}{" · "}<button class="up" onclick={() => store.go("goals", parent.id)}>{parent.title}</button>{/if}</p>{#if naming}<h2 class="serif"><Rename value={g.title} onsave={(title) => store.editGoal(g.id, { title })} onclose={() => (naming = false)} /></h2>{:else}<h2 class="serif"><span role="presentation" ondblclick={() => (naming = true)}>{g.title}</span></h2>{/if}</div>
    <Menu label={t("More actions")} items={goalDeeds(g, { rename: () => (naming = true) })}><Icon name="more" size={19} /></Menu></header>
  <div class="top"><b class="serif big"><Num value={Math.round(p * 100)} format={(n) => n + "%"} /></b><div class="grow"><p class="val tn">{goalValue(g, valueAt(d, g, store.today), goalTotal(d, g))}</p><p class="small dim">{#if g.doneOn}{t("Reached on {day}", { day: date(g.doneOn, store.s, true) })}{:else}{date(g.from, store.s, yearOf(g.from) !== yearOf(store.today))} – {g.due ? date(g.due, store.s, yearOf(g.due) !== yearOf(store.today)) : t("no end date")}{#if g.due && g.due >= store.today}{" · "}{t("{n} left", { n: count(daysBetween(store.today, g.due), "day") })}{/if}{/if}</p></div>{#if own}<button class="btn" onclick={() => overlays.open({ kind: "goalValue", id: g.id })}>{t("Update")}</button>{/if}</div>
  <div class="meter"><i style:width="{p * 100}%"></i></div>
  {#if f}<p class="small fc" class:late={f.late}>{f.late ? t("At this pace around {day}, later than planned.", { day: date(f.date, store.s, yearOf(f.date) !== yearOf(store.today)) }) : t("At this pace around {day}.", { day: date(f.date, store.s, yearOf(f.date) !== yearOf(store.today)) })}</p>{/if}
  {#if g.why}<blockquote class="serif"><i>{g.why}</i></blockquote>{/if}
  {#if g.description}<p class="text">{g.description}</p>{/if}
  {#if g.history.length > 1 || g.type === "steps" || g.type === "regular"}<div class="chart" {@attach size((a) => (w = a))}><svg width={w} height={H} viewBox="0 0 {w} {H}" aria-hidden="true"><path class="ax" d="M0 {H - 1.5}H{w}M0 2H{w}" /><path class="ar" d="{path}L{w} {H - 2}L0 {H - 2}Z" /><path class="ln" d={path} /></svg></div>{/if}

  {#if g.type === "steps" || steps.length}<h3 class="cap">{t("Steps")}</h3><ul>{#each steps as m (m.id)}<li class="st" class:done={m.doneOn}><Check on={!!m.doneOn} size={20} label={m.title} onclick={() => store.toggleMilestone(m.id)} /><span class="grow">{m.title}</span>{#if m.doneOn}<span class="small dim">{date(m.doneOn, store.s)}</span>{/if}<button class="orb bare" aria-label={t("Remove the step")} onclick={() => store.act((x) => ({ milestones: x.milestones.filter((y) => y.id !== m.id) }), t("Step removed"))}><Icon name="x" size={15} /></button></li>{/each}</ul><form class="addstep" onsubmit={add}><Icon name="plus" size={17} stroke={2} /><input bind:value={step} placeholder={t("Add a step")} aria-label={t("Add a step")} maxlength="200" enterkeyhint="done" /></form>{/if}

  {#if NEXT[g.horizon]}<h3 class="cap"><span>{t("Stages")}</span><button class="btn quiet sm" onclick={() => overlays.open({ kind: "goal", id: "", draft: { parentId: g.id, categoryId: g.categoryId, horizon: NEXT[g.horizon]! } })}><Icon name="plus" size={15} stroke={2} />{t({ quarter: "Quarter stage", month: "Month stage", week: "Week stage", day: "Step for a day", year: "", custom: "" }[NEXT[g.horizon]!])}</button></h3>{#if stages.length}<ul>{#each stages as s (s.id)}{@const q = progressAt(d, s, store.today)}<li use:actions={() => goalDeeds(s)}><button class="lk" onclick={() => store.go("goals", s.id)}><span class="grow"><b>{s.title}</b><span class="small dim">{t(HNAME[s.horizon])}{s.due ? ` · ${date(s.due, store.s)}` : ""}</span></span><span class="mini meter"><i style:width="{q * 100}%"></i></span><span class="tn">{Math.round(q * 100)}%</span></button></li>{/each}</ul>{/if}{/if}

  <h3 class="cap"><span>{t("Tasks")}</span><button class="btn quiet sm" onclick={() => overlays.open({ kind: "task", id: "", draft: { goalId: g.id, categoryId: g.categoryId, date: store.today, box: "anytime" } })}><Icon name="plus" size={15} stroke={2} />{t("Task")}</button></h3>
  {#if tasks.length}<ul>{#each tasks.slice(0, 12) as k (k.id)}<li class="st" class:done={k.doneOn} use:actions={() => taskDeeds(k)}><Check on={!!k.doneOn} size={20} label={k.title} onclick={() => store.complete(k.id, !k.doneOn)} /><button class="grow lk" onclick={() => overlays.open({ kind: "task", id: k.id })}>{k.title}</button><span class="small dim">{k.date ? date(k.date, store.s) : ""}</span></li>{/each}</ul>{/if}
  {#if own}<p class="small dim">{g.perTask ? t("Each finished task adds {n}.", { n: goalValue({ ...g, unit: "" }, g.perTask, g.target).split(" ")[0]! }) : t("Finished tasks do not move the progress by themselves. You can change that when editing the goal.")}</p>{/if}
  {#if habits.length}<h3 class="cap">{t("Habits")}</h3><ul>{#each habits as h (h.id)}<li use:actions={() => habitDeeds(h)}><button class="lk" onclick={() => store.go("habits", h.id)}><Icon name={h.icon} size={18} /><span class="grow">{h.name}</span><Icon name="right" size={15} /></button></li>{/each}</ul>{/if}
  {#if g.notes}<h3 class="cap">{t("Notes")}</h3><p class="text">{g.notes}</p>{/if}
  {#if g.history.length}<h3 class="cap">{t("History")}</h3><ul class="hist">{#each [...g.history].reverse().slice(0, 10) as x, i (x.at + i)}<li><span class="small dim">{date(x.at, store.s)}</span><b class="tn">{goalValue(g, x.value, g.target)}</b><span class="small dim clip grow" use:hint={x.note.length > 40 ? x.note.slice(0, 90) : ""}>{x.note}</span></li>{/each}</ul>{/if}
</Panel>

<style>
  :global(.panel.gd) { padding: 18px 24px 24px; animation: rise .32s var(--ease); } header { display: flex; align-items: flex-start; gap: 12px; } header h2 { font-size: 26px; margin-top: 2px; overflow-wrap: anywhere; } .up { text-decoration: underline; text-underline-offset: 3px; text-decoration-color: rgb(255 255 255 / .4); } .back { display: none; } .top { display: flex; align-items: center; gap: 18px; margin: 18px 0 12px; } .big { font-size: 40px; line-height: 1; } .val { font-weight: 550; font-size: 16px; } .fc { font-weight: 550; margin-top: 9px; } .late { color: #ffcdbd; }
  blockquote { margin: 20px 0 0; font-size: 19px; color: var(--mint); line-height: 1.35; } .text { margin-top: 12px; line-height: 1.5; white-space: pre-wrap; overflow-wrap: anywhere; } .chart { margin-top: 20px; height: 96px; } .ax { stroke: rgb(255 255 255 / .14); fill: none; } .ln { stroke: #f6f3e6; stroke-width: 1.6; fill: none; stroke-linejoin: round; } .ar { fill: rgb(228 234 217 / .13); }
  h3 { display: flex; align-items: center; justify-content: space-between; min-height: 32px; margin: 20px 0 2px; font-size: 12.5px; } h3 .btn { margin-right: -10px; letter-spacing: 0; text-transform: none; } li { min-height: 46px; } li + li { border-top: 1px solid var(--line-soft); } .st { display: flex; align-items: center; gap: 13px; } .st > .orb { opacity: 0; margin-right: -8px; } .st:hover > .orb, .st > .orb:focus-visible { opacity: 1; } @media (hover: none) { .st > .orb { opacity: .7; } } .done .grow { opacity: .55; text-decoration: line-through; }
  .lk { display: flex; align-items: center; gap: 13px; width: 100%; min-height: 46px; font-weight: 550; } .lk b { display: block; font-weight: 550; } .mini { width: 90px; } .addstep { display: flex; align-items: center; gap: 14px; min-height: 48px; border-top: 1px solid var(--line-soft); color: var(--t2); } .addstep input { flex: 1; height: 44px; color: var(--t1); } .hist li { display: flex; align-items: center; gap: 14px; min-height: 40px; } .hist li > :first-child { width: 56px; } .hist b { font-weight: 550; white-space: nowrap; }
  @media (max-width: 1240px) { .back { display: grid; margin: 4px 0 0 -8px; } } @media (max-width: 760px) { :global(.panel.gd) { padding: 14px 16px 20px; } header h2 { font-size: 23px; } .top { gap: 14px; } .big { font-size: 34px; } }
</style>
