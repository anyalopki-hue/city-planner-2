<script lang="ts">
  import { untrack } from "svelte";
  import { num } from "../lib/i18n.svelte";
  import { store } from "../lib/store.svelte";
  /** A number that runs to its new value. `from` is where it starts the first time; by default it stands still. */
  let { value, format = num, ms = 420, from, delay = 0 }: { value: number; format?: (n: number) => string; ms?: number; from?: number; delay?: number } = $props();
  // svelte-ignore state_referenced_locally
  let shown = $state(from !== undefined && !store.calm ? from : value);
  let frame = 0, timer = 0;
  $effect(() => {
    const to = value; cancelAnimationFrame(frame); clearTimeout(timer); const a = untrack(() => shown); if (a === to) return; if (store.calm || document.hidden) { shown = to; return; }
    const whole = Number.isInteger(to); let t0 = 0; const go = (t: number) => { t0 ||= t; const k = Math.min(1, (t - t0) / ms), e = 1 - (1 - k) ** 3, v = a + (to - a) * e; shown = k === 1 ? to : whole ? Math.round(v) : v; if (k < 1) frame = requestAnimationFrame(go); };
    timer = window.setTimeout(() => (frame = requestAnimationFrame(go)), delay); return () => { cancelAnimationFrame(frame); clearTimeout(timer); };
  });
</script>
<span class="tn">{format(shown)}</span>
