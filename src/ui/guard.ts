import { getContext, onDestroy } from "svelte";
import { type Open, overlays } from "./overlay.svelte";
/** Watches a form in a panel: `snap` is everything a person can change in it. Returns whether something was changed. */
export function guard(snap: () => unknown, ready: () => boolean, save: () => void) {
  const layer = getContext<Open | undefined>("layer"), first = JSON.stringify(snap()), dirty = () => JSON.stringify(snap()) !== first;
  if (layer) onDestroy(overlays.watch(layer.key, { dirty, ready, save })); return dirty;
}
