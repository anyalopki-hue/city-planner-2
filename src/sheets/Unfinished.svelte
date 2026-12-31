<script lang="ts">
  import { flip } from "svelte/animate";
  import { addDays } from "../lib/dates";
  import { date, t } from "../lib/i18n.svelte";
  import { store } from "../lib/store.svelte";
  import { overdue } from "../lib/tasks";
  import Icon from "../ui/Icon.svelte";
  import { flipMs, folding } from "../ui/motion";
  import { overlays } from "../ui/overlay.svelte";
  import Sheet from "../ui/Sheet.svelte";
  let { close }: { o: unknown; close: () => void } = $props(); const list = $derived(overdue(store.data, store.today));
</script>
<Sheet title={t("Unfinished tasks")} onclose={close}>
  {#if list.length > 1}<div class="flex all"><button class="btn sm" onclick={() => store.moveTo(list.map((x) => x.id), store.today, t("Moved to today"))}>{t("All to today")}</button><button class="btn sm" onclick={() => store.tomorrow(list.map((x) => x.id))}>{t("All to tomorrow")}</button></div>{/if}
  <ul>{#each list as x (x.id)}<li animate:flip={flipMs()} out:folding><button class="ti" onclick={() => overlays.open({ kind: "task", id: x.id })}><b>{x.title}</b><span class="small dim">{x.date && x.date < store.today ? date(x.date, store.s) : t("due {day}", { day: date(x.deadline!, store.s) })}</span></button>
    <div class="flex wrap"><button class="tag" onclick={() => store.moveTo([x.id], store.today, t("Moved to today"))}>{t("Today")}</button><button class="tag" onclick={() => store.moveTo([x.id], addDays(store.today, 1), t("Moved to tomorrow"))}>{t("Tomorrow")}</button><button class="tag" onclick={() => store.edit(x.id, { date: null, box: "someday", period: null, time: null, deadline: null }, t("Moved to Someday"))}>{t("Someday")}</button><span class="grow"></span><button class="orb bare" aria-label={t("Mark as done")} title={t("Mark as done")} onclick={() => store.complete(x.id)}><Icon name="check" size={18} stroke={2} /></button><button class="orb bare" aria-label={t("Move to Trash")} title={t("Move to Trash")} onclick={() => store.trash([x.id])}><Icon name="trash" size={17} /></button></div></li>{/each}</ul>
  {#if !list.length}<p class="empty">{t("Nothing is left behind.")}</p>{/if}
</Sheet>
<style>.all { margin-bottom: 8px; } li { padding: 14px 0; } li + li { border-top: 1px solid var(--line-soft); } .ti { display: block; width: 100%; margin-bottom: 10px; } b { display: block; font-weight: 550; font-size: 16px; overflow-wrap: anywhere; } .wrap { gap: 7px; }</style>
