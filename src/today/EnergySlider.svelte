<script lang="ts">
  import { t } from "../lib/i18n.svelte";
  import { store } from "../lib/store.svelte";
  import { energyWords } from "../lib/words";
  import Num from "../ui/Num.svelte";
  import { overlays } from "../ui/overlay.svelte";
  import Panel from "../ui/Panel.svelte";
  let track: HTMLElement, held = $state(false), draft = $state<number | null>(null);
  const saved = $derived(store.data.energy[store.today]?.v ?? null), v = $derived(draft ?? saved), at = $derived(v ?? 50);
  const read = (x: number) => { const r = track.getBoundingClientRect(); return Math.max(0, Math.min(100, Math.round(((x - r.left) / r.width) * 20) * 5)); };
  function down(e: PointerEvent) { if (e.button) return; held = true; draft = read(e.clientX); (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); }
  const move = (e: PointerEvent) => { if (!held) return; const n = read(e.clientX); if (n !== draft) draft = n; };
  const up = () => { if (!held) return; held = false; if (draft !== null && draft !== saved) store.setEnergy(store.today, draft); draft = null; };
  function key(e: KeyboardEvent) { const step: Record<string, number> = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5, PageUp: 25, PageDown: -25 }; let n: number | null = e.key in step ? at + step[e.key]! : e.key === "Home" ? 0 : e.key === "End" ? 100 : null; if (n === null) return; e.preventDefault(); n = Math.max(0, Math.min(100, n)); store.setEnergy(store.today, n); }
</script>

<Panel class="energy">
  <div class="top"><h2 class="serif">{t("Energy")}</h2><button class="serif pct press mint" onclick={() => overlays.open({ kind: "energy" })} aria-label={t("Energy history")}>{#if v === null}–{:else}<Num value={v} ms={180} format={(n) => Math.round(n) + "%"} />{/if}</button></div>
  <p class="serif ask mint"><i>{t("How much is in you today?")}</i></p>
  <div class="slide" class:held class:unset={v === null} role="slider" tabindex="0" aria-label={t("Energy")} aria-valuemin="0" aria-valuemax="100" aria-valuenow={v ?? 0} aria-valuetext={v === null ? t("No energy noted") : `${v}%`} onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up} onkeydown={key}>
    <div class="track" bind:this={track}>{#each { length: 21 } as _, i}<i class:big={i % 5 === 0} class:on={v !== null && i * 5 <= at} style:left="{i * 5}%"></i>{/each}<span class="knob" style:left="{at}%"></span></div>
  </div>
  <p class="say">{v === null ? t("Move the slider to note your energy.") : energyWords(v)}</p>
</Panel>

<style>
  :global(.panel.energy) { padding: 20px 22px 20px; } .top { display: flex; justify-content: space-between; align-items: flex-start; } h2 { font-size: 24px; } .pct { font-size: 38px; line-height: 1; letter-spacing: -.02em; } .ask { font-size: 18px; margin-top: 1px; }
  .slide { margin: 13px 0 10px; padding: 0 14px; height: 46px; cursor: pointer; touch-action: pan-y; border-radius: 14px; outline-offset: 2px; } .track { position: relative; height: 100%; }
  .track i { position: absolute; top: 50%; width: 2px; height: 12px; margin: -6px 0 0 -1px; border-radius: 1px; background: rgb(255 255 255 / .34); transition: background-color .2s; } .track .big { height: 24px; margin-top: -12px; } .track .on { background: #fbf8ee; }
  .knob { position: absolute; top: 50%; width: 26px; height: 26px; margin: -13px 0 0 -13px; border-radius: 50%; background: #eef2e4; box-shadow: 0 0 0 4px rgb(238 242 228 / .18), 0 2px 6px rgb(0 0 0 / .24); transition: left .22s var(--ease), box-shadow .2s, transform .15s var(--ease); } .held .knob { transition: left .06s linear, box-shadow .2s; box-shadow: 0 0 0 7px rgb(238 242 228 / .2), 0 2px 6px rgb(0 0 0 / .24); } .unset .knob { opacity: .55; }
  .say { font-size: 13px; font-weight: 550; min-height: 18px; } @media (max-width: 760px) { .slide { height: 50px; } }
</style>
