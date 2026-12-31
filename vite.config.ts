import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig, type Plugin } from "vitest/config";

/** Writes the service worker with the list of files this build made. */
const offline = (): Plugin => ({
  name: "offline", apply: "build",
  generateBundle(_, bundle) {
    const files = Object.keys(bundle).filter((f) => f.startsWith("assets/") && !/(greek|vietnamese)/.test(f)).map((f) => "./" + f).sort();
    const code = readFileSync("src/sw.js", "utf8"), version = createHash("sha256").update(files.join() + code + readFileSync("index.html", "utf8")).digest("hex").slice(0, 10);
    this.emitFile({ type: "asset", fileName: "sw.js", source: code.replace("__CORE__", JSON.stringify(["./", "./manifest.webmanifest", "./icon-192.png", ...files])).replace("__VERSION__", version) });
  },
});
/** Only the public key may ever reach a page. A key with full rights stops the build before it can be published. */
const publicKeyOnly = (): Plugin => ({
  name: "public-key-only",
  configResolved(c) {
    const k = String(c.env.VITE_SUPABASE_ANON_KEY ?? ""); let role = ""; try { role = JSON.parse(Buffer.from(k.split(".")[1] ?? "", "base64url").toString()).role ?? ""; } catch { /* the newer keys are not tokens */ }
    if (k.startsWith("sb_secret_") || (role && role !== "anon")) throw new Error("VITE_SUPABASE_ANON_KEY holds a secret key. Use the publishable (anon) key: everyone who opens the page can read it.");
  },
});
export default defineConfig({
  plugins: [svelte(), offline(), publicKeyOnly()],
  base: "./",
  build: { target: "safari16.4", assetsInlineLimit: 2048 },
  test: { include: [process.env.CLOUD ? "tests/cloud/**/*.test.ts" : "tests/unit/**/*.test.ts"] },
});
