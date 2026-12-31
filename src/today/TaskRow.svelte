<script lang="ts">
  import { addDays } from "../lib/dates";
  import { clock, date, duration, t } from "../lib/i18n.svelte";
  import { store } from "../lib/store.svelte";
  import type { Task } from "../lib/types";
  import { ruleName } from "../lib/words";
  import Check from "../ui/Check.svelte";
  import Icon from "../ui/Icon.svelte";
  import { overlays } from "../ui/overlay.svelte";
  import { actions } from "../ui/context.svelte";
  import { taskDeeds } from "../ui/deeds";
  import { taps } from "../ui/names";
  import Rename from "../ui/Rename.svelte";
  import { swipe } from "../ui/swipe";
  let { task, leaving = false, editing = false, showDate = false, compact = false, onfinish }: { task: Task; leaving?: boolean; editing?: boolean; showDate?: boolean; compact?: boolean; onfinish: (title: HTMLElement, box: HTMLElement) => void } = $props();
  let title = $state<HTMLElement>(), box: HTMLElement, naming = $state(false); const tap = taps();
  const cat = $derived(store.data.categories.find((c) => c.id === task.categoryId)), series = $derived(task.seriesId ? store.data.series.find((s) => s.id === task.seriesId) : null), subs = $derived(task.subs.filter((s) => s.done).length), late = $derived(!!task.deadline && !task.doneOn && task.deadline < store.today);
  const tick = () => { if (task.doneOn && !leaving) store.complete(task.id, false); else if (!leaving && title) onfinish(title, box.querySelector<HTMLElement>(".check")!); };
</script>

<div class="row" class:leaving class:compact class:done={task.doneOn && !leaving} use:swipe={{ right: leaving ? undefined : tick, left: leaving || task.doneOn ? undefined : () => store.tomorrow([task.id]) }}>
  <span class="under r" aria-hidden="true"><Icon name="check" size={20} stroke={2.4} /></span><span class="under l" aria-hidden="true">{t("Tomorrow")}</span>
  <div class="slide" data-slide data-origin use:actions={() => (leaving ? [] : taskDeeds(task, { rename: () => (naming = true), finish: tick }))}>
    <span class="bx" bind:this={box}><Check on={!!task.doneOn} size={22} label={task.title} onclick={tick} /></span>
    {#snippet meta()}<span class="meta">{#if showDate && task.date}<span>{task.date === store.today ? t("Today") : task.date === addDays(store.today, 1) ? t("Tomorrow") : date(task.date, store.s, task.date.slice(0, 4) !== store.today.slice(0, 4))}</span>{/if}{#if task.time}<span class="tn">{clock(task.time, store.s)}</span>{/if}{#if cat}<span>{t(cat.name)}</span>{/if}{#if task.minutes}<span class="tn">{duration(task.minutes)}</span>{/if}{#if task.subs.length}<span class="tn">{subs}/{task.subs.length}</span>{/if}{#if series}<span class="ic" title={ruleName(series.rule)}><Icon name="repeat" size={13} stroke={2} /></span>{/if}{#if task.deadline}<span class:late>{t("due {day}", { day: date(task.deadline, store.s) })}</span>{/if}</span>{/snippet}
    {#if naming}<div class="main"><span class="title"><Rename value={task.title} max={300} onsave={(title) => store.edit(task.id, { title })} onclose={() => (naming = false)} /></span>{@render meta()}</div>
    {:else}<button class="main" onclick={(e) => tap.click(e, () => overlays.open({ kind: "task", id: task.id }))} ondblclick={(e) => tap.double(e, () => { if (!leaving) naming = true; })}><span class="title"><span class="ink" data-name bind:this={title}>{task.title}</span></span>{@render meta()}</button>{/if}
    {#if editing}<span class="ed" data-nodrag><button class="orb bare" aria-label={t("Move to tomorrow")} title={t("Move to tomorrow")} onclick={() => store.tomorrow([task.id])}><Icon name="right" size={18} /></button><button class="orb bare" aria-label={t("Move to Trash")} title={t("Move to Trash")} onclick={() => store.trash([task.id])}><Icon name="trash" size={17} /></button></span>
    {:else}<button class="flag press p{task.priority}" aria-label={task.priority ? t("Priority: {p}", { p: t(["None", "Low", "Medium", "High"][task.priority]!) }) : t("Mark as important")} aria-pressed={task.priority > 0} onclick={() => store.edit(task.id, { priority: task.priority ? 0 : 3 })}><Icon name="flag" size={18} stroke={1.8} fill={task.priority ? "currentColor" : "none"} /></button>{/if}
  </div>
</div>

<style>
  .row { position: relative; } .slide { position: relative; display: flex; align-items: flex-start; gap: 13px; min-height: 74px; padding: 14px 0 12px; transition: transform .3s var(--ease); touch-action: pan-y; } .compact .slide { min-height: 58px; padding: 10px 0 9px; } .bx { flex: none; margin-top: 2px; }
  .main { flex: 1; min-width: 0; display: block; border-radius: 6px; } .title { display: block; font-size: 17.5px; font-weight: 500; line-height: 1.32; letter-spacing: -.003em; overflow-wrap: anywhere; } .compact .title { font-size: 16px; }
  .ink { background: linear-gradient(currentColor, currentColor) no-repeat 0 57% / 0 1.6px; transition: background-size .13s linear, opacity .13s; } .leaving .ink, .done .ink { background-size: 100% 1.6px; opacity: .66; } .done .ink { opacity: .58; } .leaving :global(.dust) { opacity: 0 !important; transition: none !important; }
  .meta { display: flex; flex-wrap: wrap; gap: 1px 12px; margin-top: 4px; min-height: 16px; font-size: 12px; font-weight: 550; letter-spacing: .045em; text-transform: uppercase; color: rgb(247 243 236 / .84); transition: opacity .1s; } .compact .meta { margin-top: 2px; min-height: 0; } .ic { align-self: center; } .late { color: #ffcdbd; } :global(li.bare) .meta, :global(li.bare) .flag { opacity: 0; } .meta :global(svg) { display: block; }
  .flag { flex: none; display: grid; place-items: center; width: 40px; height: 40px; margin: -7px -10px 0 0; border-radius: 50%; color: rgb(247 243 236 / .66); } .flag.p3, .flag.p2 { color: #fdf9ec; } .flag.p1 { color: #cfdccd; } @media (hover: hover) { .flag:hover { background: var(--fill-2); } .main:hover .title { color: #fff; } }
  .ed { display: flex; margin: -5px -8px 0 0; } .ed .orb { color: var(--t2); }
  .under { position: absolute; inset: 8px 0; display: none; align-items: center; padding: 0 16px; border-radius: 16px; font-weight: 600; font-size: 13.5px; background: rgb(255 255 255 / .1); } .under.l { justify-content: flex-end; } :global([data-swipe="right"] > .under.r), :global([data-swipe="left"] > .under.l) { display: flex; } :global([data-far] > .under) { background: var(--accent); color: var(--ink); }
  @media (max-width: 760px) { .title { font-size: 17px; } .flag { width: 44px; height: 44px; margin-top: -9px; } .ed .orb { width: 44px; height: 44px; } }
</style>
