<script lang="ts">
  import { habitsOf } from "../lib/habits";
  import { spanOf } from "../lib/dates";
  import { newGoal, uid } from "../lib/doc";
  import { goalAlive } from "../lib/goals";
  import { t } from "../lib/i18n.svelte";
  import { store } from "../lib/store.svelte";
  import { type Goal, GOAL_TYPES, type GoalType, type Horizon, HORIZONS } from "../lib/types";
  import { guard } from "../ui/guard";
  import { overlays } from "../ui/overlay.svelte";
  import { folding, growing } from "../ui/motion";
  import Sheet from "../ui/Sheet.svelte";
  let { o, close }: { o: { id: string; draft?: Partial<Goal> }; close: () => void } = $props();
  // svelte-ignore state_referenced_locally
  const was = store.data.goals.find((g) => g.id === o.id), dates = (h: Horizon) => { const s = spanOf(h === "custom" ? "year" : h, store.today, store.s.weekStart); return { from: h === "year" || h === "custom" ? store.today : s[0], due: s[1] }; };
  // svelte-ignore state_referenced_locally
  let v = $state<Goal>(structuredClone(was ?? newGoal({ ...dates(o.draft?.horizon ?? "year"), ...o.draft }))), steps = $state("");
  const TYPES: Record<GoalType, [string, string]> = { number: ["Number", "Count up to a target"], money: ["Money", "Save an amount"], steps: ["Steps", "Finish a list"], regular: ["Regular", "Days a habit was kept"], deadline: ["By a date", "One thing with a deadline"], manual: ["By feel", "Move the percentage yourself"] }, HN: Record<Horizon, string> = { day: "Day", week: "Week", month: "Month", quarter: "Quarter", year: "Year", custom: "Own dates" };
  /** The goal itself and everything under it cannot become its parent. */
  const under = $derived.by(() => { const s = new Set([v.id]); let more = true; while (more) { more = false; for (const g of store.data.goals) if (g.parentId && s.has(g.parentId) && !s.has(g.id)) { s.add(g.id); more = true; } } return s; }), parents = $derived(store.data.goals.filter((g) => goalAlive(g) && !under.has(g.id))), linked = $derived(habitsOf(store.data).filter((h) => h.goalId === v.id));
  let habit = $state("");
  const type = (x: GoalType) => { v.type = x; if (x === "manual" || x === "deadline") { v.start = 0; v.target = 100; v.unit = ""; v.current = Math.min(100, v.current); } if (x === "regular" && v.target === 100) v.target = 60; };
  guard(() => [v, steps, habit], () => !!v.title.trim() && !!v.from, () => save());
  function save(e?: Event) {
    e?.preventDefault(); const title = v.title.trim(); if (!title) return; const next: Goal = { ...($state.snapshot(v) as Goal), title, target: +v.target || 1, start: +v.start || 0, current: +v.current || 0, perTask: +v.perTask || 0 }; if (!was && next.current !== next.start) next.history = [{ at: store.today, value: next.current, note: "" }]; if (was && was.current !== next.current) next.history = [...next.history.filter((x) => x.at !== store.today), { at: store.today, value: next.current, note: "" }];
    if (next.type !== "steps" && next.type !== "regular") { const hit = next.target > next.start ? next.current >= next.target : next.current <= next.target; next.doneOn = hit ? (next.doneOn ?? store.today) : next.current !== was?.current ? null : next.doneOn; }
    const list = steps.split("\n").map((x) => x.trim()).filter(Boolean); store.act((d) => ({ goals: was ? d.goals.map((g) => (g.id === was.id ? next : g)) : [...d.goals, { ...next, sort: Math.max(0, ...d.goals.map((g) => g.sort)) + 1 }], ...(list.length ? { milestones: [...d.milestones, ...list.map((x, i) => ({ id: uid(), goalId: next.id, title: x, due: null, doneOn: null, sort: Date.now() + i }))] } : {}), ...(habit ? { habits: d.habits.map((h) => (h.id === habit ? { ...h, goalId: next.id } : h)) } : {}) }), was ? t("Saved") : t("Goal added")); close(); if (!was && store.screen === "goals" && !overlays.list.length) store.go("goals", next.id);
  }
</script>

<Sheet title={was ? t("Goal") : t("New goal")} onclose={close}>
  <form class="stack" id="goal-form" onsubmit={save}>
    <textarea class="serif ttl" rows="1" data-focus={was ? "" : "new"} maxlength="200" placeholder={t("What do you want to reach?")} aria-label={t("Title")} bind:value={v.title} onkeydown={(e) => { if (e.key === "Enter") { e.preventDefault(); (e.currentTarget as HTMLTextAreaElement).form?.requestSubmit(); } }}></textarea>
    <label class="field"><span class="lab">{t("Why it matters")}</span><textarea class="inp" rows="2" bind:value={v.why}></textarea></label>
    <div class="pair"><label class="field"><span class="lab">{t("Sphere")}</span><select class="inp" bind:value={v.categoryId}>{#each store.data.categories.filter((c) => !c.archived) as c}<option value={c.id}>{t(c.name)}</option>{/each}</select></label><label class="field"><span class="lab">{t("Horizon")}</span><select class="inp" value={v.horizon} onchange={(e) => { v.horizon = e.currentTarget.value as Horizon; if (!was) Object.assign(v, dates(v.horizon)); }}>{#each HORIZONS as h}<option value={h}>{t(HN[h])}</option>{/each}</select></label></div>
    <label class="field"><span class="lab">{t("Part of a larger goal")}</span><select class="inp" value={v.parentId ?? ""} onchange={(e) => (v.parentId = e.currentTarget.value || null)}><option value="">{t("Stands on its own")}</option>{#each parents as g}<option value={g.id}>{g.title}</option>{/each}</select></label>
    <div><span class="lab">{t("How it is measured")}</span><div class="types">{#each GOAL_TYPES as x}<button type="button" class:on={v.type === x} aria-pressed={v.type === x} onclick={() => type(x)}><b>{t(TYPES[x][0])}</b><span>{t(TYPES[x][1])}</span></button>{/each}</div></div>
    <div class="stack" {@attach growing}>
    {#if v.type === "number" || v.type === "money"}<div class="three"><label class="field"><span class="lab">{t("From")}</span><input class="inp" type="number" step="any" inputmode="decimal" bind:value={v.start} /></label><label class="field"><span class="lab">{t("Now")}</span><input class="inp" type="number" step="any" inputmode="decimal" bind:value={v.current} /></label><label class="field"><span class="lab">{t("Target")}</span><input class="inp" type="number" step="any" inputmode="decimal" bind:value={v.target} /></label></div>{#if v.type === "number"}<label class="field"><span class="lab">{t("Unit")}</span><input class="inp" maxlength="30" placeholder={t("books read, km, countries")} bind:value={v.unit} /></label>{/if}{/if}
    {#if v.type === "manual" || v.type === "deadline"}<label class="field"><span class="lab">{t("Now")}, %</span><input class="inp" type="number" min="0" max="100" inputmode="numeric" bind:value={v.current} /></label>{/if}
    {#if v.type === "steps"}<label class="field"><span class="lab">{was ? t("Add steps, one per line") : t("Steps, one per line")}</span><textarea class="inp" rows="4" bind:value={steps}></textarea></label>{/if}
    {#if v.type === "regular"}<div class="pair"><label class="field"><span class="lab">{t("Days to reach")}</span><input class="inp" type="number" min="1" inputmode="numeric" bind:value={v.target} /></label><label class="field"><span class="lab">{t("Habit to count")}</span><select class="inp" bind:value={habit}><option value="">{linked.map((h) => h.name).join(", ") || t("Choose")}</option>{#each habitsOf(store.data).filter((h) => !h.archivedOn && h.goalId !== v.id) as h}<option value={h.id}>{h.name}</option>{/each}</select></label></div>{/if}
    </div>
    <div class="pair"><label class="field"><span class="lab">{t("Starts")}</span><input class="inp" type="date" required bind:value={v.from} /></label><label class="field"><span class="lab">{t("Ends")}</span><input class="inp" type="date" min={v.from} value={v.due ?? ""} onchange={(e) => (v.due = e.currentTarget.value || null)} /></label></div>
    {#if v.type !== "steps" && v.type !== "regular"}<label class="field" transition:folding><span class="lab">{t("One finished task adds")}</span><input class="inp" type="number" step="any" min="0" inputmode="decimal" bind:value={v.perTask} /><span class="small dim note">{t("0 keeps tasks and progress apart: a ticked task prepares the goal but does not move it.")}</span></label>{/if}
    <label class="field"><span class="lab">{t("Description")}</span><textarea class="inp" rows="2" bind:value={v.description}></textarea></label><label class="field"><span class="lab">{t("Notes")}</span><textarea class="inp" rows="2" bind:value={v.notes}></textarea></label>
  </form>
  {#snippet foot()}<span class="grow"></span><button class="btn quiet" onclick={close}>{t("Cancel")}</button><button class="btn main" form="goal-form" disabled={!v.title.trim()}>{was ? t("Save changes") : t("Create goal")}</button>{/snippet}
</Sheet>
<style>.ttl { font-size: 24px; line-height: 1.25; field-sizing: content; min-height: 34px; } .types { display: grid; grid-template-columns: 1fr 1fr; gap: 7px; } .types button { padding: 9px 13px; border-radius: 13px; background: var(--fill); transition: background-color .2s, color .2s; } .types b { display: block; font-weight: 550; } .types span { font-size: 12.5px; opacity: .72; } .types .on { background: var(--accent); color: var(--ink); } .three { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; } .note { display: block; margin-top: 7px; line-height: 1.4; }</style>
