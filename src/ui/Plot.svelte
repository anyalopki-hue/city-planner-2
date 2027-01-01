<script lang="ts">
  import { curve } from "../lib/curve";
  import { hint } from "./Tip.svelte";
  import { size } from "./size";
  /** One quiet line, or columns when there are few points. Days without data stay empty and are never drawn as zero. */
  let { points, max, height = 130, kind = "line", unit = (n: number) => String(n) }: { points: { label: string; v: number | null; tip?: string }[]; max?: number; height?: number; kind?: "line" | "bars"; unit?: (n: number) => string } = $props();
  let w = $state(360); const top = $derived(max ?? Math.max(1, ...points.map((p) => p.v ?? 0))), step = $derived(w / Math.max(1, points.length)), y = (v: number) => height - 3 - (v / top) * (height - 14);
  const runs = $derived.by(() => { const l: [number, number][][] = []; let cur: [number, number][] = []; points.forEach((p, i) => { if (p.v === null) { if (cur.length) l.push(cur); cur = []; } else cur.push([(i + 0.5) * step, y(p.v)]); }); if (cur.length) l.push(cur); return l; }), every = $derived(Math.ceil(points.length / Math.max(4, Math.floor(w / 46))));
</script>
<div class="plot" {@attach size((a) => (w = a))}>
  <svg width={w} {height} viewBox="0 0 {w} {height}" aria-hidden="true"><path class="ax" d="M0 {height - 2.5}H{w}M0 {y(top / 2)}H{w}M0 {y(top)}H{w}" />
    {#if kind === "bars"}{#each points as p, i}{#if p.v}<rect x={i * step + step * 0.2} y={y(p.v)} width={step * 0.6} height={height - 3 - y(p.v)} rx={Math.min(5, step * 0.18)} style:--i={i} />{/if}{/each}
    {:else}{#each runs as r}{#if r.length > 1}<path class="ar" d="{curve(r)}L{r.at(-1)![0]} {height - 3}L{r[0]![0]} {height - 3}Z" /><path class="ln" pathLength="1" d={curve(r)} />{:else}<circle cx={r[0]![0]} cy={r[0]![1]} r="3" />{/if}{/each}{/if}</svg>
  <span class="t tn" style:top="{y(top) - 17}px">{unit(top)}</span>
  <div class="hits">{#each points as p}<span use:hint={p.tip ?? (p.v === null ? "" : `${p.label}: ${unit(p.v)}`)}></span>{/each}</div>
  <div class="x">{#each points as p, i}<span class="tn">{i % every === 0 ? p.label : ""}</span>{/each}</div>
</div>
<style>.plot { position: relative; margin-top: 16px; } svg { display: block; overflow: visible; } .ax { stroke: rgb(255 255 255 / .12); } .ln { fill: none; stroke: #f4f2e4; stroke-width: 1.6; stroke-linecap: round; animation: line .7s .1s cubic-bezier(.45, .05, .25, 1) backwards; } .ar { fill: rgb(228 234 217 / .13); animation: appear .35s .6s backwards; } rect { transform-box: fill-box; transform-origin: bottom; animation: up .5s var(--ease) backwards; animation-delay: calc(80ms + var(--i) * 14ms); } @keyframes up { from { transform: scaleY(.02); } } rect, circle { fill: #dfe9da; } .t { position: absolute; right: 0; font-size: 11.5px; font-weight: 550; color: var(--t2); } .hits { position: absolute; inset: 0 0 20px; display: flex; } .hits span { flex: 1; } .x { display: flex; height: 20px; align-items: flex-end; } .x span { flex: 1; min-width: 0; text-align: center; font-size: 11.5px; font-weight: 550; color: var(--t2); white-space: nowrap; overflow: visible; display: flex; justify-content: center; } @media (hover: hover) { .hits span:hover { background: rgb(255 255 255 / .06); } }</style>
