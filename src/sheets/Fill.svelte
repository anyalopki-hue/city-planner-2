<script lang="ts">
  import { date, clock, duration, money, num, t } from "../lib/i18n.svelte";
  import { goalAlive, goalTotal } from "../lib/goals";
  import { habitsOf } from "../lib/habits";
  import { type Found, type Kind, sketch } from "../lib/sketch";
  import { store } from "../lib/store.svelte";
  import { yearOf } from "../lib/dates";
  import { goalValue, PERIOD_NAME, planName, ruleName, unitWord } from "../lib/words";
  import Check from "../ui/Check.svelte";
  import { guard } from "../ui/guard";
  import Icon from "../ui/Icon.svelte";
  import Menu from "../ui/Menu.svelte";
  import { folding } from "../ui/motion";
  import Sheet from "../ui/Sheet.svelte";
  /** A few sentences in, habits, goals and tasks out. The list is only a proposal until the button. */
  let { o, close }: { o: { text?: string; hint?: Kind }; close: () => void } = $props();
  // svelte-ignore state_referenced_locally
  let text = $state(o.text ?? ""), turned = $state<Record<string, boolean>>({}), kinds = $state<Record<string, Kind>>({}), done = false;
  const NAMES: Record<Kind, [string, string]> = { habit: ["Habit", "bars"], goal: ["Goal", "target"], task: ["Task", "todo"] }, IDEAS = ["Drink water", "Exercise every morning", "Read 10 pages", "Walk 30 minutes", "Sleep 8 hours", "Vitamins", "English 3 times a week", "Save money once a week", "No sugar"];
  const list = $derived(sketch(text, { today: store.today, mdy: store.s.dateFormat === "mdy", weekStart: store.s.weekStart, currency: store.s.currency, categories: store.data.categories, hint: o.hint }).map((f) => ({ ...f, kind: kinds[f.key] ?? f.kind })));
  const low = (s: string) => s.trim().toLowerCase(), name = (f: Found) => (f.kind === "habit" ? f.habit.name : f.kind === "goal" ? f.goal.title : f.task.title);
  const there = $derived({ habit: new Set(habitsOf(store.data).filter((h) => !h.archivedOn).map((h) => low(h.name))), goal: new Set(store.data.goals.filter((g) => goalAlive(g)).map((g) => low(g.title))), task: new Set(store.data.tasks.filter((x) => !x.trashedAt && !x.doneOn).map((x) => low(x.title))) }), have = (f: Found) => there[f.kind].has(low(name(f)));
  const on = (f: Found) => turned[f.key] ?? (f.sure && !have(f)), chosen = $derived(list.filter(on));
  /* With a list in it the sheet keeps one height on a phone, so the field being typed in stays where it is. */ let filled = false; const tall = $derived((filled ||= list.length > 0));
  function about(f: Found): string {
    const when = (d: string) => (d === store.today ? t("Today") : date(d, store.s, yearOf(d) !== yearOf(store.today)));
    if (f.kind === "habit") { const h = f.habit, p = h.plans[0]!; return [t("Habit"), planName(p), h.type === "duration" ? duration(p.target) : h.type === "avoid" || h.type === "check" ? "" : h.type === "money" ? money(p.target, store.s.currency) : `${num(p.target)} ${h.unit ? unitWord(p.target, h.unit) : "×"}`, h.time ? clock(h.time, store.s) : ""].filter(Boolean).join(" · "); }
    if (f.kind === "goal") { const g = f.goal; return [t("Goal"), g.type === "manual" ? "" : goalValue(g, 0, goalTotal(store.data, g)), g.due ? t("by {date}", { date: when(g.due) }) : ""].filter(Boolean).join(" · "); }
    const k = f.task; return [t("Task"), k.rule ? ruleName(k.rule) : "", k.date ? when(k.date) : k.deadline ? t("by {date}", { date: when(k.deadline) }) : t("Inbox"), k.time ? clock(k.time, store.s) : k.period ? t(PERIOD_NAME[k.period]) : ""].filter(Boolean).join(" · ");
  }
  const has = (x: string) => low(text).includes(low(x)); function idea(x: string) { const s = text.trimEnd(); text = has(x) ? s.split("\n").filter((l) => low(l) !== low(x)).join("\n") : s ? `${s}\n${x}` : x; }
  function add(e?: Event) { e?.preventDefault(); if (!chosen.length || done) return; done = true; store.fill($state.snapshot(chosen) as Found[]); close(); }
  guard(() => [text], () => chosen.length > 0, () => add());
</script>
<Sheet title={t("In your own words")} {tall} onclose={close}>
  <form id="fill-form" onsubmit={add}>
    <textarea class="inp" rows="5" data-focus="new" maxlength="6000" aria-label={t("Your habits, goals and tasks")} placeholder={t("Every day I read 20 minutes and drink water. Gym three times a week. Save 5,000 by the end of the year. Call the bank tomorrow.")} bind:value={text}></textarea>
    <p class="small dim note">{t("Write it as it comes, or dictate it with the microphone on your keyboard. The text is read here in the browser and is not sent or kept.")}</p>
    <div class="ideas">{#each IDEAS as x}<button type="button" class="tag" class:on={has(t(x))} aria-pressed={has(t(x))} onclick={() => idea(t(x))}>{t(x)}</button>{/each}</div>
    {#if list.length}<h3 class="cap">{t("This is how I understood it")}</h3>
      <ul>{#each list as f, i (i)}<li class:no={!on(f)} in:folding out:folding><Check on={on(f)} round={f.kind === "habit"} size={20} label={name(f)} onclick={(e) => { e.preventDefault(); turned = { ...turned, [f.key]: !on(f) }; }} /><Icon name={f.kind === "habit" ? f.habit.icon : NAMES[f.kind][1]} size={19} /><span class="grow"><b>{name(f)}</b><span class="small dim">{have(f) ? t("Already in your planner") : about(f)}</span></span><Menu label={t("Change what it is")} class="orb bare" items={(["habit", "goal", "task"] as const).map((k) => ({ name: t(NAMES[k][0]), icon: NAMES[k][1], on: f.kind === k, run: () => { kinds = { ...kinds, [f.key]: k }; } }))}><Icon name="more" size={18} /></Menu></li>{/each}</ul>
    {:else if text.trim().length > 3}<p class="empty">{t("Nothing clear yet. Name what you do and how often, for example: run twice a week.")}</p>{/if}
  </form>
  {#snippet foot()}<span class="grow"></span><button type="button" class="btn quiet" onclick={close}>{t("Cancel")}</button><button class="btn main" form="fill-form" disabled={!chosen.length}>{chosen.length ? t("Add {n}", { n: chosen.length }) : t("Add")}</button>{/snippet}
</Sheet>
<style>textarea { min-height: 132px; field-sizing: content; max-height: 40vh; line-height: 1.5; } .note { margin: 10px 2px 16px; line-height: 1.45; } .ideas { display: flex; flex-wrap: wrap; gap: 8px; } h3 { margin: 26px 0 6px; font-size: 12.5px; } li { display: flex; align-items: center; gap: 13px; min-height: 58px; padding: 7px 0; } li + li { border-top: 1px solid var(--line-soft); } li :global(svg) { flex: none; } b { display: block; font-weight: 550; overflow-wrap: anywhere; } .no .grow { opacity: .5; }
  @media (max-width: 760px) { .ideas { flex-wrap: nowrap; overflow-x: auto; margin: 0 -20px; padding: 2px 20px; scrollbar-width: none; } .ideas .tag { flex: none; } h3 { margin-top: 20px; } }</style>
