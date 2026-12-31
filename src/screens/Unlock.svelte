<script lang="ts">
  import { t } from "../lib/i18n.svelte";
  import { store } from "../lib/store.svelte";
  import Icon from "../ui/Icon.svelte";
  import Panel from "../ui/Panel.svelte";
  let pass = $state(""), wrong = $state(false), busy = $state(false);
  async function open(e: Event) { e.preventDefault(); busy = true; wrong = !(await store.unlock(pass)); busy = false; pass = ""; }
</script>
<Panel class="lockp"><form onsubmit={open}><Icon name="lock" size={24} /><h2 class="serif">{t("The journal is locked")}</h2><input class="inp" type="password" autocomplete="current-password" aria-label={t("Passcode")} placeholder={t("Passcode")} bind:value={pass} />{#if wrong}<p class="small err" role="alert">{t("This passcode does not fit.")}</p>{/if}<button class="btn main" disabled={!pass || busy}>{t("Open")}</button></form></Panel>
<style>:global(.panel.lockp) { padding: 60px 24px; } form { display: grid; justify-items: center; gap: 14px; width: min(320px, 100%); margin: 0 auto; } h2 { font-size: 24px; } .inp { text-align: center; } .err { color: #ffd2c4; }</style>
