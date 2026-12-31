<script lang="ts">
  /** The user's phrase; the part between *stars* is set in italics. */
  let { text }: { text: string } = $props();
  const parts = $derived(text.split(/\*([^*]+)\*/));
</script>
{#each parts as p, i}{#if i % 2}<i class="mint">{p}</i>{:else}{p}{/if}{/each}
