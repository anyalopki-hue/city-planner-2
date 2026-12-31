<script lang="ts">
  import Icon from "./Icon.svelte";
  import { magnet } from "./pointer";
  /** The one main action of a section. */
  let { label, onclick }: { label: string; onclick: () => void } = $props();
</script>
<button class="create" use:magnet {onclick}><span data-face><Icon name="plus" size={18} stroke={2} />{label}</span></button>
<style>
  .create { flex: none; border-radius: 20px; } span { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 40px; padding: 0 18px 0 14px; border-radius: 20px; font-weight: 550; font-size: 14.5px; white-space: nowrap; background: var(--lit); color: var(--ink); box-shadow: 0 6px 16px -10px rgb(0 0 0 / .45); transform-origin: center; }
  .create :global([data-face]) { will-change: auto; } .create:active span { scale: .985 .965; } @media (hover: hover) { .create:hover span { filter: brightness(1.04); } } @media (max-width: 760px) { span { min-height: 44px; border-radius: 22px; } }
</style>
