<script lang="ts">
  import { cloud } from "../lib/cloud.svelte";
  import { count, t } from "../lib/i18n.svelte";
  import { type Counts, counts } from "../lib/rows";
  import { store } from "../lib/store.svelte";
  import Num from "../ui/Num.svelte";
  import Sheet from "../ui/Sheet.svelte";
  import Switch from "../ui/Switch.svelte";
  let { close }: { o: unknown; close: () => void } = $props(); let n = $state<Counts | null>(null), sealed = $state(false), pass = $state(""), keep = $state(true), busy = $state(false), error = $state(""), done = $state(false);
  void store.peekOwn().then((x) => { if (x) { n = counts(x.data); sealed = x.sealed; } });
  const later = () => { cloud.later(); close(); };
  async function bring(e: Event) { e.preventDefault(); busy = true; error = await cloud.bring(keep, pass); busy = false; if (!error) done = true; }
</script>
<Sheet title={done ? t("Your planner is here") : t("Bring your planner along?")} center width={460} alone onclose={() => { if (!busy) (done ? close : later)(); }}>
  {#if done}<p class="tx">{keep ? t("Everything is in your account now. The copy on this device stays as it was.") : t("Everything is in your account now, and the copy without an account is removed from this device.")}</p>
  {:else}<form class="stack" id="tr" onsubmit={bring}>
    <p class="tx">{t("There is a planner on this device from before you signed in. Nothing is moved until you say so.")}</p>
    {#if n}<dl><div><dt>{count(n.tasks, "task").replace(/^\S+\s/, "")}</dt><dd class="serif"><Num value={n.tasks} from={0} /></dd></div><div><dt>{count(n.habits, "habit").replace(/^\S+\s/, "")}</dt><dd class="serif"><Num value={n.habits} from={0} /></dd></div><div><dt>{count(n.goals, "goal").replace(/^\S+\s/, "")}</dt><dd class="serif"><Num value={n.goals} from={0} /></dd></div><div><dt>{count(n.entries, "entry").replace(/^\S+\s/, "")}</dt><dd class="serif">{#if sealed}–{:else}<Num value={n.entries} from={0} />{/if}</dd></div></dl>{/if}
    {#if sealed}<label class="field"><span class="lab">{t("Passcode of the journal")}</span><input class="inp" type="password" autocomplete="off" bind:value={pass} /><span class="small dim nt">{t("The journal is encrypted. With the passcode it comes along and stays encrypted in your account.")}</span></label>{/if}
    <Switch on={keep} label={t("Keep a copy on this device")} note={t("The planner without an account stays as it is now.")} onchange={(v) => (keep = v)} />
    {#if error}<p class="small err" role="alert">{error}</p>{/if}</form>{/if}
  {#snippet foot()}<span class="grow"></span>{#if done}<button class="btn main" onclick={close}>{t("Done")}</button>{:else}<button class="btn quiet" type="button" disabled={busy} onclick={later}>{t("Not now")}</button><button class="btn main" form="tr" disabled={busy || !n || (sealed && !pass)}>{busy ? t("Copying…") : t("Move to my account")}</button>{/if}{/snippet}
</Sheet>
<style>.tx { line-height: 1.45; } dl { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; } dl div { display: flex; flex-direction: column-reverse; padding: 12px; border-radius: 14px; background: var(--fill); } dt { font-size: 12.5px; font-weight: 550; color: var(--t2); } dd { margin: 0; font-size: 26px; line-height: 1.15; } .nt { display: block; margin-top: 8px; line-height: 1.4; } .err { color: #ffd2c4; font-weight: 550; } @media (max-width: 760px) { dl { grid-template-columns: 1fr 1fr; } }</style>
