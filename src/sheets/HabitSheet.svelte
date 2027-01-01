<script lang="ts">
  import { newHabit } from "../lib/doc";
  import { goalAlive } from "../lib/goals";
  import { planOn, withPlan } from "../lib/habits";
  import { t } from "../lib/i18n.svelte";
  import { store } from "../lib/store.svelte";
  import { EVERY_DAY, type Habit, HABIT_TYPES, type HabitPlan, type HabitType } from "../lib/types";
  import Icon from "../ui/Icon.svelte";
  import { folding, growing } from "../ui/motion";
  import { HABIT_ICONS } from "../ui/icons";
  import { guard } from "../ui/guard";
  import { overlays } from "../ui/overlay.svelte";
  import Seg from "../ui/Seg.svelte";
  import Sheet from "../ui/Sheet.svelte";
  import Switch from "../ui/Switch.svelte";
  import WeekdayPick from "../ui/WeekdayPick.svelte";
  import { askToNotify } from "../lib/remind";
  let { o, close }: { o: { id: string; category?: string }; close: () => void } = $props();
  const cats = store.data.categories.filter((c) => c.habits && !c.archived).sort((a, b) => a.sort - b.sort);
  // svelte-ignore state_referenced_locally
  const was = store.data.habits.find((h) => h.id === o.id);
  // svelte-ignore state_referenced_locally
  let v = $state<Habit>(structuredClone(was ?? newHabit({ start: store.today, categoryId: o.category ?? cats[0]?.id ?? "health" }))), plan = $state<HabitPlan>({ ...(was ? planOn(was, store.today) : newHabit({ start: store.today }).plans[0]!) }), icons = $state(false);
  const TYPES: Record<HabitType, [string, string]> = { check: ["Tick", "Done or not"], count: ["Count", "Glasses, pages, steps"], duration: ["Minutes", "Time spent"], number: ["Number", "Any measure"], money: ["Money", "An amount"], avoid: ["Stay away", "A day without it"], flex: ["Flexible", "Some days of the week"] }, amount = $derived(v.type === "count" || v.type === "duration" || v.type === "number" || v.type === "money");
  function type(x: HabitType) { v.type = x; if (x === "check" || x === "avoid" || x === "flex") { plan.target = 1; v.step = 1; v.unit = ""; } else { const base = { count: [8, 1, "glasses"], duration: [20, 5, "min"], number: [10, 1, ""], money: [10, 5, ""] }[x] as [number, number, string]; if (plan.target === 1) plan.target = base[0]; v.step = base[1]; v.unit = base[2]; } if (x === "flex" && plan.every === "day") { plan.every = "week"; plan.times = 3; } }
  guard(() => [v, plan], () => !!v.name.trim() && !!v.start, () => save());
  function save(e?: Event) {
    e?.preventDefault(); const name = v.name.trim(); if (!name) return; const p: HabitPlan = { ...$state.snapshot(plan), from: was ? store.today : v.start, days: plan.days || EVERY_DAY, times: Math.max(1, Math.min(plan.every === "week" ? 7 : 31, plan.times)), target: amount ? Math.max(0.01, plan.target) : 1 }, base = { ...($state.snapshot(v) as Habit), name, remind: v.remind && !!v.time };
    const next = was ? withPlan(base, p) : { ...base, plans: [p] }; store.act((d) => ({ habits: was ? d.habits.map((h) => (h.id === was.id ? next : h)) : [...d.habits, { ...next, sort: Math.max(0, ...d.habits.map((h) => h.sort)) + 1 }] }), was ? t("Saved") : t("Habit added")); close();
  }
  async function remind(x: boolean) { v.remind = x; if (x) { v.time ??= "09:00"; if (!store.s.notify) { if (await askToNotify()) store.set({ notify: true }); else store.say(t("Notifications are not allowed in this browser")); } } }
</script>

<Sheet title={was ? t("Habit") : t("New habit")} onclose={close}>
  <form class="stack" id="habit-form" onsubmit={save}>
    <div class="top"><button type="button" class="ic press" aria-label={t("Choose an icon")} aria-expanded={icons} onclick={() => (icons = !icons)}><Icon name={v.icon} size={25} stroke={1.8} /></button><input class="serif nm" data-focus={was ? "" : "new"} maxlength="80" placeholder={t("Name")} aria-label={t("Name")} bind:value={v.name} /></div>
    {#if !was && !v.name.trim()}<button type="button" class="btn quiet sm many" transition:folding onclick={() => overlays.swap({ kind: "fill", hint: "habit" }, true)}>{t("Several at once, in your own words")}</button>{/if}
    {#if icons}<div class="icons" transition:folding>{#each HABIT_ICONS as x}<button type="button" class:on={v.icon === x} aria-label={x} aria-pressed={v.icon === x} onclick={() => { v.icon = x; icons = false; }}><Icon name={x} size={20} /></button>{/each}</div>{/if}
    <div><span class="lab">{t("What counts")}</span><div class="types">{#each HABIT_TYPES as x}<button type="button" class:on={v.type === x} aria-pressed={v.type === x} onclick={() => type(x)}><b>{t(TYPES[x][0])}</b><span>{t(TYPES[x][1])}</span></button>{/each}</div></div>
    {#if amount}<div class="three" transition:folding><label class="field"><span class="lab">{t("Goal")}</span><input class="inp" type="number" min="0.01" step="any" inputmode="decimal" bind:value={plan.target} /></label>{#if v.type === "count" || v.type === "number"}<label class="field"><span class="lab">{t("Unit")}</span><input class="inp" maxlength="20" value={t(v.unit)} onchange={(e) => (v.unit = e.currentTarget.value.trim())} /></label>{/if}<label class="field"><span class="lab">{t("One tap adds")}</span><input class="inp" type="number" min="0.01" step="any" inputmode="decimal" bind:value={v.step} /></label></div>{/if}
    <div class="stack tight"><span class="lab">{t("How often")}</span><Seg label={t("How often")} value={plan.every} options={[{ id: "day", name: t("On days") }, { id: "week", name: t("Times a week") }, { id: "month", name: t("Times a month") }]} onchange={(x) => { plan.every = x; if (x !== "day" && plan.times < 2) plan.times = x === "week" ? 3 : 8; }} />
      <div {@attach growing}>{#if plan.every === "day"}<WeekdayPick value={plan.days} onchange={(x) => (plan.days = x || EVERY_DAY)} />{:else}<div class="times"><button type="button" class="orb" aria-label={t("Less")} onclick={() => (plan.times = Math.max(1, plan.times - 1))}><Icon name="minus" size={16} stroke={2} /></button><b class="serif tn">{plan.times}</b><button type="button" class="orb" aria-label={t("More of it")} onclick={() => (plan.times = Math.min(plan.every === "week" ? 7 : 31, plan.times + 1))}><Icon name="plus" size={16} stroke={2} /></button><span class="small dim">{t("On any days. Other days never count as missed.")}</span></div>{/if}</div></div>
    <div class="pair"><label class="field"><span class="lab">{t("Category")}</span><select class="inp" bind:value={v.categoryId}>{#each cats as c}<option value={c.id}>{t(c.name)}</option>{/each}</select></label><label class="field"><span class="lab">{t("Goal")}</span><select class="inp" value={v.goalId ?? ""} onchange={(e) => (v.goalId = e.currentTarget.value || null)}><option value="">{t("None")}</option>{#each store.data.goals.filter((g) => goalAlive(g)) as g}<option value={g.id}>{g.title}</option>{/each}</select></label></div>
    <div class="pair"><label class="field"><span class="lab">{t("Starts")}</span><input class="inp" type="date" required bind:value={v.start} /></label><label class="field"><span class="lab">{t("Ends")}</span><input class="inp" type="date" min={v.start} value={v.end ?? ""} onchange={(e) => (v.end = e.currentTarget.value || null)} /></label></div>
    <div class="rem"><Switch on={v.remind} label={t("Remind me")} note={t("While the app is open in a tab or installed and running")} onchange={remind} />{#if v.remind}<input class="inp" transition:folding type="time" aria-label={t("Time")} value={v.time ?? ""} onchange={(e) => (v.time = e.currentTarget.value || null)} />{/if}</div>
    <label class="field"><span class="lab">{t("Notes")}</span><textarea class="inp" rows="2" bind:value={v.notes}></textarea></label>
    {#if was}<p class="small dim">{t("A new plan starts today. Earlier days keep the plan they had.")}</p>{/if}
  </form>
  {#snippet foot()}<span class="grow"></span><button class="btn quiet" onclick={close}>{t("Cancel")}</button><button class="btn main" form="habit-form" disabled={!v.name.trim()}>{was ? t("Save changes") : t("Create habit")}</button>{/snippet}
</Sheet>

<style>.many { justify-self: start; margin: -8px 0 0 -12px; } .top { display: flex; align-items: center; gap: 14px; } .ic { display: grid; place-items: center; width: 54px; height: 54px; border-radius: 17px; background: #dfe9da; color: var(--ink); } .nm { flex: 1; font-size: 24px; height: 50px; } .icons { display: grid; grid-template-columns: repeat(auto-fill, minmax(44px, 1fr)); gap: 5px; } .icons button { display: grid; place-items: center; height: 44px; border-radius: 13px; } .icons .on { background: var(--accent); color: var(--ink); } .types { display: grid; grid-template-columns: 1fr 1fr; gap: 7px; } .types button { padding: 9px 13px; border-radius: 13px; background: var(--fill); transition: background-color .2s, color .2s; } .types b { display: block; font-weight: 550; } .types span { font-size: 12.5px; opacity: .72; } .types .on { background: var(--accent); color: var(--ink); } .three { display: grid; grid-template-columns: repeat(auto-fit, minmax(90px, 1fr)); gap: 12px; } .three .lab { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .tight { gap: 10px; } .tight .lab { margin-bottom: -3px; } .times { display: flex; align-items: center; gap: 12px; min-height: 42px; } .times b { font-size: 24px; min-width: 32px; text-align: center; } .rem { display: grid; gap: 6px; } @media (hover: hover) { .icons button:hover:not(.on) { background: var(--fill-2); } }</style>
