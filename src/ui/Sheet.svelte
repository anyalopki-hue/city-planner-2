<script lang="ts">
  import { getContext, onMount, type Snippet } from "svelte";
  import { t } from "../lib/i18n.svelte";
  import Icon from "./Icon.svelte";
  import { drawer, growing, phone, veil } from "./motion";
  import { type Open, overlays } from "./overlay.svelte";
  /** A panel over the page: from the right on a wide screen, from below on a phone, or in the middle. */
  let { title, children, onclose, foot, head, center = false, side = "right", width = 440, bare = false, tall = false, still = false, alone = false }: { title: string; children: Snippet; onclose: () => void; foot?: Snippet; head?: Snippet; center?: boolean; side?: "left" | "right"; width?: number; bare?: boolean; /** On a phone: one height, whatever is inside. */ tall?: boolean; /** What is typed in stays where it is while the results change. */ still?: boolean; /** It decides itself what closing means. */ alone?: boolean } = $props();
  const layer = getContext<Open | undefined>("layer"); let pushed = false; const how = () => (pushed ? "down" : layer && overlays.swapped === layer.key ? "swap" : "");
  let box: HTMLElement, body = $state<HTMLElement>();
  /* The cross leaves everything and returns to the section; Escape, the page around and a push downwards close this panel; the arrow goes one step back. */
  const plain = $derived(alone || !layer), nested = $derived(!plain && (!!layer!.prev || overlays.deep(layer!.key) > 0)); let deep = $state(false); $effect.pre(() => { if (nested) deep = true; });
  const leave = () => { if (plain) onclose(); else overlays.leave(Math.max(0, overlays.deep(layer!.key))); }, all = () => { if (plain) onclose(); else overlays.leave(0); };
  onMount(() => growing(box, () => center || phone()));
  /* In the middle the top edge is held, from below the height it opened with. */
  onMount(() => { if (!still) return; let most = 0; const hold = () => { for (const x of ["align-self", "margin-top", "--hold"]) box.style.removeProperty(x); most = Math.max(most, box.offsetHeight); if (phone()) box.style.setProperty("--hold", `${most}px`); else { const y = Math.max(0, (box.parentElement!.clientHeight - 28 - most) / 2); box.style.alignSelf = "flex-start"; box.style.marginTop = `${y}px`; } }; hold(); addEventListener("resize", hold); return () => removeEventListener("resize", hold); });
  onMount(() => {
    const was = document.activeElement as HTMLElement | null; const first = box.querySelector<HTMLElement>("[data-focus]"); /* A form for something new is ready to type in on a phone as well. */ (first && (first.dataset.focus === "new" || matchMedia("(hover: hover)").matches) ? first : box).focus({ preventScroll: true });
    /* The focus goes back to where the panel came from, unless something else has it by now. */
    return () => { const now = document.activeElement; if (now && now !== document.body && !box.contains(now)) return; const to = was?.isConnected && was !== document.body ? was : layer?.from?.el; if (to?.isConnected && !document.querySelector("[role=dialog]:not([inert])")) (to as HTMLElement).focus?.({ preventScroll: true }); };
  });
  function key(e: KeyboardEvent) {
    if (e.key === "Escape") { e.stopPropagation(); leave(); return; } if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { const f = box.querySelector("form"); if (f) { e.preventDefault(); f.requestSubmit(); } return; } if (e.key !== "Tab") return;
    const l = [...box.querySelectorAll<HTMLElement>("button:not(:disabled), input, textarea, select, a[href], [tabindex='0'], [contenteditable='true']")].filter((x) => x.offsetParent !== null), a = l[0], z = l.at(-1); if (!a || !z) return;
    if (e.shiftKey && (document.activeElement === a || document.activeElement === box)) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  }
  /** A pressed button can disappear with its step and take the focus along; the keys then still belong to the top panel. */
  const lost = (e: KeyboardEvent) => { if (e.defaultPrevented || document.activeElement?.closest("[role=dialog]") || [...document.querySelectorAll("[role=dialog]")].at(-1) !== box) return; if (e.key === "Escape") { e.preventDefault(); leave(); } else if (e.key === "Tab") { e.preventDefault(); box.focus({ preventScroll: true }); } };
  /** On a phone the sheet follows the finger down and closes past a third of the way. */
  let y0 = 0, at = 0, drag = $state(0), held = $state(false);
  const down = (e: TouchEvent) => { if (innerWidth > 760 || (body && body.scrollTop > 0 && body.contains(e.target as Node)) || (e.target as Element).closest("input,textarea,select,[data-drag],[contenteditable]")) return; y0 = e.touches[0]!.clientY; at = Date.now(); held = true; };
  const move = (e: TouchEvent) => { if (!held) return; const d = e.touches[0]!.clientY - y0; drag = Math.max(0, d); if (d < -6) held = false; if (drag > 4 && e.cancelable) e.preventDefault(); };
  const up = () => { if (!held) return; held = false; if (drag > box.offsetHeight / 3 || (drag > 50 && drag / (Date.now() - at) > 0.6)) { pushed = true; leave(); if (!plain && overlays.deep(layer!.key) >= 0) { pushed = false; drag = 0; } } else drag = 0; };
  $effect(() => { const n = box; n.addEventListener("touchmove", move, { passive: false }); return () => n.removeEventListener("touchmove", move); });
</script>

<svelte:window onkeydown={lost} />
<div class="wrap" class:center class:left={side === "left"}>
  <button class="veil" tabindex="-1" aria-label={t("Close")} onclick={leave} transition:veil></button>
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <div class="sheet glass" class:held class:bare class:tall role="dialog" aria-modal="true" aria-label={title} tabindex="-1" bind:this={box} style:--w="{width}px" style:translate={drag ? `0 ${drag}px` : ""} transition:drawer={{ center, side, from: layer?.from, how }} onkeydown={key} ontouchstart={down} ontouchend={up} ontouchcancel={up}>
    <span class="grab" aria-hidden="true"></span>
    {#if !bare}<header>{#if deep}<button class="orb bare back" aria-label={t("Back")} title={t("Back")} onclick={() => overlays.back()}><Icon name="prev" size={19} stroke={2} /></button>{/if}{#if head}{@render head()}{:else}<h2 class="serif">{title}</h2>{/if}<button class="orb" aria-label={t("Close")} onclick={all}><Icon name="x" size={18} /></button></header>{/if}
    <div class="body scroll" bind:this={body}>{@render children()}</div>
    {#if foot}<footer>{@render foot()}</footer>{/if}
  </div>
</div>

<style>
  .wrap { position: fixed; inset: 0 0 var(--kb, 0px); z-index: 40; display: flex; justify-content: flex-end; padding: 14px; } .wrap.center { justify-content: center; align-items: center; }
  .veil { position: absolute; inset: 0 0 calc(0px - var(--kb, 0px)); background: rgb(10 9 18 / .42); cursor: default; touch-action: none; }
  .sheet { position: relative; display: flex; flex-direction: column; width: min(var(--w), 100%); max-height: 100%; border-radius: 26px; outline: 0; background: linear-gradient(165deg, rgb(92 96 113 / .74), rgb(52 60 70 / .8) 60%, rgb(43 47 56 / .82)); }
  .wrap:not(.center, .left) .sheet { height: 100%; } .wrap.left { justify-content: flex-start; align-items: flex-end; padding-left: calc(var(--edge) + var(--rail) + 12px); } .wrap.center .sheet { max-height: min(860px, 100%); }
  header { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 20px 18px 12px 24px; } h2 { flex: 1; min-width: 0; font-size: 24px; } .back { margin: 0 -6px 0 -10px; }
  .body { flex: 1; min-height: 0; padding: 4px 24px 24px; } .bare .body { padding: 0; display: flex; flex-direction: column; } footer { display: flex; align-items: center; gap: 10px; padding: 14px 24px 18px; border-top: 1px solid var(--line-soft); }
  .grab { display: none; }
  @media (max-width: 760px) {
    .wrap, .wrap.center, .wrap.left { padding: 0; align-items: flex-end; } .wrap .sheet, .wrap:not(.center) .sheet, .wrap.center .sheet { --full: calc(100dvh - 34px - env(safe-area-inset-top) - var(--kb, 0px)); width: 100%; height: auto; min-height: min(var(--hold, 0px), var(--full)); max-height: var(--full); border-radius: 26px 26px 0 0; padding-bottom: env(safe-area-inset-bottom); transition: translate .3s var(--ease); } .sheet.held { transition: none; } .wrap .sheet.tall, .wrap:not(.center) .sheet.tall { height: var(--full); } :global(.typing) .wrap .sheet, :global(.typing) .wrap.center .sheet { padding-bottom: 0; }
    .grab { display: block; position: absolute; top: 7px; left: 50%; width: 36px; height: 4px; margin-left: -18px; border-radius: 2px; background: rgb(255 255 255 / .28); } header { padding: 22px 16px 10px 20px; } .body { padding: 4px 20px 22px; } footer { padding: 12px 20px; }
  }
</style>
