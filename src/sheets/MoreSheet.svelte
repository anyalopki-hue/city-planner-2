<script lang="ts">
  import { t } from "../lib/i18n.svelte";
  import { store } from "../lib/store.svelte";
  import { overdue } from "../lib/tasks";
  import { cloud } from "../lib/cloud.svelte";
  import Avatar from "../ui/Avatar.svelte";
  import Icon from "../ui/Icon.svelte";
  import { overlays, type Overlay } from "../ui/overlay.svelte";
  import Sheet from "../ui/Sheet.svelte";
  let { close }: { o: unknown; close: () => void } = $props(); const go = (s: "todo" | "journal") => { close(); store.go(s); }, open = (o: Overlay) => overlays.swap(o, true), late = $derived(overdue(store.data, store.today).length);
</script>
<Sheet title={t("More")} onclose={close}>
  <button class="prof" onclick={() => open({ kind: "profile" })}><Avatar size={44} dot /><span class="grow"><b class="clip">{store.demo ? t("Demo planner") : store.s.name || t("Profile and settings")}</b><span class="small dim clip">{cloud.user?.email ?? (store.demo ? t("A sample") : t("Kept in this browser only"))}</span></span><Icon name="next" size={16} /></button>
  <div class="two"><button onclick={() => go("todo")}><Icon name="todo" size={24} /><b>{t("To-Do")}</b>{#if late}<span class="small dim">{t("{n} unfinished", { n: late })}</span>{/if}</button><button onclick={() => go("journal")}><Icon name="journal" size={24} /><b>{t("Journal")}</b></button></div>
  <ul>{#each [["spark", "In your own words", { kind: "fill" }], ["inbox", "Inbox", { kind: "inbox" }], ["timer", "Focus", { kind: "focus", id: "" }], ["range", "Plan the week", { kind: "plan" }], ["play", "Life Wrapped", { kind: "wrapped", span: "week" }], ["search", "Search and commands", { kind: "command" }], ["message", "Assistant", { kind: "assistant" }]] as [ic, name, o]}<li><button onclick={() => open(o as Overlay)}><Icon name={ic as string} size={20} /><span class="grow">{t(name as string)}</span><Icon name="next" size={16} /></button></li>{/each}</ul>
</Sheet>
<style>.prof { display: flex; align-items: center; gap: 14px; width: 100%; padding: 4px 0 16px; } .prof b, .prof .small { display: block; } .prof b { font-weight: 600; }.two { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 10px; } .two button { display: flex; flex-direction: column; gap: 4px; padding: 16px; border-radius: 20px; background: var(--fill); } .two b { font-weight: 600; margin-top: 10px; } li button { display: flex; align-items: center; gap: 15px; width: 100%; min-height: 52px; font-weight: 550; } li + li { border-top: 1px solid var(--line-soft); }</style>
