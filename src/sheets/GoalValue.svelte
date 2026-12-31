<script lang="ts">
  import { t } from "../lib/i18n.svelte";
  import { store } from "../lib/store.svelte";
  import { goalValue } from "../lib/words";
  import { guard } from "../ui/guard";
  import Sheet from "../ui/Sheet.svelte";
  let { o, close }: { o: { id: string }; close: () => void } = $props();
  // svelte-ignore state_referenced_locally
  const g = store.data.goals.find((x) => x.id === o.id)!; let v = $state(g.current), note = $state("");
  const size = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, Math.abs(g.target - g.start)))) - 1), adds = [size, size * 2, size * 5];
  const save = (e?: Event) => { e?.preventDefault(); store.setGoalValue(g.id, +v || 0, note.trim()); close(); }; guard(() => [v, note.trim()], () => true, () => save());
</script>
<Sheet title={g.title} center width={420} onclose={close}><form class="stack" id="gv" onsubmit={save}><input class="serif big" type="number" step="any" inputmode="decimal" data-focus aria-label={t("Now")} bind:value={v} /><p class="small dim c">{goalValue(g, +v || 0, g.target)}</p><div class="flex adds">{#each adds as a}<button type="button" class="tag" onclick={() => (v = Math.round((+v + a) * 100) / 100)}>+{a}</button>{/each}</div><input class="inp" maxlength="200" placeholder={t("A word about it, if you like")} aria-label={t("Note")} bind:value={note} /></form>{#snippet foot()}<span class="grow"></span><button class="btn quiet" onclick={close}>{t("Cancel")}</button><button class="btn main" form="gv">{t("Save changes")}</button>{/snippet}</Sheet>
<style>.big { width: 100%; text-align: center; font-size: 46px; height: 64px; } .c { text-align: center; margin-top: -14px; } .adds { justify-content: center; }</style>
