<script lang="ts">
  import { slice } from "../lib/curve";
  import { balance, satisfactionAt } from "../lib/goals";
  import { t } from "../lib/i18n.svelte";
  import { store } from "../lib/store.svelte";
  import Num from "../ui/Num.svelte";
  import { overlays } from "../ui/overlay.svelte";
  let { onpick = (id: string) => overlays.open({ kind: "sphere", id }) }: { onpick?: (id: string) => void } = $props();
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
      <filter id="{id}s" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4.6" /></filter><filter id="{id}g" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="15" /></filter>
      <radialGradient id="{id}c" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="122"><stop offset="0" stop-color="#ffecdc" stop-opacity=".96" /><stop offset=".22" stop-color="#ffe9d8" stop-opacity=".74" /><stop offset=".5" stop-color="#ffe6d6" stop-opacity=".42" /><stop offset=".78" stop-color="#ffe4d6" stop-opacity=".16" /><stop offset="1" stop-color="#ffe4d6" stop-opacity="0" /></radialGradient>
      <clipPath id="{id}k"><path d={parts.filter((p) => p.r).map((p) => slice(p.r + 3, p.a, p.b)).join("") || "M0 0"} /></clipPath>
    </defs>
    <g class="draw">
      <g filter="url(#{id}g)" opacity=".62">{#each parts as p (p.cat.id)}<path d={slice(p.r * 1.02 + 0.01, p.a, p.b)} fill={p.cat.color} />{/each}<circle r="26" fill="#ffeed8" /></g>
      <g filter="url(#{id}s)">{#each parts as p (p.cat.id)}<path class="sec" class:on={hot === p.cat.id} d={slice(p.r + 0.01, p.a, p.b)} fill={p.cat.color} />{/each}</g>
      <g clip-path="url(#{id}k)"><circle r="122" fill="url(#{id}c)" /></g><circle r="20" fill="#fff2dd" opacity=".5" filter="url(#{id}s)" />
    </g>
    <g class="frame"><circle r={R} />{#each parts as p, i (p.cat.id)}<path d={spoke(i)} />{/each}</g>
    {#each parts as p (p.cat.id)}
      <g class="lab" class:dark={p.dark} class:on={hot === p.cat.id} transform="translate({p.x.toFixed(1)} {p.y.toFixed(1)})"><foreignObject x="-60" y="-20" width="120" height="44"><div class="txt"><b class="serif"><Num value={Math.round(p.v * 100)} from={0} ms={900} format={(n) => n + "%"} /></b><span class="clip">{t(p.cat.name)}</span></div></foreignObject></g>
      <path class="hit" d={slice(R, p.a, p.b)} role="button" tabindex="0" aria-label="{t(p.cat.name)}: {Math.round(p.v * 100)}%" onpointerenter={() => (hot = p.cat.id)} onpointerleave={() => (hot = "")} onfocus={() => (hot = p.cat.id)} onblur={() => (hot = "")} onclick={() => onpick(p.cat.id)} onkeydown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onpick(p.cat.id); } }} />
    {/each}
  </svg>
</div>

<style>
  .wheel { flex: 1; min-height: 0; display: grid; place-items: center; margin: 2px -14px -8px; } svg { width: 100%; height: 100%; max-height: 420px; overflow: visible; } .draw { transform-origin: 0 0; animation: bloom 1s var(--ease) backwards; } @keyframes bloom { from { opacity: 0; transform: scale(.35) rotate(-14deg); } 40% { opacity: 1; } }
  .frame { fill: none; stroke: rgb(255 255 255 / .62); stroke-width: 1; pointer-events: none; } .frame path { stroke: rgb(255 255 255 / .4); } .sec { transition: opacity .25s; } .hot .sec:not(.on) { opacity: .55; } .lab { pointer-events: none; transition: opacity .25s; } .hot .lab:not(.on) { opacity: .6; }
  .txt { text-align: center; line-height: 1; color: #fbf3e6; text-shadow: 0 0 9px rgb(40 50 60 / .3); } .txt b { display: block; font-size: 20.5px; font-weight: 650; } .txt span { display: block; font-size: 11.4px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; margin-top: 3px; } .dark .txt { color: #2a2415; text-shadow: none; }
  .hit { fill: transparent; cursor: pointer; outline: none; } .hit:focus-visible { stroke: #fff; stroke-width: 2; }
  @media (max-width: 760px) { .wheel { flex: none; height: min(88vw, 380px); margin: 10px -8px -6px; } }
</style>
