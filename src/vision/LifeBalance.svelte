<script lang="ts">
  import { t } from "../lib/i18n.svelte";
  import { store } from "../lib/store.svelte";
  import Icon from "../ui/Icon.svelte";
  import Menu from "../ui/Menu.svelte";
  import { overlays } from "../ui/overlay.svelte";
  import Panel from "../ui/Panel.svelte";
  import Weeks from "./Weeks.svelte";
  import Wheel from "./Wheel.svelte";
  let back = $state(0); const now = $derived(+store.today.slice(0, 4)), year = $derived(now - back), first = $derived(Math.min(now, ...Object.keys(store.data.energy).map((d) => +d.slice(0, 4))));
</script>

<Panel class="a-life lb">
  <header><h2 class="serif"><span class="mint">{year}</span> {t("Life Balance")}</h2><span class="m" class:away={back > 0}>{#if first < now}<button class="orb bare yr" aria-label={t("Previous year")} disabled={year <= first} onclick={() => back++}><Icon name="prev" size={16} stroke={2} /></button><button class="orb bare yr" aria-label={t("Next year")} disabled={!back} onclick={() => back--}><Icon name="next" size={16} stroke={2} /></button>{/if}<Menu label={t("What the wheel shows")} class="orb bare" items={[{ name: t("Progress of goals"), on: store.s.wheel === "progress", run: () => store.set({ wheel: "progress" }) }, { name: t("How content I am"), on: store.s.wheel === "satisfaction", run: () => store.set({ wheel: "satisfaction" }) }, null, { name: t("Life spheres"), icon: "sliders", run: () => overlays.open({ kind: "settings", tab: "categories" }) }]}><Icon name="more" size={19} /></Menu></span></header>
  <Weeks {year} />
  <Wheel />
</Panel>

<style>
  :global(.lb) { display: flex; flex-direction: column; } header { display: flex; justify-content: space-between; align-items: center; } h2 { font-size: 32px; line-height: 1.12; letter-spacing: -.012em; } h2:lang(ru) { font-size: 25px; white-space: nowrap; } .m { display: flex; flex: none; opacity: 0; transition: opacity .2s; margin: -6px -8px -6px 0; } .m.away, :global(.lb:hover) .m, :global(.lb:focus-within) .m { opacity: 1; } .yr { width: 28px; } @media (hover: none) { .m { opacity: .8; } } @media (max-width: 1280px) and (min-width: 1101px) { h2 { font-size: 28px; } }
</style>
