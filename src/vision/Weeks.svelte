<script lang="ts">
  import { addDays, weeksOfYear } from "../lib/dates";
  import { date, t, word } from "../lib/i18n.svelte";
  import { mean, weekIndex } from "../lib/metrics";
  import { store } from "../lib/store.svelte";
  import { overlays } from "../ui/overlay.svelte";
  import { hint } from "../ui/Tip.svelte";
  let { year, legend = true }: { year: number; legend?: boolean } = $props();
  const starts = $derived(weeksOfYear(year, store.s.weekStart)), now = $derived(weekIndex(starts, store.today, store.s.weekStart));
  const list = $derived(starts.map((s, i) => { const l: number[] = []; for (let k = 0; k < 7; k++) { const e = store.data.energy[addDays(s, k)]; if (e) l.push(e.v); } return { s, i, v: mean(l) }; })), left = $derived(now < 0 ? 0 : starts.length - 1 - now);
  /** No notes stay an empty frame, so a week without data never looks like a week at zero. */
  const tint = (v: number) => { const k = Math.max(0, Math.min(1, (v - 20) / 58)); return `color-mix(in srgb, #f6f4dd ${Math.round(k * 100)}%, #2b2d3a)`; };
</script>

<p class="cap left">{left ? t("{n} {w} left", { n: left, w: word(left, "week") }) : t("The last week")}</p>
<ol>{#each list as w (w.s)}<li style:--i={w.i} style:--r={Math.floor(w.i / 11)}><button class:none={w.v === null} class:ahead={w.i > now} class:now={w.i === now} style:background={w.v === null || w.i === now ? "" : tint(w.v)} use:hint={`${t("Week {n}", { n: w.i + 1 })} · ${date(w.s, store.s)} – ${date(addDays(w.s, 6), store.s)}${w.v === null ? "" : ` · ${Math.round(w.v)}%`}`} aria-label="{t('Week {n}', { n: w.i + 1 })}: {w.v === null ? t('No energy noted') : Math.round(w.v) + '%'}" onclick={() => overlays.open({ kind: "energy" })}></button></li>{/each}</ol>
{#if legend}<p class="key"><span>{t("low")}</span><i></i><span>{t("high")}</span><em>{t("week colour = your energy")}</em></p>{/if}

<style>
  .left { margin-top: 5px; } ol { display: grid; grid-template-columns: repeat(11, minmax(0, 1fr)); gap: 3.6px; margin-top: 11px; } li { aspect-ratio: 1; animation: fall .5s var(--ease) backwards; animation-delay: calc(60ms + var(--r) * 210ms + (var(--i) - var(--r) * 11) * 34ms); } @keyframes fall { from { opacity: 0; transform: translateY(-22px); } }
  button { display: block; width: 100%; height: 100%; border-radius: 22%; box-shadow: inset 0 0 0 1px rgb(255 255 255 / .5); transition: transform .15s var(--ease); } .none { background: rgb(255 255 255 / .16); box-shadow: inset 0 0 0 1px rgb(255 255 255 / .42); } .ahead { background: rgb(255 255 255 / .07); box-shadow: inset 0 0 0 1px rgb(255 255 255 / .17); } .now { background: rgb(255 255 255 / .06); box-shadow: 0 0 0 1px #fbf9f0, inset 0 0 0 1px #fbf9f0; }
  @media (hover: hover) { button:hover { transform: scale(1.14); } }
  .key { display: flex; align-items: center; gap: 8px; font-size: 12px; font-weight: 600; margin-top: 8px; line-height: 1; } .key i { width: 68px; height: 6px; border-radius: 3px; background: linear-gradient(90deg, #22252c, #f4f3ea); } em { font-style: normal; font-weight: 500; color: rgb(247 243 236 / .6); margin-left: 6px; white-space: nowrap; } em:lang(ru) { font-size: 11px; letter-spacing: -.01em; margin-left: 2px; }
</style>
