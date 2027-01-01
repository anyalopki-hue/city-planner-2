<script lang="ts">
  import { addDays } from "../lib/dates";
  import { amountOn, doneOn, habitsOn, planOn, habitsOf } from "../lib/habits";
  import { date, num, t } from "../lib/i18n.svelte";
  import { store } from "../lib/store.svelte";
  import type { Habit } from "../lib/types";
  import { unitWord } from "../lib/words";
  import Check from "../ui/Check.svelte";
  import Icon from "../ui/Icon.svelte";
  import { folding } from "../ui/motion";
  import { actions } from "../ui/context.svelte";
  import { habitDeeds } from "../ui/deeds";
  import Now from "../ui/Now.svelte";
  import Rename from "../ui/Rename.svelte";
  import { overlays } from "../ui/overlay.svelte";
  import Panel from "../ui/Panel.svelte";
  let naming = $state("");
  const list = $derived(habitsOn(store.data, store.day)), off = $derived(store.data.offDays[store.day]), e = $derived(store.data.entries);
  const name = $derived(store.day === store.today ? t("Today") : store.day === addDays(store.today, -1) ? t("Yesterday") : date(store.day, store.s));
  const cells = (h: Habit) => (h.type === "count" && planOn(h, store.day).target / h.step <= 12 && planOn(h, store.day).target > 1 ? Math.round(planOn(h, store.day).target / h.step) : 0);
  const tap = (h: Habit, i: number) => { const n = (i + 1) * h.step; store.setAmount(h, store.day, amountOn(e, h, store.day) === n ? n - h.step : n); };
</script>

<Panel class="ht" aria-label={t("Habits")}>
  <header><h2 class="cap clip">{store.day === store.today ? t("Today's habits") : t("Habits")}</h2><div class="when"><button class="orb" aria-label={t("Previous day")} onclick={() => (store.day = addDays(store.day, -1))}><Icon name="prev" size={17} stroke={2.2} /></button><button class="cap day press" title={store.day !== store.today ? t("Back to today") : undefined} onclick={() => (store.day = store.today)}>{name}{#if store.day !== store.today}<Now />{/if}</button><button class="orb" aria-label={t("Next day")} disabled={store.day >= store.today} onclick={() => (store.day = addDays(store.day, 1))}><Icon name="next" size={17} stroke={2.2} /></button></div></header>
  {#if off}<button class="off" transition:folding onclick={() => overlays.open({ kind: "offday", day: store.day })}><Icon name="moon" size={16} />{t({ rest: "Day of rest", sick: "Sick day", holiday: "Holiday" }[off])}</button>{/if}
  <ul>
    {#each list as h, i (h.id)}{@const on = doneOn(e, h, store.day)}{@const n = amountOn(e, h, store.day)}{@const c = cells(h)}
      <li class:on style:--i={Math.min(i, 8)} in:folding out:folding use:actions={() => habitDeeds(h, { day: store.day, rename: () => (naming = h.id) })}>
        <button class="tile press" aria-label={h.name} onclick={() => store.go("habits", h.id)}><Icon name={h.icon} size={23} stroke={1.8} /></button>
        {#if naming === h.id}<div class="nm grow"><Rename value={h.name} onsave={(name) => store.editHabit(h.id, { name })} onclose={() => (naming = "")} /></div>
        {:else if c}<div class="grow"><button class="nm" onclick={() => store.go("habits", h.id)}>{h.name}</button><div class="cells">{#each { length: c } as _, i}<button class="cell press" class:full={n >= (i + 1) * h.step} aria-label="{h.name}: {num((i + 1) * h.step)}" aria-pressed={n >= (i + 1) * h.step} onclick={() => tap(h, i)}><Icon name={h.icon} size={16} stroke={2} /></button>{/each}</div></div><span class="v tn">{num(n)}/{num(planOn(h, store.day).target)}</span>
        {:else if h.type === "check" || h.type === "avoid" || h.type === "flex" || planOn(h, store.day).target === 1}<button class="nm grow" onclick={() => store.toggleHabit(h, store.day)}>{h.name}</button><Check {on} round size={25} label={h.name} onclick={() => store.toggleHabit(h, store.day)} />
        {:else}<div class="grow"><button class="nm" onclick={() => store.go("habits", h.id)}>{h.name}</button><span class="small dim tn">{num(n)} / {num(planOn(h, store.day).target)} {h.type === "money" ? store.s.currency : unitWord(planOn(h, store.day).target, h.unit)}</span></div><div class="step"><button class="orb" aria-label={t("Less")} disabled={!n} onclick={() => store.setAmount(h, store.day, n - h.step)}><Icon name="minus" size={16} stroke={2.2} /></button><button class="orb" aria-label={t("More of it")} onclick={() => store.setAmount(h, store.day, n + h.step)}><Icon name="plus" size={16} stroke={2.2} /></button></div>{/if}
      </li>{/each}
  </ul>
  {#if !list.length}<p class="empty" in:folding>{habitsOf(store.data).length ? t("No habits planned for this day.") : t("Small things you want to repeat will wait here.")}</p>{#if !habitsOf(store.data).length}<button class="btn sm say" onclick={() => overlays.open({ kind: "fill", hint: "habit" })}>{t("Say it in your own words")}</button>{/if}{/if}
  <button class="add press" onclick={() => overlays.open({ kind: "habit", id: "" })}><Icon name="plus" size={18} stroke={2} />{t("Add a habit")}</button>
</Panel>

<style>
  :global(.panel.ht) { padding: 15px 22px 12px; } header { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 36px; } .when { display: flex; align-items: center; gap: 6px; } .when .orb { width: 30px; height: 30px; } .day { min-width: 62px; text-align: center; min-height: 34px; font-size: 12.5px; }
  .off { display: flex; align-items: center; gap: 8px; min-height: 36px; font-weight: 550; font-size: 13.5px; color: var(--mint); }
  :global(.view.first) li { animation: appear .35s backwards; animation-delay: calc(190ms + var(--i) * 35ms); } ul { margin-top: 4px; } li { display: flex; align-items: center; gap: 15px; min-height: 71.6px; padding: 12px 0; } li + li, .add { border-top: 1px solid var(--line); }
  .tile { flex: none; display: grid; place-items: center; width: 46px; height: 46px; border-radius: 14px; background: rgb(255 255 255 / .16); transition: background-color .22s var(--ease), color .2s, transform var(--t-press) var(--ease); } .on .tile { background: #dfe9da; color: var(--ink); }
  .nm { display: block; font-size: 16px; font-weight: 500; line-height: 1.28; min-width: 0; overflow-wrap: anywhere; } button.nm.grow { align-self: stretch; } .v { font-weight: 500; font-size: 15px; }
  .cells { display: grid; grid-template-columns: repeat(6, 29px); gap: 5px; margin-top: 7px; } .cell { position: relative; width: 29px; height: 33px; display: grid; place-items: center; border-radius: 9px; background: rgb(255 255 255 / .1); box-shadow: inset 0 0 0 1px rgb(255 255 255 / .18); transition: background-color .2s, color .2s, transform var(--t-press) var(--ease); } .cell.full { background: #dfe9da; color: var(--ink); box-shadow: none; } .step { display: flex; gap: 8px; }
  .say { margin: 0 0 16px; } .add { display: flex; align-items: center; gap: 13px; width: 100%; min-height: 54px; padding-left: 13px; font-weight: 550; color: var(--t2); } @media (hover: hover) { .add:hover { color: #fff; } .cell:hover:not(.full) { background: rgb(255 255 255 / .26); } }
  @media (max-width: 760px) { :global(.panel.ht) { padding: 14px 16px 8px; } .cells { grid-template-columns: repeat(auto-fill, minmax(36px, 1fr)); gap: 7px; max-width: 200px; } .cell { width: auto; height: 42px; border-radius: 11px; } .when .orb { width: 36px; height: 36px; } }
</style>
