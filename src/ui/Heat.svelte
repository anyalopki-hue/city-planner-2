<script lang="ts">
  import { addDays, monthOf, sinceStart } from "../lib/dates";
  import { date, monthName } from "../lib/i18n.svelte";
  import { store } from "../lib/store.svelte";
  import type { Day } from "../lib/types";
  import { size } from "./size";
  import { hint } from "./Tip.svelte";
  /** A year in small squares, one column a week. null: nothing was planned or noted, which is not the same as zero. */
  let { year, value, onpick, color = "#eef1dd", say }: { year: number; value: (d: Day) => number | null; onpick?: (d: Day) => void; color?: string; say?: (d: Day, v: number | null) => string } = $props();
  const weeks = $derived.by(() => { const first = `${year}-01-01`, out: { d: Day; v: number | null }[][] = []; let d = addDays(first, -sinceStart(first, store.s.weekStart)); while (d <= `${year}-12-31`) { const w: { d: Day; v: number | null }[] = []; for (let i = 0; i < 7; i++, d = addDays(d, 1)) w.push({ d, v: d.startsWith(String(year)) && d <= store.today ? value(d) : null }); out.push(w); } return out; });
  const months = $derived(weeks.map((w, i) => { const f = w.find((x) => x.d.endsWith("-01") && x.d.startsWith(String(year))); return f ? { i, m: f.d } : null; }).filter((x) => x !== null));
  /* Opens at the current month. */ let shown = 0; const place = (w: number, _: number, n: HTMLElement) => { if (!w || shown === year) return; shown = year; if (year === +store.today.slice(0, 4)) n.scrollLeft = (monthOf(store.today) / 12) * n.scrollWidth - w * 0.7; };
</script>
<div class="heat scroll" {@attach size(place)}><div class="in" style:--n={weeks.length} style:--c={color}>
  <div class="ms">{#each months as x}<span style:grid-column={x.i + 1}>{monthName(x.m).slice(0, 3)}</span>{/each}</div>
  <div class="ws">{#each weeks as w}<div>{#each w as x (x.d)}{#if !x.d.startsWith(String(year))}<i class="no"></i>{:else}<button tabindex="-1" disabled={x.d > store.today || !onpick} class:nil={x.v === null} class:fut={x.d > store.today} class:now={x.d === store.today} style:--v={x.v ?? 0} use:hint={x.d > store.today ? "" : (say?.(x.d, x.v) ?? `${date(x.d, store.s)}${x.v === null ? "" : `: ${Math.round(x.v * 100)}%`}`)} aria-label={date(x.d, store.s)} onclick={() => onpick?.(x.d)}></button>{/if}{/each}</div>{/each}</div>
</div></div>
<style>
  .heat { padding: 2px 2px 8px; margin: 0 -2px; } .in { min-width: 660px; } .ms { display: grid; grid-template-columns: repeat(var(--n), 1fr); height: 18px; font-size: 11.5px; font-weight: 550; color: var(--t2); } .ms span { white-space: nowrap; width: 0; } .ws { display: grid; grid-template-columns: repeat(var(--n), 1fr); gap: 3px; } .ws > div { display: grid; gap: 3px; }
  button, i { display: block; width: 100%; aspect-ratio: 1; border-radius: 24%; } button { background: color-mix(in srgb, var(--c) calc(var(--v) * 100%), rgb(255 255 255 / .1)); } .nil { background: none; box-shadow: inset 0 0 0 1px rgb(255 255 255 / .1); } .fut { background: none; box-shadow: inset 0 0 0 1px rgb(255 255 255 / .05); } .now { box-shadow: 0 0 0 1.2px rgb(255 255 255 / .9); } @media (hover: hover) { button:hover:not(:disabled) { outline: 1px solid rgb(255 255 255 / .7); } }
</style>
