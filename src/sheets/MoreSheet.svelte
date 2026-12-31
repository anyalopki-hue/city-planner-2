<script lang="ts">
  import { t } from "../lib/i18n.svelte";
  import { store } from "../lib/store.svelte";
  import { overdue } from "../lib/tasks";
  import Icon from "../ui/Icon.svelte";
  import { overlays, type Overlay } from "../ui/overlay.svelte";
  import Sheet from "../ui/Sheet.svelte";
  let { close }: { o: unknown; close: () => void } = $props(); const go = (s: "todo" | "journal") => { close(); store.go(s); scrollTo({ top: 0 }); }, open = (o: Overlay) => overlays.swap(o), late = $derived(overdue(store.data, store.today).length);
</script>
<Sheet title={t("More")} onclose={close}>
  <div class="two"><button onclick={() => go("todo")}><Icon name="todo" size={24} /><b>{t("To-Do")}</b>{#if late}<span class="small dim">{t("{n} unfinished", { n: late })}</span>{/if}</button><button onclick={() => go("journal")}><Icon name="journal" size={24} /><b>{t("Journal")}</b></button></div>
  <ul>{#each [["inbox", "Inbox", { kind: "inbox" }], ["timer", "Focus", { kind: "focus", id: "" }], ["range", "Plan the week", { kind: "plan" }], ["play", "Life Wrapped", { kind: "wrapped", span: "week" }], ["search", "Search and commands", { kind: "command" }], ["message", "Assistant", { kind: "assistant" }], ["gear", "Settings", { kind: "settings" }]] as [ic, name, o]}<li><button onclick={() => open(o as Overlay)}><Icon name={ic as string} size={20} /><span class="grow">{t(name as string)}</span><Icon name="next" size={16} /></button></li>{/each}</ul>
</Sheet>
<style>.two { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 10px; } .two button { display: flex; flex-direction: column; gap: 4px; padding: 16px; border-radius: 20px; background: var(--fill); box-shadow: inset 0 0 0 1px var(--line-soft); } .two b { font-weight: 650; margin-top: 10px; } li button { display: flex; align-items: center; gap: 15px; width: 100%; min-height: 52px; font-weight: 600; } li + li { border-top: 1px solid var(--line-soft); }</style>
