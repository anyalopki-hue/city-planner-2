<script lang="ts">
  import { shiftSpan, spanOf } from "../lib/dates";
  import { duration, money, num, t, word } from "../lib/i18n.svelte";
  import { metric, type Metric } from "../lib/metrics";
  import { store } from "../lib/store.svelte";
  import { firstDay, spanName } from "../lib/wrapped";
  import Icon from "../ui/Icon.svelte";
  import Menu from "../ui/Menu.svelte";
  import Num from "../ui/Num.svelte";
  import { overlays } from "../ui/overlay.svelte";
  import Panel from "../ui/Panel.svelte";
  let { wide = false }: { wide?: boolean } = $props();
  let span = $state<"week" | "month" | "year">("year"), back = $state(0); const pick = (s: typeof span) => { span = s; back = 0; }, first = $derived(firstDay(store.data));
  const range = $derived(spanOf(span, back ? shiftSpan(span, store.today, -back, store.s.weekStart) : store.today, store.s.weekStart)), list = $derived(store.s.metrics.map((id) => metric(store.data, id, ...range)));
  const title = $derived(span === "year" ? t("{year} in numbers", { year: range[0].slice(0, 4) }) : back ? spanName(span, ...range, store.s) : span === "month" ? t("This month in numbers") : t("This week in numbers"));
  const show = (m: Metric) => (n: number) => (m.value === null ? "–" : m.format === "money" ? money(Math.round(n), store.s.currency) : m.format === "percent" ? Math.round(n) + "%" : m.format === "minutes" ? duration(Math.round(n)) : num(n));
  const label = (m: Metric) => m.name || (m.one ? word(m.value ?? 0, m.one) : t(m.label));
  const quoteBack = () => store.set({ hidden: store.s.hidden.filter((x) => x !== "quote") });
</script>

<Panel class="a-num">
  <div class="top">
    <Menu label={t("Period and numbers")} class="ttl press" align="left" items={[{ name: t("This week"), on: span === "week", run: () => pick("week") }, { name: t("This month"), on: span === "month", run: () => pick("month") }, { name: t("This year"), on: span === "year", run: () => pick("year") }, null, { name: t("Choose numbers"), icon: "sliders", run: () => overlays.open({ kind: "metrics" }) }, ...(wide ? [{ name: t("Show the phrase"), icon: "quote", run: quoteBack }] : [])]}><span class="cap">{title}</span><span class="car"><Icon name="down" size={14} stroke={2.2} /></span></Menu>
    {#if back || (first && first < range[0])}<span class="turn" class:away={back > 0}><button class="orb bare" aria-label={t("Earlier")} disabled={!first || first >= range[0]} onclick={() => back++}><Icon name="prev" size={16} stroke={2} /></button><button class="orb bare" aria-label={t("Later")} disabled={!back} onclick={() => back--}><Icon name="next" size={16} stroke={2} /></button></span>{/if}
  </div>
  <ul class:wide>
    {#each list as m, i (m.id)}<li style:--i={i}><button class="tile" onclick={() => overlays.open({ kind: "metric", id: m.id })}><b class="serif"><Num id="number/{m.id}/{span}" from={0} ms={450} delay={60 + i * 25} value={m.value ?? 0} format={show(m)} /></b><span class="clip">{label(m)}</span></button></li>{/each}
    {#if !list.length}<li class="empty">{t("No numbers chosen yet.")}</li>{/if}
  </ul>
</Panel>

<style>
  .turn { display: flex; margin: -3px -8px 0 auto; opacity: 0; transition: opacity .2s; } .turn .orb { width: 30px; height: 30px; } .turn.away, :global(.panel:hover) .turn, :global(.panel:focus-within) .turn { opacity: 1; } @media (hover: none) { .turn { opacity: .8; } }
  .top { display: flex; margin: -5px 0 5px; min-height: 26px; } .top :global(.ttl) { display: flex; align-items: center; gap: 6px; } .car { opacity: 0; transition: opacity .2s; } :global(.panel:hover) .car, :global(.panel:focus-within) .car { opacity: .8; } @media (hover: none) { .car { opacity: .7; } }
  ul { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); grid-auto-rows: minmax(0, 1fr); gap: 7px; height: calc(100% - 22px); } ul.wide { grid-template-columns: repeat(8, minmax(0, 1fr)); grid-auto-rows: 80px; height: auto; } .empty { grid-column: 1 / -1; }
  li { min-width: 0; animation: rise calc(.45s * var(--d, 1)) var(--ease) backwards; animation-delay: calc((var(--at, 0ms) + 30ms + var(--i) * 28ms) * var(--g, 1)); }
  .tile { display: flex; flex-direction: column; justify-content: flex-start; width: 100%; height: 100%; min-height: 64px; padding: 9px 12px; border-radius: var(--r-s); color: var(--ink); background: linear-gradient(172deg, #dde7d8, #cfdccd); box-shadow: inset 0 1px 0 rgb(255 255 255 / .3); transition: transform var(--t-press) var(--ease), filter .2s; } .tile:active { transform: scale(.985); }
  .tile b { font-size: 26px; line-height: 1.1; letter-spacing: -.015em; } .tile .clip { color: #4b574f; font-size: 12.6px; font-weight: 500; letter-spacing: 0; margin-top: 2px; } @media (hover: hover) { .tile:hover { filter: brightness(1.05); } }
  @media (max-width: 1360px) and (min-width: 761px) { .tile { padding: 9px 8px; } .tile .clip { font-size: 12px; letter-spacing: 0; } }
  @media (max-width: 760px) { ul, ul.wide { grid-template-columns: 1fr 1fr; grid-auto-rows: 74px; height: auto; } }
</style>
