<script lang="ts">
  import { cloud, connected, type Step } from "./lib/cloud.svelte";
  import { lang, LANGS, t } from "./lib/i18n.svelte";
  import { hasLegacy, readLegacy } from "./lib/legacy";
  import { store } from "./lib/store.svelte";
  import Icon from "./ui/Icon.svelte";
  import Menu from "./ui/Menu.svelte";
  import { step } from "./ui/motion";
  import { overlays } from "./ui/overlay.svelte";
  import Panel from "./ui/Panel.svelte";
  import Words from "./ui/Words.svelte";
  import { size } from "./ui/size";
  let own = $state(false), error = $state(""), file = $state<HTMLInputElement>(), soon = $state(false), name = $state(""), email = $state(""), pass = $state(""), seen = $state(false), by = $state(1); const old = hasLegacy();
  $effect(() => { void store.hasOwn().then((v) => (own = v)); overlays.clear(); });
  /** The panel grows and shrinks with its step instead of jumping. */
  let high = $state(0); const DEPTH: Record<Step, number> = { "": 0, choose: 1, signin: 2, signup: 2, forgot: 3, mail: 3, newpass: 3, opening: 4 };
  const go = (s: Step) => { by = DEPTH[s] < DEPTH[cloud.step] ? -1 : 1; pass = error = ""; soon = false; cloud.go(s); };
  const local = () => { cloud.go(""); void store.start("own"); }, begin = () => (own || !connected ? local() : go("choose"));
  async function load(e: Event) { const f = (e.target as HTMLInputElement).files?.[0]; if (f) error = await store.importText(await f.text()); (e.target as HTMLInputElement).value = ""; }
  async function bring() { const d = readLegacy(); await store.start("own"); if (d) store.replace(d, t("Your earlier planner was copied here")); }
  const submit = (e: Event) => { e.preventDefault(); by = 1; const m = email.trim(); if (cloud.step === "signup") void cloud.signUp(m, pass, name.trim()); else if (cloud.step === "signin") void cloud.signIn(m, pass); else if (cloud.step === "forgot") void cloud.forgot(m); else if (cloud.step === "newpass") void cloud.newPassword(pass); };
  const focus = (n: HTMLElement) => { if (matchMedia("(hover: hover)").matches) n.focus({ preventScroll: true }); };
</script>

{#snippet password(label: string, fresh: boolean)}<label class="field"><span class="lab">{label}</span><span class="pw"><input class="inp" type={seen ? "text" : "password"} required minlength={fresh ? 8 : undefined} autocomplete={fresh ? "new-password" : "current-password"} bind:value={pass} /><button type="button" class="orb bare" aria-label={seen ? t("Hide the password") : t("Show the password")} aria-pressed={seen} onclick={() => (seen = !seen)}><Icon name={seen ? "eyeoff" : "eye"} size={17} /></button></span>{#if fresh}<span class="small dim nt">{t("At least eight characters.")}</span>{/if}</label>{/snippet}
{#snippet mailfield()}<label class="field"><span class="lab">{t("Email")}</span><input class="inp" type="email" required autocomplete="email" inputmode="email" autocapitalize="none" spellcheck="false" bind:value={email} use:focus /></label>{/snippet}
{#snippet google()}{#if cloud.google}<button type="button" class="btn wide" disabled={cloud.busy} onclick={cloud.withGoogle}>{t("Continue with Google")}</button>{/if}{/snippet}

<main>
  <Panel class="welcome">
    <div class="clipper" style:height={high ? `${high}px` : ""}><div {@attach size((_, h) => (high = h))} class="steps">
      {#key cloud.step}<div class="step" in:step={{ by }}>
        {#if cloud.step && cloud.step !== "opening" && cloud.step !== "newpass"}<button class="back press" onclick={() => go(cloud.step === "forgot" ? "signin" : cloud.step === "signin" || cloud.step === "signup" ? (own ? "" : "choose") : "")}><Icon name="prev" size={16} stroke={2} />{t("Back")}</button>{:else}<p class="brand">Project You</p>{/if}
        {#if cloud.step === ""}
          <h1 class="serif big"><Words text={t("I deserve to *enjoy* the life I am building.")} /></h1>
          <p class="lead">{t("Tasks, habits, goals and a journal in one quiet place.")}</p>
          <button class="btn main wide" onclick={begin}>{own ? t("Open my planner") : t("Get started")}</button>
          <div class="two"><button class="btn" onclick={() => (connected ? go("signin") : (soon = !soon))}>{t("Sign in")}</button><button class="btn" onclick={() => store.start("demo")}>{t("Explore demo")}</button></div>
          {#if soon}<p class="small say" role="status">{t("Accounts are not connected in this version yet. Your planner works in this browser without one, and it can be moved into an account later.")}</p>{/if}
          <div class="foot row-line"><Menu label={t("Language")} class="lang press" align="left" items={LANGS.map((l) => ({ name: l.name, on: l.id === lang(), run: () => store.setLang(l.id) }))}><Icon name="globe" size={16} />{LANGS.find((l) => l.id === lang())!.name}</Menu><span class="grow"></span>
            {#if old && !own}<button class="btn quiet sm" onclick={bring}>{t("Copy my earlier planner")}</button>{/if}<button class="btn quiet sm" onclick={() => file?.click()}>{t("Open a backup")}</button><input type="file" accept=".json,application/json" hidden bind:this={file} onchange={load} /></div>
        {:else if cloud.step === "choose"}
          <h1 class="serif">{t("Where should your planner live?")}</h1>
          <p class="lead">{t("With an account it is the same on every device and works offline. Without one it stays in this browser.")}</p>
          <button class="btn main wide" onclick={() => go("signup")}>{t("Create account")}</button>{@render google()}
          <button class="btn wide" onclick={local}>{t("Continue without an account")}</button>
          <p class="alt">{t("Have an account?")} <button onclick={() => go("signin")}>{t("Sign in")}</button></p>
        {:else if cloud.step === "signup" || cloud.step === "signin"}{@const up = cloud.step === "signup"}
          <h1 class="serif">{up ? t("Create account") : t("Welcome back")}</h1>
          {#if cloud.note}<p class="small say" role="status">{cloud.note}</p>{/if}
          <form class="stack" onsubmit={submit}>{#if up}<label class="field"><span class="lab">{t("Your name")}</span><input class="inp" maxlength="40" autocomplete="name" bind:value={name} /></label>{/if}{@render mailfield()}{@render password(t("Password"), up)}
            {#if cloud.error}<p class="small err" role="alert">{cloud.error}{#if cloud.mail && cloud.mail === email.trim() && !up} <button type="button" onclick={cloud.again}>{t("Send the letter again")}</button>{/if}</p>{/if}
            <button class="btn main wide" disabled={cloud.busy}>{up ? t("Create account") : t("Sign in")}</button>{@render google()}</form>
          {#if up}<p class="alt">{t("Have an account?")} <button onclick={() => go("signin")}>{t("Sign in")}</button></p>{:else}<p class="alt"><button onclick={() => go("forgot")}>{t("Forgot the password?")}</button><span class="grow"></span><button onclick={() => go("signup")}>{t("Create account")}</button></p>{/if}
        {:else if cloud.step === "forgot"}
          <h1 class="serif">{t("A new password")}</h1><p class="lead">{t("We send a link to your email. It opens a page where you choose a new password.")}</p>
          <form class="stack" onsubmit={submit}>{@render mailfield()}{#if cloud.error}<p class="small err" role="alert">{cloud.error}</p>{/if}{#if cloud.note}<p class="small say" role="status">{cloud.note}</p>{/if}<button class="btn main wide" disabled={cloud.busy}>{t("Send the link")}</button></form>
        {:else if cloud.step === "mail"}
          <h1 class="serif">{t("Look into your mailbox")}</h1><p class="lead">{t("A letter is on its way to {email}. The link in it confirms your address and opens your planner.", { email: cloud.mail })}</p>
          {#if cloud.error}<p class="small err" role="alert">{cloud.error}</p>{/if}{#if cloud.note}<p class="small say" role="status">{cloud.note}</p>{/if}
          <button class="btn wide" disabled={cloud.busy} onclick={cloud.again}>{t("Send the letter again")}</button><p class="alt">{t("Confirmed already?")} <button onclick={() => go("signin")}>{t("Sign in")}</button></p>
        {:else if cloud.step === "newpass"}
          <h1 class="serif">{t("Choose a new password")}</h1><form class="stack" onsubmit={submit}>{@render password(t("New password"), true)}{#if cloud.error}<p class="small err" role="alert">{cloud.error}</p>{/if}<button class="btn main wide" disabled={cloud.busy}>{t("Save password")}</button></form>
        {:else}<h1 class="serif">{t("Opening your planner…")}</h1><div class="wait"><i></i></div>{/if}
        {#if error}<p class="small err" role="alert">{error}</p>{/if}
      </div>{/key}
    </div></div>
  </Panel>
</main>

<style>
  main { min-height: 100dvh; display: grid; place-items: center; padding: 24px 16px; } main :global(.panel.welcome) { width: min(424px, 100%); padding: 32px 32px 0; overflow: hidden; overflow: clip; animation: rise .5s var(--ease); } .clipper { transition: height .3s var(--ease); } .steps { padding-bottom: 24px; }
  h1 { font-size: 27px; line-height: 1.18; margin: 12px 0 8px; } h1.big { font-size: 33px; margin-top: 16px; text-wrap: balance; } .lead { color: var(--t2); line-height: 1.45; margin-bottom: 24px; } .wide { width: 100%; min-height: 46px; border-radius: 23px; } .step > .wide + :global(.wide), form :global(.wide + .wide) { margin-top: 8px; } .stack { gap: 16px; margin-top: 16px; } .two { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 8px; } .two .btn { min-height: 44px; border-radius: 22px; }
  .back { display: flex; align-items: center; gap: 6px; min-height: 32px; margin: -8px 0 0 -4px; font-size: 13.5px; font-weight: 550; color: var(--t2); } .pw { position: relative; display: block; } .pw .inp { padding-right: 48px; } .pw .orb { position: absolute; right: 4px; top: 3px; color: var(--t2); } .nt { display: block; margin-top: 8px; }
  .alt { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; margin-top: 16px; font-size: 14px; color: var(--t2); } .alt button, .err button { color: var(--t1); font-weight: 550; min-height: 32px; text-decoration: underline; text-decoration-color: rgb(255 255 255 / .35); text-underline-offset: 3px; } .say { line-height: 1.45; color: var(--mint); margin-top: 12px; } .stack .say, .stack .err { margin: 0; } .err { color: #ffd2c4; font-weight: 550; line-height: 1.45; }
  .foot { display: flex; align-items: center; gap: 4px; margin-top: 24px; padding-top: 12px; margin-bottom: -12px; } .foot :global(.lang) { display: flex; align-items: center; gap: 8px; min-height: 36px; font-size: 13px; font-weight: 550; color: var(--t2); } .foot .btn { margin-right: -10px; } .wait { height: 3px; border-radius: 2px; background: rgb(255 255 255 / .16); overflow: hidden; margin: 20px 0 12px; } .wait i { display: block; height: 100%; width: 40%; border-radius: 2px; background: #f3f2e6; animation: load 1.3s var(--ease-in-out) infinite; } @keyframes load { from { transform: translateX(-100%); } to { transform: translateX(260%); } }
  @media (hover: hover) { .back:hover, .foot :global(.lang:hover) { color: #fff; } } @media (max-width: 760px) { main :global(.panel.welcome) { padding: 28px 22px 0; } h1.big { font-size: 30px; } }
</style>
