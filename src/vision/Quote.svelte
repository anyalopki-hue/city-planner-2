<script lang="ts">
  import { t } from "../lib/i18n.svelte";
  import { store } from "../lib/store.svelte";
  import Icon from "../ui/Icon.svelte";
  import { overlays } from "../ui/overlay.svelte";
  import Panel from "../ui/Panel.svelte";
  import Words from "../ui/Words.svelte";
  const phrase = $derived(store.s.phrases.find((p) => p.id === store.s.phraseId) ?? store.s.phrases[0]);
  const hide = () => store.act((d) => ({ settings: { ...d.settings, hidden: [...d.settings.hidden, "quote"] } }), t("The phrase is hidden"));
</script>

<Panel class="a-quote quote">
  <p class="brand">Project You · Vision</p>
  <p class="serif line"><i>{t("You are your greatest project")}</i></p>
  <button class="serif words press" onclick={() => overlays.open({ kind: "phrases" })} title={t("Edit the phrase")}>{#if phrase}<Words text={phrase.text} />{:else}<span class="dim">{t("Write a phrase of your own")}</span>{/if}</button>
  <button class="x press" aria-label={t("Hide the phrase")} onclick={hide}><Icon name="x" size={19} stroke={2} /></button>
</Panel>

<style>
  :global(.quote) { display: flex; flex-direction: column; justify-content: center; align-items: flex-start; }
  .line { font-size: 15px; color: var(--mint); margin-top: 5px; } .words { font-size: 27px; margin-top: 12px; line-height: 1.2; padding-right: 40px; text-align: left; } .words:active { transform: none; opacity: .8; }
  .x { position: absolute; right: 12px; top: 50%; margin-top: -40px; width: 40px; height: 40px; display: grid; place-items: center; border-radius: 50%; } @media (hover: hover) { .x:hover { background: var(--fill-2); } }
  @media (max-width: 760px) { .words { font-size: 25px; padding-right: 0; } .x { top: 8px; right: 8px; margin: 0; width: 44px; height: 44px; opacity: .8; } :global(.vision .quote.panel) { padding: 24px 20px; } .brand { font-size: 12.5px; letter-spacing: .22em; } }
</style>
