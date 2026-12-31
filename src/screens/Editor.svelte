<script lang="ts">
  import { onMount } from "svelte";
  import { date, duration, t, weekdayName } from "../lib/i18n.svelte";
  import { clean } from "../lib/rich";
  import { store } from "../lib/store.svelte";
  import type { Attachment, Day, JournalEntry } from "../lib/types";
  import FileView from "../ui/FileView.svelte";
  import Icon from "../ui/Icon.svelte";
  import Mood from "../ui/Mood.svelte";
  import Now from "../ui/Now.svelte";
  import Panel from "../ui/Panel.svelte";
  let { day, onmove, ontoday }: { day: Day; onmove: (n: number) => void; ontoday: () => void } = $props();
  const QS = [["good", "What was good today?"], ["learned", "What did I learn?"], ["hard", "What was hard?"], ["thanks", "What am I grateful for?"], ["tomorrow", "What matters tomorrow?"]] as const;
  // svelte-ignore state_referenced_locally
  const first = store.entryOf(day); const j = $derived(store.entryOf(day)), files = $derived((j?.files ?? []).map((id) => store.data.attachments.find((a) => a.id === id)).filter((a): a is Attachment => !!a));
  let box: HTMLElement, title = $state(first?.title ?? ""), answers = $state<Record<string, string>>({ ...(first?.answers ?? {}) }), asked = $state(Object.values(first?.answers ?? {}).some(Boolean)), status = $state(""), tag = $state(""), empty = $state(!first?.html), timer = 0, pending = false;
  onMount(() => { box.innerHTML = first ? clean(first.html) : ""; addEventListener("pagehide", save, true); document.addEventListener("visibilitychange", away, true); return () => { removeEventListener("pagehide", save, true); document.removeEventListener("visibilitychange", away, true); save(); }; });
  const away = () => { if (document.hidden) save(); };
  /** What the page shows. When the entry becomes something else without being written here (undo, another tab or device), the page follows. */
  const print = (x: JournalEntry | null) => JSON.stringify([x?.title ?? "", x?.html ?? "", x?.answers ?? {}]); let known = print(first);
  $effect(() => { const x = j, p = print(x); if (p === known || pending || !box) return; known = p; const h = x ? clean(x.html) : ""; if (box.innerHTML !== h) box.innerHTML = h; title = x?.title ?? ""; answers = { ...(x?.answers ?? {}) }; empty = !h; status = ""; });
  function later() { pending = true; status = t("Writing…"); clearTimeout(timer); timer = window.setTimeout(save, 700); empty = !box.textContent?.trim() && !box.querySelector("li"); }
  function save() { clearTimeout(timer); if (!pending) return; pending = false; const html = box.textContent?.trim() ? clean(box.innerHTML) : "", rest = Object.fromEntries(Object.entries(answers).filter(([, v]) => v.trim())); if (!j && !html && !title.trim() && !Object.keys(rest).length) { status = ""; return; } store.writeEntry(day, { title: title.trim(), html, answers: rest }); known = print(store.entryOf(day)); status = t("Saved"); }
  const put = (v: Partial<JournalEntry>) => { store.writeEntry(day, v); };
  const cmd = (c: string, v?: string) => { box.focus(); document.execCommand(c, false, v); later(); };
  function paste(e: ClipboardEvent) { e.preventDefault(); const h = e.clipboardData?.getData("text/html"), p = e.clipboardData?.getData("text/plain") ?? ""; document.execCommand(h ? "insertHTML" : "insertText", false, h ? clean(h) : p); }
  const energy = $derived(store.data.energy[day]?.v ?? null);
  /** Large photos are made smaller before they are kept. */
  async function photo(e: Event) { const input = e.currentTarget as HTMLInputElement; for (const f of [...(input.files ?? [])].slice(0, 12)) { let b: Blob = f; try { const im = await createImageBitmap(f), k = Math.min(1, 1800 / Math.max(im.width, im.height)); if (k < 1 || f.size > 900_000) { const c = document.createElement("canvas"); c.width = im.width * k; c.height = im.height * k; c.getContext("2d")!.drawImage(im, 0, 0, c.width, c.height); b = (await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/jpeg", 0.86))) ?? f; } } catch { if (!f.type.startsWith("image/")) continue; } const id = await store.addFile(b, "photo"); if (id) put({ files: [...(store.entryOf(day)?.files ?? []), id] }); } input.value = ""; }
  let rec = $state<MediaRecorder | null>(null), since = $state(0), now = $state(0);
  async function voice() { if (rec) { rec.stop(); return; } try { const s = await navigator.mediaDevices.getUserMedia({ audio: true }), r = new MediaRecorder(s), parts: Blob[] = []; since = now = Date.now(); const tick = setInterval(() => (now = Date.now()), 500); r.ondataavailable = (e) => parts.push(e.data); r.onstop = async () => { clearInterval(tick); for (const x of s.getTracks()) x.stop(); rec = null; const id = await store.addFile(new Blob(parts, { type: r.mimeType }), "voice", Math.max(1, Math.round((Date.now() - since) / 1000))); if (id) put({ files: [...(store.entryOf(day)?.files ?? []), id] }); }; r.start(); rec = r; } catch { store.say(t("The microphone is not available")); } }
  $effect(() => () => { if (rec) rec.stop(); });
  function addTag(e: Event) { e.preventDefault(); const x = tag.trim().replace(/^#/, ""); if (x && !(j?.tags ?? []).includes(x)) put({ tags: [...(j?.tags ?? []), x] }); tag = ""; }
  const secs = $derived(Math.floor((now - since) / 1000));
</script>

<Panel class="ed">
  <header><button class="orb bare" aria-label={t("Previous day")} onclick={() => onmove(-1)}><Icon name="prev" size={18} stroke={2} /></button><h2 class="serif">{#if day === store.today}{weekdayName(day, "long")}, {date(day, store.s)}{:else}<button class="press" title={t("Back to today")} onclick={ontoday}>{weekdayName(day, "long")}, <span class="nw">{date(day, store.s, day.slice(0, 4) !== store.today.slice(0, 4))}<Now /></span></button>{/if}</h2><button class="orb bare" aria-label={t("Next day")} disabled={day >= store.today} onclick={() => onmove(1)}><Icon name="next" size={18} stroke={2} /></button><span class="grow small dim st" aria-live="polite">{status}</span>
    {#if j}<button class="orb bare" aria-pressed={j.favorite} aria-label={t("Favourite")} onclick={() => put({ favorite: !j.favorite })}><Icon name="star" size={18} fill={j.favorite ? "currentColor" : "none"} /></button><button class="orb bare" aria-label={t("Delete the entry")} onclick={() => { save(); store.trashEntry(j!.id); }}><Icon name="trash" size={17} /></button>{/if}</header>
  <div class="feel"><div><span class="lab">{t("Mood")}</span><Mood value={store.data.mood[day] ?? null} onpick={(v) => store.setMood(day, v)} /></div>
    <label><span class="lab">{t("Energy")} {energy === null ? "" : `· ${energy}%`}</span><input type="range" min="0" max="100" step="5" value={energy ?? 50} class="rng" class:unset={energy === null} onchange={(e) => store.setEnergy(day, +e.currentTarget.value)} /></label>
    <div><span class="lab">{t("Sleep")}{j?.sleep ? ` · ${duration(j.sleep)}` : ""}</span><div class="flex slp"><button class="orb" aria-label={t("Less sleep")} onclick={() => put({ sleep: Math.max(0, (j?.sleep ?? 480) - 15) || null })}><Icon name="minus" size={15} stroke={2.2} /></button><button class="orb" aria-label={t("More sleep")} onclick={() => put({ sleep: Math.min(1200, j?.sleep ? j.sleep + 15 : 480) })}><Icon name="plus" size={15} stroke={2.2} /></button></div></div></div>
  <input class="ttl serif" placeholder={t("Title")} aria-label={t("Title")} maxlength="200" bind:value={title} oninput={later} onblur={save} />
  <div class="tools" role="toolbar" aria-label={t("Formatting")}>{#each [["bold", "bold", "Bold"], ["italic", "italic", "Italic"], ["heading", "h2", "Heading"], ["list", "insertUnorderedList", "List"], ["ordered", "insertOrderedList", "Numbered list"], ["quote", "blockquote", "Quote"]] as [ic, c, n]}<button class="orb bare" aria-label={t(n!)} title={t(n!)} onpointerdown={(e) => e.preventDefault()} onclick={() => (c === "h2" || c === "blockquote" ? cmd("formatBlock", document.queryCommandValue("formatBlock") === c ? "p" : c) : cmd(c!))}><Icon name={ic!} size={17} /></button>{/each}<span class="grow"></span><label class="orb bare" title={t("Add photos")}><Icon name="image" size={18} /><input type="file" accept="image/*" multiple class="sr" aria-label={t("Add photos")} onchange={photo} /></label><button class="orb bare" class:rec={!!rec} aria-label={rec ? t("Stop recording") : t("Record a voice note")} title={rec ? t("Stop recording") : t("Record a voice note")} onclick={voice}><Icon name={rec ? "square" : "mic"} size={17} /></button>{#if rec}<span class="small tn">{Math.floor(secs / 60)}:{String(secs % 60).padStart(2, "0")}</span>{/if}</div>
  <div class="paper" class:empty data-ph={t("How was this day?")} contenteditable="true" role="textbox" tabindex="0" aria-multiline="true" aria-label={t("Entry")} bind:this={box} oninput={later} onblur={save} onpaste={paste}></div>
  {#if files.length}<div class="files">{#each files as f (f.id)}<FileView file={f} onremove={() => put({ files: j!.files.filter((x) => x !== f.id) })} />{/each}</div>{/if}
  <button class="btn quiet sm ask" aria-expanded={asked} onclick={() => (asked = !asked)}><Icon name={asked ? "down" : "next"} size={15} stroke={2} />{t("Five questions, if you like")}</button>
  {#if asked}<div class="qs">{#each QS as [id, q]}<label><span class="serif"><i>{t(q)}</i></span><textarea rows="1" class="inp" value={answers[id] ?? ""} oninput={(e) => { answers[id] = e.currentTarget.value; later(); }} onblur={save}></textarea></label>{/each}</div>{/if}
  <form class="tags" onsubmit={addTag}>{#each j?.tags ?? [] as x}<button type="button" class="tag" aria-label={t("Remove the tag {name}", { name: x })} onclick={() => put({ tags: j!.tags.filter((y) => y !== x) })}>{x}<Icon name="x" size={12} stroke={2.2} /></button>{/each}<input placeholder={t("Add a tag")} aria-label={t("Add a tag")} bind:value={tag} maxlength="40" onblur={addTag} /></form>
</Panel>

<style>
  :global(.panel.ed) { padding: 16px 30px 20px; min-height: 640px; display: flex; flex-direction: column; } header { display: flex; align-items: center; gap: 2px; margin-left: -10px; } h2 { font-size: 23px; padding: 0 6px; } .st { padding-left: 10px; } .feel { display: flex; flex-wrap: wrap; gap: 14px 40px; margin: 14px 0 12px; padding-bottom: 18px; border-bottom: 1px solid var(--line-soft); } .feel label { flex: 1; min-width: 150px; max-width: 260px; } .slp { gap: 8px; }
  .unset { opacity: .55; }
  .ttl { font-size: 27px; width: 100%; padding: 6px 0; } .tools { display: flex; align-items: center; margin: 2px 0 6px -9px; color: var(--t2); } .rec { background: #e8b6a4; color: var(--ink); } .tools label { cursor: pointer; }
  .paper { flex: 1; min-height: 220px; outline: 0; font-size: 17px; line-height: 1.62; font-weight: 450; overflow-wrap: anywhere; max-width: 68ch; } .paper.empty::before { content: attr(data-ph); color: var(--t3); position: absolute; pointer-events: none; } .paper :global(p) { margin: 0 0 .7em; } .paper :global(h2) { font: 650 22px/1.3 var(--serif); font-synthesis: none; margin: .9em 0 .4em; } .paper :global(ul), .paper :global(ol) { padding-left: 1.3em; margin: 0 0 .7em; } .paper :global(ul) { list-style: disc; } .paper :global(ol) { list-style: decimal; } .paper :global(blockquote) { margin: 0 0 .7em; padding-left: 16px; border-left: 2px solid rgb(228 234 217 / .6); font: italic 400 19px/1.5 var(--serif); }
  .files { display: flex; flex-wrap: wrap; gap: 10px; margin: 14px 0; } .ask { align-self: flex-start; margin: 12px 0 0 -10px; } .qs { display: grid; gap: 14px; margin: 10px 0 6px; } .qs span { display: block; font-size: 17px; color: var(--mint); margin-bottom: 6px; } .qs textarea { min-height: 44px; field-sizing: content; } .tags { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 14px; } .tags input { height: 36px; width: 130px; }
  .nw { white-space: nowrap; }
  @media (max-width: 760px) { :global(.panel.ed) { padding: 12px 18px 16px; min-height: 0; } h2 { font-size: 19px; } .feel { gap: 14px 24px; } .ttl { font-size: 24px; } .paper { min-height: 160px; } }
</style>
