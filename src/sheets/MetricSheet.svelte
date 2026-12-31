<script lang="ts">
  import { addDays, spanOf } from "../lib/dates";
  import { cap, date, monthYear, t } from "../lib/i18n.svelte";
  import { doneTasks, energyIn, metric, previous, reached } from "../lib/metrics";
  import { metricName, series, show } from "../lib/show";
  import { store } from "../lib/store.svelte";
  import Icon from "../ui/Icon.svelte";
  import Num from "../ui/Num.svelte";
  import { overlays } from "../ui/overlay.svelte";
  import Plot from "../ui/Plot.svelte";
  import Seg from "../ui/Seg.svelte";
  import Sheet from "../ui/Sheet.svelte";
  let { o, close }: { o: { id: string }; close: () => void } = $props(); let span = $state<"week" | "month" | "year">("year"), at = $state(store.today);
  const d = $derived(store.data), r = $derived(spanOf(span, at, store.s.weekStart)), m = $derived(metric(d, o.id, ...r)), before = $derived(previous(span, at, store.s.weekStart)), was = $derived(metric(d, o.id, ...before)), name = $derived(span === "year" ? r[0].slice(0, 4) : span === "month" ? monthYear(r[0]) : `${date(r[0], store.s)} – ${date(r[1], store.s)}`), started = $derived([...d.tasks.map((k) => k.doneOn), ...Object.keys(d.entries).map((k) => k.slice(-10)), ...Object.keys(d.energy)].filter(Boolean).sort()[0] as string | undefined);
  const known = $derived(!!started && before[1] >= started), diff = $derived(m.value !== null && was.value !== null ? m.value - was.value : null);
  const rows = $derived(o.id === "tasks" ? doneTasks(d, ...r).sort((a, b) => (a.doneOn! < b.doneOn! ? 1 : -1)).slice(0, 40).map((x) => ({ id: x.id, name: x.title, day: x.doneOn!, go: () => overlays.open({ kind: "task", id: x.id }) })) : o.id === "goals" ? reached(d, ...r).map((x) => ({ id: x.id, name: x.title, day: x.doneOn!, go: () => { close(); store.go("goals", x.id); } })) : o.id === "energyDays" ? energyIn(d, ...r).filter((e) => e.v >= store.s.goodEnergy).reverse().slice(0, 40).map((e) => ({ id: e.day, name: `${e.v}%`, day: e.day, go: () => { store.day = e.day; close(); store.go("today"); } })) : o.id === "focus" ? d.focus.filter((f) => f.date >= r[0] && f.date <= r[1]).reverse().slice(0, 40).map((f) => ({ id: f.id, name: `${f.title || t("Focus")} · ${show(m, f.minutes)}`, day: f.date, go: () => {} })) : []);
  const shift = (n: number) => { const x = n < 0 ? addDays(r[0], -1) : addDays(r[1], 1); if (x <= store.today) at = x; };
</script>
<Sheet title={cap(metricName(m))} onclose={close}>
  <Seg label={t("Period")} value={span} options={[{ id: "week", name: t("Week") }, { id: "month", name: t("Month") }, { id: "year", name: t("Year") }]} onchange={(v) => (span = v)} />
  <div class="flex nav"><button class="orb bare" aria-label={t("Earlier")} onclick={() => shift(-1)}><Icon name="prev" size={17} stroke={2} /></button><span class="cap">{name}</span><button class="orb bare" aria-label={t("Later")} disabled={r[1] >= store.today} onclick={() => shift(1)}><Icon name="next" size={17} stroke={2} /></button></div>
  <p class="big"><b class="serif"><Num value={m.value ?? 0} format={(n) => (m.value === null ? "–" : show(m, n))} /></b><span>{metricName(m)}</span></p>
  <p class="small dim">{#if known && diff !== null}{diff === 0 ? t("The same as before") : t(diff > 0 ? "{n} more than before" : "{n} less than before", { n: show(m, Math.abs(diff)) })}{" · "}{show(m, was.value)}{:else}{t("Nothing earlier to compare with yet.")}{/if}</p>
  <Plot kind={span === "month" ? "line" : "bars"} points={series(d, o.id, span, ...r, store.today)} max={m.format === "percent" ? 100 : undefined} unit={(n) => show(m, n)} />
  {#if rows.length}<ul>{#each rows as x (x.id)}<li><button onclick={x.go}><span class="grow">{x.name}</span><span class="small dim">{date(x.day, store.s)}</span></button></li>{/each}</ul>{/if}
  {#if o.id === "energyDays"}<label class="field lim"><span class="lab">{t("A good day starts at")} {store.s.goodEnergy}%</span><input type="range" class="rng" min="40" max="95" step="5" value={store.s.goodEnergy} oninput={(e) => store.set({ goodEnergy: +e.currentTarget.value })} /></label>{/if}
  {#snippet foot()}<button class="btn quiet" onclick={() => overlays.swap({ kind: "metrics" })}><Icon name="sliders" size={17} />{t("Choose numbers")}</button>{/snippet}
</Sheet>
<style>.nav { justify-content: space-between; margin: 10px -8px 0; } .big { display: flex; align-items: baseline; gap: 10px; margin: 12px 0 2px; font-weight: 600; } .big b { font-size: 44px; line-height: 1.1; } ul { margin-top: 18px; } li + li { border-top: 1px solid var(--line-soft); } li button { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 46px; font-weight: 550; } .lim { margin-top: 20px; }</style>
