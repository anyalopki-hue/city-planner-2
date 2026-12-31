<script lang="ts">
  import { untrack } from "svelte";
  import { t } from "../lib/i18n.svelte";
  import { store } from "../lib/store.svelte";
  import { energyWords } from "../lib/words";
  import { step } from "../ui/motion";
  import Num from "../ui/Num.svelte";
  import { overlays } from "../ui/overlay.svelte";
  import Panel from "../ui/Panel.svelte";
  let track: HTMLElement, held = $state(false), draft = $state<number | null>(null);
  const saved = $derived(store.data.energy[store.today]?.v ?? null), v = $derived(draft ?? saved), at = $derived(v ?? 50), said = $derived(v === null ? t("Move the slider to note your energy.") : energyWords(v));
  const near = (x: number) => Math.max(0, Math.min(100, Math.round(x / 5) * 5));
  /** The knob is a small weight on a spring. Under the finger it follows closely and leans towards the nearest division; let go, it settles on it. Whatever moves it next starts from where it is. */
  // svelte-ignore state_referenced_locally
  let p = saved ?? 50, speed = 0, goal = p, frame = 0, then = 0;
  const show = () => { track.style.setProperty("--p", p.toFixed(3)); track.style.setProperty("--v", Math.min(1, Math.abs(speed) / 420).toFixed(3)); };
  function tick(now: number) {
    let dt = Math.min(0.034, (now - (then || now - 16)) / 1000); then = now; const k = held ? 1500 : 520, c = held ? 72 : 37;
    for (; dt > 0; dt -= 0.004) { const h = Math.min(dt, 0.004); speed += ((goal - p) * k - speed * c) * h; p += speed * h; }
    if (Math.abs(goal - p) < 0.02 && Math.abs(speed) < 0.5) { p = goal; speed = 0; frame = then = 0; show(); return; } show(); frame = requestAnimationFrame(tick);
  }
  const to = (n: number) => { goal = n; if (store.level !== "full") { cancelAnimationFrame(frame); frame = then = 0; p = n; speed = 0; show(); } else frame ||= requestAnimationFrame(tick); };
  $effect(() => { const n = at; if (!untrack(() => held)) to(n); }); $effect(() => { show(); return () => cancelAnimationFrame(frame); });
  const read = (x: number) => { const r = track.getBoundingClientRect(); return ((x - r.left) / r.width) * 100; };
  function follow(x: number) { const raw = read(x), n = near(raw), d = Math.max(-2.5, Math.min(2.5, raw - n)); draft = n; to(raw < 0 ? -2.2 * (1 - 1 / (-raw / 14 + 1)) : raw > 100 ? 100 + 2.2 * (1 - 1 / ((raw - 100) / 14 + 1)) : n + Math.sign(d) * 2.5 * (Math.abs(d) / 2.5) ** 2); }
  function down(e: PointerEvent) { if (e.button) return; held = true; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); follow(e.clientX); }
  const move = (e: PointerEvent) => { if (held) follow(e.clientX); };
  const up = () => { if (!held) return; held = false; const n = draft; if (n !== null) { to(n); if (n !== saved) store.setEnergy(store.today, n); } draft = null; };
  function key(e: KeyboardEvent) { const by: Record<string, number> = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5, PageUp: 25, PageDown: -25 }; let n: number | null = e.key in by ? at + by[e.key]! : e.key === "Home" ? 0 : e.key === "End" ? 100 : null; if (n === null) return; e.preventDefault(); n = Math.max(0, Math.min(100, n)); store.setEnergy(store.today, n); }
</script>

<Panel class="energy">
  <div class="top"><h2 class="serif">{t("Energy")}</h2><button class="serif pct press mint" onclick={() => overlays.open({ kind: "energy" })} aria-label={t("Energy history")}>{#if v === null}–{:else}<Num value={v} ms={260} format={(n) => Math.round(n) + "%"} />{/if}</button></div>
  <p class="serif ask mint"><i>{t("How much is in you today?")}</i></p>
  <div class="slide" class:held class:unset={v === null} role="slider" tabindex="0" aria-label={t("Energy")} aria-valuemin="0" aria-valuemax="100" aria-valuenow={v ?? 0} aria-valuetext={v === null ? t("No energy noted") : `${v}%`} onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up} onkeydown={key}>
    <div class="track" bind:this={track}><span class="fill"></span>{#each { length: 21 } as _, i}<i class:big={i % 5 === 0} class:on={v !== null && i * 5 <= at} style:left="{i * 5}%" style:--x={i * 5}></i>{/each}<span class="knob"></span></div>
  </div>
  <div class="say">{#key said}<p in:step={{ by: 0 }} out:step={{ by: 0 }}>{said}</p>{/key}</div>
</Panel>

<style>
  :global(.panel.energy) { padding: 20px 24px; } .top { display: flex; justify-content: space-between; align-items: flex-start; } h2 { font-size: 24px; } .pct { font-size: 38px; line-height: 1; letter-spacing: -.02em; } .ask { font-size: 18px; margin-top: 1px; }
  .slide { margin: 12px -14px 8px; padding: 0 14px; height: 48px; cursor: grab; touch-action: pan-y; border-radius: 14px; outline-offset: 2px; } .held { cursor: grabbing; } .track { --p: 50; --v: 0; position: relative; height: 100%; }
  .fill { position: absolute; left: 0; top: 10px; bottom: 10px; width: calc(var(--p) * 1%); border-radius: 0 14px 14px 0; background: linear-gradient(90deg, transparent, rgb(248 244 226 / .13)); transition: opacity .3s; } .unset .fill { opacity: 0; }
  .track i { --near: max(0, 1 - max(var(--p) - var(--x), var(--x) - var(--p)) / 11); position: absolute; top: 50%; width: 2px; height: 12px; margin: -6px 0 0 -1px; border-radius: 1px; background: rgb(255 255 255 / .34); transform: scaleY(calc(1 + var(--near) * .5)); transition: background-color .18s; } .track .big { height: 24px; margin-top: -12px; transform: scaleY(calc(1 + var(--near) * .22)); } .track .on { background: #fbf8ee; }
  .knob { position: absolute; left: calc(var(--p) * 1%); top: 50%; width: 26px; height: 26px; margin: -13px 0 0 -13px; border-radius: 50%; background: color-mix(in oklab, #cbd9d6, #f7f2df calc(var(--p) * 1%)); box-shadow: 0 0 0 4px rgb(238 242 228 / .18), 0 2px 6px rgb(0 0 0 / .24); transform: scale(calc(1 + var(--v) * .09), calc(1 - var(--v) * .08)); transition: box-shadow .2s var(--ease), opacity .2s, scale var(--t-press) var(--ease); }
  .held .knob { scale: .96; box-shadow: 0 0 0 9px rgb(238 242 228 / .2), 0 1px 3px rgb(0 0 0 / .3); } .unset .knob { opacity: .55; } @media (hover: hover) { .slide:hover:not(.held) .knob { box-shadow: 0 0 0 6px rgb(238 242 228 / .19), 0 2px 6px rgb(0 0 0 / .24); } }
  .say { display: grid; font-size: 13.5px; font-weight: 550; min-height: 18px; } .say p { grid-area: 1 / 1; } @media (max-width: 760px) { :global(.panel.energy) { padding: 18px; } .slide { height: 52px; } }
</style>
