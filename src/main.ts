import { mount } from "svelte";
import App from "./App.svelte";
import { cloud } from "./lib/cloud.svelte";
import "./styles/fonts.css";
import "./styles/app.css";
import { grain } from "./ui/lit";

grain();
void cloud.boot();
mount(App, { target: document.getElementById("app")! });
if (import.meta.env.PROD && "serviceWorker" in navigator) addEventListener("load", () => void navigator.serviceWorker.register("./sw.js").catch(() => {}));
/** For checks only; the published build leaves this out. */
if (import.meta.env.DEV || import.meta.env.MODE === "test") void Promise.all([import("./lib/store.svelte"), import("./ui/overlay.svelte")]).then(([a, b]) => Object.assign(window, { store: a.store, overlays: b.overlays, cloud }));
