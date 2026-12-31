<script lang="ts">
  import { flip } from "svelte/animate";
  import { periodAt } from "../lib/dates";
  import { t } from "../lib/i18n.svelte";
  import { store } from "../lib/store.svelte";
  import { inOrder, periodOf, tasksOn } from "../lib/tasks";
  import { type Period, PERIODS, type Task } from "../lib/types";
  import { PERIOD_NAME } from "../lib/words";
  import Icon from "../ui/Icon.svelte";
  import { flipMs, folding } from "../ui/motion";
  import Num from "../ui/Num.svelte";
  import Panel from "../ui/Panel.svelte";
  import QuickAdd from "../ui/QuickAdd.svelte";
  import { between, type Drop, sortable } from "../ui/sortable";
  import { Leaving } from "./leaving.svelte";
  import TaskRow from "./TaskRow.svelte";
  let editing = $state(false); const gone = new Leaving();
  const all = $derived(tasksOn(store.data, store.today, store.today)), done = $derived(all.filter((x) => x.doneOn).length), now = $derived(periodAt(store.clock, store.s));
  const groups = $derived(PERIODS.map((p) => ({ p, list: all.filter((x) => periodOf(x, store.s) === p && (!x.doneOn || gone.has(x.id))).sort(inOrder) })));
  $effect(() => gone.check(all)); $effect(() => () => gone.clear());
  function drop(d: Drop) { const task = store.task(d.id); if (!task) return; const p = d.group as Period, list = all.filter((x) => periodOf(x, store.s) === p); store.edit(d.id, { period: p, sort: between(list, d.id, d.before), ...(task.time && periodAt(task.time, store.s) !== p ? { time: null } : {}) }, task.time && periodAt(task.time, store.s) !== p ? t("Moved, the time was removed") : ""); }
  const place = $derived<Partial<Task>>({ date: store.today, box: "anytime", period: now });
</script>

<Panel class="tl">
  <header><h2 class="serif">{t("Today")}</h2><span class="tn n"><Num id="tasks/{store.today}" value={done} />/{all.length}</span><button class="orb" class:lit={editing} aria-pressed={editing} aria-label={t("Edit the list")} onclick={() => (editing = !editing)}><Icon name={editing ? "check" : "pencil"} size={16} stroke={2} /></button></header>
  <div use:sortable={{ ondrop: drop }}>
    {#each groups as g (g.p)}
      <section aria-label={t(PERIOD_NAME[g.p])}>
        <h3 class="cap"><span>{t(PERIOD_NAME[g.p])}</span>{#if g.p === now}<b>{t("Now")}</b>{/if}<i></i></h3>
        <ul data-group={g.p}>{#each g.list as task (task.id)}<li data-id={task.id} animate:flip={flipMs()} in:folding out:folding><TaskRow {task} {editing} leaving={gone.has(task.id)} onfinish={(a, b) => gone.start(task, a, b)} /></li>{/each}</ul>
      </section>{/each}
  </div>
  {#if !all.length}<p class="empty">{t("Nothing is planned yet. Write the first thing below.")}</p>{:else if done === all.length && !gone.size}<p class="empty">{t("Everything planned for today is done.")}</p>{/if}
  <div class="add"><QuickAdd {place} /></div>
</Panel>

<style>
  :global(.panel.tl) { padding: 14px 22px 8px; } header { display: flex; align-items: center; gap: 14px; min-height: 42px; } h2 { flex: 1; font-size: 27px; } .n { font-weight: 550; font-size: 15px; } .lit { background: var(--accent); color: var(--ink); }
  section { margin-top: 8px; } section + section { margin-top: 12px; } h3 { display: flex; align-items: center; gap: 12px; height: 32px; font-size: 13.5px; } h3 i { flex: 1; height: 1px; background: var(--line); } h3 b { display: grid; place-items: center; min-width: 49px; height: 23px; padding: 0 11px; border-radius: 12px; background: var(--accent); color: var(--ink); font-size: 11.5px; font-weight: 600; letter-spacing: .06em; }
  :global(.view.first) section { animation: appear .35s backwards; animation-delay: 150ms; } :global(.view.first) section:nth-child(2) { animation-delay: 210ms; } :global(.view.first) section:nth-child(3) { animation-delay: 270ms; } ul { min-height: 14px; } li + li { border-top: 1px solid var(--line); } .add { border-top: 1px solid var(--line); margin-top: 8px; } .empty { padding-left: 2px; }
  @media (max-width: 760px) { :global(.panel.tl) { padding: 12px 16px 6px; } }
</style>
