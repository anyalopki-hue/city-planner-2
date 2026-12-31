import { store } from "../lib/store.svelte";
/** A very short vibration under the finger, where the phone has it. Never without a touch before it, and never when movement is switched off. */
export const buzz = (ms = 8) => { if (store.level !== "off" && navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(ms); };
