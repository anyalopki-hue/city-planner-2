<script lang="ts">
  import { yearOf } from "../lib/dates";
  import { goalAlive, goalTotal, progressAt, spheres, stagesOf, valueAt, yearGoals } from "../lib/goals";
  import { count, date, t } from "../lib/i18n.svelte";
  import { store } from "../lib/store.svelte";
  import type { Goal, Horizon } from "../lib/types";
  import { goalValue } from "../lib/words";
  import Create from "../ui/Create.svelte";
  import Icon from "../ui/Icon.svelte";
  import { folding, glide, unfold } from "../ui/motion";
  import Num from "../ui/Num.svelte";
  import { actions } from "../ui/context.svelte";
  import { goalDeeds } from "../ui/deeds";
  import { taps } from "../ui/names";
  import Rename from "../ui/Rename.svelte";
  import { overlays } from "../ui/overlay.svelte";
  import Panel from "../ui/Panel.svelte";
  import Seg from "../ui/Seg.svelte";
  import { wide } from "../ui/wide.svelte";
  import Wheel from "../vision/Wheel.svelte";
  import GoalDetail from "./GoalDetail.svelte";
  const kept = store.view("goals", { level: "year" as Horizon | "all" | "done", only: "" }), tap = taps(); let level = $state(kept.level), only = $state(store.data.categories.some((c) => c.id === kept.only && !c.archived) ? kept.only : ""), naming = $state(""); $effect(() => store.keepView("goals", { level, only }));
  const d = $derived(store.data), open = $derived(d.goals.find((g) => g.id === store.focusId && !g.trashedAt)), cats = $derived(d.categories.filter((c) => !c.archived && (c.sphere || d.goals.some((g) => goalAlive(g) && g.categoryId === c.id))).sort((a, b) => a.sort - b.sort));
  const fits = (g: Goal) => (level === "done" ? !g.trashedAt && (!!g.doneOn || !!g.archivedOn) : goalAlive(g) && (level === "all" ? !g.parentId : level === "year" ? yearGoals(d, yearOf(store.today)).includes(g) : g.horizon === level));
  const groups = $derived(cats.filter((c) => !only || c.id === only).map((c) => ({ c, list: d.goals.filter((g) => g.categoryId === c.id && fits(g)).sort((a, b) => +!!a.doneOn - +!!b.doneOn || a.sort - b.sort) })).filter((g) => g.list.length || (level === "year" && g.c.sphere)));
  const share = (l: Goal[]) => (l.length ? Math.round((l.reduce((n, g) => n + progressAt(d, g, store.today), 0) / l.length) * 100) : 0);
  const pick = (id: string) => (only = only === id ? "" : id);
</script>

<main class="screen wide goals" class:split={!!open}>
  <header class="head"><h1 class="serif">{t("Goals")}</h1><div class="hz"><Seg label={t("Horizon")} value={level} options={[{ id: "year", name: t("Year") }, { id: "quarter", name: t("Quarter") }, { id: "month", name: t("Month") }, { id: "week", name: t("Week") }, { id: "day", name: t("Day") }, { id: "all", name: t("All") }, { id: "done", name: t("Done") }]} onchange={(v) => (level = v)} /></div><Create label={t("New goal")} onclick={() => overlays.open({ kind: "goal", id: "", draft: { categoryId: only || cats[0]?.id || "life", horizon: level === "all" || level === "done" ? "year" : level } })} /></header>
  <div class="body">
    <div class="main">
      {#if !open || !wide()}<div class="tags" transition:folding><button class="tag" class:on={!only} onclick={() => (only = "")}>{t("All spheres")}</button>{#each cats as c (c.id)}<button class="tag" class:on={only === c.id} onclick={() => pick(c.id)}><i style:background={c.color}></i>{t(c.name)}</button>{/each}</div>{/if}
      <Panel class="gl">
        {#each groups as g (g.c.id)}<section>
          <header><i class="sw" style:background={g.c.color}></i><h2 class="serif">{t(g.c.name)}</h2><span class="tn"><Num id="sphere/{g.c.id}/{level}" value={share(g.list)} />%</span><button class="orb bare" aria-label={t("Add a goal in {name}", { name: t(g.c.name) })} onclick={() => overlays.open({ kind: "goal", id: "", draft: { categoryId: g.c.id, horizon: level === "all" || level === "done" ? "year" : level } })}><Icon name="plus" size={17} stroke={2} /></button></header>
          <ul>{#each g.list as x (x.id)}{@const p = progressAt(d, x, store.today)}{@const parts = stagesOf(d, x.id).length}
            <li class:on={open?.id === x.id} animate:glide in:folding out:folding use:actions={() => goalDeeds(x, { rename: () => (naming = x.id) })}>{#snippet rest()}<span class="meter"><i style:width="{p * 100}%"></i></span><span class="small dim"><span class="tn">{goalValue(x, valueAt(d, x, store.today), goalTotal(d, x))}</span>{#if x.doneOn}<span>{t("reached {day}", { day: date(x.doneOn, store.s) })}</span>{:else if x.due}<span class:late={x.due < store.today}>{t("by {day}", { day: date(x.due, store.s, yearOf(x.due) !== yearOf(store.today)) })}</span>{/if}{#if parts}<span>{count(parts, "stage")}</span>{/if}{#if x.archivedOn}<span>{t("archived")}</span>{/if}</span>{/snippet}{#snippet part()}<span class="tn">{Math.round(p * 100)}%</span>{/snippet}
              {#if naming === x.id}<div class="gb"><span class="line"><b class="grow"><Rename value={x.title} onsave={(title) => store.editGoal(x.id, { title })} onclose={() => (naming = "")} /></b>{@render part()}</span>{@render rest()}</div>
              {:else}<button class="gb" onclick={(e) => tap.click(e, () => store.go("goals", open?.id === x.id ? "" : x.id))} ondblclick={(e) => tap.double(e, () => (naming = x.id))}><span class="line"><b data-name>{x.title}</b>{@render part()}</span>{@render rest()}</button>{/if}</li>{/each}
            {#if !g.list.length}<li class="none small dim">{t("No goals here yet.")}</li>{/if}</ul></section>{/each}
        {#if !groups.length}<p class="empty">{level === "done" ? t("Goals you reach will stay here.") : t("Nothing on this level yet. A year goal can be split into quarters, months, weeks and days.")}</p>{#if level !== "done"}<button class="btn sm" onclick={() => overlays.open({ kind: "fill", hint: "goal" })}>{t("Say it in your own words")}</button>{/if}{/if}
      </Panel>
    </div>
    {#if open}{#key open.id}<div class="detail" in:unfold><GoalDetail goal={open} /></div>{/key}
    {:else if spheres(d).length > 2}<Panel class="gw"><h2 class="cap">{store.s.wheel === "progress" ? t("Progress by sphere") : t("How content you are")}</h2><Wheel onpick={(id) => overlays.open({ kind: "sphere", id })} /><Seg small label={t("What the wheel shows")} value={store.s.wheel} options={[{ id: "progress", name: t("Progress") }, { id: "satisfaction", name: t("Contentment") }]} onchange={(v) => store.set({ wheel: v })} /></Panel>{/if}
  </div>
</main>

<style>
  .hz { width: 560px; } .hz :global(.seg) { width: 100%; } .body { display: grid; gap: 16px; align-items: start; grid-template-columns: minmax(0, 1fr) 400px; } .split .body { grid-template-columns: minmax(0, 1fr) minmax(360px, 1.05fr); } .tags { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; } .tags i { width: 9px; height: 9px; border-radius: 50%; }
  .goals :global(.gl) { padding: 8px 24px 16px; } section { padding: 12px 0 4px; } section + section { border-top: 1px solid var(--line-soft); } section header { display: flex; align-items: center; gap: 10px; min-height: 38px; } h2.serif { font-size: 22px; flex: 1; } .sw { width: 10px; height: 10px; border-radius: 50%; } section header .tn { font-weight: 600; } section header .orb { margin-right: -10px; }
  ul { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 28px; padding-bottom: 8px; } .split .tags { flex-wrap: nowrap; } .split ul { grid-template-columns: 1fr; } .gb { display: block; width: calc(100% + 24px); margin: 0 -12px; padding: 9px 12px 10px; border-radius: 15px; transition: background-color .2s; } .line { display: flex; justify-content: space-between; gap: 12px; margin-bottom: 8px; } .line b { font-weight: 500; font-size: 15.5px; overflow-wrap: anywhere; } .line .tn { font-weight: 550; } .meter { display: block; } .small { display: flex; flex-wrap: wrap; gap: 0 14px; margin-top: 7px; } .late { color: #ffcdbd; } li.on .gb { background: rgb(255 255 255 / .13); } .none { padding: 6px 0 10px; }
  .goals :global(.gw) { padding: 20px 22px; } .goals :global(.gw .wheel) { height: 360px; margin: 8px -10px 12px; flex: none; } @media (hover: hover) { .gb:hover { background: rgb(255 255 255 / .08); } }
  @media (max-width: 1240px) { .body { grid-template-columns: minmax(0, 1fr); } .split .body { grid-template-columns: minmax(0, 1fr); } .split .main { display: none; } .goals .head { flex-wrap: wrap; } .hz { order: 3; width: 100%; } .body > :global(.gw) { order: -1; } }
  @media (max-width: 760px) { .hz { width: auto; flex: 0 0 calc(100% + 28px); margin: 0 -14px; padding: 0 14px; overflow-x: auto; scrollbar-width: none; } .hz :global(.seg) { width: 560px; } .tags { flex-wrap: nowrap; overflow-x: auto; margin: 0 -14px 12px; padding: 0 14px; scrollbar-width: none; } .tags .tag { flex: none; } ul { grid-template-columns: minmax(0, 1fr); } .goals :global(.gl) { padding: 4px 16px 10px; } .body > :global(.gw) { order: 2; } .goals :global(.gw .wheel) { height: min(84vw, 360px); } }
</style>
