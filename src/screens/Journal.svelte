<script lang="ts">
  import { addDays, addMonths, isDay } from "../lib/dates";
  import { count, date, t, weekdayName } from "../lib/i18n.svelte";
  import { plain } from "../lib/rich";
  import { store } from "../lib/store.svelte";
  import type { Day } from "../lib/types";
  import Icon from "../ui/Icon.svelte";
  import Menu from "../ui/Menu.svelte";
  import Month from "../ui/Month.svelte";
  import Mood from "../ui/Mood.svelte";
  import { actions } from "../ui/context.svelte";
  import { entryDeeds } from "../ui/deeds";
  import { overlays } from "../ui/overlay.svelte";
  import { folding } from "../ui/motion";
  import Panel from "../ui/Panel.svelte";
  import { exportJournal } from "../lib/journalfile";
  import Editor from "./Editor.svelte";
  import Unlock from "./Unlock.svelte";
  const day = $derived<Day>(isDay(store.focusId) && store.focusId <= store.today ? store.focusId : store.today); let cursor = $state<Day>(isDay(store.focusId) ? store.focusId : store.today), find = $state(""); const kept = store.view("journal", { tag: "", fav: false, mood: 0 }); let tag = $state(store.data.journal.some((x) => !x.trashedAt && x.tags.includes(kept.tag)) ? kept.tag : ""), fav = $state(kept.fav), mood = $state<number | null>(kept.mood || null), filters = $state(!!(kept.tag || kept.mood)); $effect(() => store.keepView("journal", { tag, fav, mood: mood ?? 0 }));
  const all = $derived(store.data.journal.filter((j) => !j.trashedAt).sort((a, b) => (a.date < b.date ? 1 : -1))), text = $derived(new Map(all.map((j) => [j.id, plain(j.html)]))), has = $derived(new Set(all.map((j) => j.date))), tags = $derived([...new Set(all.flatMap((j) => j.tags))].sort());
  const q = $derived(find.trim().toLowerCase()), list = $derived(all.filter((j) => (!q || `${j.title} ${text.get(j.id)} ${j.tags.join(" ")} ${Object.values(j.answers).join(" ")}`.toLowerCase().includes(q)) && (!tag || j.tags.includes(tag)) && (!fav || j.favorite) && (!mood || store.data.mood[j.date] === mood)));
  /** The same date a month, half a year and years ago. */
  const memories = $derived([[1, t("A month ago")], [6, t("Half a year ago")], [12, t("A year ago")], [24, t("Two years ago")], [36, t("Three years ago")]].map(([n, name]) => ({ name: name as string, j: all.find((j) => j.date === addMonths(day, -(n as number))) })).filter((x) => x.j));
  const open = (d: Day) => { cursor = d; store.go("journal", d); };
</script>

<main class="screen wide journal">
  <header class="head"><h1 class="serif">{t("Journal")}</h1>
    {#if store.lock !== "locked"}<button class="orb go" class:lit={fav} aria-pressed={fav} aria-label={t("Favourites")} title={t("Favourites")} onclick={() => (fav = !fav)}><Icon name="star" size={17} fill={fav ? "currentColor" : "none"} /></button><Menu label={t("Journal actions")} class="orb go" items={[{ name: t("Save as a file to read"), icon: "download", run: () => exportJournal("html") }, { name: t("Save as plain text"), icon: "download", run: () => exportJournal("md") }, null, ...(store.lock ? [{ name: t("Lock now"), icon: "lock", run: () => void store.lockNow() }] : []), { name: store.lock ? t("Passcode") : t("Protect with a passcode"), icon: "lock", run: () => overlays.open({ kind: "settings", tab: "privacy" }) }]}><Icon name="more" size={19} /></Menu>{/if}</header>
  {#if store.lock === "locked"}<Unlock />{:else}
  <div class="body">
    {#key day}<Editor {day} onmove={(n) => { const x = addDays(day, n); if (x <= store.today) open(x); }} ontoday={() => open(store.today)} />{/key}
    <aside>
      <Panel class="jc"><Month bind:cursor limit={store.today}>{#snippet cell(x: Day, inside: boolean)}<button class="cday" class:out={!inside} class:has={has.has(x)} class:now={x === store.today} class:sel={x === day} disabled={x > store.today} aria-label={date(x, store.s)} onclick={() => open(x)}><span class="tn">{+x.slice(8)}</span></button>{/snippet}</Month></Panel>
      {#if memories.length && !q}<div transition:folding><Panel class="jm"><h2 class="cap">{t("On this day")}</h2>{#each memories as m}<button class="en" onclick={() => open(m.j!.date)}><span class="small dim">{m.name}</span><span class="tx">{m.j!.title || text.get(m.j!.id)}</span></button>{/each}</Panel></div>{/if}
      <Panel class="jl"><div class="flex find"><Icon name="search" size={17} /><input type="search" placeholder={t("Search the journal")} aria-label={t("Search the journal")} bind:value={find} /><button class="orb bare" class:lit={filters} aria-expanded={filters} aria-label={t("Filters")} onclick={() => { filters = !filters; if (!filters) { tag = ""; mood = null; } }}><Icon name="sliders" size={17} /></button></div>
        {#if filters}<div class="fl" transition:folding><Mood value={mood} onpick={(v) => (mood = v)} size={34} />{#if tags.length}<div class="flex wrap">{#each tags as x}<button class="tag" class:on={tag === x} onclick={() => (tag = tag === x ? "" : x)}>{x}</button>{/each}</div>{/if}</div>{/if}
        <p class="small dim n">{count(list.length, "entry")}</p>
        <div class="list scroll">{#each list.slice(0, 80) as j (j.id)}<button class="en" class:on={j.date === day} use:actions={() => entryDeeds(j)} onclick={() => open(j.date)}><span class="small dim flex">{weekdayName(j.date)}, {date(j.date, store.s, j.date.slice(0, 4) !== store.today.slice(0, 4))}{#if store.data.mood[j.date]}<Mood value={store.data.mood[j.date]!} size={16} />{/if}{#if j.favorite}<Icon name="star" size={13} fill="currentColor" />{/if}{#if j.files.length}<Icon name="image" size={13} />{/if}</span><span class="tx">{j.title || text.get(j.id) || t("Without words")}</span></button>{/each}
          {#if !list.length}<p class="empty">{all.length ? t("Nothing matches.") : t("Your days will gather here.")}</p>{/if}</div></Panel>
    </aside>
  </div>{/if}
</main>

<style>
  .journal :global(.go) { width: 42px; height: 42px; } .lit { background: rgb(228 234 217 / .3) !important; } .body { display: grid; grid-template-columns: minmax(0, 1fr) 332px; gap: 16px; align-items: start; } aside { display: grid; gap: 14px; }
  .journal :global(.jc) { padding: 16px 16px 12px; } .cday { display: grid; place-items: center; height: 40px; width: 100%; font-weight: 550; font-size: 13.5px; } .cday span { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; } .cday.has span { background: rgb(228 234 217 / .3); } .cday.now span { box-shadow: 0 0 0 1.5px rgb(255 255 255 / .75); } .cday.sel span { background: var(--accent); color: var(--ink); } .cday.out { opacity: .4; } .cday:disabled { opacity: .35; }
  .journal :global(.jm) { padding: 16px 18px 8px; } .journal :global(.jm h2) { font-size: 12px; margin-bottom: 4px; } .journal :global(.jl) { padding: 10px 18px 10px; } .find input { flex: 1; height: 44px; } .find .orb { margin-right: -8px; } .fl { display: grid; gap: 12px; padding: 6px 0 12px; } .n { margin: 2px 0; } .list { max-height: 420px; margin: 0 -10px; padding: 0 10px; }
  .en { display: block; width: calc(100% + 20px); margin: 0 -10px; padding: 9px 10px; border-radius: 13px; } .en.on { background: rgb(255 255 255 / .12); } .en .flex { gap: 7px; } .tx { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; overflow: hidden; font-weight: 550; line-height: 1.35; margin-top: 1px; overflow-wrap: anywhere; } @media (hover: hover) { .en:hover { background: rgb(255 255 255 / .08); } }
  @media (max-width: 1000px) { .body { grid-template-columns: minmax(0, 1fr); } } @media (max-width: 1000px) and (min-width: 761px) { aside { grid-template-columns: 1fr 1fr; align-items: start; } }
</style>
