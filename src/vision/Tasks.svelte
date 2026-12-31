<script lang="ts">
  import { addDays } from "../lib/dates";
  import { count, t, weekdayName } from "../lib/i18n.svelte";
  import { taskWeek } from "../lib/metrics";
  import { store } from "../lib/store.svelte";
  import Num from "../ui/Num.svelte";
  import { overlays } from "../ui/overlay.svelte";
  import Panel from "../ui/Panel.svelte";
  import Ring from "../ui/Ring.svelte";
  import { hint } from "../ui/Tip.svelte";
  import WeekHead from "../ui/WeekHead.svelte";
  const ROWS = 11; let offset = $state(0);
  const w = $derived(taskWeek(store.data, addDays(store.today, offset * 7), store.today, store.s.weekStart));
</script>

<Panel class="a-tasks tw">
  <header><div class="grow"><WeekHead title={t("Tasks this week")} past={t("Tasks")} {offset} onshift={(n) => (offset = n)} /><p class="sum"><b class="serif"><Num id={offset ? "" : "week"} from={0} value={w.done} /></b> {t("of {n} done", { n: w.total })}</p></div><Ring share={w.share} play id={offset ? "" : "weekring"} /></header>
  <ol>
    {#each w.bars as b, i (b.day)}{@const ahead = b.day > store.today}{@const lit = ahead ? 0 : Math.round((b.share ?? 0) * ROWS)}
      <li class:now={b.day === store.today} class:ahead>
        <button onclick={() => overlays.open({ kind: "day", day: b.day })} use:hint={`${b.done} / ${count(b.total, "task")}`} aria-label="{weekdayName(b.day, 'long')}: {t('{a} of {b} done', { a: b.done, b: b.total })}">
          <span class="serif pct tn">{ahead || b.share === null ? "–" : `${Math.round(b.share * 100)}%`}</span>
          <span class="bar" style:--d={i}>{#each { length: ROWS } as _, r}<i class:on={ROWS - r <= lit} style:--k={ROWS - r}></i>{/each}</span>
          <span class="lab">{weekdayName(b.day)}</span>
        </button>
      </li>{/each}
  </ol>
</Panel>

<style>
  :global(.tw) { display: flex; flex-direction: column; } header { display: flex; align-items: flex-start; gap: 10px; margin: 0; } header :global(.ring) { margin: -3px 0 0; } .sum { font-weight: 550; font-size: 13px; margin-top: 6px; } .sum b { font-size: 20px; line-height: 1; margin-right: 1px; }
  ol { display: flex; gap: 7px; flex: 1; min-height: 0; max-height: 172px; margin-top: 16px; } li { flex: 1; min-width: 0; } button { display: flex; flex-direction: column; align-items: center; width: 100%; height: 100%; border-radius: 6px; }
  .pct { font-size: 14px; letter-spacing: -.02em; height: 19px; } .bar { flex: 1; min-height: 0; width: 100%; display: flex; flex-direction: column; justify-content: space-between; margin: 5px 0 9px; } .bar i { display: block; height: 4.6px; border-radius: 2.3px; background: rgb(255 255 255 / .13); }
  .bar .on { background: color-mix(in srgb, #f8f4e6 calc(var(--k) * 9%), #d9e6d9); animation: seg calc(.36s * var(--d, 1)) var(--ease) backwards; animation-delay: calc((var(--at, 0ms) + var(--d) * 40ms + var(--k) * 24ms) * var(--g, 1)); } @keyframes seg { from { background: rgb(255 255 255 / .13); } }
  .lab { margin: 0; font-size: 11.5px; font-weight: 550; letter-spacing: .045em; color: rgb(247 243 236 / .82); text-transform: uppercase; } .now .lab { color: #fff; font-weight: 650; } .ahead .lab, .ahead .pct { color: var(--t3); } @media (hover: hover) { button:hover .bar i:not(.on) { background: rgb(255 255 255 / .28); } }
  @media (max-width: 760px) { ol { max-height: none; height: 190px; flex: none; } }
</style>
