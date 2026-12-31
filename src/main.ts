import { mount } from "svelte";
import App from "./App.svelte";
import { store } from "./lib/store.svelte";
import "./styles/fonts.css";
import "./styles/app.css";
import { grain } from "./ui/lit";

grain();
void store.boot();
mount(App, { target: document.getElementById("app")! });
if (import.meta.env.PROD && "serviceWorker" in navigator) addEventListener("load", () => void navigator.serviceWorker.register("./sw.js").catch(() => {}));
