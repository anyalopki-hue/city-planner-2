<script lang="ts">
  import { uid } from "../lib/doc";
  import { t } from "../lib/i18n.svelte";
  import { store } from "../lib/store.svelte";
  import type { Phrase } from "../lib/types";
  import Icon from "../ui/Icon.svelte";
  import { guard } from "../ui/guard";
  import Sheet from "../ui/Sheet.svelte";
  import Switch from "../ui/Switch.svelte";
  import Words from "../ui/Words.svelte";
  let { close }: { o: unknown; close: () => void } = $props(); let text = $state(""), edit = $state("");
  const list = $derived(store.s.phrases), set = (v: Partial<typeof store.s>, say = "") => store.act((d) => ({ settings: { ...d.settings, ...v } }), say);
  guard(() => { const x = text.trim(); return edit && x === list.find((p) => p.id === edit)?.text ? "" : x; }, () => !!text.trim(), () => { add(); close(); });
  function add(e?: Event) { e?.preventDefault(); const x = text.trim(); if (!x) return; if (edit) set({ phrases: list.map((p) => (p.id === edit ? { ...p, text: x } : p)) }); else { const p: Phrase = { id: uid(), text: x }; set({ phrases: [...list, p], phraseId: p.id }); } text = edit = ""; }
  const drop = (id: string) => { const phrases = list.filter((p) => p.id !== id); set({ phrases, phraseId: store.s.phraseId === id ? (phrases[0]?.id ?? "") : store.s.phraseId }, t("Phrase removed")); };
</script>
<Sheet title={t("Personal vision")} onclose={close}>
  <form class="stack" onsubmit={add}><textarea class="inp serif ph" rows="2" data-focus maxlength="240" placeholder={t("A sentence you want to see every day")} aria-label={t("Phrase")} bind:value={text}></textarea><div class="flex"><span class="small dim grow">{t("Put *stars* around the words to set in italics.")}</span><button class="btn main" disabled={!text.trim()}>{edit ? t("Save changes") : t("Add phrase")}</button></div></form>
  <ul>{#each list as p (p.id)}<li><button class="serif tx" aria-pressed={store.s.phraseId === p.id} onclick={() => set({ phraseId: p.id })}><span class="dot" class:on={store.s.phraseId === p.id}></span><span><Words text={p.text} /></span></button><button class="orb bare" aria-label={t("Edit")} onclick={() => { edit = p.id; text = p.text; }}><Icon name="pencil" size={16} /></button><button class="orb bare" aria-label={t("Remove")} onclick={() => drop(p.id)}><Icon name="x" size={16} /></button></li>{/each}</ul>
  <div class="row-line opt"><Switch on={store.s.pinned} label={t("Keep one phrase")} note={t("The chosen phrase stays until you change it.")} onchange={(v) => set({ pinned: v, rotate: !v })} /><Switch on={!store.s.hidden.includes("quote")} label={t("Show it in Vision")} onchange={(v) => set({ hidden: v ? store.s.hidden.filter((x) => x !== "quote") : [...store.s.hidden, "quote"] })} /></div>
</Sheet>
<style>.ph { font-size: 20px; } ul { margin: 18px 0; } li { display: flex; align-items: center; } li + li { border-top: 1px solid var(--line-soft); } .tx { flex: 1; min-width: 0; display: flex; align-items: center; gap: 14px; padding: 14px 0; font-size: 18px; } .dot { flex: none; width: 16px; height: 16px; border-radius: 50%; box-shadow: inset 0 0 0 1.5px rgb(255 255 255 / .5); } .dot.on { box-shadow: inset 0 0 0 5px var(--accent); } .opt { padding-top: 8px; }</style>
