<script lang="ts">
  import { duration, t } from "../lib/i18n.svelte";
  import { store } from "../lib/store.svelte";
  import type { Attachment } from "../lib/types";
  import Icon from "./Icon.svelte";
  let { file, onremove }: { file: Attachment; onremove?: () => void } = $props(); let url = $state(""), missing = $state(false), big = $state(false);
  $effect(() => { let u = "", live = true; void store.file(file.id).then((b) => { if (!live) return; if (b) url = u = URL.createObjectURL(b); else missing = true; }); return () => { live = false; if (u) URL.revokeObjectURL(u); }; });
</script>
<figure class={file.kind}>
  {#if missing}<span class="small dim miss">{t("The file is missing")}</span>{:else if file.kind === "photo"}<button class="ph" aria-label={t("Open the photo")} onclick={() => (big = true)}>{#if url}<img src={url} alt="" />{/if}</button>{:else}<audio controls src={url || undefined}></audio>{#if file.seconds}<span class="small dim tn">{file.seconds < 60 ? `0:${String(file.seconds).padStart(2, "0")}` : duration(Math.round(file.seconds / 60))}</span>{/if}{/if}
  {#if onremove}<button class="rm" aria-label={t("Remove the file")} onclick={onremove}><Icon name="x" size={14} stroke={2.2} /></button>{/if}
</figure>
{#if big}<button class="full" aria-label={t("Close")} onclick={() => (big = false)}><img src={url} alt="" /></button>{/if}
<svelte:window onkeydown={(e) => { if (big && e.key === "Escape") { e.stopPropagation(); big = false; } }} />
<style>figure { position: relative; margin: 0; } .photo { width: 132px; height: 100px; } .ph { width: 100%; height: 100%; border-radius: 14px; overflow: hidden; background: var(--fill); } img { display: block; width: 100%; height: 100%; object-fit: cover; } .voice { display: flex; align-items: center; gap: 10px; padding-right: 34px; } audio { height: 40px; max-width: 280px; } .rm { position: absolute; top: 5px; right: 5px; width: 24px; height: 24px; display: grid; place-items: center; border-radius: 50%; background: rgb(20 20 30 / .6); } .rm::after { content: ""; position: absolute; inset: -8px; } .voice .rm { top: 8px; right: 0; background: var(--fill-2); } .miss { display: block; padding: 14px; } .full { position: fixed; inset: 0; z-index: 85; background: rgb(8 8 14 / .86); padding: 24px; } .full img { object-fit: contain; }</style>
