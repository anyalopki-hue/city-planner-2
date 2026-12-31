<script lang="ts">
  import { addDays, quarterOf, weeksOfYear, yearLeft } from "../lib/dates";
  import { date, t, word } from "../lib/i18n.svelte";
  import { mean, weekIndex } from "../lib/metrics";
  import { store } from "../lib/store.svelte";
  import { overlays } from "../ui/overlay.svelte";
  import { hint } from "../ui/Tip.svelte";
  let { year, legend = true }: { year: number; legend?: boolean } = $props();
  const starts = $derived(weeksOfYear(year, store.s.weekStart)), past = $derived(year < +store.today.slice(0, 4)), now = $derived(past ? starts.length : weekIndex(starts, store.today, store.s.weekStart)), rest = $derived(yearLeft(store.today, store.s.weekStart));
  const list = $derived(starts.map((s, i) => { const l: number[] = []; for (let k = 0; k < 7; k++) { const e = store.data.energy[addDays(s, k)]; if (e) l.push(e.v); } return { s, i, v: mean(l) }; }));
  /** No notes stay an empty frame, so a week without data never looks like a week at zero. */
  const tint = (v: number) => { const k = Math.max(0, Math.min(1, (v - 20) / 58)); return `color-mix(in srgb, #f6f4dd ${Math.round(k * 100)}%, #2b2d3a)`; };
</script>

<p class="cap left" use:hint={past ? "" : `${t("Week {n}", { n: rest.week })} / ${rest.of} · ${t("Quarter {n}", { n: quarterOf(store.today) })}`}>{#if past}{t("{n} {w} of the year", { n: starts.length, w: word(starts.length, "week") })}{:else if !rest.days}{t("The last day of the year")}{:else}{rest.weeks ? t("{n} {w} left", { n: rest.weeks, w: word(rest.weeks, "week") }) : t("The last week")} · {rest.days} {word(rest.days, "day")}{/if}</p>
<ol>{#each list as w (w.s)}<li style:--i={w.i} style:--r={Math.floor(w.i / 11)}><button class:none={w.v === null} class:ahead={w.i > now} class:now={w.i === now} style:background={w.v === null || w.i === now ? "" : tint(w.v)} use:hint={`${t("Week {n}", { n: w.i + 1 })} · ${date(w.s, store.s)} – ${date(addDays(w.s, 6), store.s)}${w.v === null ? "" : ` · ${Math.round(w.v)}%`}`} aria-label="{t('Week {n}', { n: w.i + 1 })}: {w.v === null ? t('No energy noted') : Math.round(w.v) + '%'}" onclick={() => overlays.open({ kind: "energy" })}></button></li>{/each}</ol>
{#if legend}<p class="key"><span>{t("low")}</span><i></i><span>{t("high")}</span><em>{t("week colour = your energy")}</em></p>{/if}

<style>
  .left { margin-top: 5px; } ol { display: grid; grid-template-columns: repeat(11, minmax(0, 1fr)); gap: 3.6px; margin-top: 11px; } li { aspect-ratio: 1; animation: appear calc(.45s * var(--d, 1)) var(--ease) backwards; animation-delay: calc((var(--at, 0ms) + 40ms + var(--r) * 45ms + (var(--i) - var(--r) * 11) * 12ms) * var(--g, 1)); }
  button { display: block; width: 100%; height: 100%; border-radius: 21%; box-shadow: inset 0 0 0 1px rgb(255 255 255 / .2); transition: transform var(--t-press) var(--ease); } .none { background: rgb(255 255 255 / .13); box-shadow: inset 0 0 0 1px rgb(255 255 255 / .27); } .ahead { background: rgb(255 255 255 / .05); box-shadow: inset 0 0 0 1px rgb(255 255 255 / .13); } .now { background: rgb(255 255 255 / .06); box-shadow: 0 0 0 .5px #fbf9f0, inset 0 0 0 1px #fbf9f0; }
  @media (hover: hover) { button:hover { transform: scale(1.08); } }
  .key { display: flex; align-items: center; gap: 8px; font-size: 12px; font-weight: 550; margin-top: 8px; line-height: 1; } .key i { width: 64px; height: 4px; border-radius: 2px; background: linear-gradient(90deg, #22252c, #f4f3ea); } em { font-style: normal; font-weight: 500; color: rgb(247 243 236 / .6); margin-left: 6px; white-space: nowrap; } em:lang(ru) { font-size: 11px; letter-spacing: -.01em; margin-left: 2px; }
</style>
