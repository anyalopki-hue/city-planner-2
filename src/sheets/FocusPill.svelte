<script lang="ts">
  import { focus, mmss } from "../lib/focus.svelte";
  import { t } from "../lib/i18n.svelte";
  import Icon from "../ui/Icon.svelte";
  import { overlays } from "../ui/overlay.svelte";
  const open = $derived(overlays.list.some((o) => o.kind === "focus"));
</script>
{#if focus.run && !open}<button class="fp glass" onclick={() => overlays.open({ kind: "focus", id: focus.run?.taskId ?? "" })} aria-label={t("Back to focus")}><Icon name="timer" size={17} /><span class="tn">{focus.done ? t("Done") : mmss(focus.left)}</span></button>{/if}
<style>.fp { position: fixed; z-index: 30; right: 22px; bottom: 20px; display: flex; align-items: center; gap: 9px; height: 44px; padding: 0 18px; border-radius: 22px; font-weight: 650; } @media (max-width: 760px) { .fp { right: 16px; bottom: calc(var(--bar) + 10px); } }</style>
