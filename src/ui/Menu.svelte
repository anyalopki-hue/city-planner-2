<script lang="ts" module>
  export type { Item } from "./Pop.svelte";
</script>
<script lang="ts">
  import type { Snippet } from "svelte";
  import Pop, { type Item } from "./Pop.svelte";
  /** A button that opens a short list next to itself. */
  let { label, items, children, class: cls = "orb", align = "right" }: { label: string; items: (Item | null)[]; children: Snippet; class?: string; align?: "left" | "right" } = $props();
  let open = $state(false), btn = $state<HTMLButtonElement>(), place = $state("");
  function show() { const r = btn!.getBoundingClientRect(), row = innerWidth > 760 ? 40 : 46, h = Math.min(420, items.reduce((n, x) => n + (x ? row : 13), 12)), below = r.bottom + h + 12 < innerHeight || r.top < h; place = `${below ? `top:${Math.max(10, Math.min(r.bottom + 8, innerHeight - h - 10))}px` : `bottom:${innerHeight - r.top + 8}px`};${align === "right" ? `right:${Math.max(10, document.documentElement.clientWidth - r.right)}px` : `left:${Math.max(10, Math.min(r.left, innerWidth - 250))}px`}`; open = true; }
</script>

<button type="button" class={cls} bind:this={btn} aria-label={label} aria-haspopup="menu" aria-expanded={open} onclick={() => (open ? (open = false) : show())}>{@render children()}</button>
{#if open && btn}<Pop {items} at={btn} {place} onclose={(back) => { open = false; if (back) btn?.focus({ preventScroll: true }); }} />{/if}
