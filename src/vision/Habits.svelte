<script lang="ts">
  import { habitsOf } from "../lib/habits";
  import { addDays, weekDays } from "../lib/dates";
  import { curve } from "../lib/curve";
  import { t, weekdayName } from "../lib/i18n.svelte";
  import { habitLines } from "../lib/metrics";
  import { store } from "../lib/store.svelte";
  import Panel from "../ui/Panel.svelte";
  import { hint } from "../ui/Tip.svelte";
  import WeekHead from "../ui/WeekHead.svelte";
  import { size } from "../ui/size";
  let offset = $state(0), off = $state<string[]>([]), w = $state(260), h = $state(116);
  const days = $derived(weekDays(addDays(store.today, offset * 7), store.s.weekStart)), all = $derived(habitLines(store.data, days, store.today)), lines = $derived(all.filter((l) => !off.includes(l.id)));
  const top = $derived(Math.max(1, ...all.map((l) => habitsOf(store.data).filter((x) => x.categoryId === l.id && !x.archivedOn).length)));
  const X = (i: number) => 1 + (i / 6) * (w - 2), Y = (v: number) => 1.5 + (1 - v / top) * (h - 3), last = $derived(days.filter((d) => d <= store.today).length - 1);
  const drawn = $derived([...lines].sort((a, b) => b.points.reduce((x, y) => x + y, 0) - a.points.reduce((x, y) => x + y, 0)).map((l) => { const line = curve(l.points.map((v, i) => [X(i), Y(v)])); return { ...l, line, area: l.points.length > 1 ? `${line}L${X(l.points.length - 1).toFixed(1)} ${h - 1.5}L${X(0)} ${h - 1.5}Z` : "" }; }));
  const toggle = (id: string) => (off = off.includes(id) ? off.filter((x) => x !== id) : [...off, id]);
</script>

<Panel class="a-habits hw">
  <WeekHead title={t("Habits this week")} past={t("Habits")} {offset} onshift={(n) => (offset = n)} />
  {#if all.length}
    <div class="plot"><div class="area" {@attach size((a, b) => { w = a; h = b; })}>
      <svg viewBox="0 0 {w} {h}" width={w} height={h} aria-hidden="true">
        <defs>{#each all as l (l.id)}<linearGradient id="hw-{l.id}" x1="0" y1="0" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop offset="0" stop-color={l.color} stop-opacity=".4" /><stop offset="1" stop-color={l.color} stop-opacity=".02" /></linearGradient>{/each}</defs>
        <g class="grid"><path d="M1 1.5H{w}" /><path d="M1 {h / 2}H{w}" /><path class="base" d="M1 1.5V{h - 1.5}H{w}" /></g>
        <g class="lines">{#each drawn as l (l.id)}<path class="ar" d={l.area} fill="url(#hw-{l.id})" /><path class="ln" pathLength="1" d={l.line} stroke={l.color} />{#if l.points.length === 1}<circle cx={X(0) + 2} cy={Y(l.points[0]!)} r="3" fill={l.color} />{/if}{/each}</g>
        {#if last >= 0 && last < 6}<path class="now" d="M{X(last)} 1.5V{h - 1.5}" />{/if}
      </svg>
      {#each days as d, i (d)}{#if i <= last}<button class="hit" style:left="{(i / 6) * 100}%" aria-label={weekdayName(d, "long")} use:hint={`${weekdayName(d)}: ${lines.map((l) => `${t(l.name)} ${l.points[i]}`).join(" · ")}`} onclick={() => { store.day = d; store.go("today"); }}></button>{/if}{/each}
    </div>
    <div class="axis">{#each days as d, i (d)}<span class:on={i <= last} class:cur={d === store.today}>{weekdayName(d)}</span>{/each}</div></div>
    <div class="keys">{#each all as l, i (l.id)}<button class="key press" class:off={off.includes(l.id)} style:--i={i} aria-pressed={!off.includes(l.id)} onclick={() => toggle(l.id)}><i style:background={l.color}></i>{t(l.name)}</button>{/each}</div>
  {:else}<p class="empty">{t("Your habits will draw a line here.")}</p><button class="btn sm" onclick={() => store.go("habits")}>{t("Go to habits")}</button>{/if}
</Panel>

<style>
  :global(.hw) { display: flex; flex-direction: column; } .plot { flex: 1; min-height: 90px; max-height: 158px; display: flex; flex-direction: column; margin: 22px 8px 0 14px; } .area { position: relative; flex: 1; min-height: 0; } svg { position: absolute; inset: 0; overflow: visible; }
  .grid path { stroke: rgb(255 255 255 / .18); stroke-width: 1; fill: none; } .grid .base { stroke: rgb(255 255 255 / .4); } .now { stroke: rgb(255 255 255 / .45); stroke-dasharray: 1.5 4; fill: none; } .ln { fill: none; stroke-width: 1.6; stroke-linejoin: round; stroke-linecap: round; }
  .ln { animation: line calc(.7s * var(--d, 1)) cubic-bezier(.45, .05, .25, 1) backwards; animation-delay: calc((var(--at, 0ms) + 80ms) * var(--g, 1)); } .ar { animation: appear calc(.4s * var(--d, 1)) backwards; animation-delay: calc((var(--at, 0ms) + 560ms) * var(--g, 1)); }
  .hit { position: absolute; top: 0; bottom: -20px; width: 15%; transform: translateX(-50%); border-radius: 6px; } @media (hover: hover) { .hit:hover { background: linear-gradient(90deg, transparent calc(50% - .5px), rgb(255 255 255 / .7) 0 calc(50% + .5px), transparent 0); } }
  .axis { position: relative; height: 24px; margin-top: 7px; } .axis span { position: absolute; transform: translateX(-50%); font-size: 11.5px; font-weight: 550; color: var(--t3); } .axis .on { color: rgb(247 243 236 / .88); } .axis .cur { color: #fff; font-weight: 650; } .axis span:nth-child(1) { left: 0; } .axis span:nth-child(2) { left: 16.67%; } .axis span:nth-child(3) { left: 33.33%; } .axis span:nth-child(4) { left: 50%; } .axis span:nth-child(5) { left: 66.67%; } .axis span:nth-child(6) { left: 83.33%; } .axis span:nth-child(7) { left: 100%; }
  .keys { display: flex; flex-wrap: wrap; gap: 7px 6px; margin-top: auto; padding-top: 6px; } .key { position: relative; display: flex; align-items: center; gap: 8px; height: 25px; padding: 0 12px 0 11px; border-radius: 13px; font-size: 12.5px; font-weight: 550; background: rgb(220 226 226 / .2); animation: appear calc(.4s * var(--d, 1)) var(--ease) backwards; animation-delay: calc((var(--at, 0ms) + 180ms + var(--i) * 40ms) * var(--g, 1)); } .key::after { content: ""; position: absolute; inset: -5px 0; } .key i { width: 8px; height: 8px; border-radius: 50%; transition: opacity .2s; } .off { opacity: .5; } .off i { background: transparent !important; box-shadow: inset 0 0 0 1.5px #fff; }
  @media (hover: hover) { .key:hover { background: rgb(224 230 228 / .3); } } @media (max-width: 760px) { .plot { flex: none; height: 176px; max-height: none; } .key { height: 34px; border-radius: 17px; padding: 0 14px; } .keys { padding-top: 14px; } }
</style>
