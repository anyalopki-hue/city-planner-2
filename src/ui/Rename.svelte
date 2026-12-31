<script lang="ts">
  import { onMount } from "svelte";
  import { t } from "../lib/i18n.svelte";
  /** A name that is being changed right where it stands. Enter or leaving it saves, Escape keeps the old one. */
  let { value, max = 200, onsave, onclose }: { value: string; max?: number; onsave: (v: string) => void; onclose: () => void } = $props();
  // svelte-ignore state_referenced_locally
  let text = $state(value), n: HTMLInputElement, over = false;
  onMount(() => { n.focus({ preventScroll: true }); n.select(); });
  function end(keep: boolean) { if (over) return; over = true; const x = text.trim(); if (keep && x && x !== value) onsave(x); onclose(); }
</script>
<input class="rename" bind:this={n} bind:value={text} maxlength={max} aria-label={t("Rename")} enterkeyhint="done" autocomplete="off" data-nodrag onclick={(e) => e.stopPropagation()} ondblclick={(e) => e.stopPropagation()} onblur={() => end(true)} onkeydown={(e) => { e.stopPropagation(); if (e.key === "Enter") { e.preventDefault(); end(true); } else if (e.key === "Escape") end(false); }} />
<style>.rename { display: block; width: 100%; padding: 0; margin: 0; height: 1.32em; font: inherit; letter-spacing: inherit; color: inherit; } .rename:focus-visible { box-shadow: 0 1.5px 0 rgb(244 247 236 / .5); }</style>
