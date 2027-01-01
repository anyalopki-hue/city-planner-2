<script lang="ts">
  import { t } from "../lib/i18n.svelte";
  import type { Rule } from "../lib/types";
  import { growing } from "./motion";
  import WeekdayPick from "./WeekdayPick.svelte";
  let { rule = $bindable() }: { rule: Rule | null } = $props();
  const set = (k: string) => { const m: Record<string, Rule | null> = { "": null, daily: { kind: "daily" }, weekdays: { kind: "weekdays" }, days: { kind: "days", days: 21 }, every: { kind: "every", n: 2 }, weekly: { kind: "weekly" }, monthly: { kind: "monthly" }, lastday: { kind: "lastday" }, times: { kind: "times", n: 3, per: "week" }, after: { kind: "after", n: 3 } }; rule = m[k] ?? null; };
  const n = (e: Event) => Math.max(1, Math.min(365, Math.round(+(e.currentTarget as HTMLInputElement).value) || 1));
</script>
<div class="rf"><label class="field"><span class="lab">{t("Repeat")}</span><select class="inp" value={rule?.kind ?? ""} onchange={(e) => set(e.currentTarget.value)}><option value="">{t("Does not repeat")}</option><option value="daily">{t("Every day")}</option><option value="weekdays">{t("On weekdays")}</option><option value="days">{t("On chosen days")}</option><option value="every">{t("Every few days")}</option><option value="weekly">{t("Every week")}</option><option value="monthly">{t("Every month")}</option><option value="lastday">{t("Last day of the month")}</option><option value="times">{t("Several times in a week or month")}</option><option value="after">{t("Some days after it is done")}</option></select></label>
  <div class="how" {@attach growing}>{#if rule?.kind === "days"}<div class="days"><WeekdayPick value={rule.days} onchange={(days) => (rule = { kind: "days", days: days || 1 })} /></div>
  {:else if rule?.kind === "every" || rule?.kind === "after"}{@const k = rule.kind}<label class="line"><input class="inp tn" type="number" min="1" max="365" value={rule.n} aria-label={t("Days")} onchange={(e) => (rule = { kind: k, n: n(e) })} /><span>{k === "every" ? t("days between") : t("days after it is done")}</span></label>
  {:else if rule?.kind === "times"}{@const r = rule}<div class="line"><input class="inp tn" type="number" min="1" max="31" value={rule.n} aria-label={t("Times")} onchange={(e) => (rule = { ...r, n: n(e) })} /><select class="inp" aria-label={t("Period")} value={rule.per} onchange={(e) => (rule = { ...r, per: e.currentTarget.value as "week" | "month" })}><option value="week">{t("times a week")}</option><option value="month">{t("times a month")}</option></select></div>{/if}</div></div>
<style>.how { display: flow-root; } .days, .line { margin-top: 10px; } .line { display: flex; align-items: center; gap: 12px; } .line input { width: 84px; flex: none; }</style>
