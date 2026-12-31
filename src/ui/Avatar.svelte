<script lang="ts">
  import { cloud } from "../lib/cloud.svelte";
  import { store } from "../lib/store.svelte";
  import Icon from "./Icon.svelte";
  /** The photo or the first letter. A small dot tells when something is not saved in the account yet; when all is well there is none. */
  let { size = 40, dot = false }: { size?: number; dot?: boolean } = $props(); const letter = $derived((store.s.name || cloud.user?.email || "").trim().charAt(0).toUpperCase());
</script>
<span class="av" style:--s="{size}px" data-face>{#if store.s.avatar}<img src={store.s.avatar} alt="" />{:else if letter}<span class="serif">{letter}</span>{:else}<Icon name="user" size={size * 0.46} />{/if}{#if dot && store.cloud}<i class={cloud.state}></i>{/if}</span>
<style>
  .av { position: relative; flex: none; display: grid; place-items: center; width: var(--s); height: var(--s); border-radius: 50%; background: linear-gradient(170deg, rgb(255 255 255 / .2), rgb(255 255 255 / .1)); box-shadow: inset 0 0 0 1px rgb(255 255 255 / .2); color: var(--t1); font-size: calc(var(--s) * .42); } .serif { line-height: 1; } img { width: 100%; height: 100%; border-radius: 50%; object-fit: cover; }
  i { position: absolute; right: -1px; bottom: -1px; width: 11px; height: 11px; border-radius: 50%; background: #dfe9da; box-shadow: 0 0 0 2.5px #23242f; transition: scale .25s var(--ease), background-color .25s; } .saved { scale: 0; transition-delay: .5s; } .offline { background: var(--amber); } .error { background: var(--rose); }
</style>
