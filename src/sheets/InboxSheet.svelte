<script lang="ts">
  import { onDestroy } from "svelte";
  import { flip } from "svelte/animate";
  import { newEntry, newTask, uid } from "../lib/doc";
  import { t } from "../lib/i18n.svelte";
  import { escape } from "../lib/rich";
  import { store } from "../lib/store.svelte";
  import type { InboxNote, NoteKind } from "../lib/types";
  import Icon from "../ui/Icon.svelte";
  import Menu from "../ui/Menu.svelte";
  import { flipMs, folding } from "../ui/motion";
  import { overlays } from "../ui/overlay.svelte";
  import Sheet from "../ui/Sheet.svelte";
  let { close }: { o: unknown; close: () => void } = $props(); let text = $state("");
  const KIND: Record<NoteKind, [string, string]> = { thought: ["Thought", "message"], idea: ["Idea", "idea"], note: ["Note", "journal"], link: ["Link", "link"] }, url = (s: string) => /^https?:\/\/\S+$/i.test(s.trim()), list = $derived([...store.data.notes].reverse()), waiting = $derived(store.data.tasks.filter((x) => !x.trashedAt && !x.archived && !x.doneOn && !x.date && x.box === "inbox"));
  const without = (id: string) => (n: InboxNote[]) => n.filter((x) => x.id !== id);
  /* A thought that was typed but not sent is kept, not lost. */ onDestroy(() => { if (text.trim()) { add(); store.say(t("Kept in the inbox")); } });
  function add(e?: Event) { e?.preventDefault(); const x = text.trim(); if (!x) return; store.act((d) => ({ notes: [...d.notes, { id: uid(), text: x, kind: url(x) ? "link" : "thought", createdAt: new Date().toISOString() }] })); text = ""; }
  const toTask = (n: InboxNote) => { const [first = "", ...rest] = n.text.split("\n"), k = newTask({ title: first, notes: rest.join("\n"), box: "inbox" }); store.act((d) => ({ notes: without(n.id)(d.notes), tasks: [...d.tasks, k] }), t("Now it is a task")); overlays.open({ kind: "task", id: k.id }); };
  const toGoal = (n: InboxNote) => overlays.open({ kind: "goal", id: "", draft: { title: n.text.split("\n")[0]!.slice(0, 200), notes: n.text } });
  const toJournal = (n: InboxNote) => { if (store.lock === "locked") return store.say(t("Open the journal with your passcode first.")); store.act((d) => { const p = `<p>${escape(n.text)}</p>`, was = d.journal.find((j) => j.date === store.today && !j.trashedAt); return { notes: without(n.id)(d.notes), journal: was ? d.journal.map((j) => (j === was ? { ...j, html: j.html + p, updatedAt: new Date().toISOString() } : j)) : [...d.journal, { ...newEntry(store.today), html: p }] }; }, t("Added to today's journal")); };
</script>
<Sheet title={t("Inbox")} onclose={close}>
  <form onsubmit={add}><textarea class="inp" rows="2" data-focus placeholder={t("A thought, a link, anything to sort later")} aria-label={t("New note")} bind:value={text} onkeydown={(e) => { if (e.key === "Enter" && !e.shiftKey) add(e); }}></textarea>{#if text.trim()}<div class="flex sv"><span class="grow small dim">{t("Enter keeps it")}</span><button class="btn main sm">{t("Keep")}</button></div>{/if}</form>
  <ul>{#each list as n (n.id)}<li animate:flip={flipMs()} out:folding><Icon name={KIND[n.kind][1]} size={18} /><div class="grow tx">{#if n.kind === "link" && url(n.text)}<a href={n.text.trim()} target="_blank" rel="noopener noreferrer">{n.text}</a>{:else}{n.text}{/if}</div><Menu label={t("Sort it")} class="orb bare" items={[{ name: t("Make it a task"), icon: "todo", run: () => toTask(n) }, { name: t("Make it a goal"), icon: "target", run: () => toGoal(n) }, { name: t("Add to the journal"), icon: "journal", run: () => toJournal(n) }, null, ...(["thought", "idea", "note", "link"] as const).map((k) => ({ name: t(KIND[k][0]), icon: KIND[k][1], on: n.kind === k, run: () => store.act((d) => ({ notes: d.notes.map((x) => (x.id === n.id ? { ...x, kind: k } : x)) })) })), null, { name: t("Delete"), icon: "trash", warn: true, run: () => store.act((d) => ({ notes: without(n.id)(d.notes) }), t("Note deleted")) }]}><Icon name="more" size={18} /></Menu></li>{/each}</ul>
  {#if waiting.length}<h3 class="cap">{t("Tasks without a place")}</h3><ul>{#each waiting as k (k.id)}<li><Icon name="todo" size={18} /><button class="grow tx" onclick={() => overlays.open({ kind: "task", id: k.id })}>{k.title}</button><button class="tag" onclick={() => store.moveTo([k.id], store.today, t("Moved to today"))}>{t("Today")}</button></li>{/each}</ul>{/if}
  {#if !list.length && !waiting.length}<p class="empty">{t("Empty. Whatever comes to mind can land here first.")}</p>{/if}
</Sheet>
<style>.sv { margin-top: 10px; } ul { margin-top: 12px; } li { display: flex; align-items: center; gap: 13px; min-height: 52px; padding: 7px 0; } li + li { border-top: 1px solid var(--line-soft); } .tx { white-space: pre-wrap; overflow-wrap: anywhere; font-weight: 550; } h3 { margin-top: 24px; font-size: 12.5px; }</style>
