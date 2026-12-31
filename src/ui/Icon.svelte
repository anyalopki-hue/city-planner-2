<script lang="ts">
  import { icon } from "./icons";
  let { name, size = 20, stroke = 1.7, fill = "none" }: { name: string; size?: number; stroke?: number; fill?: string } = $props();
  const nodes = $derived(icon(name));
</script>

<svg width={size} height={size} viewBox="0 0 24 24" {fill} stroke="currentColor" stroke-width={stroke} stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  {#each nodes as [tag, attrs]}<svelte:element this={tag} xmlns="http://www.w3.org/2000/svg" {...attrs} />{/each}
</svg>

<style>svg { display: block; flex: none; }</style>
