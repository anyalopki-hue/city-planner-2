<script lang="ts">
  import type { Move } from "../lib/assist";
  import { date, t, weekdayName } from "../lib/i18n.svelte";
  import { store } from "../lib/store.svelte";
  import Check from "./Check.svelte";
  /** Suggested moves. Each can be left out, and nothing changes before the button. */
  let { moves, onapply }: { moves: Move[]; onapply?: () => void } = $props(); let off = $state<string[]>([]), done = $state(false); const on = $derived(moves.filter((m) => !off.includes(m.id)));
  const name = (d: string | null) => (!d ? "–" : d === store.today ? t("Today") : `${weekdayName(d)}, ${date(d, store.s)}`);
  function apply() { const to = new Map(on.map((m) => [m.id, m.to])); store.editMany([...to.keys()], (x) => ({ date: to.get(x.id)! }), t("{n} tasks moved", { n: to.size })); done = true; onapply?.(); }
</script>
<ul>{#each moves as m (m.id)}<li class:no={off.includes(m.id)}><Check on={!off.includes(m.id)} size={20} label={m.title} onclick={() => { if (!done) off = off.includes(m.id) ? off.filter((x) => x !== m.id) : [...off, m.id]; }} /><span class="grow"><b>{m.title}</b><span class="small dim">{name(m.from)} → {name(m.to)}</span></span></li>{/each}</ul>
{#if done}<p class="small dim">{t("Moved. You can undo it.")}</p>{:else}<button class="btn main sm" disabled={!on.length} onclick={apply}>{t("Move {n}", { n: on.length })}</button>{/if}
<style>li { display: flex; align-items: center; gap: 13px; min-height: 54px; } li + li { border-top: 1px solid var(--line-soft); } b { display: block; font-weight: 550; overflow-wrap: anywhere; } .no .grow { opacity: .5; } ul { margin-bottom: 10px; }</style>
