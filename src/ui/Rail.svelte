<script lang="ts">
  import { t } from "../lib/i18n.svelte";
  import { type Screen, store } from "../lib/store.svelte";
  import Icon from "./Icon.svelte";
  import { overlays } from "./overlay.svelte";
  const NAV: { id: Screen; name: string; icon: string }[] = [{ id: "vision", name: "Vision", icon: "compass" }, { id: "today", name: "Today", icon: "today" }, { id: "habits", name: "Habits", icon: "bars" }, { id: "todo", name: "To-Do", icon: "todo" }, { id: "goals", name: "Goals", icon: "target" }, { id: "journal", name: "Journal", icon: "journal" }];
  const at = $derived(NAV.findIndex((n) => n.id === store.screen));
</script>

<nav class="rail" aria-label={t("Sections")}>
  <button class="msg press" aria-label={t("Assistant")} title={t("Assistant")} onclick={() => overlays.open({ kind: "assistant" })}><Icon name="message" size={22} stroke={1.8} /></button>
  <ul style:--at={at}>
    <span class="here" aria-hidden="true"></span>
    {#each NAV as n (n.id)}<li><a href="#/{n.id}" class:on={store.screen === n.id} aria-current={store.screen === n.id ? "page" : undefined} onclick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); store.go(n.id); }}><Icon name={n.icon} size={21} stroke={1.75} /><span>{t(n.name)}</span></a></li>{/each}
  </ul>
</nav>
<button class="gear orb bare" aria-label={t("Settings")} title={t("Settings")} onclick={() => overlays.open({ kind: "settings" })}>{#if store.s.name}<span class="serif">{store.s.name.trim().charAt(0).toUpperCase()}</span>{:else}<Icon name="gear" size={19} />{/if}</button>

<style>
  .rail { position: fixed; z-index: 20; left: var(--edge); top: 50%; transform: translateY(-50%); width: var(--rail); padding: 23px 8px 17px; border-radius: 45px; background: linear-gradient(172deg, rgb(163 168 190 / .54), rgb(121 124 146 / .48) 46%, rgb(88 94 111 / .42)); box-shadow: inset 0 0 0 1px rgb(255 255 255 / .11), inset 0 1px 0 rgb(255 255 255 / .22), 0 2px 6px rgb(3 3 10 / .18), 0 22px 46px -24px rgb(3 3 10 / .75); }
  .msg { display: grid; place-items: center; width: 56px; height: 56px; margin: 0 auto 13px; border-radius: 50%; background: linear-gradient(175deg, #f0f3e8, #e0e8d8); color: var(--ink); box-shadow: 0 4px 12px -6px rgb(0 0 0 / .45); }
  ul { position: relative; } li + li { margin-top: 3px; } a { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; height: 61px; border-radius: 26px; color: rgb(247 243 236 / .84); text-decoration: none; transition: color .2s, transform .18s var(--ease); } a:active { transform: scale(.98); } a span { font-size: 10.8px; font-weight: 600; letter-spacing: .065em; text-transform: uppercase; line-height: 1; } :global(:lang(ru)) a span { letter-spacing: .005em; font-size: 10.4px; } .on { color: #fff; }
  .here { position: absolute; left: 3px; right: 3px; top: 0; height: 61px; border-radius: 26px; background: rgb(255 255 255 / .12); transform: translateY(calc(var(--at) * 64px)); transition: transform .36s var(--ease); }
  .gear { position: fixed; z-index: 20; left: calc(var(--edge) + var(--rail) / 2 - 20px); bottom: 22px; width: 40px; height: 40px; color: var(--t2); } @media (hover: hover) { a:hover:not(.on) { color: #fff; } a:hover:not(.on)::before { content: ""; position: absolute; inset: 0 3px; border-radius: 26px; background: rgb(255 255 255 / .08); } .msg:hover { filter: brightness(1.05); } .gear:hover { color: #fff; } }
  @media (max-height: 700px) { .rail { padding: 14px 8px 10px; } .msg { width: 48px; height: 48px; margin-bottom: 6px; } a, .here { height: 54px; } .here { transform: translateY(calc(var(--at) * 57px)); } .gear { bottom: 8px; } } @media (max-width: 1100px) { .rail { padding-left: 6px; padding-right: 6px; border-radius: 40px; } }
</style>
