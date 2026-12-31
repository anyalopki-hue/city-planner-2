<script lang="ts">
  import { t } from "../lib/i18n.svelte";
  import { cloud } from "../lib/cloud.svelte";
  import { type Screen, store } from "../lib/store.svelte";
  import Icon from "./Icon.svelte";
  import { overlays } from "./overlay.svelte";
  const NAV: { id: Screen; name: string; icon: string }[] = [{ id: "today", name: "Today", icon: "today" }, { id: "habits", name: "Habits", icon: "bars" }, { id: "vision", name: "Vision", icon: "compass" }, { id: "goals", name: "Goals", icon: "target" }];
  const i = $derived(NAV.findIndex((n) => n.id === store.screen)), at = $derived(i < 0 ? 4 : i);
</script>

<nav class="bar glass" aria-label={t("Sections")} style:--at={at}>
  <span class="here" aria-hidden="true"></span>
  {#each NAV as n (n.id)}<a href="#/{n.id}" class:on={store.screen === n.id} aria-current={store.screen === n.id ? "page" : undefined} onclick={(e) => { e.preventDefault(); if (store.screen === n.id && !store.focusId) scrollTo({ top: 0, behavior: store.calm ? "instant" : "smooth" }); else store.go(n.id); }}><Icon name={n.icon} size={21} stroke={1.8} /><span>{t(n.name)}</span></a>{/each}
  <button class:on={at === 4} aria-haspopup="dialog" onclick={() => overlays.open({ kind: "more" })}><Icon name="more" size={21} stroke={2} /><span>{t("More")}</span>{#if store.cloud && (cloud.state === "offline" || cloud.state === "error")}<i class="dot"></i>{/if}</button>
</nav>

<style>
  .dot { position: absolute; top: 9px; right: 24%; width: 8px; height: 8px; border-radius: 50%; background: var(--amber); }
  .bar { position: fixed; z-index: 20; left: 14px; right: 14px; bottom: max(12px, env(safe-area-inset-bottom)); max-width: 460px; margin: 0 auto; display: grid; grid-template-columns: repeat(5, 1fr); padding: 6px; border-radius: 33px; } .bar.glass { background: linear-gradient(170deg, rgb(94 98 116 / .84), rgb(57 64 76 / .88)); }
  :global(.typing) .bar { visibility: hidden; }
  @media (prefers-contrast: more) { .bar.glass { background: #2c303c; } }
  a, button { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; height: 54px; border-radius: 27px; color: rgb(247 243 236 / .84); text-decoration: none; transition: transform var(--t-press) var(--ease); min-width: 0; } a:active, button:active { transform: scale(.97); } span { font-size: 10.5px; font-weight: 600; letter-spacing: .01em; line-height: 1; white-space: nowrap; } .on { color: #fff; }
  .here { position: absolute; top: 6px; left: 6px; width: calc((100% - 12px) / 5); height: 54px; border-radius: 27px; background: rgb(255 255 255 / .15); transform: translateX(calc(100% * var(--at))); transition: transform .3s var(--ease); }
</style>
