<script lang="ts">
  import { addDays, range } from "../lib/dates";
  import { t } from "../lib/i18n.svelte";
  import { store } from "../lib/store.svelte";
  import type { OffKind } from "../lib/types";
  import Seg from "../ui/Seg.svelte";
  import Sheet from "../ui/Sheet.svelte";
  let { o, close }: { o: { day: string }; close: () => void } = $props();
  // svelte-ignore state_referenced_locally
  let from = $state(o.day), to = $state(o.day), kind = $state<OffKind>(store.data.offDays[o.day] ?? "rest"); const any = $derived(from <= to && range(from, to).some((x) => store.data.offDays[x]));
  const put = (k: OffKind | null) => { if (from > to || to > addDays(from, 120)) return; store.act((d) => { const offDays = { ...d.offDays }; for (const x of range(from, to)) if (k) offDays[x] = k; else delete offDays[x]; return { offDays }; }, k ? t("These days will not count as missed") : t("Back to usual days")); close(); };
</script>
<Sheet title={t("Days off")} center width={420} onclose={close}><div class="stack"><p class="dim">{t("Habits are not counted as missed on these days, and runs go on after them.")}</p><Seg label={t("Kind")} value={kind} options={[{ id: "rest", name: t("Rest") }, { id: "sick", name: t("Sick") }, { id: "holiday", name: t("Holiday") }]} onchange={(k) => (kind = k)} /><div class="pair"><label class="field"><span class="lab">{t("From")}</span><input class="inp" type="date" bind:value={from} /></label><label class="field"><span class="lab">{t("To")}</span><input class="inp" type="date" min={from} bind:value={to} /></label></div></div>{#snippet foot()}{#if any}<button class="btn quiet" onclick={() => put(null)}>{t("Remove")}</button>{/if}<span class="grow"></span><button class="btn main" disabled={from > to} onclick={() => put(kind)}>{t("Save")}</button>{/snippet}</Sheet>
