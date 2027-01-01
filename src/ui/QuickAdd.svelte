<script lang="ts">
  import { clock, date, duration, t, weekdayName } from "../lib/i18n.svelte";
  import { ruleName } from "../lib/words";
  import { type Parsed, parseTask, understood } from "../lib/parse";
  import { store } from "../lib/store.svelte";
  import type { Task } from "../lib/types";
  import Icon from "./Icon.svelte";
  import { folding } from "./motion";
  /** One line that becomes a task. What was read out of the words is shown before Enter saves it. */
  let { place = {}, label = t("Add a task"), focused = $bindable(false), onadd }: { place?: Partial<Task>; label?: string; focused?: boolean; onadd?: (id: string) => void } = $props();
  let text = $state(""), plain = $state(false), input: HTMLInputElement;
  const read = $derived(parseTask(text, store.today, store.s.dateFormat === "mdy")), found = $derived(!plain && !!read.title && understood(read));
  const bits = $derived.by(() => { const p = read, l: { icon: string; name: string }[] = []; if (p.date) l.push({ icon: "calendar", name: p.date === store.today ? t("Today") : `${weekdayName(p.date)}, ${date(p.date, store.s)}` }); if (p.time) l.push({ icon: "clock", name: clock(p.time, store.s) }); if (p.period) l.push({ icon: "sun", name: t({ morning: "Morning", afternoon: "Afternoon", evening: "Evening" }[p.period]) }); if (p.minutes) l.push({ icon: "timer", name: duration(p.minutes) }); if (p.rule) l.push({ icon: "repeat", name: ruleName(p.rule) }); if (p.deadline) l.push({ icon: "target", name: t("due {day}", { day: date(p.deadline, store.s) }) }); if (p.priority) l.push({ icon: "flag", name: t(["", "Low", "Medium", "High"][p.priority]!) }); for (const x of p.tags) l.push({ icon: "tag", name: x }); return l; });
  function save(e: Event) { e.preventDefault(); const title = text.trim(); if (!title) return; const p: Parsed = found ? read : { title, date: null, time: null, minutes: null, period: null, deadline: null, rule: null, priority: 0, tags: [] }, away = p.date && p.date !== (place.date ?? null) ? t("Added to {day}", { day: date(p.date, store.s) }) : ""; const id = store.quick(p, place, away); text = ""; plain = false; onadd?.(id); }
  export const focus = () => input.focus();
</script>

<form class="qa" onsubmit={save}>
  <span class="plus" aria-hidden="true"><Icon name="plus" size={18} stroke={2} /></span>
  <input bind:this={input} bind:value={text} aria-label={label} placeholder={label} maxlength="300" enterkeyhint="done" autocomplete="off" onfocus={() => (focused = true)} onblur={() => (focused = false)} onkeydown={(e) => { if (e.key === "Escape") { e.stopPropagation(); text = ""; input.blur(); } }} />
  {#if text.trim()}<button class="go press" aria-label={t("Add")}><Icon name="up" size={17} stroke={2.2} /></button>{/if}
</form>
{#if found}<div class="bits" transition:folding aria-live="polite">{#each bits as b}<span class="bit"><Icon name={b.icon} size={14} />{b.name}</span>{/each}<button class="small dim" type="button" onclick={() => { plain = true; input.focus(); }}>{t("Keep as text")}</button></div>{/if}

<style>
  .qa { display: flex; align-items: center; gap: 13px; min-height: 52px; } .plus { width: 22px; display: grid; place-items: center; color: var(--t2); } input { flex: 1; font-size: 16px; font-weight: 550; height: 46px; } input::placeholder { color: var(--t2); } .go { width: 32px; height: 32px; display: grid; place-items: center; border-radius: 50%; background: var(--accent); color: var(--ink); position: relative; } .go::after { content: ""; position: absolute; inset: -6px; }
  .bits { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding: 0 0 10px 35px; } .bit { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 12px; background: rgb(228 234 217 / .22); font-size: 13px; font-weight: 550; } .bits button { padding: 6px 8px; } @media (hover: hover) { .bits button:hover { color: #fff; } }
</style>
