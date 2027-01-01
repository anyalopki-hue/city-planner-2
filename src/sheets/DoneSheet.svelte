<script lang="ts">
  import { addDays } from "../lib/dates";
  import { clockIn } from "../lib/day";
  import { clock, date, t, weekdayName } from "../lib/i18n.svelte";
  import { store } from "../lib/store.svelte";
  import { alive } from "../lib/tasks";
  import { doneOn, habitsOf } from "../lib/habits";
  import Check from "../ui/Check.svelte";
  import Icon from "../ui/Icon.svelte";
  import { folding } from "../ui/motion";
  import Sheet from "../ui/Sheet.svelte";
  let { close }: { o: unknown; close: () => void } = $props(); let day = $state(store.today);
  const list = $derived(store.data.tasks.filter((x) => alive(x) && x.doneOn === day).sort((a, b) => ((a.doneAt ?? "") < (b.doneAt ?? "") ? 1 : -1))), habits = $derived(habitsOf(store.data).filter((h) => doneOn(store.data.entries, h, day)));
</script>
<Sheet title={day === store.today ? t("Done today") : t("Done")} onclose={close}>
  <div class="flex nav"><button class="orb bare" aria-label={t("Previous day")} onclick={() => (day = addDays(day, -1))}><Icon name="prev" size={17} stroke={2} /></button><span class="cap">{weekdayName(day, "long")}, {date(day, store.s)}</span><button class="orb bare" aria-label={t("Next day")} disabled={day >= store.today} onclick={() => (day = addDays(day, 1))}><Icon name="next" size={17} stroke={2} /></button></div>
  {#key day}<ul>{#each list as x (x.id)}<li out:folding><Check on size={20} label={x.title} onclick={() => store.complete(x.id, false)} /><span class="grow">{x.title}</span><span class="small dim tn">{x.doneAt ? clock(clockIn(store.demo ? "UTC" : store.tz, new Date(x.doneAt)), store.s) : ""}</span></li>{/each}</ul>
  {#if habits.length}<h3 class="cap">{t("Habits")}</h3><ul>{#each habits as h (h.id)}<li><Icon name={h.icon} size={19} /><span class="grow">{h.name}</span></li>{/each}</ul>{/if}
  {#if !list.length && !habits.length}<p class="empty">{day === store.today ? t("Nothing is ticked yet.") : t("Nothing was ticked on this day.")}</p>{/if}{/key}
</Sheet>
<style>.nav { justify-content: space-between; margin: 0 -8px 6px; } li { display: flex; align-items: center; gap: 14px; min-height: 50px; font-weight: 550; padding: 4px 0; } li + li { border-top: 1px solid var(--line-soft); } h3 { margin: 22px 0 4px; font-size: 12.5px; }</style>
