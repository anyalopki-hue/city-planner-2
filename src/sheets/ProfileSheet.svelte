<script lang="ts">
  import { cloud, connected } from "../lib/cloud.svelte";
  import { clock, t } from "../lib/i18n.svelte";
  import { clockIn } from "../lib/day";
  import { store } from "../lib/store.svelte";
  import Avatar from "../ui/Avatar.svelte";
  import Icon from "../ui/Icon.svelte";
  import { overlays } from "../ui/overlay.svelte";
  import Sheet from "../ui/Sheet.svelte";
  let { close }: { o: unknown; close: () => void } = $props(); let unsaved = $state(false), busy = $state(false);
  const name = $derived(store.demo ? t("Demo planner") : store.s.name || (store.cloud ? t("Your planner") : t("Planner on this device")));
  const line = $derived(store.demo ? t("A sample. Your own planner is kept apart from it.") : !store.cloud ? t("Kept in this browser only") : cloud.state === "saving" ? t("Saving…") : cloud.state === "offline" ? t("Offline. Changes will be saved later.") : cloud.state === "error" ? t("Not saved in the account yet. Trying again.") : cloud.savedAt ? t("Saved at {time}", { time: clock(clockIn(store.tz, new Date(cloud.savedAt)), store.s) }) : t("Saved"));
  const tab = (x: string) => overlays.swap({ kind: "settings", tab: x }, true), enter = (s: "signup" | "signin") => { close(); store.leave(); cloud.go(s); };
  async function out(force = false) { busy = true; const r = await cloud.signOut(force); busy = false; if (r === "unsaved") unsaved = true; else close(); }
  const LINKS = [["profile", "Personal", "user"], ["look", "Look and motion", "sun"], ["categories", "Categories", "tag"], ["reminders", "Notifications", "bell"], ["privacy", "Privacy", "lock"], ["data", "Data and copies", "download"]] as const;
</script>
<Sheet title={t("Profile")} side="left" width={344} onclose={close}>
  {#snippet head()}<div class="who"><Avatar size={52} /><div class="grow"><h2 class="serif clip">{name}</h2>{#if cloud.user}<p class="small dim clip">{cloud.user.email}</p>{/if}<p class="small dim st" aria-live="polite">{line}</p></div></div>{/snippet}
  {#if unsaved}
    <div class="ask"><p>{t("Some changes have not reached your account yet. If you sign out now, they are lost.")}</p><button class="btn main" onclick={() => (unsaved = false)}>{t("Stay signed in")}</button><button class="btn quiet warn" disabled={busy} onclick={() => out(true)}>{t("Sign out anyway")}</button></div>
  {:else}
    {#if !store.cloud && !store.demo && connected}<div class="join"><button class="btn main" onclick={() => enter("signup")}>{t("Create account")}</button><button class="btn quiet" onclick={() => enter("signin")}>{t("Sign in")}</button></div>
    {:else if store.demo}<div class="join"><button class="btn main" onclick={() => { close(); void cloud.home(); }}>{t("Leave the demo")}</button></div>{/if}
    {#if cloud.tooLarge}<p class="small dim nt">{t("{n} files could not be saved in the account. They stay on this device.", { n: cloud.tooLarge })}</p>{/if}
    <ul>{#if store.cloud}<li><button onclick={() => tab("account")}><Icon name="mail" size={18} /><span class="grow">{t("Account")}</span><Icon name="next" size={15} /></button></li>{/if}
      {#each LINKS as [id, label, ic]}<li><button onclick={() => tab(id)}><Icon name={ic} size={18} /><span class="grow">{t(label)}</span><Icon name="next" size={15} /></button></li>{/each}</ul>
    {#if store.cloud}<button class="out" disabled={busy} onclick={() => out()}>{t("Sign out")}</button>{:else if !store.demo}<button class="out" onclick={() => { close(); store.leave(); cloud.go(""); }}>{t("To the first screen")}</button>{/if}
  {/if}
</Sheet>
<style>
  .who { flex: 1; min-width: 0; display: flex; align-items: center; gap: 14px; padding: 4px 0; } h2 { font-size: 21px; line-height: 1.2; } .who p { line-height: 1.35; } .st { font-size: 12.5px; }
  .join { display: grid; gap: 4px; padding: 4px 0 12px; } .ask { display: grid; gap: 8px; line-height: 1.45; } .ask p { margin-bottom: 8px; } .nt { padding-bottom: 8px; }
  ul { margin: 0 -8px; } li button { display: flex; align-items: center; gap: 14px; width: 100%; min-height: 44px; padding: 0 8px; border-radius: 12px; font-weight: 550; } li button :global(svg:last-child) { opacity: .5; } .out { width: 100%; min-height: 44px; margin-top: 8px; border-top: 1px solid var(--line-soft); font-weight: 550; color: var(--t2); } @media (hover: hover) { li button:hover { background: var(--fill); } .out:hover { color: #fff; } } @media (max-width: 760px) { li button { min-height: 50px; } .out { min-height: 52px; } }
</style>
