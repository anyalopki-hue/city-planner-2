<script lang="ts">
  import { addDays, weekStartOf } from "../lib/dates";
  import { date, t } from "../lib/i18n.svelte";
  import { store } from "../lib/store.svelte";
  import Icon from "./Icon.svelte";
  /** The title of a weekly block. Arrows to other weeks stay out of sight until the pointer or the keyboard needs them. */
  let { title, past, offset, onshift }: { title: string; /** Said before the dates of another week. */ past: string; offset: number; onshift: (n: number) => void } = $props();
  const a = $derived(addDays(weekStartOf(store.today, store.s.weekStart), offset * 7));
</script>
<div class="wh"><h2 class="cap clip">{offset ? `${past} · ${date(a, store.s)} – ${date(addDays(a, 6), store.s)}` : title}</h2><span class="nav" class:away={offset !== 0}><button class="press" aria-label={t("Previous week")} onclick={() => onshift(offset - 1)}><Icon name="prev" size={15} stroke={2} /></button><button class="press" aria-label={t("Next week")} disabled={offset >= 0} onclick={() => onshift(offset + 1)}><Icon name="next" size={15} stroke={2} /></button></span></div>
<style>
  .wh { display: flex; align-items: center; justify-content: space-between; gap: 6px; min-height: 16px; } .wh { position: relative; } .nav { position: absolute; right: -6px; top: -6px; display: flex; opacity: 0; transition: opacity .2s; } :global(.panel:hover) .wh h2, :global(.panel:focus-within) .wh h2, h2:has(+ .away) { padding-right: 54px; } button { width: 28px; height: 28px; display: grid; place-items: center; border-radius: 50%; } button:disabled { opacity: .3; }
  :global(.panel:hover) .nav, :global(.panel:focus-within) .nav, .away { opacity: 1; } @media (hover: hover) { button:hover:not(:disabled) { background: var(--fill-2); } } @media (hover: none) { .nav { opacity: .75; } button { width: 38px; height: 38px; } .wh h2.clip { padding-right: 62px; } button { width: 35px; } .nav { top: -12px; right: -8px; } }
</style>
