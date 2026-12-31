<script lang="ts">
  import { date, t, weekdayName } from "../lib/i18n.svelte";
  import { store } from "../lib/store.svelte";
  import { tasksOn } from "../lib/tasks";
  import TaskRow from "../today/TaskRow.svelte";
  import QuickAdd from "../ui/QuickAdd.svelte";
  import Sheet from "../ui/Sheet.svelte";
  let { o, close }: { o: { day: string }; close: () => void } = $props(); const list = $derived(tasksOn(store.data, o.day, store.today));
</script>
<Sheet title="{weekdayName(o.day, 'long')}, {date(o.day, store.s)}" onclose={close}>
  <p class="small dim">{list.length ? t("{a} of {b} done", { a: list.filter((x) => x.doneOn).length, b: list.length }) : ""}</p>
  <ul>{#each [...list.filter((x) => !x.doneOn), ...list.filter((x) => x.doneOn)] as x (x.id)}<li><TaskRow task={x} compact onfinish={() => store.complete(x.id)} /></li>{/each}</ul>{#if !list.length}<p class="empty">{t("No tasks on this day.")}</p>{/if}
  <div class="row-line"><QuickAdd place={{ date: o.day, box: "anytime" }} /></div>
</Sheet>
<style>li + li { border-top: 1px solid var(--line-soft); }</style>
