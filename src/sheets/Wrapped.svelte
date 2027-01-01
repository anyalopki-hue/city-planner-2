<script lang="ts">
  import { addDays, shiftSpan, spanOf } from "../lib/dates";
  import { uid } from "../lib/doc";
  import { t } from "../lib/i18n.svelte";
  import { download } from "../lib/save";
  import { draw, fontsReady, pdf, picture, WIDTH } from "../lib/slide";
  import { store } from "../lib/store.svelte";
  import { open as isOpen, tasksOn } from "../lib/tasks";
  import { type Kind, spanName, story } from "../lib/wrapped";
  import Icon from "../ui/Icon.svelte";
  import Menu from "../ui/Menu.svelte";
  import { overlays } from "../ui/overlay.svelte";
  import Seg from "../ui/Seg.svelte";
  import Sheet from "../ui/Sheet.svelte";
  import { size } from "../ui/size";
  let { o, close }: { o: { span?: Kind; day?: string }; close: () => void } = $props();
  // svelte-ignore state_referenced_locally
  let span = $state<Kind>(o.span ?? "week"), day = $state(o.day ?? store.today), i = $state(0), w = $state(360), h = $state(600), busy = $state(false), canvas = $state<HTMLCanvasElement>(); const seen = new Set<string>();
  const r = $derived(spanOf(span, day, store.s.weekStart)), slides = $derived(story(store.data, span, day, store.today)), n = $derived(slides.length + 1), last = $derived(i >= slides.length), key = $derived(`${span}:${r[0]}`), rep = $derived(store.data.reports.find((x) => x.key === key)), left = $derived(span === "day" ? tasksOn(store.data, r[0], store.today).filter(isOpen) : []);
  const go = (by: number) => (i = Math.max(0, Math.min(n - 1, i + by)));
  $effect(() => { void key; i = 0; });
  /** Each slide is played once; coming back to it shows it finished. The drawing loop runs only while something moves. */
  $effect(() => { const s = slides[i], c = canvas; if (!s || !c) return; const W = w, H = h, dpr = Math.min(3, devicePixelRatio || 1), id = `${key}|${s.id}`, page = `${i + 1} / ${n}`, field = store.s.field; c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); const x = c.getContext("2d")!; let f = 0, live = true; const paint = (k: number) => { x.setTransform((W * dpr) / WIDTH, 0, 0, (W * dpr) / WIDTH, 0, 0); draw(x, s, (H * WIDTH) / W, k, field, page); };
    void fontsReady().then(() => { if (!live) return; if (store.calm || seen.has(id)) return paint(1); let t0 = 0; const tick = (now: number) => { t0 ||= now; const k = Math.min(1, (now - t0) / 1150); paint(k); if (k < 1) f = requestAnimationFrame(tick); else seen.add(id); }; f = requestAnimationFrame(tick); }); return () => { live = false; cancelAnimationFrame(f); }; });
  const file = $derived(`project-you-${span}-${r[0]}`), page = (k: number) => `${k + 1} / ${n}`;
  async function one() { busy = true; const s = slides[Math.min(i, slides.length - 1)]!; download(`${file}-${s.id}.png`, await picture(s, store.s.field, page(slides.indexOf(s)), "image/png")); busy = false; }
  async function all() { busy = true; for (const [k, s] of slides.entries()) { download(`${file}-${k + 1}-${s.id}.png`, await picture(s, store.s.field, page(k), "image/png")); await new Promise((ok) => setTimeout(ok, 350)); } busy = false; }
  async function book() { busy = true; const l: Blob[] = []; for (const [k, s] of slides.entries()) l.push(await picture(s, store.s.field, page(k), "image/jpeg")); download(`${file}.pdf`, await pdf(l)); busy = false; }
  const words = (text: string) => { if (text === (rep?.text ?? "")) return; const updatedAt = new Date().toISOString(); store.act((d) => ({ reports: rep ? d.reports.map((x) => (x.key === key ? { ...x, text, updatedAt } : x)) : [...d.reports, { id: uid(), key, text, focus: [], updatedAt }] })); };
  let x0 = 0; const down = (e: PointerEvent) => (x0 = e.clientX), up = (e: PointerEvent) => { const d = e.clientX - x0; if (Math.abs(d) > 40) go(d < 0 ? 1 : -1); else { const b = (e.currentTarget as HTMLElement).getBoundingClientRect(); go(e.clientX - b.left < b.width * 0.3 ? -1 : 1); } };
</script>
<svelte:window onkeydown={(e) => { if (overlays.list.at(-1)?.kind !== "wrapped" || (e.target as Element).closest?.("input,textarea,[role=radiogroup]")) return; if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); }} />
<Sheet title="Life Wrapped" center width={470} onclose={close}>
  {#snippet head()}<h2 class="serif hh">Life Wrapped</h2><Menu label={t("Save")} items={[{ name: t("Save this slide"), icon: "image", run: one }, { name: t("Save all slides"), icon: "image", run: all }, { name: t("Save as PDF"), icon: "download", run: book }]}><Icon name="download" size={17} /></Menu>{/snippet}
  <Seg small label={t("Period")} value={span} options={[{ id: "day", name: t("Day") }, { id: "week", name: t("Week") }, { id: "month", name: t("Month") }, { id: "year", name: t("Year") }]} onchange={(v) => { span = v; }} />
  <div class="flex nav"><button class="orb bare" aria-label={t("Earlier")} onclick={() => (day = addDays(r[0], -1))}><Icon name="prev" size={17} stroke={2} /></button><span class="cap">{spanName(span, ...r, store.s)}</span><button class="orb bare" aria-label={t("Later")} disabled={r[1] >= store.today} onclick={() => { const x = shiftSpan(span, day, 1, store.s.weekStart); day = x > store.today ? store.today : x; }}><Icon name="next" size={17} stroke={2} /></button></div>
  <div class="bars" aria-hidden="true">{#each { length: n } as _, k}<i class:on={k <= i}></i>{/each}</div>
  <div class="stage" class:busy {@attach size((a, b) => { w = a; h = b; })}>
    {#if !last}{@const s = slides[i]!}<canvas bind:this={canvas} style:width="{w}px" style:height="{h}px" aria-hidden="true"></canvas><div class="tap" role="presentation" onpointerdown={down} onpointerup={up}></div><p class="sr" aria-live="polite">{s.kicker}. {s.big}. {s.line} {s.foot ?? ""} {s.chart?.kind === "list" ? s.chart.rows.map((x) => `${x.name} ${x.note}`).join(", ") : ""}</p>
    {:else}<div class="own"><p class="cap dim">{t("In your words")}</p><textarea class="serif" rows="5" placeholder={t(span === "day" ? "What stays from this day?" : "What do you take from this time, and what do you leave?")} aria-label={t("In your words")} value={rep?.text ?? ""} onblur={(e) => words(e.currentTarget.value.trim())}></textarea>
      <div class="next">{#if left.length && r[0] === store.today}<button class="btn" onclick={() => store.tomorrow(left.map((x) => x.id))}>{t("Move what is open to tomorrow")}</button>{/if}{#if span === "day" && r[0] <= store.today}<button class="btn" onclick={() => { close(); store.go("journal", r[0]); }}>{t("Write in the journal")}</button>{/if}{#if span !== "day"}<button class="btn" onclick={() => overlays.swap({ kind: "plan" })}>{t("Plan the week")}</button>{/if}</div></div>{/if}
  </div>
  <div class="flex steps"><button class="btn quiet" disabled={!i} onclick={() => go(-1)}>{t("Back")}</button><span class="grow"></span>{#if last}<button class="btn main" onclick={close}>{t("Done")}</button>{:else}<button class="btn main" onclick={() => go(1)}>{t("Next")}</button>{/if}</div>
</Sheet>
<style>.hh { flex: 1; font-size: 24px; } .nav { justify-content: space-between; margin: 8px -8px 8px; } .bars { display: flex; gap: 4px; margin-bottom: 10px; } .bars i { flex: 1; height: 3px; border-radius: 2px; background: rgb(255 255 255 / .25); transition: background-color .3s; } .bars .on { background: #fbf9f0; } .stage { position: relative; height: min(590px, calc(100dvh - 330px)); min-height: 300px; border-radius: 20px; overflow: hidden; box-shadow: 0 0 0 1px var(--line-soft); } canvas { display: block; } .tap { position: absolute; inset: 0; cursor: pointer; touch-action: pan-y; } .busy { opacity: .7; } .own { height: 100%; padding: 34px 28px; display: flex; flex-direction: column; background: rgb(255 255 255 / .06); } .own textarea { flex: 1; font-size: 22px; line-height: 1.35; margin-top: 16px; } .next { display: flex; flex-wrap: wrap; gap: 8px; } .steps { margin-top: 14px; } @media (max-width: 760px) { .stage { height: calc(100dvh - 330px - env(safe-area-inset-bottom)); max-height: 640px; } }</style>
