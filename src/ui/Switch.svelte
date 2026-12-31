<script lang="ts">
  let { on, label, note = "", onchange }: { on: boolean; label: string; note?: string; onchange: (v: boolean) => void } = $props();
</script>
<button class="sw" role="switch" aria-checked={on} onclick={() => onchange(!on)}><span class="grow"><span class="nm">{label}</span>{#if note}<span class="small dim">{note}</span>{/if}</span><span class="track" class:on><i></i></span></button>
<style>
  .sw { display: flex; align-items: center; gap: 14px; width: 100%; min-height: 48px; padding: 6px 0; } .nm { display: block; font-weight: 600; } .small { display: block; line-height: 1.35; margin-top: 1px; }
  .track { flex: none; width: 46px; height: 28px; border-radius: 14px; padding: 3px; background: rgb(255 255 255 / .14); box-shadow: inset 0 0 0 1px var(--line-soft); transition: background-color .25s; } i { display: block; width: 22px; height: 22px; border-radius: 50%; background: #f3f2ea; transition: transform .28s var(--ease); box-shadow: 0 2px 5px rgb(0 0 0 / .3); } .on { background: #93b3a0; } .on i { transform: translateX(18px); }
</style>
