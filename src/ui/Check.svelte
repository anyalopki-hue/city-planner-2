<script lang="ts">
  /** The square of a task or the circle of a habit. The tap area is larger than the drawing. */
  let { on, round = false, size = 22, label, onclick, disabled = false }: { on: boolean; round?: boolean; size?: number; label: string; onclick?: (e: MouseEvent) => void; disabled?: boolean } = $props();
</script>

<button class="check" class:on class:round style:--s="{size}px" role="checkbox" aria-checked={on} aria-label={label} {disabled} {onclick}>
  <svg viewBox="0 0 24 24" width={size * 0.62} height={size * 0.62} fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.6 10 17.5 19.5 7" pathLength="1" /></svg>
</button>

<style>
  .check { position: relative; flex: none; width: var(--s); height: var(--s); border-radius: calc(var(--s) * .32); display: grid; place-items: center; color: var(--ink); background: rgb(255 255 255 / .06); box-shadow: inset 0 0 0 1.4px rgb(247 243 236 / .72); transition: background-color .2s var(--ease), box-shadow .2s, transform var(--t-press) var(--ease); }
  .round { border-radius: 50%; background: rgb(255 255 255 / .05); }
  .check::after { content: ""; position: absolute; inset: calc((var(--s) - 44px) / 2); }
  .check:active { transform: scale(.97, .94); }
  .on { background: var(--accent); box-shadow: inset 0 0 0 1.4px var(--accent); }
  path { stroke-dasharray: 1; stroke-dashoffset: 1; opacity: 0; transition: stroke-dashoffset .2s .03s var(--ease), opacity .05s; } .on path { stroke-dashoffset: 0; opacity: 1; }
  @media (hover: hover) { .check:hover:not(.on):not(:disabled) { background: rgb(255 255 255 / .18); } }
  .check:disabled { opacity: .45; }
</style>
