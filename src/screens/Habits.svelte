<script lang="ts">
  import { addDays, addMonths, monthEnd, monthStart, range, spanOf, weekDays } from "../lib/dates";
  import { active, amountOn, doneOn, habitsOf, met, plannedOn, planOn, rate, streaks, weekTally } from "../lib/habits";
  import { count, date, monthYear, num, t, weekdayName, word } from "../lib/i18n.svelte";
  import { store } from "../lib/store.svelte";
  import type { Day, Habit } from "../lib/types";
  import { planName } from "../lib/words";
  import Create from "../ui/Create.svelte";
  import Heat from "../ui/Heat.svelte";
  import Icon from "../ui/Icon.svelte";
  import { folding, growing, phone, unfold } from "../ui/motion";
  import { actions } from "../ui/context.svelte";
  import { habitDeeds } from "../ui/deeds";
  import { taps } from "../ui/names";
  import Now from "../ui/Now.svelte";
  import Rename from "../ui/Rename.svelte";
  import { overlays } from "../ui/overlay.svelte";
  import Panel from "../ui/Panel.svelte";
  import Seg from "../ui/Seg.svelte";
  import { hint } from "../ui/Tip.svelte";
  import { wide } from "../ui/wide.svelte";
  import HabitDetail from "./HabitDetail.svelte";
  const kept = store.view("habits", { view: "week" as "week" | "month" | "year" }), tap = taps(); let view = $state(kept.view), naming = $state(""), cursor = $state<Day>(store.today), old = $state(false);
  const d = $derived(store.data), list = $derived(old ? habitsOf(d).filter((h) => h.archivedOn || (h.end && h.end < store.today)) : active(d, store.today)), gone = $derived(habitsOf(d).length - active(d, store.today).length);
  const open = $derived(habitsOf(d).find((h) => h.id === store.focusId) ?? (wide() ? list[0] : undefined));
  const groups = $derived(d.categories.slice().sort((a, b) => a.sort - b.sort).map((c) => ({ c, list: list.filter((h) => h.categoryId === c.id) })).filter((g) => g.list.length));
  /* On a phone the rows change their height too; there the whole view changes at once instead of moving up and then down. */ const steady = (n: HTMLElement) => growing(n, () => !phone());
  const week = $derived(weekDays(cursor, store.s.weekStart)), span = $derived(spanOf(view, cursor, store.s.weekStart)), head = $derived(view === "week" ? `${date(week[0]!, store.s)} – ${date(week[6]!, store.s)}` : view === "month" ? monthYear(cursor) : cursor.slice(0, 4));
  $effect(() => store.keepView("habits", { view }));
  const move = (n: number) => { cursor = view === "week" ? addDays(cursor, n * 7) : addMonths(monthStart(cursor), n * (view === "month" ? 1 : 12)); if (cursor > store.today) cursor = store.today; };
  const sum = $derived.by(() => { let a = 0, b = 0; for (const h of active(d, store.today)) { const r = rate(d, h, span[0], span[1], store.today); a += r.done; b += r.asked; } return b ? Math.round((a / b) * 100) : null; });
  const runs = $derived(active(d, store.today).map((h) => ({ h, s: streaks(d, h, store.today, store.s.weekStart) })).filter((x) => x.s.unit === "day").sort((a, b) => b.s.current - a.s.current)), best = $derived(runs.reduce((n, x) => Math.max(n, x.s.best), 0));
  const month = $derived(range(monthStart(cursor), monthEnd(cursor)));
  /** Share of planned daily habits kept on a date; null when none was planned. */
  const share = (x: Day) => { let a = 0, b = 0; for (const h of habitsOf(d)) { const ok = doneOn(d.entries, h, x); if (ok) { a++; b++; } else if (planOn(h, x).every === "day" && plannedOn(h, x, d.offDays)) b++; } return b ? a / b : null; };
  const mark = (h: Habit, x: Day) => { if (x > store.today || x < h.start) return; const p = planOn(h, x); if (h.type === "check" || h.type === "avoid" || h.type === "flex" || p.target === 1) store.toggleHabit(h, x); else { store.go("habits", h.id); } };
</script>

<main class="screen wide habits" class:split={!!open}>
  <header class="head"><h1 class="serif">{t("Habits")}</h1><Seg label={t("Period")} value={view} options={[{ id: "week", name: t("Week") }, { id: "month", name: t("Month") }, { id: "year", name: t("Year") }]} onchange={(v) => { view = v; cursor = store.today; }} /><Create label={t("New habit")} onclick={() => overlays.open({ kind: "habit", id: "" })} /></header>
  <div class="body">
    <Panel class="hl">
      <div class="bar"><div class="flex"><button class="orb bare" aria-label={t("Earlier")} onclick={() => move(-1)}><Icon name="prev" size={18} stroke={2} /></button><button class="cap press" title={span[1] < store.today ? t("Back to today") : undefined} onclick={() => (cursor = store.today)}>{head}{#if span[1] < store.today}<Now />{/if}</button><button class="orb bare" aria-label={t("Later")} disabled={span[1] >= store.today} onclick={() => move(1)}><Icon name="next" size={18} stroke={2} /></button></div>
        <dl><div><dt>{t("Kept")}</dt><dd class="serif">{sum === null ? "–" : sum + "%"}</dd></div>{#if runs[0]?.s.current}<div class="lg"><dt>{t("Longest run now")}</dt><dd class="serif">{count(runs[0].s.current, "day")}</dd></div>{/if}{#if best}<div><dt>{t("Best run")}</dt><dd class="serif">{count(best, "day")}</dd></div>{/if}</dl></div>
      <div class="lay" {@attach steady}>{#if view === "year" && !old}<div class="yr"><Heat year={+cursor.slice(0, 4)} value={share} onpick={(x) => { cursor = x; view = "week"; }} /><p class="small dim">{t("Each square is a day: the lighter it is, the more habits were kept. Empty frames had nothing planned.")}</p></div>{/if}
      {#if view === "week" && list.length}<div class="cols" aria-hidden="true"><span></span>{#each week as x}<span class:now={x === store.today}><b>{weekdayName(x)}</b><i class="tn">{+x.slice(8)}</i></span>{/each}<span></span></div>{/if}</div>
      {#each groups as g (g.c.id)}
        <h2 class="serif">{t(g.c.name)}</h2>
        <ul>{#each g.list as h (h.id)}{@const w = weekTally(d.entries, h, week[0]!, d.offDays)}{@const s = streaks(d, h, store.today, store.s.weekStart)}{@const r = rate(d, h, span[0], span[1], store.today)}
          <li class={view} class:on={open?.id === h.id} in:folding out:folding use:actions={() => habitDeeds(h, { rename: () => (naming = h.id) })}>
            {#if naming === h.id}<div class="who"><span class="tile"><Icon name={h.icon} size={19} stroke={1.8} /></span><span class="grow"><b><Rename value={h.name} onsave={(name) => store.editHabit(h.id, { name })} onclose={() => (naming = "")} /></b><span class="small dim clip">{planName(planOn(h, store.today))}</span></span></div>
            {:else}<button class="who" onclick={(e) => tap.click(e, () => store.go("habits", h.id))} ondblclick={(e) => tap.double(e, () => (naming = h.id))}><span class="tile"><Icon name={h.icon} size={19} stroke={1.8} /></span><span class="grow"><b class="clip" data-name>{h.name}</b><span class="small dim fit"><span class="clip">{planName(planOn(h, store.today))}</span>{#if s.current > 1}<span class="tn">&nbsp;·&nbsp;{s.current} {word(s.current, s.unit)} {t("in a row")}</span>{/if}</span></span></button>{/if}
            {#if view === "week"}{#each week as x (x)}{@const ok = doneOn(d.entries, h, x)}{@const plan = plannedOn(h, x, d.offDays)}{@const part = !ok && amountOn(d.entries, h, x) > 0}<span class="c"><button class="dot press" class:ok class:part class:idle={!plan && !ok} class:fut={x > store.today} disabled={x > store.today || x < h.start} aria-pressed={ok} aria-label="{h.name}, {weekdayName(x, 'long')}" use:hint={part ? `${num(amountOn(d.entries, h, x))} / ${num(planOn(h, x).target)}` : ""} onclick={() => mark(h, x)}>{#if ok}<Icon name="check" size={15} stroke={2.8} />{/if}</button></span>{/each}<span class="n tn" class:full={met(w)}>{w.done}/{w.goal}</span>
            {:else if view === "month"}<div class="strip">{#each month as x (x)}{@const ok = doneOn(d.entries, h, x)}<button class:ok class:idle={!ok && !plannedOn(h, x, d.offDays)} class:fut={x > store.today} disabled={x > store.today || x < h.start} tabindex="-1" aria-label="{h.name}, {date(x, store.s)}" use:hint={date(x, store.s)} onclick={() => mark(h, x)}></button>{/each}</div><span class="n tn">{r.percent === null ? "–" : r.percent + "%"}</span>
            {:else}<span class="meter grow"><i style:width="{r.percent ?? 0}%"></i></span><span class="n tn wide">{num(r.count)} {word(r.count, "day")}</span><span class="n tn">{r.percent === null ? "–" : r.percent + "%"}</span>{/if}
          </li>{/each}</ul>
      {/each}
      {#if !list.length}<p class="empty">{old ? t("Nothing in the archive.") : t("A habit can be a tick, a number of glasses, minutes, money or something you stay away from. Start with one.")}</p>{#if !old && !habitsOf(store.data).length}<button class="btn sm" onclick={() => overlays.open({ kind: "fill", hint: "habit" })}>{t("Say it in your own words")}</button>{/if}{/if}
      <footer>{#if gone || old}<button class="btn quiet sm" onclick={() => (old = !old)}><Icon name="archive" size={16} />{old ? t("Back to habits") : t("Archive · {n}", { n: gone })}</button>{/if}<button class="btn quiet sm" onclick={() => overlays.open({ kind: "offday", day: store.today })}><Icon name="moon" size={16} />{t("Day off")}</button></footer>
    </Panel>
    {#if open}{#key open.id}<div class="detail" in:unfold><HabitDetail habit={open} /></div>{/key}{/if}
  </div>
</main>

<style>
  .lay { display: flow-root; }
  .body { display: grid; gap: 16px; align-items: start; grid-template-columns: minmax(0, 1fr); } .split .body { grid-template-columns: minmax(0, 1.25fr) minmax(320px, 1fr); }
  .habits :global(.hl) { padding: 16px 24px 12px; } .bar { display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 52px; } .bar .flex { gap: 2px; margin-left: -10px; } .bar .cap { min-height: 36px; padding: 0 4px; white-space: nowrap; } dl { display: flex; gap: 26px; } dt { font-size: 12px; font-weight: 550; color: var(--t2); } dd { margin: 0; font-size: 20px; white-space: nowrap; } .split .lg { display: none; }
  .cols, li.week { display: grid; grid-template-columns: minmax(150px, 1fr) repeat(7, minmax(32px, var(--day, 45px))) 46px; align-items: center; } .cols { margin-top: 12px; font-size: 12px; text-align: center; color: var(--t2); } .cols b { display: block; font-weight: 550; } .cols i { font-style: normal; font-weight: 550; } .cols .now { color: #fff; }
  h2 { font-size: 20px; margin: 14px 0 2px; } li { min-height: 58px; } li + li { border-top: 1px solid var(--line-soft); } li.month, li.year { display: flex; align-items: center; gap: 14px; } .who { display: flex; align-items: center; gap: 13px; min-width: 0; min-height: 52px; border-radius: 12px; padding-right: 8px; } li.month .who { width: 190px; flex: none; } li.year .who { width: 250px; flex: none; } .who b, .who .small { display: block; font-weight: 500; } .who .small { font-weight: 500; } .who .fit { display: flex; flex-wrap: wrap; height: 1.35em; overflow: hidden; } .fit .clip { max-width: 100%; } .fit .tn { white-space: nowrap; } .tile { flex: none; display: grid; place-items: center; width: 38px; height: 38px; border-radius: 12px; background: rgb(255 255 255 / .16); transition: background-color .2s, color .2s; } li.on .tile { background: #dfe9da; color: var(--ink); }
  .c { display: grid; place-items: center; } .dot { position: relative; width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center; box-shadow: inset 0 0 0 1.3px rgb(247 243 236 / .5); color: var(--ink); } .dot::after { content: ""; position: absolute; inset: -8px -4px; } .dot.ok { background: var(--accent); box-shadow: none; } .dot.idle { box-shadow: inset 0 0 0 1px rgb(255 255 255 / .16); } .dot.part { background: linear-gradient(0deg, rgb(228 234 217 / .6) 50%, transparent 50%); } .dot.fut { opacity: .4; }
  .n { text-align: right; font-weight: 550; min-width: 42px; } .n.full { font-weight: 650; } .n.wide { min-width: 72px; font-weight: 500; color: var(--t2); }
  .strip { flex: 1; display: grid; grid-template-columns: repeat(31, minmax(0, 1fr)); gap: 3px; min-width: 0; } .strip button { aspect-ratio: 1; max-height: 24px; border-radius: 28%; box-shadow: inset 0 0 0 1px rgb(255 255 255 / .28); min-width: 0; } .strip .ok { background: var(--accent); box-shadow: none; } .strip .idle { box-shadow: inset 0 0 0 1px rgb(255 255 255 / .11); } .strip .fut { opacity: .4; }
  .yr { margin: 14px 0 8px; } footer { display: flex; justify-content: flex-end; margin: 10px -10px 0; } @media (hover: hover) { .dot:hover:not(.ok):not(:disabled) { background: rgb(255 255 255 / .2); } }
  /* The run is left out, not cut off, where the days need the room. */ @media (max-width: 1400px) { .habits { --day: 40px; } }
  @media (max-width: 1240px) { .split .body { grid-template-columns: minmax(0, 1fr); } .split .body > :global(.hl) { display: none; } }
  @media (max-width: 760px) {
    .habits :global(.hl) { padding: 10px 14px 8px; } .bar { flex-direction: column; align-items: flex-start; gap: 6px; } dl { gap: 22px; padding-bottom: 6px; } .cols { grid-template-columns: repeat(7, 1fr); margin: 8px 0 0; } .cols span:first-child, .cols span:last-child { display: none; }
    li.week { grid-template-columns: repeat(7, 1fr); padding: 8px 0 12px; position: relative; } li.week .who { grid-column: 1 / -1; padding-right: 48px; } li.week .n { position: absolute; top: 22px; right: 0; } .dot { width: 34px; height: 34px; } li.month { flex-wrap: wrap; padding: 6px 0 12px; gap: 4px 10px; } li.month .who { width: calc(100% - 64px); } li.month .strip { order: 3; flex-basis: 100%; grid-template-columns: repeat(16, 1fr); gap: 4px; } li.year { flex-wrap: wrap; padding: 6px 0 14px; gap: 2px 12px; } li.year .who { width: 100%; }
  }
</style>
