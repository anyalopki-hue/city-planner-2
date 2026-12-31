<script lang="ts">
  import { addMonths } from "../lib/dates";
  import { clock, count, fmt, monthYear, t, weekdayName } from "../lib/i18n.svelte";
  import { store } from "../lib/store.svelte";
  import { alive, overdue } from "../lib/tasks";
  import Icon from "../ui/Icon.svelte";
  import { overlays } from "../ui/overlay.svelte";
  import Num from "../ui/Num.svelte";
  import Panel from "../ui/Panel.svelte";
  import Words from "../ui/Words.svelte";
  import EnergySlider from "./EnergySlider.svelte";
  import HabitsToday from "./HabitsToday.svelte";
  import TaskList from "./TaskList.svelte";
  const phrase = $derived(store.s.phrases.find((p) => p.id === store.s.phraseId) ?? store.s.phrases[0]), late = $derived(overdue(store.data, store.today).length), done = $derived(store.data.tasks.filter((x) => alive(x) && x.doneOn === store.today).length), last = $derived(addMonths(store.today, -1)), time = $derived(clock(store.clock, store.s).split(" "));
</script>

<main class="screen today">
  <header>
    <div><h1 class="brand">Project You</h1><p class="serif line"><i>{t("You are your greatest project")}</i></p></div>
    <p class="serif time">{time[0]}{#if time[1]}<sup>{time[1]}</sup>{/if}</p>
    <p class="cap date"><span>{fmt(store.today, { day: "numeric", month: "long" }).replace(/^(\p{L}+) (\d+)$/u, store.s.dateFormat === "mdy" ? "$1 $2" : "$2 $1")}</span> <b>{weekdayName(store.today, "long")}</b></p>
  </header>
  <div class="cols">
    <div class="side">
      <Panel class="ph"><button class="serif press" onclick={() => overlays.open({ kind: "phrases" })} title={t("Edit the phrase")}>{#if phrase}<Words text={phrase.text} />{:else}<span class="dim">{t("Write a phrase of your own")}</span>{/if}</button></Panel>
      <div class="pills">
        <button class="pill first" onclick={() => overlays.open({ kind: "wrapped", span: "month", day: last })}><i class="dot"></i><span class="clip">Life Wrapped · {monthYear(last)}</span><Icon name="right" size={17} stroke={2.1} /></button>
        <button class="pill up" onclick={() => overlays.open({ kind: "unfinished" })}><i class="dot" class:late={late > 0}></i><span class="clip">{#if late}{count(late, "unfinished task")}{:else}{t("No unfinished tasks")} · <Icon name="check" size={14} stroke={2.6} />{/if}</span><Icon name="right" size={17} stroke={2.1} /></button>
        <button class="pill up" onclick={() => overlays.open({ kind: "done" })}><i class="dot"></i><span class="clip">{t("Done today")} · <Num value={done} /></span><Icon name="right" size={17} stroke={2.1} /></button>
      </div>
      <EnergySlider />
    </div>
    <TaskList />
    <HabitsToday />
  </div>
</main>

<style>
  .today { padding: 36px 42px 40px calc(var(--edge) + var(--rail) + 20px); } header { display: grid; grid-template-columns: 1fr auto; align-items: start; padding: 0 2px; } h1 { font-size: 17px; letter-spacing: .23em; } .line { font-size: 17px; color: var(--mint); margin-top: 3px; } .time { font-size: 28px; line-height: 1; } sup { font: 650 13px var(--sans); vertical-align: 9px; margin-left: 3px; letter-spacing: .01em; } .date { grid-column: 1 / -1; margin: 54px 0 20px; font-size: 14px; color: var(--mint); } .date b { font-weight: 600; margin-left: .5em; color: var(--t1); }
  .cols { display: grid; grid-template-columns: 1fr 1.2fr 1fr; gap: 20px; align-items: start; } .side { display: grid; gap: 0; }
  :global(.panel.ph) { padding: 21px 24px; } :global(.ph) button { font-size: 24px; line-height: 1.24; display: block; width: 100%; padding-right: 36px; } .pills { display: grid; gap: 12px; margin: 16px 0 30px; }
  .pill { position: relative; display: flex; align-items: center; gap: 11px; width: 100%; height: 46px; padding: 0 17px; border-radius: 23px; font-weight: 550; font-size: 14.5px; background: linear-gradient(90deg, rgb(146 153 173 / .26), rgb(104 113 130 / .26)); box-shadow: inset 0 0 0 1px rgb(255 255 255 / .1), inset 0 1px 0 rgb(255 255 255 / .08); transition: background-color .2s, transform .18s var(--ease); } .pill:active { transform: scale(.99); } .pill span { flex: 1; } .pill :global(svg) { flex: none; } .pill span :global(svg) { display: inline-block; vertical-align: -2px; } .first { box-shadow: inset 0 0 0 1px rgb(255 255 255 / .34); } .up { font-size: 12.8px; letter-spacing: .07em; text-transform: uppercase; } :global(:lang(ru)) .up { letter-spacing: .035em; }
  .dot { width: 7px; height: 7px; border-radius: 50%; background: #dfe8d9; flex: none; } .late { background: #eab99f; } @media (hover: hover) { .pill:hover { background-color: rgb(255 255 255 / .1); } }
  @media (max-height: 850px) { .today { padding-top: 28px; } .date { margin: 24px 0 15px; } } @media (max-width: 1240px) and (min-width: 1025px) { .cols { gap: 14px; } .today { padding-right: 22px; } :global(.ph) button { font-size: 21px; } }
  @media (max-width: 1024px) and (min-width: 761px) { .today { padding-right: 20px; } .cols { grid-template-columns: 1fr 1fr; gap: 16px; } .side { grid-column: 1 / -1; grid-template-columns: 1fr 1fr; gap: 14px 16px; } .side :global(.energy) { grid-row: 1 / span 2; grid-column: 2; } .pills { margin: 0; } .date { margin: 34px 0 18px; } }
  @media (max-width: 760px) { .today { padding: calc(18px + env(safe-area-inset-top)) 14px calc(var(--bar) + 20px); } h1 { font-size: 14px; letter-spacing: .2em; } .line { font-size: 15px; } .time { font-size: 24px; } .date { margin: 22px 0 14px; font-size: 13px; } .cols { grid-template-columns: minmax(0, 1fr); gap: 14px; } .cols > :global(.tl) { order: 2; } .cols > :global(.ht) { order: 3; } .side { order: 1; } :global(.panel.ph) { padding: 17px 18px; } :global(.ph) button { font-size: 22px; } .pills { margin: 14px 0; gap: 9px; grid-template-columns: minmax(0, 1.42fr) minmax(0, 1fr); } .up { font-size: 11px; letter-spacing: .015em; } :global(:lang(ru)) .up { letter-spacing: 0; } .pills:lang(ru) { grid-template-columns: minmax(0, 1fr) minmax(0, 1.32fr); } .first { grid-column: 1 / -1; } .pill { height: 48px; border-radius: 24px; padding: 0 14px; gap: 9px; } .pill.up { padding: 0 12px; gap: 8px; } .up > :global(svg:last-child) { display: none; } }
  @media (max-width: 389px) { .pills { gap: 8px; } .pill.up { font-size: 10.5px; letter-spacing: 0; padding: 0 10px; gap: 7px; } .pills:not(:lang(ru)) { grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); } }
</style>
