<script lang="ts">
  import { addDays, weekDays } from "../lib/dates";
  import { t, weekdayName } from "../lib/i18n.svelte";
  import { bestDay, energyMean } from "../lib/metrics";
  import { store } from "../lib/store.svelte";
  import Num from "../ui/Num.svelte";
  import { overlays } from "../ui/overlay.svelte";
  import Panel from "../ui/Panel.svelte";
  import { hint } from "../ui/Tip.svelte";
  import WeekHead from "../ui/WeekHead.svelte";
  let offset = $state(0);
  const days = $derived(weekDays(addDays(store.today, offset * 7), store.s.weekStart)), avg = $derived(energyMean(store.data, days[0]!, days[6]!)), year = $derived(energyMean(store.data, store.today.slice(0, 4) + "-01-01", store.today)), best = $derived(bestDay(store.data, days[0]!, days[6]!));
</script>

<Panel class="a-energy ew">
  <WeekHead title={t("Energy")} past={t("Energy")} {offset} onshift={(n) => (offset = n)} />
  <p class="big"><b class="serif mint">{#if avg === null}–{:else}<Num value={avg} format={(n) => n + "%"} />{/if}</b> <span>{offset ? t("that week") : t("this week")}</span></p>
  <ol>{#each days as d, i (d)}{@const e = store.data.energy[d]}
    <li class:now={d === store.today}><button onclick={() => overlays.open({ kind: "energy" })} use:hint={e ? `${weekdayName(d, "long")}: ${e.v}%` : d > store.today ? "" : t("No energy noted")} aria-label="{weekdayName(d, 'long')}: {e ? e.v + '%' : t('No energy noted')}">
      <span class="col">{#if e}<span class="v tn">{e.v}</span><i class="bar" style:height="{Math.max(4, e.v)}%" style:--i={i}></i>{:else}<i class="stub"></i>{/if}</span><span class="d">{weekdayName(d, "narrow")}</span></button></li>{/each}</ol>
  <p class="foot">{#if year === null}{t("Note your energy in Today.")}{:else}{t("Year average {n}%", { n: year })}{#if best}{' · '}{t("best day {day}", { day: weekdayName(best) })}{/if}{/if}</p>
</Panel>

<style>
  :global(.ew) { display: flex; flex-direction: column; } .big { margin-top: 12px; } b { font-size: 33px; line-height: 1; margin-right: 3px; } .big span { font-weight: 600; font-size: 13px; }
  ol { flex: 1; min-height: 0; display: flex; gap: 0; margin-top: 8px; } li { flex: 1; min-width: 0; } button { display: flex; flex-direction: column; align-items: center; width: 100%; height: 100%; } .col { flex: 1; min-height: 0; width: 100%; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; padding-top: 18px; position: relative; } .v { font-size: 12px; font-weight: 650; line-height: 1; margin-bottom: 5px; }
  .bar { width: min(27px, 74%); border-radius: 6px 6px 3px 3px; background: linear-gradient(180deg, #e0ebda, rgb(188 208 196 / .86)); transform-origin: bottom; transition: height .5s var(--ease); animation: grow .62s var(--ease) backwards; animation-delay: calc(120ms + var(--i) * 80ms); } @keyframes grow { from { transform: scaleY(.02); } } .now .bar { width: min(29px, 80%); border-radius: 7px 7px 4px 4px; box-shadow: inset 0 0 0 1.6px #f9f7ef; }
  .stub { width: min(26px, 72%); height: 7px; border-radius: 3px; background: rgb(255 255 255 / .26); } .d { font-size: 11.5px; font-weight: 600; margin-top: 7px; color: rgb(247 243 236 / .74); } .now .d { color: #fff; font-weight: 750; } .foot { font-size: 12.8px; font-weight: 600; margin-top: 12px; }
  @media (hover: hover) { button:hover .bar { filter: brightness(1.07); } button:hover .stub { background: rgb(255 255 255 / .4); } } @media (max-width: 760px) { ol { flex: none; height: 200px; } }
</style>
