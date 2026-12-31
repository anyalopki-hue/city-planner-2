<script lang="ts" generics="T extends string | number">
  let { value, options, onchange, label, small = false }: { value: T; options: { id: T; name: string }[]; onchange: (v: T) => void; label: string; small?: boolean } = $props();
  const i = $derived(options.findIndex((o) => o.id === value));
</script>

<div class="seg" class:small role="radiogroup" aria-label={label} style:--n={options.length} style:--k={Math.max(0, i)}>
  {#if i >= 0}<span class="thumb"></span>{/if}
  {#each options as o (o.id)}<button role="radio" aria-checked={o.id === value} class:on={o.id === value} onclick={() => onchange(o.id)}>{o.name}</button>{/each}
</div>

<style>
  .seg { position: relative; display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); padding: 3px; border-radius: 20px; background: rgb(12 12 22 / .22); box-shadow: inset 0 0 0 1px var(--line-soft); }
  .thumb { position: absolute; top: 3px; bottom: 3px; left: 3px; width: calc((100% - 6px) / var(--n)); border-radius: 17px; background: var(--fill-3); box-shadow: inset 0 0 0 1px rgb(255 255 255 / .22); transform: translateX(calc(100% * var(--k))); transition: transform .3s var(--ease); }
  button { position: relative; min-height: 34px; padding: 0 12px; font-weight: 600; font-size: 13.5px; text-align: center; color: var(--t2); border-radius: 17px; transition: color .2s; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .on { color: var(--t1); }
  .small button { min-height: 27px; font-size: 12.5px; padding: 0 9px; } @media (max-width: 760px) { button { min-height: 40px; } .small button { min-height: 34px; } }
</style>
