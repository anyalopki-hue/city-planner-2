<script lang="ts">
  import { slice } from "../lib/curve";
  import { balance, satisfactionAt } from "../lib/goals";
  import { t } from "../lib/i18n.svelte";
  import { store } from "../lib/store.svelte";
  import Num from "../ui/Num.svelte";
  import { overlays } from "../ui/overlay.svelte";
  let { onpick = (id: string) => overlays.open({ kind: "sphere", id }) }: { onpick?: (id: string) => void } = $props();
  const EDGE = 1.05, SHADES = [[0, 90, 1], [0.2, 70, 1], [0.45, 45, 1], [0.7, 24, 1], [0.86, 12, 0.98], [0.93, 8, 0.7], [0.97, 6, 0.28], [1, 6, 0]] as const;
  const R = 140; let hot = $state(""), id = $props.id();
  const parts = $derived.by(() => { const l = balance(store.data, store.today), n = l.length || 1, step = 360 / n; return l.map((s, i) => { const v = store.s.wheel === "progress" ? s.value : (satisfactionAt(store.data, s.cat.id, store.today) ?? 0) / 100, mid = (i + 0.5) * step, a = (mid * Math.PI) / 180, k = n > 6 ? 0.76 : 0.7;
    // The area of a sector, not its radius, stands for the share, as in the video.
    return { ...s, v, a: i * step, b: (i + 1) * step, mid, r: v ? Math.max(9, R * Math.sqrt(v)) : 0, x: R * k * Math.sin(a), y: -R * k * Math.cos(a), dark: Math.sqrt(v) > k + 0.08 }; }); });
  /** The thin line between two sectors is drawn only where no colour lies. */
  const spoke = (i: number) => { const p = parts[i]!, q = parts[(i - 1 + parts.length) % parts.length]!, r = (p.a * Math.PI) / 180, k = Math.min(R, Math.max(p.r, q.r) + 4); return `M${(k * Math.sin(r)).toFixed(2)} ${(-k * Math.cos(r)).toFixed(2)}L${(R * Math.sin(r)).toFixed(2)} ${(-R * Math.cos(r)).toFixed(2)}`; };
</script>

<div class="wheel" class:hot={!!hot}>
  <svg viewBox="-158 -158 316 316" role="group" aria-label={t("Life Balance")}>
    <defs>
      <filter id="{id}s" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3" /></filter><filter id="{id}g" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="13" /></filter>
      <!-- Each sector is pale where all of them meet and gathers its own colour outwards; its edge fades across the true radius. -->
      {#each parts as p, i (p.cat.id)}<radialGradient id="{id}{i}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r={p.r * EDGE + 0.01}>{#each SHADES as [at, pale, a]}<stop offset={at} stop-color="color-mix(in oklab, {p.cat.color}, #fbeede {pale}%)" stop-opacity={a} />{/each}</radialGradient>{/each}
    </defs>
    <g class="draw">
      <g filter="url(#{id}g)" opacity=".26">{#each parts as p (p.cat.id)}<path d={slice(p.r * 1.02 + 0.01, p.a, p.b)} fill={p.cat.color} />{/each}</g>
      <g filter="url(#{id}s)">{#each parts as p, i (p.cat.id)}<path class="sec" class:on={hot === p.cat.id} d={slice(p.r * EDGE + 0.01, p.a, p.b)} fill="url(#{id}{i})" />{/each}</g>
    </g>
    <g class="frame"><circle r={R} pathLength="1" transform="rotate(-90)" />{#each parts as p, i (p.cat.id)}<path d={spoke(i)} pathLength="1" style:--i={i} />{/each}</g>
    {#each parts as p (p.cat.id)}
      <g class="lab" class:dark={p.dark} class:on={hot === p.cat.id} transform="translate({p.x.toFixed(1)} {p.y.toFixed(1)})"><foreignObject x="-60" y="-20" width="120" height="44"><div class="txt"><b class="serif"><Num value={Math.round(p.v * 100)} id="wheel/{store.s.wheel}/{p.cat.id}" from={0} ms={450} delay={120} format={(n) => n + "%"} /></b><span class="clip">{t(p.cat.name)}</span></div></foreignObject></g>
      <path class="hit" d={slice(R, p.a, p.b)} role="button" tabindex="0" aria-label="{t(p.cat.name)}: {Math.round(p.v * 100)}%" onpointerenter={() => (hot = p.cat.id)} onpointerleave={() => (hot = "")} onfocus={() => (hot = p.cat.id)} onblur={() => (hot = "")} onclick={() => onpick(p.cat.id)} onkeydown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onpick(p.cat.id); } }} />
    {/each}
  </svg>
</div>

<style>
  .wheel { flex: 1; min-height: 0; display: grid; place-items: center; margin: 2px -14px -8px; } svg { width: 100%; height: 100%; max-height: 420px; overflow: visible; } .draw { transform-origin: 0 0; animation: bloom calc(.6s * var(--d, 1)) var(--ease) backwards; animation-delay: calc((var(--at, 0ms) + 260ms) * var(--g, 1)); } .frame circle { animation: line calc(.7s * var(--d, 1)) cubic-bezier(.45, .05, .25, 1) backwards; animation-delay: calc(var(--at, 0ms) * var(--g, 1)); } .frame path { animation: line calc(.4s * var(--d, 1)) var(--ease) backwards; animation-delay: calc((var(--at, 0ms) + 120ms + var(--i) * 40ms) * var(--g, 1)); } @keyframes bloom { from { opacity: 0; transform: scale(.82); } }
  .frame { fill: none; stroke: rgb(255 255 255 / .42); stroke-width: 1; pointer-events: none; } .frame path { stroke: rgb(255 255 255 / .22); } .sec { transition: opacity .25s; } .hot .sec:not(.on) { opacity: .55; } .lab { pointer-events: none; transition: opacity .25s; } .hot .lab:not(.on) { opacity: .6; }
  .txt { text-align: center; line-height: 1; color: #fbf3e6; text-shadow: 0 0 1px rgb(34 42 50 / .3), 0 0 8px rgb(34 42 50 / .42); } .txt b { display: block; font-size: 20.5px; font-weight: 600; letter-spacing: -.015em; } .txt span { display: block; font-size: 11.4px; font-weight: 550; letter-spacing: .04em; text-transform: uppercase; margin-top: 3px; } .dark .txt { color: #2a2415; text-shadow: none; }
  .hit { fill: transparent; cursor: pointer; outline: none; } .hit:focus-visible { stroke: #fff; stroke-width: 2; }
  @media (max-width: 760px) { .wheel { flex: none; height: min(88vw, 380px); margin: 10px -8px -6px; } }
</style>
