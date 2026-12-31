<script lang="ts">
  import { weekdayName } from "../lib/i18n.svelte";
  import { store } from "../lib/store.svelte";
  let { value, onchange }: { value: number; onchange: (mask: number) => void } = $props();
  const order = $derived(Array.from({ length: 7 }, (_, i) => (i + store.s.weekStart + 6) % 7)), day = (i: number) => `2026-01-${String(5 + i).padStart(2, "0")}`;
</script>
<div class="wd">{#each order as i}<button type="button" aria-pressed={!!(value & (1 << i))} class:on={value & (1 << i)} aria-label={weekdayName(day(i), "long")} onclick={() => onchange(value ^ (1 << i))}>{weekdayName(day(i))}</button>{/each}</div>
<style>.wd { display: flex; gap: 6px; } button { flex: 1; min-width: 0; height: 42px; border-radius: 13px; font-weight: 600; font-size: 13px; text-align: center; background: var(--fill); box-shadow: inset 0 0 0 1px var(--line-soft); transition: background-color .2s, color .2s; } .on { background: var(--accent); color: var(--ink); }</style>
