<script lang="ts" module>
  export interface Item { name: string; icon?: string; on?: boolean; warn?: boolean; run: () => void }
</script>
<script lang="ts">
  import type { Snippet } from "svelte";
  import Icon from "./Icon.svelte";
  /** A button that opens a short list next to itself. */
  let { label, items, children, class: cls = "orb", align = "right" }: { label: string; items: (Item | null)[]; children: Snippet; class?: string; align?: "left" | "right" } = $props();
  let open = $state(false), btn: HTMLButtonElement, pop = $state<HTMLElement>(), place = $state("");
  function show() { const r = btn.getBoundingClientRect(), h = Math.min(420, items.length * 42 + 16), below = r.bottom + h + 12 < innerHeight; place = `${below ? `top:${r.bottom + 8}px` : `bottom:${innerHeight - r.top + 8}px`};${align === "right" ? `right:${Math.max(10, innerWidth - r.right)}px` : `left:${Math.min(r.left, innerWidth - 250)}px`}`; open = true; }
  $effect(() => { if (!open || !pop) return; pop.querySelector<HTMLElement>("button")?.focus({ preventScroll: true }); const off = (e: Event) => { if (!pop?.contains(e.target as Node) && !btn.contains(e.target as Node)) open = false; }; document.addEventListener("pointerdown", off, true); addEventListener("scroll", off, true); addEventListener("resize", off); return () => { document.removeEventListener("pointerdown", off, true); removeEventListener("scroll", off, true); removeEventListener("resize", off); }; });
  const key = (e: KeyboardEvent) => { const l = [...pop!.querySelectorAll<HTMLElement>("button")], i = l.indexOf(document.activeElement as HTMLElement); if (e.key === "Escape") { e.stopPropagation(); open = false; btn.focus(); } if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); l[(i + (e.key === "ArrowDown" ? 1 : -1) + l.length) % l.length]?.focus(); } };
  const portal = (n: HTMLElement) => { const host = btn.closest('[role="dialog"]')?.parentElement ?? document.body; host.append(n); return { destroy: () => n.remove() }; };
</script>

<button class={cls} bind:this={btn} aria-label={label} aria-haspopup="menu" aria-expanded={open} onclick={() => (open ? (open = false) : show())}>{@render children()}</button>
{#if open}
  <div class="menu glass scroll" role="menu" tabindex="-1" style={place} bind:this={pop} use:portal onkeydown={key}>
    {#each items as it}{#if it}<button role="menuitem" class:warn={it.warn} onclick={() => { open = false; btn.focus({ preventScroll: true }); it.run(); }}>{#if it.icon}<Icon name={it.icon} size={17} />{/if}<span class="grow">{it.name}</span>{#if it.on}<Icon name="check" size={16} />{/if}</button>{:else}<hr />{/if}{/each}
  </div>
{/if}

<style>
  .menu { position: fixed; z-index: 70; min-width: 210px; max-width: min(320px, calc(100vw - 20px)); max-height: 420px; padding: 7px; border-radius: 20px; background: linear-gradient(165deg, rgb(98 100 122 / .82), rgb(52 58 72 / .88)); animation: pop .18s var(--ease); outline: 0; }
  button[role="menuitem"] { display: flex; align-items: center; gap: 11px; width: 100%; min-height: 40px; padding: 6px 12px; border-radius: 13px; font-weight: 600; font-size: 14.5px; text-transform: none; letter-spacing: 0; line-height: 1.25; } button[role="menuitem"]:focus-visible { outline-offset: -2px; } .warn { color: #ffc9ba; } hr { border: 0; border-top: 1px solid var(--line-soft); margin: 6px 10px; }
  @media (hover: hover) { button[role="menuitem"]:hover { background: var(--fill-2); } } @media (max-width: 760px) { button[role="menuitem"] { min-height: 46px; } }
</style>
