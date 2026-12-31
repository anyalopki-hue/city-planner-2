<script lang="ts">
  import { t } from "../lib/i18n.svelte";
  import { store } from "../lib/store.svelte";
</script>
<div class="spot" aria-live="polite">
  {#if store.toast}{#key store.toast.id}<div class="toast glass"><span>{store.toast.text}</span>{#if store.toast.step}<button class="press" onclick={() => store.undo(store.toast!.step)}>{t("Undo")}</button>{/if}</div>{/key}{/if}
</div>
<style>
  .spot { position: fixed; z-index: 60; left: 0; right: 0; bottom: calc(22px + var(--bar)); display: flex; justify-content: center; pointer-events: none; padding: 0 16px; }
  .toast { display: flex; align-items: center; gap: 6px; padding: 0 8px 0 18px; min-height: 44px; border-radius: 22px; font-weight: 600; font-size: 14px; pointer-events: auto; animation: rise .3s var(--ease); background: linear-gradient(165deg, rgb(98 100 122 / .82), rgb(52 58 72 / .88)); } span { padding: 8px 10px 8px 0; }
  button { min-height: 32px; padding: 0 14px; border-radius: 16px; background: var(--accent); color: var(--ink); position: relative; } button::after { content: ""; position: absolute; inset: -6px; }
</style>
