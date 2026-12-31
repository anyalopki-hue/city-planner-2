<script lang="ts">
  import { roll } from "./motion";
  /** Text whose changed characters roll over; the others stand still. */
  let { text }: { text: string } = $props(); const chars = $derived([...text]);
</script>
<span class="digits tn"><span class="sr">{text}</span>{#each chars as c, i (chars.length - i)}<span class="slot" aria-hidden="true">{#key c}<span in:roll out:roll={{ up: true }}>{c}</span>{/key}</span>{/each}</span>
<style>.digits { display: inline-flex; position: relative; } .slot { display: inline-grid; overflow: hidden; overflow: clip; overflow-clip-margin: 2px; } .slot > span { grid-area: 1 / 1; }</style>
