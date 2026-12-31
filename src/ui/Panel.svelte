<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { lit } from "./lit";
  let { children, class: cls = "", tag = "section", ...rest }: { children: Snippet; class?: string; tag?: string } & HTMLAttributes<HTMLElement> = $props();
</script>

<svelte:element this={tag} class="panel {cls}" use:lit {...rest}>{@render children()}</svelte:element>
