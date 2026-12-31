<script lang="ts">
  import { flip } from "svelte/animate";
  import { t } from "../lib/i18n.svelte";
  import { metric, metricIds } from "../lib/metrics";
  import { metricName } from "../lib/show";
  import { store } from "../lib/store.svelte";
  import Icon from "../ui/Icon.svelte";
  import { flipMs } from "../ui/motion";
  import { shift } from "../ui/reorder";
  import Sheet from "../ui/Sheet.svelte";
  let { close }: { o: unknown; close: () => void } = $props(); const name = (id: string) => metricName(metric(store.data, id, "9999-01-01", "9999-01-01"), 2), on = $derived(store.s.metrics), rest = $derived(metricIds(store.data).filter((x) => !on.includes(x)));
  const put = (metrics: string[]) => store.act((d) => ({ settings: { ...d.settings, metrics } }));
</script>
<Sheet title={t("Numbers to show")} onclose={close}><p class="small dim">{t("Up to eight. All are counted from your planner.")}</p>
  <ul>{#each on as id, i (id)}<li animate:flip={flipMs()}><span class="grow clip">{name(id)}</span><button class="orb bare" aria-label={t("Move up")} disabled={!i} onclick={() => put(shift(on, i, -1))}><Icon name="up" size={16} /></button><button class="orb bare dn" aria-label={t("Move down")} disabled={i === on.length - 1} onclick={() => put(shift(on, i, 1))}><Icon name="up" size={16} /></button><button class="orb bare" aria-label={t("Remove")} onclick={() => put(on.filter((x) => x !== id))}><Icon name="x" size={16} /></button></li>{/each}</ul>
  <h3 class="cap">{t("More numbers")}</h3><ul>{#each rest as id (id)}<li class:dim={on.length >= 8}><span class="grow clip">{name(id)}</span><button class="orb bare" aria-label={t("Show {name}", { name: name(id) })} disabled={on.length >= 8} onclick={() => put([...on, id])}><Icon name="plus" size={17} stroke={2} /></button></li>{/each}</ul></Sheet>
<style>ul { margin-top: 8px; } li { display: flex; align-items: center; gap: 2px; min-height: 48px; font-weight: 550; } li span::first-letter { text-transform: uppercase; } li + li { border-top: 1px solid var(--line-soft); } h3 { margin-top: 24px; font-size: 12.5px; } .dn :global(svg) { transform: rotate(180deg); }</style>
