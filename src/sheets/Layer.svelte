<script lang="ts">
  import { type Component, setContext } from "svelte";
  import { type Open, overlays } from "../ui/overlay.svelte";
  /** One open panel. The panel itself asks here where it came from. */
  let { o, Part }: { o: Open; Part: Component<{ o: any; close: () => void }> } = $props();
  // svelte-ignore state_referenced_locally
  setContext("layer", o);
</script>
<Part {o} close={() => overlays.close(o.key)} />
