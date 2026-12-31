<script lang="ts" module>
  export interface Item { name: string; icon?: string; on?: boolean; warn?: boolean; run: () => void }
</script>
<script lang="ts">
  import { store } from "../lib/store.svelte";
  import { t } from "../lib/i18n.svelte";
  import Icon from "./Icon.svelte";
  /** A short list of actions next to a button or a pointer. Inside a panel it belongs to the panel. */
  let { items, at, place, focus = true, onclose }: { items: (Item | null)[]; /** The element it is about. */ at: HTMLElement; place: string; focus?: boolean; onclose: (back: boolean) => void } = $props();
  let pop: HTMLElement;
  $effect(() => {
    const top = at.getBoundingClientRect().top; if (focus) pop.querySelector<HTMLElement>("button")?.focus({ preventScroll: true }); else pop.focus({ preventScroll: true });
    const off = (e: Event) => { const n = e.target as Node; if (n instanceof Node && pop.contains(n)) return; /* A scroll matters only when it moves what the list is about; late news of an older one does not. */ if (e.type === "scroll" && (!n.contains?.(at) || Math.abs(at.getBoundingClientRect().top - top) < 6)) return; if (e.type === "pointerdown" && at.contains(n) && at.getAttribute("aria-haspopup") === "menu") return; onclose(false); };
    document.addEventListener("pointerdown", off, true); addEventListener("scroll", off, true); addEventListener("resize", off); addEventListener("blur", off); return () => { document.removeEventListener("pointerdown", off, true); removeEventListener("scroll", off, true); removeEventListener("resize", off); removeEventListener("blur", off); };
  });
  const key = (e: KeyboardEvent) => { const l = [...pop.querySelectorAll<HTMLElement>("button")], i = l.indexOf(document.activeElement as HTMLElement), to = (n: number) => { e.preventDefault(); l[(n + l.length) % l.length]?.focus(); }; e.stopPropagation(); if (e.key === "Escape") onclose(true); else if (e.key === "Tab") { e.preventDefault(); onclose(true); } else if (e.key === "ArrowDown") to(i + 1); else if (e.key === "ArrowUp") to(i < 0 ? l.length - 1 : i - 1); else if (e.key === "Home") to(0); else if (e.key === "End") to(l.length - 1); };
  // svelte-ignore state_referenced_locally
  const portal = (n: HTMLElement) => { (at.closest('[role="dialog"]')?.parentElement ?? document.body).append(n); return { destroy: () => n.remove() }; };
</script>

<div class="menu glass scroll" class:still={store.calm} role="menu" aria-label={t("Actions")} tabindex="-1" style={place} bind:this={pop} use:portal onkeydown={key} oncontextmenu={(e) => e.preventDefault()}>
  {#each items as it}{#if it}<button role="menuitem" class:warn={it.warn} onclick={() => { onclose(true); it.run(); }}>{#if it.icon}<Icon name={it.icon} size={17} />{/if}<span class="grow">{it.name}</span>{#if it.on}<Icon name="check" size={16} />{/if}</button>{:else}<hr />{/if}{/each}
</div>

<style>
  .menu { position: fixed; z-index: 70; min-width: 210px; max-width: min(320px, calc(100vw - 20px)); max-height: min(420px, calc(100dvh - 20px)); padding: 6px; border-radius: 18px; background: linear-gradient(165deg, rgb(92 96 113 / .8), rgb(52 59 70 / .86)); animation: pop .18s var(--ease); outline: 0; }
  button { display: flex; align-items: center; gap: 11px; width: 100%; min-height: 40px; padding: 6px 12px; border-radius: 12px; font-weight: 550; font-size: 14.5px; text-transform: none; letter-spacing: 0; line-height: 1.25; } button:focus-visible { outline-offset: -2px; } .warn { color: #ffc9ba; } hr { border: 0; border-top: 1px solid var(--line-soft); margin: 6px 10px; }
  @media (hover: hover) { button:hover { background: var(--fill-2); } } @media (max-width: 760px) { button { min-height: 46px; } }
</style>
