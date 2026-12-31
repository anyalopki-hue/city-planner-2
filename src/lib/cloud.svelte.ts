import type { AuthError, SupabaseClient, User } from "@supabase/supabase-js";
import { db, disk } from "./db";
import { lang, t } from "./i18n.svelte";
import { Away, SupabaseRemote } from "./remote";
import { type Counts, counts, isNew, together } from "./rows";
import { store } from "./store.svelte";
import { type FileRow, type Host, Sync } from "./sync";

const URL_ = (import.meta.env.VITE_SUPABASE_URL ?? "").trim().replace(/\/+$/, ""), KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? "").trim();
/** Accounts exist only when the build was given the address of a Supabase project. Without it nothing here pretends to be a cloud. */
export const connected = !!URL_ && !!KEY;
export type Step = "" | "choose" | "signup" | "signin" | "forgot" | "mail" | "newpass" | "opening";
export type SaveState = "saved" | "saving" | "offline" | "error";
export interface Account { id: string; email: string; google: boolean }
const page = () => location.origin + location.pathname;
const isAway = (e: unknown) => e instanceof Away || (e as { name?: string })?.name === "AuthRetryableFetchError" || (e as { status?: number })?.status === 0;

/** What went wrong, in words that say what to do. */
export function why(e: unknown): string {
  if (isAway(e)) return t("There is no connection to the server. Try again in a moment."); const c = (e as AuthError)?.code ?? "";
  const m: Record<string, string> = { invalid_credentials: "This email and password do not fit together.", email_not_confirmed: "Confirm your email first: the link is in the letter we sent.", user_already_exists: "There is an account with this email already. Sign in instead.", email_exists: "There is an account with this email already. Sign in instead.", weak_password: "This password is too easy to guess. Take at least eight characters.", same_password: "This is the password you already have.", over_email_send_rate_limit: "A letter was just sent. Wait a minute before the next one.", over_request_rate_limit: "Too many tries. Wait a minute.", email_address_invalid: "This does not look like an email address.", validation_failed: "This does not look like an email address.", signup_disabled: "New accounts are closed at the moment.", otp_expired: "This link is no longer valid. Ask for a new one.", flow_state_not_found: "Open the link in the browser where you asked for it, or sign in with your password.", bad_code_verifier: "Open the link in the browser where you asked for it, or sign in with your password.", reauthentication_needed: "Sign in again to change this." };
  return t(m[c] ?? "This did not work. Try again in a moment.");
}

class Cloud {
  user = $state<Account | null>(null); step = $state<Step>(""); /** Said above the form. */ note = $state(""); error = $state(""); mail = $state(""); busy = $state(false); google = $state(false);
  state = $state<SaveState>("saved"); savedAt = $state<number | null>(null); tooLarge = $state(0);
  private sb: SupabaseClient | null = null; private sync: Sync | null = null; private remote: SupabaseRemote | null = null; private timer = 0; private slow = 0; private leaving = false; private tries = 0;

  private async client(): Promise<SupabaseClient> {
    if (this.sb) return this.sb; const { createClient } = await import("@supabase/supabase-js");
    const sb = (this.sb = createClient(URL_, KEY, { auth: { storageKey: "planner2/auth", flowType: "pkce", detectSessionInUrl: false, persistSession: true, autoRefreshToken: true } }));
    // Signed out elsewhere, or the session was ended by the server. What is not sent yet stays on this device and opens again only for the same account.
    sb.auth.onAuthStateChange((event) => { if (event === "SIGNED_OUT" && !this.leaving && this.user) setTimeout(() => this.ended(), 0); }); return sb;
  }
  /** Runs once when the page opens. */
  async boot() {
    const back = connected ? this.fromLink() : null; if (back) { this.step = "opening"; store.ready = true; } if (!back && disk.get("mode") !== "cloud") return void (await store.boot());
    if (back) { if (await back.catch((e) => { this.note = ""; this.error = why(e); this.step = "signin"; return false; })) return void (store.ready = true); if (disk.get("mode") !== "cloud") return void (store.ready = true); }
    let a: Account | null = null; try { a = JSON.parse(disk.get("account") ?? "null") as Account | null; } catch { /* unreadable */ }
    if (connected && a?.id) { if (!this.error) this.step = "opening"; await this.enter(a).catch((e) => { this.error = why(e); this.step = "signin"; }); } else disk.drop("mode"); store.ready = true;
  }
  /** Links from letters and from Google come back to this page with a one-time code in the address. */
  private fromLink(): Promise<boolean> | null {
    const q = new URLSearchParams(location.search), h = new URLSearchParams(location.hash.replace(/^#\/?/, "")), code = q.get("code"), hash = q.get("token_hash"), type = q.get("type") ?? q.get("auth") ?? "", bad = q.get("error_code") ?? h.get("error_code") ?? q.get("error") ?? h.get("error");
    if (!code && !hash && !bad) return null; history.replaceState(null, "", page()); store.screen = "today"; store.focusId = "";
    return (async () => {
      if (bad) { if (bad === "access_denied") { this.step = "choose"; return true; } throw { code: bad === "otp_expired" ? "otp_expired" : "x" }; } const sb = await this.client();
      if (hash) { const { error } = await sb.auth.verifyOtp({ token_hash: hash, type: type as "email" | "recovery" | "email_change" }); if (error) throw error; }
      else { const { error } = await sb.auth.exchangeCodeForSession(code!); if (error) { if (type === "confirm" && !isAway(error)) { this.note = t("Your email is confirmed. Sign in to open your planner."); this.step = "signin"; return true; } throw error; } }
      const u = (await sb.auth.getUser()).data.user; if (!u) throw { code: "otp_expired" }; if (type === "recovery") { this.user = this.of(u); this.step = "newpass"; return true; } this.step = "opening"; await this.enter(this.of(u), u); return true;
    })();
  }
  private of = (u: User): Account => ({ id: u.id, email: u.email ?? "", google: (u.app_metadata?.providers as string[] | undefined)?.includes("google") ?? false });

  // ————— signing in and up —————
  go(step: Step) { this.step = step; this.error = this.note = ""; if (connected && (step === "choose" || step === "signin" || step === "signup")) void this.look(); }
  /** Google is offered only when the project has it switched on. */
  private async look() { if (this.google) return; try { const r = await fetch(`${URL_}/auth/v1/settings`, { headers: { apikey: KEY } }); if (r.ok) this.google = !!((await r.json()) as { external?: { google?: boolean } }).external?.google; } catch { /* offline: the button stays away */ } }
  private async attempt(fn: (sb: SupabaseClient) => Promise<void>) { if (this.busy) return; this.busy = true; this.error = this.note = ""; try { await fn(await this.client()); } catch (e) { this.error = why(e); if (this.step === "opening") this.step = "signin"; } finally { this.busy = false; } }
  signUp = (email: string, password: string, name: string) => this.attempt(async (sb) => {
    const { data, error } = await sb.auth.signUp({ email, password, options: { emailRedirectTo: page() + "?auth=confirm", data: { name, lang: lang() } } }); if (error) throw error; this.mail = email;
    if (data.session && data.user) { this.step = "opening"; await this.enter(this.of(data.user), data.user); } else this.step = "mail";
  });
  signIn = (email: string, password: string) => this.attempt(async (sb) => { const { data, error } = await sb.auth.signInWithPassword({ email, password }); if (error) { if (error.code === "email_not_confirmed") this.mail = email; throw error; } this.step = "opening"; await this.enter(this.of(data.user), data.user); });
  withGoogle = () => this.attempt(async (sb) => { const { error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: page() + "?auth=google" } }); if (error) throw error; });
  again = () => this.attempt(async (sb) => { const { error } = await sb.auth.resend({ type: "signup", email: this.mail, options: { emailRedirectTo: page() + "?auth=confirm" } }); if (error) throw error; this.note = t("Sent once more."); });
  forgot = (email: string) => this.attempt(async (sb) => { const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: page() + "?auth=recovery" }); if (error) throw error; this.note = t("If there is an account with this email, a letter with a link is on its way."); });
  newPassword = (password: string) => this.attempt(async (sb) => { const { error } = await sb.auth.updateUser({ password }); if (error && error.code !== "same_password") throw error; this.step = "opening"; await this.enter(this.user!); store.say(t("Your new password is saved")); });
  async change(v: { password?: string; email?: string }): Promise<string> { try { const { error } = await (await this.client()).auth.updateUser(v, { emailRedirectTo: page() + "?auth=confirm" }); return error ? why(error) : ""; } catch (e) { return why(e); } }

  // ————— the open account —————
  private host(space: string): Host { return { space, data: () => store.data, adopt: (d) => store.adopt(d), save: () => store.save(), lock: () => store.lock, salt: store.salt, vault: store.vault, setVault: (v) => store.setVault(v), seal: store.sealRow, open: store.openRow }; }
  private async enter(a: Account, u?: User) {
    const space = `u/${a.id}`, here = (await db.get("kv", `${space}/settings`).catch(() => undefined)) !== undefined || !!disk.get(`${space}/pending`); this.leaving = false;
    const remote = new SupabaseRemote(await this.client(), a.id); this.sync?.stop(); this.remote = remote;
    if (here) { await store.open("cloud", space, false); this.sync = new Sync(this.host(space), remote); await this.sync.pending(); }
    else {
      // The first time on this device: nothing is shown before the account has answered, so an empty planner is never mistaken for the real one.
      await store.open("cloud", space, false); const s = (this.sync = new Sync(this.host(space), remote)); let n = 0; try { n = await s.first(); } catch (e) { s.stop(); store.forget(); await store.erasePlanner(space); throw e; }
      if (!n) { const name = String(u?.user_metadata?.name ?? u?.user_metadata?.full_name ?? "").slice(0, 80); store.adopt({ ...store.data, settings: { ...store.data.settings, name, lang: lang() } }); }
    }
    this.user = a; disk.set("account", JSON.stringify(a)); disk.set("mode", "cloud"); store.link = { touched: (b, c, k) => this.sync?.touched(b, c, k), changed: () => this.soon(), fetch: (id) => this.fetch(id), unlocked: () => this.sync!.unlocked() };
    store.begin("cloud", !here); this.step = ""; this.note = this.error = ""; void navigator.storage?.persist?.().catch(() => false); if (!location.hash.startsWith("#/")) store.go("today"); this.watch(); void this.round();
    if (!disk.get(`asked/${a.id}`)) { const own = await store.peekOwn(); if (own && !isNew(own.data)) this.offer = counts(own.data); }
  }
  /** What the planner without an account holds, while the question about bringing it over is open. */
  offer = $state<Counts | null>(null);
  private fetch = async (id: string): Promise<FileRow | null> => { try { return (await this.sync?.fetch(id)) ?? null; } catch { return null; } };
  private on: (() => void) | null = null;
  private watch() {
    this.on?.(); const now = () => { if (!document.hidden) void this.round(); }, off = () => (this.state = "offline"); addEventListener("online", now); addEventListener("offline", off); addEventListener("focus", now); document.addEventListener("visibilitychange", now); this.slow = window.setInterval(now, 45_000);
    this.on = () => { removeEventListener("online", now); removeEventListener("offline", off); removeEventListener("focus", now); document.removeEventListener("visibilitychange", now); clearInterval(this.slow); clearTimeout(this.timer); this.on = null; };
  }
  /** Changes are gathered for a moment, so quick ticks go together. */
  private soon(ms = 900) { if (!this.sync) return; if (this.state !== "offline") this.state = "saving"; clearTimeout(this.timer); this.timer = window.setTimeout(() => void this.round(), ms); }
  async round(): Promise<boolean> {
    const s = this.sync; if (!s || this.leaving) return false; clearTimeout(this.timer); if (navigator.onLine === false) { this.state = "offline"; return false; }
    try { const { data, error } = await this.sb!.auth.getSession(); if (!data.session) { if (error && isAway(error)) throw error; this.ended(); return false; } await s.run(); if (s !== this.sync) return false; this.tooLarge = s.left; this.state = "saved"; this.savedAt = Date.now(); this.tries = 0; return true; }
    catch (e) { if (s !== this.sync) return false; this.state = isAway(e) ? "offline" : "error"; if (!isAway(e)) console.warn("Sync:", (e as Error).message); this.timer = window.setTimeout(() => void this.round(), Math.min(120_000, 4000 * 2 ** this.tries++)); return false; }
  }
  private close() { this.sync?.stop(); this.sync = this.remote = null; this.on?.(); this.user = null; this.offer = null; this.state = "saved"; this.savedAt = null; this.tooLarge = 0; }
  /** The session is over without a word from here. */
  private ended() { if (!this.sync) return; this.close(); disk.drop("account"); store.leave(); this.go("signin"); this.note = t("Please sign in again. What you changed on this device is still here."); }
  /** Leaves the account and takes its planner off this device. Says no when something has not reached the account yet. */
  async signOut(force = false): Promise<"done" | "unsaved"> {
    const s = this.sync, id = this.user?.id; if (!s || !id) return "done"; if (!force) { await store.save(); const ok = await this.round(); if (!ok || (await s.pending())) return "unsaved"; }
    this.leaving = true; const sb = this.sb!; this.close(); disk.drop("account"); disk.drop("mode"); disk.drop("focus"); await sb.auth.signOut({ scope: "local" }).catch(() => {}); this.dropSession(); store.forget(); await store.erasePlanner(`u/${id}`); this.step = ""; this.leaving = false; return "done";
  }
  /** Without a connection the client keeps the session, so it is taken away by hand. */
  private dropSession() { try { for (const k of Object.keys(localStorage)) if (k.startsWith("planner2/auth")) localStorage.removeItem(k); } catch { /* nothing is stored */ } void this.sb?.auth.stopAutoRefresh(); this.sb = null; }
  /** The demo is another planner; what is open now is finished and closed first. */
  async demo() { if (this.sync) { await store.save(); await this.round(); this.close(); } await store.start("demo"); }
  /** Out of the demo: back to the account that is signed in here, or to the first screen. */
  async home() { store.leave(); let a: Account | null = null; try { a = JSON.parse(disk.get("account") ?? "null") as Account | null; } catch { /* unreadable */ } if (connected && a?.id) { this.step = "opening"; await this.enter(a).catch((e) => { this.error = why(e); this.step = "signin"; }); } else this.step = ""; }
  async signOutElsewhere(): Promise<string> { const { error } = await this.sb!.auth.signOut({ scope: "others" }); return error ? why(error) : ""; }
  /** Files, rows, history and the sign-in itself. There is no way back. */
  async deleteAccount(): Promise<string> { try { this.sync?.stop(); await this.remote!.removeAll(); const { error, status } = await this.sb!.rpc("planner_delete_account"); if (error) throw status ? error : new Away(error.message); disk.drop(`asked/${this.user!.id}`); await this.signOut(true); this.note = ""; store.say(t("Your account and everything in it is deleted")); return ""; } catch (e) { if (this.user) { this.sync = new Sync(this.host(`u/${this.user.id}`), this.remote!); void this.round(); } return why(e); } }

  // ————— bringing a planner over —————
  later() { if (this.user) disk.set(`asked/${this.user.id}`, "1"); this.offer = null; }
  /** Copies the planner of this device into the account. It is taken off the device only when asked, and only after the account has everything. */
  async bring(keep: boolean, pass = ""): Promise<string> {
    const own = await store.peekOwn(pass); if (!own) return t("There is no planner without an account on this device."); if (own.wrong) return t("This passcode does not fit."); if (own.sealed && !pass) return t("Give the passcode of the journal, so that it can come along.");
    if (store.lock === "locked") return t("Open the journal with your passcode first."); const empty = isNew(store.data), name = store.s.name;
    const from = own.sealed ? (await db.get<{ salt: string }>("kv", "own/journal"))!.salt : ""; for (const a of own.data.attachments) { const b = await store.ownFile(a.id, pass, from); if (b) await store.takeFile(a.id, b); }
    const next = together(store.data, own.data, empty); store.replace({ ...next, settings: { ...next.settings, name: next.settings.name || name, lang: lang() } }, ""); if (own.sealed && !store.lock) await store.setPasscode(pass);
    const all = (await this.round()) && !(await this.sync!.pending()) && !this.tooLarge; if (!keep) { if (!all) { this.later(); return t("Your planner is copied, but not everything has reached the account yet. The copy on this device stays."); } await store.erasePlanner("own"); } this.later(); return "";
  }
}
export const cloud = new Cloud();
