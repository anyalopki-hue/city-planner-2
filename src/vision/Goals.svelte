<script lang="ts">
  import { balance } from "../lib/goals";
  import { count, t } from "../lib/i18n.svelte";
  import { store } from "../lib/store.svelte";
  import Icon from "../ui/Icon.svelte";
  import Num from "../ui/Num.svelte";
  import { overlays } from "../ui/overlay.svelte";
  import Panel from "../ui/Panel.svelte";
  const list = $derived(balance(store.data, store.today));
</script>

<Panel class="a-goals gy">
  <header><h2 class="cap">{t("Goals of the year")}</h2><button class="go press" aria-label={t("Open goals")} onclick={() => store.go("goals")}><Icon name="right" size={20} stroke={2} /></button></header>
  <ul class="scroll">{#each list as s, i (s.cat.id)}<li style:--i={i}><button onclick={() => overlays.open({ kind: "sphere", id: s.cat.id })}><b class="serif clip">{t(s.cat.name)}</b><span class="pct"><Num id="goals/{s.cat.id}" from={0} ms={450} value={Math.round(s.value * 100)} format={(n) => n + "%"} /></span><span class="meter"><i style:width="{Math.max(s.value * 100, s.value ? 2 : 0)}%"></i></span><span class="n">{count(s.goals.length, "goal")}</span></button></li>{/each}</ul>
</Panel>

<style>
  :global(.gy) { display: flex; flex-direction: column; } header { display: flex; justify-content: space-between; align-items: center; } .go { width: 40px; height: 40px; margin: -13px -9px -13px 0; display: grid; place-items: center; border-radius: 50%; }
  ul { flex: 1; min-height: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 0 15px; grid-auto-rows: minmax(74px, 86px); margin-top: 9px; align-content: start; } li { min-width: 0; animation: appear calc(.45s * var(--d, 1)) var(--ease) backwards; animation-delay: calc((var(--at, 0ms) + 40ms + var(--i) * 45ms) * var(--g, 1)); } button { width: 100%; border-radius: 10px; } button:active b { opacity: .7; }
  b { display: block; font-size: 22px; line-height: 1.15; } b:lang(ru) { font-size: 19.5px; line-height: 1.3; letter-spacing: -.01em; } .pct { display: block; font-size: 14px; font-weight: 600; margin: 1px 0 7px; } .meter { display: block; } .meter i { animation: fill calc(.5s * var(--d, 1)) var(--ease) backwards; animation-delay: calc((var(--at, 0ms) + 120ms + var(--i) * 45ms) * var(--g, 1)); } @keyframes fill { from { width: 0; } } .n { display: block; font-size: 12px; font-weight: 550; margin-top: 7px; color: rgb(247 243 236 / .8); }
  @media (max-height: 840px) and (min-width: 761px) { b { font-size: 19px; } b:lang(ru) { font-size: 17.5px; } .pct { font-size: 13px; margin: 0 0 5px; } .n { font-size: 11.5px; margin-top: 5px; } }
  @media (max-width: 1360px) and (min-width: 761px) { b:lang(ru) { font-size: 15.5px; line-height: 1.45; } }
  @media (hover: hover) { li button:hover .meter { background: rgb(255 255 255 / .4); } .go:hover { background: var(--fill-2); } } @media (max-width: 760px) { ul { grid-auto-rows: 92px; margin-top: 14px; } }
</style>
