<script lang="ts">
  import { addDays, periodAt } from "../lib/dates";
  import { newTask, uid } from "../lib/doc";
  import { goalAlive } from "../lib/goals";
  import { t } from "../lib/i18n.svelte";
  import { store } from "../lib/store.svelte";
  import { blueprint, periodOf, toSeries } from "../lib/tasks";
  import { type Box, PERIODS, type Rule, type Task } from "../lib/types";
  import { PERIOD_NAME, PRIORITY } from "../lib/words";
  import Check from "../ui/Check.svelte";
  import Icon from "../ui/Icon.svelte";
  import { folding } from "../ui/motion";
  import Menu from "../ui/Menu.svelte";
  import { guard } from "../ui/guard";
  import { overlays } from "../ui/overlay.svelte";
  import RuleField from "../ui/RuleField.svelte";
  import Seg from "../ui/Seg.svelte";
  import Sheet from "../ui/Sheet.svelte";
  let { o, close }: { o: { id: string; draft?: Partial<Task> }; close: () => void } = $props();
  // svelte-ignore state_referenced_locally
  const was = o.id ? store.task(o.id) : null, series = was?.seriesId ? store.data.series.find((s) => s.id === was.seriesId) : undefined;
  // svelte-ignore state_referenced_locally
  let v = $state<Task>(structuredClone(was ?? newTask({ date: null, ...o.draft }))), rule = $state<Rule | null>(series ? { ...series.rule } : null), scope = $state<"one" | "all">("one"), sub = $state(""), tag = $state(""), more = $state(!!(was && (was.notes || was.subs.length || was.tags.length || was.deadline || was.goalId || was.projectId || was.remind !== null)));
  const cats = $derived(store.data.categories.filter((c) => !c.archived)), projects = $derived(store.data.projects.filter((p) => !p.archived)), goals = $derived(store.data.goals.filter((g) => goalAlive(g) && !g.doneOn || g.id === v.goalId));
  const setTime = (x: string) => { v.time = x || null; if (x) v.period = null; else v.remind = null; };
  function addSub(e?: Event) { e?.preventDefault(); const x = sub.trim(); if (x) v.subs = [...v.subs, { id: uid(), title: x, done: false }]; sub = ""; }
  function addTag(e?: Event) { e?.preventDefault(); const x = tag.trim().replace(/^#/, ""); if (x && !v.tags.includes(x)) v.tags = [...v.tags, x]; tag = ""; }
  const dirty = guard(() => [v, rule, sub.trim(), tag.trim()], () => !!v.title.trim(), () => save());
  /** What was changed in the form is kept before one of the actions below uses the task. */
  const first = (fn: () => void) => () => { if (dirty() && v.title.trim()) save(undefined, false); fn(); };
  function save(e?: Event, leave = true) {
    e?.preventDefault(); addSub(); addTag(); const next: Task = { ...$state.snapshot(v), title: v.title.trim() }; if (!next.title) return; const r = $state.snapshot(rule) as Rule | null, from = next.date ?? store.today; if (r) next.date = from; if (next.date && !next.time && !next.period) next.period = next.date === store.today ? periodAt(store.clock, store.s) : "morning";
    if (!was) { if (r) { const x = toSeries(next, r, from); store.act((d) => ({ tasks: [...d.tasks, x.task], series: [...d.series, x.series] }), t("Task added")); } else store.act((d) => ({ tasks: [...d.tasks, next] }), t("Task added")); }
    else if (!series) { if (r) { const x = toSeries(next, r, from); store.act((d) => ({ tasks: d.tasks.map((k) => (k.id === was.id ? x.task : k)), series: [...d.series, x.series] }), t("Saved")); } else store.edit(was.id, next, t("Saved")); }
    else {
      const changed = JSON.stringify(r) !== JSON.stringify(series.rule), all = scope === "all" || changed; store.edit(was.id, next, all ? "" : t("Saved"));
      if (all) store.act((d) => ({ series: d.series.map((s) => (s.id !== series.id ? s : r ? { ...s, rule: r, base: blueprint(next), ...(changed ? { from } : {}) } : { ...s, until: addDays(was.date ?? store.today, -1) })), tasks: d.tasks.map((k) => (k.seriesId === series.id && k.id !== was.id && !k.doneOn && !k.trashedAt && (k.date ?? "") > (was.date ?? "") ? { ...k, ...blueprint(next), subs: k.subs } : k)) }), t("Saved for this and later days"));
    }
    if (leave) close();
  }
  const stop = () => { store.trash([was!.id]); store.act((d) => ({ series: d.series.map((s) => (s.id === series!.id ? { ...s, until: addDays(was!.date ?? store.today, -1) } : s)) }), t("The task will not repeat any more")); close(); };
  const setDate = (x: string | null, box?: Box) => { v.date = x; if (box) v.box = box; if (!x) { v.time = null; v.period = null; } };
</script>

<Sheet title={was ? t("Task") : t("New task")} onclose={close}>
  <form class="stack" onsubmit={save} id="task-form">
    <div class="ttl"><textarea class="serif" rows="1" data-focus={was ? "" : "new"} maxlength="1000" placeholder={t("What needs doing?")} aria-label={t("Title")} bind:value={v.title} onkeydown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); save(); } }}></textarea></div>
    <div><span class="lab">{t("When")}</span><div class="flex wrap chips"><button type="button" class="tag" class:on={v.date === store.today} onclick={() => setDate(store.today)}>{t("Today")}</button><button type="button" class="tag" class:on={v.date === addDays(store.today, 1)} onclick={() => setDate(addDays(store.today, 1))}>{t("Tomorrow")}</button><button type="button" class="tag" class:on={!v.date && v.box === "inbox"} onclick={() => setDate(null, "inbox")}>{t("Inbox")}</button><button type="button" class="tag" class:on={!v.date && v.box === "anytime"} onclick={() => setDate(null, "anytime")}>{t("Anytime")}</button><button type="button" class="tag" class:on={!v.date && v.box === "someday"} onclick={() => setDate(null, "someday")}>{t("Someday")}</button></div></div>
    <div class="pair"><label class="field"><span class="lab">{t("Date")}</span><input class="inp" type="date" value={v.date ?? ""} onchange={(e) => setDate(e.currentTarget.value || null)} /></label><label class="field"><span class="lab">{t("Time")}</span><input class="inp" type="time" value={v.time ?? ""} disabled={!v.date} onchange={(e) => setTime(e.currentTarget.value)} /></label></div>
    {#if v.date && !v.time}<div transition:folding><Seg label={t("Part of the day")} value={v.period ?? periodOf(v, store.s)} options={PERIODS.map((p) => ({ id: p, name: t(PERIOD_NAME[p]) }))} onchange={(p) => (v.period = p)} /></div>{/if}
    <div class="pair"><label class="field"><span class="lab">{t("How long, minutes")}</span><input class="inp" type="number" inputmode="numeric" min="1" max="1440" value={v.minutes ?? ""} onchange={(e) => (v.minutes = +e.currentTarget.value > 0 ? Math.min(1440, Math.round(+e.currentTarget.value)) : null)} /></label><label class="field"><span class="lab">{t("Category")}</span><select class="inp" value={v.categoryId ?? ""} onchange={(e) => (v.categoryId = e.currentTarget.value || null)}><option value="">{t("None")}</option>{#each cats as c}<option value={c.id}>{t(c.name)}</option>{/each}</select></label></div>
    <RuleField bind:rule />
    <div><span class="lab">{t("Priority")}</span><Seg label={t("Priority")} value={v.priority} options={([0, 1, 2, 3] as const).map((n) => ({ id: n, name: t(PRIORITY[n]!) }))} onchange={(n) => (v.priority = n)} /></div>
    <div><span class="lab">{t("Smaller steps")}</span>{#each v.subs as s, i (s.id)}<div class="sub" transition:folding><Check on={s.done} size={19} label={s.title} onclick={() => (v.subs[i]!.done = !s.done)} /><input value={s.title} aria-label={t("Step")} onchange={(e) => { const x = e.currentTarget.value.trim(); if (x) v.subs[i]!.title = x; else v.subs = v.subs.filter((y) => y.id !== s.id); }} /><button type="button" class="orb bare" aria-label={t("Remove the step")} onclick={() => (v.subs = v.subs.filter((y) => y.id !== s.id))}><Icon name="x" size={15} /></button></div>{/each}<div class="sub"><Icon name="plus" size={18} /><input placeholder={t("Add a step")} aria-label={t("Add a step")} bind:value={sub} onkeydown={(e) => { if (e.key === "Enter") addSub(e); }} onblur={() => addSub()} /></div></div>
    {#if !more}<button type="button" class="btn quiet mr" onclick={() => (more = true)}><Icon name="down" size={16} />{t("Deadline, goal, notes and more")}</button>
    {:else}
      <div class="pair"><label class="field"><span class="lab">{t("Deadline")}</span><input class="inp" type="date" value={v.deadline ?? ""} onchange={(e) => (v.deadline = e.currentTarget.value || null)} /></label><label class="field"><span class="lab">{t("Reminder")}</span><select class="inp" disabled={!v.time} value={v.remind === null ? "" : String(v.remind)} onchange={(e) => (v.remind = e.currentTarget.value === "" ? null : +e.currentTarget.value)}><option value="">{v.time ? t("None") : t("Needs a time")}</option><option value="0">{t("At the time")}</option>{#each [5, 10, 15, 30, 60, 1440] as n}<option value={String(n)}>{n === 1440 ? t("A day before") : n === 60 ? t("An hour before") : t("{n} min before", { n })}</option>{/each}</select></label></div>
      <div class="pair"><label class="field"><span class="lab">{t("Project")}</span><select class="inp" value={v.projectId ?? ""} onchange={(e) => (v.projectId = e.currentTarget.value || null)}><option value="">{t("None")}</option>{#each projects as p}<option value={p.id}>{p.name}</option>{/each}</select></label><label class="field"><span class="lab">{t("Goal")}</span><select class="inp" value={v.goalId ?? ""} onchange={(e) => (v.goalId = e.currentTarget.value || null)}><option value="">{t("None")}</option>{#each goals as g}<option value={g.id}>{g.title}</option>{/each}</select></label></div>
      <div><span class="lab">{t("Tags")}</span><div class="flex wrap chips">{#each v.tags as x}<button type="button" class="tag" aria-label={t("Remove the tag {name}", { name: x })} onclick={() => (v.tags = v.tags.filter((y) => y !== x))}>{x}<Icon name="x" size={12} stroke={2.2} /></button>{/each}<input class="tin" placeholder={t("Add a tag")} aria-label={t("Add a tag")} bind:value={tag} onkeydown={(e) => { if (e.key === "Enter") addTag(e); }} onblur={() => addTag()} /></div></div>
      <label class="field"><span class="lab">{t("Notes")}</span><textarea class="inp" rows="3" bind:value={v.notes}></textarea></label>
    {/if}
    {#if series}<div><span class="lab">{t("Save changes for")}</span><Seg label={t("Save changes for")} value={scope} options={[{ id: "one", name: t("Only this day") }, { id: "all", name: t("This and later days") }]} onchange={(x) => (scope = x)} /></div>{/if}
  </form>
  {#snippet foot()}{#if was}<Menu label={t("More actions")} align="left" items={[{ name: was.doneOn ? t("Not done yet") : t("Mark as done"), icon: "check", run: first(() => { store.complete(was.id, !was.doneOn); close(); }) }, { name: t("Focus on it"), icon: "timer", run: first(() => overlays.swap({ kind: "focus", id: was.id })) }, { name: t("Move to tomorrow"), icon: "right", run: first(() => { store.tomorrow([was.id]); close(); }) }, { name: t("Make a copy"), icon: "copy", run: first(() => { store.copyTask(was.id); close(); }) }, { name: t("Move to the archive"), icon: "archive", run: first(() => { store.edit(was.id, { archived: true }, t("Moved to the archive")); close(); }) }, null, { name: t("Move to Trash"), icon: "trash", warn: true, run: () => { store.trash([was.id]); close(); } }, ...(series ? [{ name: t("Delete this and later days"), icon: "trash", warn: true, run: stop }] : [])]}><Icon name="more" size={19} /></Menu>{/if}<span class="grow"></span><button class="btn quiet" type="button" onclick={close}>{t("Cancel")}</button><button class="btn main" form="task-form" disabled={!v.title.trim()}>{was ? t("Save changes") : t("Save task")}</button>{/snippet}
</Sheet>

<style>.ttl textarea { font-size: 24px; line-height: 1.25; field-sizing: content; min-height: 34px; } .chips { gap: 7px; } .sub { display: flex; align-items: center; gap: 12px; min-height: 42px; border-bottom: 1px solid var(--line-soft); } .sub input { flex: 1; height: 40px; } .sub > :global(svg) { width: 19px; opacity: .7; } .mr { justify-self: start; margin-left: -10px; } .tin { height: 32px; width: 120px; }</style>
