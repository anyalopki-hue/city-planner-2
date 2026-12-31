<script lang="ts">
  import { addMonths, monthEnd, yearOf } from "../lib/dates";
  import { goalTotal, progressAt, satisfactionAt, valueAt, yearGoals } from "../lib/goals";
  import { active } from "../lib/habits";
  import { count, date, monthName, t } from "../lib/i18n.svelte";
  import { store } from "../lib/store.svelte";
  import { open } from "../lib/tasks";
  import { goalValue } from "../lib/words";
  import Icon from "../ui/Icon.svelte";
  import Num from "../ui/Num.svelte";
  import { overlays } from "../ui/overlay.svelte";
  import Plot from "../ui/Plot.svelte";
  import Sheet from "../ui/Sheet.svelte";
  let { o, close }: { o: { id: string }; close: () => void } = $props();
  const d = $derived(store.data), year = $derived(yearOf(store.today)), cat = $derived(d.categories.find((c) => c.id === o.id)), goals = $derived(yearGoals(d, year, o.id)), share = (x: string) => (goals.length ? (goals.reduce((n, g) => n + progressAt(d, g, x), 0) / goals.length) * 100 : 0), sat = $derived(satisfactionAt(d, o.id, store.today));
  const months = $derived(Array.from({ length: 12 }, (_, i) => { const a = addMonths(`${year}-01-01`, i), b = monthEnd(a); return { label: monthName(a).slice(0, 3), v: a > store.today ? null : Math.round(share(b < store.today ? b : store.today)) }; })), marks = $derived(Object.keys(d.satisfaction).filter((k) => k.startsWith(o.id + "|")).map((k) => ({ day: k.slice(-10), v: d.satisfaction[k]! })).sort((a, b) => (a.day < b.day ? 1 : -1)));
  const tasks = $derived(d.tasks.filter((x) => open(x) && x.categoryId === o.id).length), habits = $derived(active(d, store.today).filter((h) => h.categoryId === o.id));
  const rate = (v: number) => store.act((x) => ({ satisfaction: { ...x.satisfaction, [`${o.id}|${store.today}`]: v } }));
</script>
<Sheet title={t(cat?.name ?? "")} onclose={close}>
  <p class="big"><i style:background={cat?.color}></i><b class="serif"><Num value={Math.round(share(store.today))} format={(n) => n + "%"} /></b><span>{t("of this year's goals")}</span></p>
  {#if goals.length}<Plot points={months} max={100} unit={(n) => n + "%"} height={110} />{/if}
  <ul>{#each goals as g (g.id)}{@const p = progressAt(d, g, store.today)}<li><button onclick={() => { close(); store.go("goals", g.id); }}><span class="line"><b>{g.title}</b><span class="tn">{Math.round(p * 100)}%</span></span><span class="meter"><i style:width="{p * 100}%"></i></span><span class="small dim">{goalValue(g, valueAt(d, g, store.today), goalTotal(d, g))}</span></button></li>{/each}</ul>
  <button class="btn quiet add" onclick={() => overlays.open({ kind: "goal", id: "", draft: { categoryId: o.id } })}><Icon name="plus" size={17} stroke={2} />{t("Add a goal")}</button>
  <div class="row-line sat"><span class="lab">{t("How content are you here?")} {sat === null ? "" : `${sat}%`}</span><input type="range" class="rng" min="0" max="100" step="5" value={sat ?? 50} aria-label={t("How content are you here?")} onchange={(e) => rate(+e.currentTarget.value)} /><p class="small dim">{t("Your own feeling, apart from progress. The wheel can show either.")}</p>{#if marks.length > 1}<p class="small dim tn">{marks.slice(0, 6).map((m) => `${date(m.day, store.s)} ${m.v}%`).join(" · ")}</p>{/if}</div>
  {#if tasks || habits.length}<p class="small dim row-line ot">{[tasks ? count(tasks, "open task") : "", habits.length ? count(habits.length, "habit") : ""].filter(Boolean).join(" · ")}</p>{/if}
  {#snippet foot()}<button class="btn quiet" onclick={() => overlays.swap({ kind: "settings", tab: "categories" })}><Icon name="sliders" size={17} />{t("Life spheres")}</button>{/snippet}
</Sheet>
<style>.big { display: flex; align-items: center; gap: 12px; font-weight: 600; } .big i { width: 13px; height: 13px; border-radius: 50%; } .big b { font-size: 42px; line-height: 1.1; } ul { margin-top: 16px; } li button { width: 100%; padding: 11px 0; display: block; } li + li { border-top: 1px solid var(--line-soft); } .line { display: flex; justify-content: space-between; gap: 12px; margin-bottom: 8px; } .line b { font-weight: 600; } .meter { display: block; margin-bottom: 7px; } .add { margin-left: -10px; } .sat { margin-top: 14px; padding-top: 18px; } .sat p { margin-top: 4px; } .ot { margin-top: 16px; padding-top: 14px; }</style>
