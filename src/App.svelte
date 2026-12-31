<script lang="ts">
  import { store } from "./lib/store.svelte";
  import { t } from "./lib/i18n.svelte";
  import { overlays } from "./ui/overlay.svelte";
  import { relight } from "./ui/lit";
  import Overlays from "./sheets/Overlays.svelte";
  import Goals from "./screens/Goals.svelte";
  import Habits from "./screens/Habits.svelte";
  import Journal from "./screens/Journal.svelte";
  import Todo from "./screens/Todo.svelte";
  import Today from "./today/Today.svelte";
  import Rail from "./ui/Rail.svelte";
  import TabBar from "./ui/TabBar.svelte";
  import Tip from "./ui/Tip.svelte";
  import Toast from "./ui/Toast.svelte";
  import Vision from "./vision/Vision.svelte";
  import Welcome from "./Welcome.svelte";
  import { remind } from "./lib/remind";

  let narrow = $state(matchMedia("(max-width: 760px)").matches);
  $effect(() => { const m = matchMedia("(max-width: 760px)"), f = () => (narrow = m.matches); m.addEventListener("change", f); return () => m.removeEventListener("change", f); });
  $effect(() => { const r = document.documentElement; r.classList.toggle("calm", store.calm); r.dataset.field = store.s.field; r.style.setProperty("--depth", String(store.s.depth)); });
  $effect(() => { void store.screen; relight(); document.title = store.mode ? `${t({ vision: "Vision", today: "Today", habits: "Habits", todo: "To-Do", goals: "Goals", journal: "Journal" }[store.screen])} · Project You` : "Project You"; });
  $effect(() => { if (store.mode) return remind(); });
  /** The page behind an open panel does not scroll. */
  $effect(() => { document.body.style.overflow = overlays.list.length ? "hidden" : ""; });
  function key(e: KeyboardEvent) {
    if (!store.mode) return; const typing = (e.target as Element).closest?.("input, textarea, select, [contenteditable='true']");
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); if (!overlays.list.some((o) => o.kind === "command")) overlays.open({ kind: "command" }); return; }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z" && !e.shiftKey && !typing) { e.preventDefault(); store.undo(); return; }
    if (typing || overlays.list.length || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key.toLowerCase() === "n") { e.preventDefault(); overlays.open({ kind: "task", id: "", draft: { date: store.today } }); }
  }
</script>

<svelte:window onkeydown={key} />
<div class="space" aria-hidden="true"></div>
{#if store.ready}
  {#if !store.mode}<Welcome />{:else}
    {#if !narrow}<Rail />{/if}
    {#key store.mode + store.screen}
      {#if store.screen === "vision"}<Vision />{:else if store.screen === "today"}<Today />{:else if store.screen === "habits"}<Habits />{:else if store.screen === "todo"}<Todo />{:else if store.screen === "goals"}<Goals />{:else}<Journal />{/if}
    {/key}
    {#if narrow}<TabBar />{/if}
    {#if !store.keeps}<p class="alert" role="alert">{t("This browser refuses to keep data. Save a backup before closing.")}</p>{:else if store.trouble}<p class="alert" role="alert">{store.trouble} <button onclick={() => (store.trouble = "")}>{t("Close")}</button></p>{/if}
    <Overlays />
  {/if}
{/if}
<Toast /><Tip />

<style>
  .alert { position: fixed; z-index: 65; top: 12px; left: 50%; transform: translateX(-50%); width: max-content; max-width: calc(100vw - 32px); padding: 11px 18px; border-radius: 20px; background: #f1d9c4; color: var(--ink); font-weight: 550; font-size: 14px; } .alert button { text-decoration: underline; margin-left: 6px; }
</style>
