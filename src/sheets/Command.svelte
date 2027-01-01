<script lang="ts">
  import { habitsOf } from "../lib/habits";
  import { clock, date, t } from "../lib/i18n.svelte";
  import { parseTask, understood } from "../lib/parse";
  import { plain } from "../lib/rich";
  import { type Screen, store } from "../lib/store.svelte";
  import { ruleName } from "../lib/words";
  import Icon from "../ui/Icon.svelte";
  import { type Overlay, overlays } from "../ui/overlay.svelte";
  import Sheet from "../ui/Sheet.svelte";
  let { o, close }: { o: { text?: string }; close: () => void } = $props();
  interface Hit { id: string; icon: string; name: string; note?: string; group: string; run: () => void }
  // svelte-ignore state_referenced_locally
  let text = $state(o.text ?? ""), at = $state(0), list: HTMLElement; const q = $derived(text.trim().toLowerCase()), d = $derived(store.data);
  const show = (x: Overlay) => () => overlays.swap(x), go = (s: Screen, id = "") => () => overlays.leave(0, () => store.go(s, id));
  const base = $derived<Hit[]>([
    { id: "a1", icon: "plus", name: t("New task"), group: t("Actions"), run: show({ kind: "task", id: "", draft: { date: store.today } }) }, { id: "a2", icon: "plus", name: t("New habit"), group: t("Actions"), run: show({ kind: "habit", id: "" }) }, { id: "a3", icon: "plus", name: t("New goal"), group: t("Actions"), run: show({ kind: "goal", id: "" }) },
    { id: "a4", icon: "inbox", name: t("Inbox"), group: t("Actions"), run: show({ kind: "inbox" }) }, { id: "a5", icon: "timer", name: t("Focus"), group: t("Actions"), run: show({ kind: "focus", id: "" }) }, { id: "a6", icon: "range", name: t("Plan the week"), group: t("Actions"), run: show({ kind: "plan" }) }, { id: "a7", icon: "play", name: t("Life Wrapped"), group: t("Actions"), run: show({ kind: "wrapped", span: "week" }) }, { id: "a11", icon: "spark", name: t("In your own words"), group: t("Actions"), run: show({ kind: "fill" }) }, { id: "a8", icon: "message", name: t("Assistant"), group: t("Actions"), run: show({ kind: "assistant" }) }, { id: "a9", icon: "gear", name: t("Settings"), group: t("Actions"), run: show({ kind: "settings" }) }, { id: "a10", icon: "undo", name: t("Undo the last change"), group: t("Actions"), run: () => { store.undo(); close(); } },
    ...([["vision", "Vision", "compass"], ["today", "Today", "today"], ["habits", "Habits", "bars"], ["todo", "To-Do", "todo"], ["goals", "Goals", "target"], ["journal", "Journal", "journal"]] as const).map(([id, name, icon]) => ({ id, icon, name: t(name), group: t("Sections"), run: go(id) })),
  ]);
  const hits = $derived.by<Hit[]>(() => {
    if (!q) return base; const has = (...s: string[]) => q.split(/\s+/).every((w) => s.join(" ").toLowerCase().includes(w)), out: Hit[] = base.filter((b) => has(b.name)).slice(0, 5);
    out.push(...d.tasks.filter((x) => !x.trashedAt && has(x.title, x.notes, x.tags.join(" "))).sort((a, b) => +!!a.doneOn - +!!b.doneOn || ((a.date ?? "") < (b.date ?? "") ? 1 : -1)).slice(0, 7).map((x) => ({ id: "t" + x.id, icon: x.doneOn ? "check" : "circle", name: x.title, note: x.date ? date(x.date, store.s) : "", group: t("Tasks"), run: show({ kind: "task", id: x.id }) })));
    out.push(...habitsOf(d).filter((h) => has(h.name)).slice(0, 5).map((h) => ({ id: "h" + h.id, icon: h.icon, name: h.name, group: t("Habits"), run: go("habits", h.id) })), ...d.goals.filter((g) => !g.trashedAt && has(g.title, g.why)).slice(0, 5).map((g) => ({ id: "g" + g.id, icon: "target", name: g.title, group: t("Goals"), run: go("goals", g.id) })), ...d.journal.filter((j) => !j.trashedAt && has(j.title, plain(j.html), j.tags.join(" "))).slice(-5).reverse().map((j) => ({ id: "j" + j.id, icon: "journal", name: j.title || plain(j.html).slice(0, 70), note: date(j.date, store.s), group: t("Journal"), run: go("journal", j.date) })));
    const p = parseTask(text, store.today, store.s.dateFormat === "mdy"), read = understood(p) && p.title; out.push({ id: "add", icon: "plus", name: t("Add the task “{name}”", { name: read ? p.title : text.trim() }), note: read ? [p.date ? date(p.date, store.s) : "", p.time ? clock(p.time, store.s) : "", p.rule ? ruleName(p.rule) : ""].filter(Boolean).join(" · ") : t("Today"), group: t("New"), run: () => { store.quick(read ? p : { ...p, title: text.trim(), date: null, time: null, minutes: null, period: null, deadline: null, rule: null, priority: 0, tags: [] }, { date: store.today }, t("Task added")); close(); } }); return out;
  });
  $effect(() => { void q; at = 0; }); const move = (n: number) => { at = (at + n + hits.length) % hits.length; requestAnimationFrame(() => list.querySelector(".on")?.scrollIntoView({ block: "nearest" })); };
</script>
<Sheet title={t("Search and commands")} center width={600} bare still onclose={close}>
  <div class="find"><Icon name="search" size={20} /><input data-focus role="combobox" aria-expanded="true" aria-controls="hits" aria-activedescendant="hit-{at}" aria-label={t("Search and commands")} placeholder={t("Search, or write a task: call Leo tomorrow at 10")} autocomplete="off" enterkeyhint="go" bind:value={text} onkeydown={(e) => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); move(e.key === "ArrowDown" ? 1 : -1); } if (e.key === "Enter") { e.preventDefault(); hits[at]?.run(); } }} /></div>
  <ul class="scroll" id="hits" role="listbox" bind:this={list}>{#each hits as h, i (h.id)}{#if h.group !== hits[i - 1]?.group}<li class="cap gr" role="presentation">{h.group}</li>{/if}<li role="option" aria-selected={i === at} id="hit-{i}"><button tabindex="-1" class:on={i === at} onpointermove={() => (at = i)} onclick={h.run}><Icon name={h.icon} size={18} /><span class="grow clip">{h.name}</span>{#if h.note}<span class="small dim">{h.note}</span>{/if}</button></li>{/each}</ul>
</Sheet>
<style>.find { display: flex; align-items: center; gap: 14px; padding: 0 24px; height: 66px; border-bottom: 1px solid var(--line-soft); flex: none; } .find input { flex: 1; height: 60px; font-size: 18px; font-weight: 550; text-overflow: ellipsis; } ul { padding: 6px 12px 14px; max-height: 470px; } .gr { font-size: 11px; color: var(--t2); padding: 14px 12px 6px; } button { display: flex; align-items: center; gap: 14px; width: 100%; min-height: 44px; padding: 0 12px; border-radius: 14px; font-weight: 550; } .on { background: var(--fill-2); } @media (max-width: 760px) { ul { max-height: 60dvh; } .find { padding: 8px 20px 0; } }</style>
