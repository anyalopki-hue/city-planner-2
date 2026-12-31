<script lang="ts">
  import Num from "./Num.svelte";
  /** The dial made of small strokes, with the share in the middle. */
  let { share, size = 60, ticks = 60, play = false }: { share: number; size?: number; ticks?: number; play?: boolean } = $props();
  const lit = $derived(Math.round(share * ticks));
</script>
<div class="ring" style:width="{size}px" style:height="{size}px">
  <svg viewBox="0 0 100 100" aria-hidden="true">{#each { length: ticks } as _, i}<line class:on={i < lit} class:play style:--i={i} x1="50" y1="3" x2="50" y2="15" transform="rotate({(i / ticks) * 360} 50 50)" />{/each}</svg>
  <b class="serif"><Num value={Math.round(share * 100)} from={play ? 0 : undefined} ms={700} format={(n) => n + "%"} /></b>
</div>
<style>
  .ring { position: relative; flex: none; display: grid; place-items: center; } svg { position: absolute; inset: 0; } b { font-size: 15.5px; letter-spacing: -.015em; }
  line { stroke: rgb(255 255 255 / .24); stroke-width: 1.8; stroke-linecap: round; transition: stroke .3s; } .on { stroke: #fbf8ef; } .on.play { animation: lit .3s backwards; animation-delay: calc(var(--i) * 8ms); } @keyframes lit { from { stroke: rgb(255 255 255 / .3); } }
</style>
