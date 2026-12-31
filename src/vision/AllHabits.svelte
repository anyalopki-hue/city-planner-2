<script lang="ts">
  import { active, met, weekTally } from "../lib/habits";
  import { t } from "../lib/i18n.svelte";
  import { store } from "../lib/store.svelte";
  import Icon from "../ui/Icon.svelte";
  import Panel from "../ui/Panel.svelte";
  const groups = $derived.by(() => { let i = 0; return store.data.categories.filter((c) => !c.archived).sort((a, b) => a.sort - b.sort).map((c) => ({ c, list: active(store.data, store.today).filter((h) => h.categoryId === c.id) })).filter((g) => g.list.length).map((g) => ({ c: g.c, at: i++, list: g.list.map((h) => ({ h, at: i++, w: weekTally(store.data.entries, h, store.week[0]!, store.data.offDays) })) })); });
</script>

<Panel class="a-all ah">
  <h2 class="cap">{t("All habits · this week")}</h2>
  <div class="list scroll">
    {#each groups as g (g.c.id)}
      <h3 style:--i={g.at}><span class="serif clip">{t(g.c.name)}</span><span class="tn">{g.list.filter((x) => met(x.w)).length}/{g.list.length}</span></h3>
      <ul>{#each g.list as { h, w, at } (h.id)}<li style:--i={at}><button onclick={() => store.go("habits", h.id)}><span class="ic"><Icon name={h.icon} size={18} stroke={1.8} /></span><span class="nm">{h.name}</span><span class="dots" aria-hidden="true">{#each w.days as on, k}<i class:on style:--k={k}></i>{/each}</span><span class="v tn" class:full={met(w)}>{w.done}/{w.goal}</span></button></li>{/each}</ul>
    {/each}
    {#if !groups.length}<p class="empty">{t("Habits you add will be listed here.")}</p><button class="btn sm" onclick={() => store.go("habits")}>{t("Go to habits")}</button>{/if}
  </div>
</Panel>

<style>
  :global(.ah) { display: flex; flex-direction: column; } .list { flex: 1; min-height: 0; margin: 12px -8px 0; padding: 0 8px; }
  h3 { display: flex; align-items: baseline; justify-content: space-between; padding-bottom: 6px; margin-bottom: 6px; border-bottom: 1px solid var(--line); animation: appear calc(.4s * var(--d, 1)) var(--ease) backwards; animation-delay: calc((var(--at, 0ms) + 40ms + var(--i) * 18ms) * var(--g, 1)); } h3 .serif { font-size: 20px; } h3 .tn { font-size: 13px; font-weight: 550; } ul + h3 { margin-top: 13px; }
  li button { display: flex; align-items: center; width: 100%; min-height: 29px; padding: 2px 0; border-radius: 8px; } .ic { width: 28px; flex: none; animation: appear calc(.4s * var(--d, 1)) var(--ease) backwards; animation-delay: calc((var(--at, 0ms) + 40ms + var(--i) * 18ms) * var(--g, 1)); } .nm { flex: 1; min-width: 0; font-size: 14.6px; font-weight: 500; line-height: 1.22; animation: appear calc(.4s * var(--d, 1)) var(--ease) backwards; animation-delay: calc((var(--at, 0ms) + 60ms + var(--i) * 18ms) * var(--g, 1)); }
  .dots { display: flex; gap: 4px; margin: 0 10px 0 8px; } .dots i { width: 5px; height: 5px; border-radius: 50%; background: rgb(255 255 255 / .22); animation: appear calc(.3s * var(--d, 1)) backwards; animation-delay: calc((var(--at, 0ms) + 90ms + var(--i) * 18ms + var(--k) * 10ms) * var(--g, 1)); } .dots .on { background: #fdfbf3; } .v { width: 32px; text-align: right; font-size: 13.5px; font-weight: 500; animation: appear calc(.3s * var(--d, 1)) backwards; animation-delay: calc((var(--at, 0ms) + 150ms + var(--i) * 18ms) * var(--g, 1)); } .full { font-weight: 650; }
  @media (hover: hover) { li button:hover { background: linear-gradient(90deg, transparent, rgb(255 255 255 / .08) 12% 88%, transparent); } } @media (max-height: 850px) and (min-width: 1101px) { li button { min-height: 25.5px; } ul + h3 { margin-top: 8px; } h3 { padding-bottom: 4px; margin-bottom: 4px; } } @media (max-width: 760px) { li button { min-height: 44px; } .nm { font-size: 15.5px; } }
</style>
