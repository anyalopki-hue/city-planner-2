<script lang="ts">
  import { type Answer, ASKS, PROVIDERS } from "../lib/assistant";
  import { goalTotal, valueAt } from "../lib/goals";
  import { clock, date, duration, t } from "../lib/i18n.svelte";
  import { store } from "../lib/store.svelte";
  import { goalValue } from "../lib/words";
  import Icon from "../ui/Icon.svelte";
  import Moves from "../ui/Moves.svelte";
  import { overlays } from "../ui/overlay.svelte";
  import Sheet from "../ui/Sheet.svelte";
  let { close }: { o: unknown; close: () => void } = $props(); let text = $state(""), talk = $state<{ q: string; a: Answer; added?: boolean }[]>([]), end = $state<HTMLElement>(); const who = PROVIDERS.find((p) => p.ready())!;
  async function ask(q: string) { if (!q.trim()) return; text = ""; const a = await who.ask(q); if (a.fill) return overlays.swap({ kind: "fill", text: a.fill }, true); talk = [...talk, { q, a }]; requestAnimationFrame(() => end?.scrollIntoView({ behavior: store.calm ? "auto" : "smooth", block: "end" })); }
</script>
<Sheet title={t("Assistant")} onclose={close}>
  <p class="small dim about">{t("Works by simple rules, here in your browser. No language model is connected and nothing is sent anywhere.")}</p>
  {#each talk as x}<div class="qa"><p class="q">{x.q}</p><p class="a">{x.a.text}</p>
    {#if x.a.tasks?.length}<ul>{#each x.a.tasks as id}{@const k = store.task(id)}{#if k}<li><button onclick={() => overlays.open({ kind: "task", id })}><b class:dn={k.doneOn}>{k.title}</b><span class="small dim">{[k.date ? (k.date === store.today ? t("Today") : date(k.date, store.s)) : "", k.time ? clock(k.time, store.s) : "", k.minutes ? duration(k.minutes) : ""].filter(Boolean).join(" · ")}</span></button>{#if !k.doneOn}<button class="orb bare" aria-label={t("Focus on it")} title={t("Focus on it")} onclick={() => overlays.open({ kind: "focus", id })}><Icon name="timer" size={18} /></button>{/if}</li>{/if}{/each}</ul>{/if}
    {#if x.a.lines?.length}<ul class="ln">{#each x.a.lines as l}<li>{l}</li>{/each}</ul>{/if}
    {#if x.a.goals?.length}<ul>{#each x.a.goals as id}{@const g = store.data.goals.find((y) => y.id === id)}{#if g}<li><button onclick={() => overlays.leave(0, () => store.go("goals", id))}><b>{g.title}</b><span class="small dim">{goalValue(g, valueAt(store.data, g, store.today), goalTotal(store.data, g))}</span></button></li>{/if}{/each}</ul>{/if}
    {#if x.a.moves?.length}<Moves moves={x.a.moves} />{/if}
    {#if x.a.task}<div class="new"><b>{x.a.task.title}</b><p class="small dim">{[x.a.task.date ? date(x.a.task.date, store.s) : "", x.a.task.time ? clock(x.a.task.time, store.s) : ""].filter(Boolean).join(" · ")}</p>{#if x.added}<p class="small dim">{t("Added.")}</p>{:else}<button class="btn main sm" onclick={() => { store.quick(x.a.task!, {}, t("Task added")); x.added = true; }}>{t("Add")}</button>{/if}</div>{/if}</div>{/each}
  <div class="asks" bind:this={end}><button class="tag" onclick={() => overlays.swap({ kind: "fill" }, true)}>{t("Fill in my planner")}</button>{#each ASKS as q}<button class="tag" onclick={() => ask(t(q))}>{t(q)}</button>{/each}</div>
  {#snippet foot()}<form onsubmit={(e) => { e.preventDefault(); void ask(text); }}><input class="inp" data-focus placeholder={t("Ask, find or “add …”")} aria-label={t("Question")} bind:value={text} autocomplete="off" /><button class="orb send" aria-label={t("Send")} disabled={!text.trim()}><Icon name="up" size={18} stroke={2} /></button></form>{/snippet}
</Sheet>
<style>.about { margin-bottom: 18px; line-height: 1.45; } .asks { display: flex; flex-wrap: wrap; gap: 8px; } .qa { margin-bottom: 26px; animation: rise .3s var(--ease); } .q { font-family: var(--serif); font-synthesis: none; font-size: 19px; color: var(--mint); margin-bottom: 8px; } .a { line-height: 1.45; } ul { margin-top: 6px; } li { display: flex; align-items: center; } li + li { border-top: 1px solid var(--line-soft); } li > button:first-child { flex: 1; min-width: 0; padding: 10px 0; } b { display: block; font-weight: 550; overflow-wrap: anywhere; } .dn { opacity: .55; text-decoration: line-through; } .ln li { min-height: 40px; font-weight: 550; } .new { margin-top: 12px; padding: 14px 16px; border-radius: 16px; background: var(--fill); } .new .btn { margin-top: 12px; } form { display: flex; align-items: center; gap: 10px; flex: 1; } .send { background: var(--accent); color: var(--ink); width: 42px; height: 42px; box-shadow: none; } .send:hover:not(:disabled) { background: #fff; }</style>
