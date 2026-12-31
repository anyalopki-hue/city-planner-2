<script lang="ts">
  import { t } from "../lib/i18n.svelte";
  import { overlays } from "../ui/overlay.svelte";
  import Sheet from "../ui/Sheet.svelte";
  const a = overlays.asking!, answer = (x: "save" | "drop" | "stay") => overlays.answer(x);
</script>
<Sheet title={a.ready ? t("Save the changes?") : t("Leave without saving?")} center width={360} alone onclose={() => answer("stay")}>
  <p class="dim">{a.ready ? t("Something here has not been saved yet.") : t("It has no name yet, so it cannot be saved.")}</p>
  <div class="acts">{#if a.ready}<button class="btn main" data-focus onclick={() => answer("save")}>{t("Save")}</button><button class="btn" onclick={() => answer("drop")}>{t("Do not save")}</button>{:else}<button class="btn main" data-focus onclick={() => answer("stay")}>{t("Keep editing")}</button><button class="btn" onclick={() => answer("drop")}>{t("Leave")}</button>{/if}</div>
</Sheet>
<style>.acts { display: grid; gap: 9px; margin-top: 20px; } .acts .btn { min-height: 44px; border-radius: 22px; }</style>
