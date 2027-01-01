<script lang="ts">
  import type { Snippet } from "svelte";
  import { addDays, addMonths, monthStart, sinceStart } from "../lib/dates";
  import { monthYear, t, weekdayName } from "../lib/i18n.svelte";
  import { store } from "../lib/store.svelte";
  import type { Day } from "../lib/types";
  import Icon from "./Icon.svelte";
  import Now from "./Now.svelte";
  import { step } from "./motion";
  import { size } from "./size";
  /** One month with room for something in every day. */
  let { cursor = $bindable(), cell, extra, limit = "", title = true }: { cursor: Day; cell: Snippet<[Day, boolean]>; extra?: Snippet; limit?: Day; title?: boolean } = $props();
  const away = $derived(cursor.slice(0, 7) !== store.today.slice(0, 7));
  const days = $derived.by(() => { const a = monthStart(cursor), s = addDays(a, -sinceStart(a, store.s.weekStart)), l: Day[] = []; for (let i = 0; i < 42; i++) { const d = addDays(s, i); if (i % 7 === 0 && i > 27 && d.slice(0, 7) !== cursor.slice(0, 7)) break; l.push(d); } return l; });
  /** The new month comes from its side of time, and the sheet grows for a sixth week. */
  // svelte-ignore state_referenced_locally
  let high = $state(0), by = $state(1), was = cursor; $effect.pre(() => { const c = cursor; if (c.slice(0, 7) !== was.slice(0, 7)) by = c < was ? -1 : 1; was = c; });
</script>
<div class="month">
  {#if title}<div class="nav"><button class="orb bare" aria-label={t("Previous month")} onclick={() => (cursor = addMonths(monthStart(cursor), -1))}><Icon name="prev" size={18} stroke={2} /></button><button class="serif ttl press" title={away ? t("Back to today") : undefined} onclick={() => (cursor = store.today)}>{monthYear(cursor)}{#if away}<Now />{/if}</button><button class="orb bare" aria-label={t("Next month")} disabled={!!limit && addMonths(monthStart(cursor), 1) > limit} onclick={() => (cursor = addMonths(monthStart(cursor), 1))}><Icon name="next" size={18} stroke={2} /></button>{@render extra?.()}</div>{/if}
  <div class="grid heads">{#each days.slice(0, 7) as d}<span>{weekdayName(d)}</span>{/each}</div>
  <div class="fit" style:height={high ? `${high}px` : ""}><div {@attach size((_, h) => (high = h))}>{#key cursor.slice(0, 7)}<div class="grid days" in:step={{ by }}>{#each days as d (d)}{@render cell(d, d.slice(0, 7) === cursor.slice(0, 7))}{/each}</div>{/key}</div></div>
</div>
<style>.fit { transition: height .28s var(--ease); } .nav { display: flex; align-items: center; justify-content: space-between; margin: -4px -6px 8px; } .ttl { font-size: 19px; min-height: 36px; padding: 0 10px; } .grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); } .heads { font-size: 11.5px; font-weight: 550; color: var(--t2); text-align: center; margin-bottom: 6px; }</style>
