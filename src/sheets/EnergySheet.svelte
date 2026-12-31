<script lang="ts">
  import { addDays, spanOf } from "../lib/dates";
  import { clockIn } from "../lib/day";
  import { clock, date, monthYear, t, weekdayName } from "../lib/i18n.svelte";
  import { energyIn, energyMean, mean, previous } from "../lib/metrics";
  import { parts } from "../lib/show";
  import { store } from "../lib/store.svelte";
  import Icon from "../ui/Icon.svelte";
  import Num from "../ui/Num.svelte";
  import Plot from "../ui/Plot.svelte";
  import Seg from "../ui/Seg.svelte";
  import Sheet from "../ui/Sheet.svelte";
  let { close }: { o: unknown; close: () => void } = $props(); let span = $state<"week" | "month" | "year">("month"), at = $state(store.today);
  const d = $derived(store.data), r = $derived(spanOf(span, at, store.s.weekStart)), avg = $derived(energyMean(d, ...r)), was = $derived(energyMean(d, ...previous(span, at, store.s.weekStart))), points = $derived(parts(span, ...r).map((p) => ({ label: p.label, v: energyMean(d, p.a, p.b) }))), days = $derived(energyIn(d, ...r).reverse()), name = $derived(span === "year" ? r[0].slice(0, 4) : span === "month" ? monthYear(r[0]) : `${date(r[0], store.s)} – ${date(r[1], store.s)}`);
  /** Average of each weekday over the last twelve weeks. */
  const week = $derived(Array.from({ length: 7 }, (_, i) => { const x = addDays(spanOf("week", store.today, store.s.weekStart)[0], i), l: number[] = []; for (let k = 0; k < 12; k++) { const e = d.energy[addDays(x, -7 * k)]; if (e) l.push(e.v); } const m = mean(l); return { label: weekdayName(x), v: m === null ? null : Math.round(m) }; }));
  const tz = $derived(store.demo ? "UTC" : store.tz);
</script>
<Sheet title={t("Energy")} onclose={close}>
  <Seg label={t("Period")} value={span} options={[{ id: "week", name: t("Week") }, { id: "month", name: t("Month") }, { id: "year", name: t("Year") }]} onchange={(v) => (span = v)} />
  <div class="flex nav"><button class="orb bare" aria-label={t("Earlier")} onclick={() => (at = addDays(r[0], -1))}><Icon name="prev" size={17} stroke={2} /></button><span class="cap">{name}</span><button class="orb bare" aria-label={t("Later")} disabled={r[1] >= store.today} onclick={() => (at = addDays(r[1], 1))}><Icon name="next" size={17} stroke={2} /></button></div>
  <p class="big"><b class="serif">{#if avg === null}–{:else}<Num value={avg} format={(n) => n + "%"} />{/if}</b><span class="dim">{was !== null && avg !== null ? (avg === was ? t("the same as before") : t(avg > was ? "{n} points higher than before" : "{n} points lower than before", { n: Math.abs(avg - was) })) : t("on average")}</span></p>
  <Plot {points} max={100} kind={span === "month" ? "line" : "bars"} unit={(n) => Math.round(n) + "%"} />
  <h3 class="cap">{t("By weekday")}</h3><p class="small dim">{t("The last twelve weeks")}</p><Plot points={week} max={100} kind="bars" height={90} unit={(n) => n + "%"} />
  {#if days.length}<h3 class="cap">{t("Notes of energy")}</h3><ul>{#each days.slice(0, 31) as e (e.day)}<li><span class="dy">{weekdayName(e.day)}, {date(e.day, store.s)}</span><span class="grow small dim tn">{(d.energy[e.day]?.log ?? []).length > 1 ? d.energy[e.day]!.log.map((l) => `${clock(clockIn(tz, new Date(l.at)), store.s)} ${l.v}%`).join(" · ") : ""}</span><b class="tn">{e.v}%</b></li>{/each}</ul>{:else}<p class="empty">{t("No energy noted in this period.")}</p>{/if}
</Sheet>
<style>.nav { justify-content: space-between; margin: 10px -8px 0; } .big { display: flex; align-items: baseline; gap: 12px; margin-top: 12px; } .big b { font-size: 44px; line-height: 1.1; } h3 { margin-top: 26px; font-size: 12.5px; } li { display: flex; align-items: center; gap: 12px; min-height: 44px; padding: 6px 0; } li + li { border-top: 1px solid var(--line-soft); } .dy { font-weight: 600; min-width: 96px; } li b { font-weight: 650; }</style>
