<script lang="ts">
  import { t } from "../lib/i18n.svelte";
  import { MOODS } from "../lib/words";
  /** Five quiet faces, drawn with two dots and a line. */
  let { value, onpick, size = 38 }: { value: number | null; onpick?: (v: number | null) => void; size?: number } = $props();
  const mouth = ["M8 16.6q4-3.4 8 0", "M8.3 16q3.7-1.8 7.4 0", "M8.4 15.400h7.2", "M8.3 14.600q3.7 2.3 7.4 0", "M7.8 14q4.2 4.6 8.4 0"];
</script>
{#if onpick}<div class="moods" role="radiogroup" aria-label={t("Mood")}>{#each MOODS as m, i}<button role="radio" aria-checked={value === i + 1} class:on={value === i + 1} title={t(m)} aria-label={t(m)} style:--s="{size}px" onclick={() => onpick(value === i + 1 ? null : i + 1)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M8.8 9.500v.9M15.2 9.500v.9" stroke-width="2.2" /><path d={mouth[i]} /></svg></button>{/each}</div>
{:else if value}<svg class="one" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" role="img" aria-label={t(MOODS[value - 1]!)}><circle cx="12" cy="12" r="10" stroke-width="1.4" /><path d="M8.8 9.500v.9M15.2 9.500v.9" stroke-width="2.2" /><path d={mouth[value - 1]} /></svg>{/if}
<style>.moods { display: flex; gap: 6px; } button { width: var(--s); height: var(--s); border-radius: 50%; display: grid; place-items: center; box-shadow: inset 0 0 0 1px rgb(255 255 255 / .34); color: var(--t2); transition: background-color .2s, color .2s, transform var(--t-press) var(--ease); } button:active { transform: scale(.94); } button svg { width: 78%; } .on { background: var(--accent); color: var(--ink); box-shadow: none; } .one { display: block; flex: none; } @media (hover: hover) { button:hover:not(.on) { background: var(--fill-2); color: #fff; } }</style>
