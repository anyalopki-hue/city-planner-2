<script lang="ts" module>
  const tip = $state<{ text: string; x: number; y: number; on: boolean }>({ text: "", x: 0, y: 0, on: false });
  /** Shows a short explanation next to a mark of a chart, for a pointer, a finger or the keyboard. */
  export function hint(node: Element, text: string) {
    let now = text; const show = () => { if (!now) return; const r = node.getBoundingClientRect(); Object.assign(tip, { text: now, x: Math.max(70, Math.min(innerWidth - 70, r.left + r.width / 2)), y: r.top, on: true }); }, hide = () => (tip.on = false);
    const enter = (e: Event) => { if ((e as PointerEvent).pointerType !== "touch") show(); }, touch = (e: Event) => { if ((e as PointerEvent).pointerType === "touch") { show(); setTimeout(hide, 1800); } };
    node.addEventListener("pointerenter", enter); node.addEventListener("pointerleave", hide); node.addEventListener("pointerup", touch); node.addEventListener("focus", show); node.addEventListener("blur", hide);
    return { update(t: string) { now = t; if (tip.on) tip.text = t; }, destroy() { node.removeEventListener("pointerenter", enter); node.removeEventListener("pointerleave", hide); node.removeEventListener("pointerup", touch); node.removeEventListener("focus", show); node.removeEventListener("blur", hide); hide(); } };
  }
</script>
{#if tip.on}<div class="tip" role="tooltip" style:left="{tip.x}px" style:top="{tip.y}px">{tip.text}</div>{/if}
<style>.tip { position: fixed; z-index: 90; transform: translate(-50%, calc(-100% - 8px)); padding: 6px 11px; border-radius: 10px; background: #ebeee2; color: var(--ink); font-size: 12.5px; font-weight: 550; white-space: nowrap; pointer-events: none; box-shadow: 0 4px 14px -4px rgb(0 0 0 / .35); animation: appear .12s; }</style>
