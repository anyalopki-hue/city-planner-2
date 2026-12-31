<script lang="ts" module>
  /** What each named number showed last. Coming back to a section, it goes on from there and not from zero. */
  const seen = new Map<string, number>();
</script>
<script lang="ts">
  import { untrack } from "svelte";
  import { num } from "../lib/i18n.svelte";
  import { store } from "../lib/store.svelte";
  /** A number that runs to its new value. `id` keeps it between visits; `from` is where it starts when it has never been shown; by default it stands still. */
  let { value, format = num, ms = 380, from, delay = 0, id = "" }: { value: number; format?: (n: number) => string; ms?: number; from?: number; delay?: number; id?: string } = $props();
  // svelte-ignore state_referenced_locally
  const name = `${store.space}/${id}`, start = (id ? seen.get(name) : undefined) ?? from;
  // svelte-ignore state_referenced_locally
  let shown = $state(start !== undefined && store.level === "full" ? start : value), wait = delay;
  let frame = 0, timer = 0;
  $effect(() => {
    const to = value; if (id) seen.set(name, to); cancelAnimationFrame(frame); clearTimeout(timer); const a = untrack(() => shown); if (a === to) { wait = 0; return; } if (store.level !== "full" || document.hidden) { shown = to; return; }
    const whole = Number.isInteger(to); let t0 = 0; const go = (t: number) => { t0 ||= t; const k = Math.min(1, (t - t0) / ms), e = 1 - (1 - k) ** 3, v = a + (to - a) * e; shown = k === 1 ? to : whole ? Math.round(v) : v; if (k < 1) frame = requestAnimationFrame(go); };
    timer = window.setTimeout(() => (frame = requestAnimationFrame(go)), wait); wait = 0; return () => { cancelAnimationFrame(frame); clearTimeout(timer); };
  });
</script>
<span class="tn">{format(shown)}</span>
