<script lang="ts">
  import { lang, LANGS, t } from "./lib/i18n.svelte";
  import { store } from "./lib/store.svelte";
  import { overlays } from "./ui/overlay.svelte";
  import Seg from "./ui/Seg.svelte";
  import Words from "./ui/Words.svelte";
  import Panel from "./ui/Panel.svelte";
  import { hasLegacy, readLegacy } from "./lib/legacy";
  let own = $state(false), error = $state(""), file: HTMLInputElement; const old = hasLegacy();
  $effect(() => { void store.hasOwn().then((v) => (own = v)); overlays.clear(); });
  async function open(e: Event) { const f = (e.target as HTMLInputElement).files?.[0]; if (f) error = await store.importText(await f.text()); (e.target as HTMLInputElement).value = ""; }
  async function bring() { const d = readLegacy(); await store.start("own"); if (d) store.replace(d, t("Your earlier planner was copied here")); }
</script>

<main>
  <Panel class="welcome">
    <p class="brand">Project You</p>
    <h1 class="serif"><Words text={t("I deserve to *enjoy* the life I am building.")} /></h1>
    <div class="acts">
      <button class="btn main" onclick={() => store.start("own")}>{own ? t("Open my planner") : t("Start my planner")}</button>
      <button class="btn" onclick={() => store.start("demo")}>{t("Look at the demo")}</button>
    </div>
    <p class="small dim">{t("Your planner stays in this browser. The demo is kept apart and never mixes with it.")}</p>
    <div class="foot row-line">
      <Seg small label={t("Language")} value={lang()} options={LANGS} onchange={(l) => store.setLang(l)} />
      <span class="grow"></span>
      {#if old && !own}<button class="btn quiet sm" onclick={bring}>{t("Copy my earlier planner")}</button>{/if}
      <button class="btn quiet sm" onclick={() => file.click()}>{t("Open a backup")}</button><input type="file" accept=".json,application/json" hidden bind:this={file} onchange={open} />
    </div>
    {#if error}<p class="small err" role="alert">{error}</p>{/if}
  </Panel>
</main>

<style>
  main { min-height: 100dvh; display: grid; place-items: center; padding: 24px 16px; } main :global(.welcome) { width: min(560px, 100%); padding: 40px 38px 24px; animation: rise .6s var(--ease); } h1 { font-size: 32px; margin: 12px 0 30px; } .acts { display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 16px; } .foot { display: flex; align-items: center; gap: 4px; margin-top: 30px; padding-top: 18px; flex-wrap: wrap; } .foot :global(.seg) { width: 180px; } .err { color: #ffd2c4; margin-top: 12px; }
  @media (max-width: 760px) { main :global(.welcome) { padding: 32px 22px 20px; } h1 { font-size: 28px; } .acts .btn { flex: 1; } }
</style>
