import "../unit/setup";
import { createRequire } from "node:module";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { emptyData, newEntry, newGoal, newHabit, newTask } from "../../src/lib/doc";
import { Away, BUCKET, SupabaseRemote } from "../../src/lib/remote";
import { isNew } from "../../src/lib/rows";
import { type Host, Sync } from "../../src/lib/sync";
import type { Data, Key } from "../../src/lib/types";
import { db } from "../../src/lib/db";
import { keyFrom, type Lock, newSalt, openBytes, seal, sealBytes, unseal } from "../../src/lib/vault";

const { start } = createRequire(import.meta.url)("./stack.cjs") as { start: (o: object) => Promise<any> };
let s: any; const anon = () => createClient(s.url, s.anon, { auth: { persistSession: false, autoRefreshToken: false } });
interface Person { sb: SupabaseClient; id: string } let ann: Person, bob: Person;
async function person(email: string): Promise<Person> { const sb = anon(), r = await sb.auth.signUp({ email, password: "a long password" }); if (r.error) throw r.error; expect(r.data.session).toBeNull(); expect((await sb.auth.signInWithPassword({ email, password: "a long password" })).error?.code).toBe("email_not_confirmed"); await fetch((await s.mailFor(email)).link, { redirect: "manual" }); const l = await sb.auth.signInWithPassword({ email, password: "a long password" }); if (l.error) throw l.error; return { sb, id: l.data.user.id }; }
beforeAll(async () => { s = await start({ port: 54500 }); [ann, bob] = await Promise.all([person("ann@example.com"), person("bob@example.com")]); }, 60_000); afterAll(async () => { await s?.stop(); });

/** One device: its own planner in memory, its own notes about the account. */
let n = 0; class Device implements Host {
  space = `d${++n}/u`; d: Data = emptyData(); key: CryptoKey | null = null; lk: Lock | null = null; sync: Sync; remote: SupabaseRemote; off = false;
  constructor(p: Person) { this.remote = new SupabaseRemote(p.sb, p.id); const r = this.remote, me = this; this.sync = new Sync(this, { pull: (a) => { if (me.off) throw new Away(); return r.pull(a); }, push: (x) => { if (me.off) throw new Away(); return r.push(x); }, upload: (i, f) => r.upload(i, f), download: (i) => r.download(i), remove: (i) => r.remove(i) }); }
  data = () => this.d; adopt = (d: Data) => { this.d = d; }; save = async () => {}; lock = () => (!this.lk ? "" : this.key ? "unlocked" : "locked") as "" | "locked" | "unlocked"; salt = () => this.lk?.salt ?? "";
  vault = async () => (this.lk && this.key ? seal(this.key, this.lk.salt, []) : this.lk); setVault = async (v: Lock | null) => { this.lk = v; this.key = null; this.d = { ...this.d, journal: [] }; };
  seal = async (v: unknown) => { const { iv, data } = await seal(this.key!, this.lk!.salt, v); return { iv, data }; }; open = (v: { iv: string; data: string }) => unseal(this.key!, { salt: "", ...v });
  put(p: Partial<Data>) { const a = this.d; this.d = { ...a, ...p }; this.sync.touched(a, this.d, Object.keys(p) as Key[]); return this; }
  async pass(p: string) { const salt = newSalt(); this.key = await keyFrom(p, salt); this.lk = await seal(this.key, salt, []); }
  async unlock(p: string) { this.key = await keyFrom(p, this.lk!.salt); await unseal(this.key, this.lk!); await this.sync.unlocked(); }
}
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms)), rowsOf = (p: Person, kind = "") => p.sb.from("planner_rows").select("*").match(kind ? { kind } : {});
const titles = (d: Data) => d.tasks.map((t) => t.title).sort();

describe("two accounts", () => {
  test("nobody sees, changes, adds to or removes what belongs to another account", async () => {
    const a = new Device(ann); a.put({ tasks: [newTask({ id: "t-ann", title: "secret of Ann" })], habits: [newHabit({ id: "h", name: "Ann's habit", start: "2026-01-01" })], entries: { "h|2026-12-09": 1 }, goals: [newGoal({ id: "g", title: "Save", type: "money", from: "2026-01-01" })], journal: [{ ...newEntry("2026-12-09"), html: "<p>only mine</p>" }], energy: { "2026-12-09": { v: 80, log: [] } }, mood: { "2026-12-09": 4 }, reports: [{ id: "r", key: "week:2026-12-07", text: "mine", focus: [], updatedAt: "" }] }); await a.sync.run();
    a.put({ tasks: a.d.tasks.map((t) => ({ ...t, title: "secret of Ann, changed" })) }); await a.sync.run(); expect((await rowsOf(ann)).data!.length).toBeGreaterThan(20); expect((await ann.sb.from("planner_history").select("*")).data!.length).toBe(1);
    // SELECT
    expect((await rowsOf(bob)).data).toEqual([]); expect((await bob.sb.from("planner_rows").select("*").eq("user_id", ann.id)).data).toEqual([]); expect((await bob.sb.from("planner_history").select("*")).data).toEqual([]);
    // UPDATE and DELETE find nothing to touch
    expect((await bob.sb.from("planner_rows").update({ body: { hacked: true } }).eq("user_id", ann.id).select()).data).toEqual([]); expect((await bob.sb.from("planner_rows").delete().eq("user_id", ann.id).select()).data).toEqual([]); expect((await bob.sb.from("planner_history").delete().eq("user_id", ann.id).select()).data).toEqual([]);
    // INSERT in someone's name, and giving a row away
    expect((await bob.sb.from("planner_rows").insert({ user_id: ann.id, kind: "tasks", id: "planted", body: {} })).error?.code).toBe("42501"); expect((await bob.sb.from("planner_history").insert({ user_id: ann.id, kind: "tasks", id: "planted", body: {}, edited_at: new Date().toISOString() })).error?.code).toBe("42501");
    await bob.sb.from("planner_rows").insert({ kind: "tasks", id: "t-ann", body: { title: "Bob's own" } }); expect((await bob.sb.from("planner_rows").update({ user_id: ann.id }).eq("id", "t-ann")).error?.code).toBe("42501");
    // the saving function works for the caller only, even with the same ids
    expect((await bob.sb.rpc("planner_push", { rows: [{ kind: "tasks", id: "t-ann", body: { title: "x" }, base: 0, user_id: ann.id }] })).data[0].conflict).toBe(true); expect((await rowsOf(ann, "tasks")).data!.map((r: any) => r.body.title)).toEqual(["secret of Ann, changed"]); await bob.sb.from("planner_rows").delete().eq("id", "t-ann");
    // without signing in
    expect((await anon().from("planner_rows").select("*")).error?.code).toBe("42501"); expect((await anon().rpc("planner_push", { rows: [] })).error).toBeTruthy(); expect((await anon().rpc("planner_delete_account")).error).toBeTruthy();
  }, 30_000);
  test("files belong to their owner", async () => {
    const f = new Blob(["photo of Ann"], { type: "image/png" }), at = `${ann.id}/f1`; expect((await ann.sb.storage.from(BUCKET).upload(at, f)).error).toBeNull(); expect(await (await ann.sb.storage.from(BUCKET).download(at)).data!.text()).toBe("photo of Ann");
    expect((await bob.sb.storage.from(BUCKET).download(at)).data).toBeNull(); expect((await bob.sb.storage.from(BUCKET).upload(at, f, { upsert: true })).error).toBeTruthy(); expect((await bob.sb.storage.from(BUCKET).upload(`${ann.id}/f2`, f)).error).toBeTruthy(); expect((await bob.sb.storage.from(BUCKET).remove([at])).data).toEqual([]); expect((await bob.sb.storage.from(BUCKET).list(ann.id)).data).toEqual([]); expect((await anon().storage.from(BUCKET).download(at)).data).toBeNull(); expect(await (await ann.sb.storage.from(BUCKET).download(at)).data!.text()).toBe("photo of Ann");
    expect(s.sql("select count(*) from pg_tables t where schemaname = 'public' and not rowsecurity")).toBe("0"); expect(s.sql("select string_agg(distinct cmd, ',' order by cmd) from pg_policies where tablename = 'planner_rows'")).toBe("DELETE,INSERT,SELECT,UPDATE"); expect(s.sql("select string_agg(distinct cmd, ',' order by cmd) from pg_policies where tablename = 'objects' and policyname like 'planner files%'")).toBe("DELETE,INSERT,SELECT,UPDATE");
  }, 30_000);
});
describe("two devices of one account", () => {
  let one: Device, two: Device; beforeAll(async () => { const p = await person("cat@example.com"); one = new Device(p); two = new Device(p); });
  test("a new account is empty and stays the same planner on both", async () => { expect(await one.sync.first()).toBe(0); expect(isNew(one.d)).toBe(true); one.put({ tasks: [newTask({ id: "a", title: "A", date: "2026-12-09" })], settings: { ...one.d.settings, name: "Cat", currency: "EUR" } }); await one.sync.run(); expect(await two.sync.first()).toBeGreaterThan(5); expect(two.d).toEqual(one.d); expect(await two.sync.pending()).toBe(0); });
  test("nothing is sent twice", async () => { const before = +s.sql("select max(rev) from public.planner_rows"); await one.sync.run(); await two.sync.run(); await one.sync.run(); expect(+s.sql("select max(rev) from public.planner_rows")).toBe(before); });
  test("changes made apart without a connection are both kept", async () => {
    one.off = two.off = true; one.put({ tasks: [...one.d.tasks.map((t) => ({ ...t, title: "A, renamed" })), newTask({ id: "b", title: "B" })] }); two.put({ tasks: [...two.d.tasks.map((t) => ({ ...t, doneOn: "2026-12-09" })), newTask({ id: "c", title: "C" })], mood: { "2026-12-09": 5 } }); await expect(one.sync.run()).rejects.toThrow(Away); expect(await one.sync.pending()).toBe(2);
    one.off = two.off = false; await one.sync.run(); await two.sync.run(); await one.sync.run(); for (const d of [one.d, two.d]) { expect(titles(d)).toEqual(["A, renamed", "B", "C"]); expect(d.tasks.find((t) => t.id === "a")!.doneOn).toBe("2026-12-09"); expect(d.mood["2026-12-09"]).toBe(5); } expect(await one.sync.pending() + await two.sync.pending()).toBe(0);
  });
  test("the same place changed twice: the later one stays, wherever it arrives first", async () => { one.put({ tasks: one.d.tasks.map((t) => (t.id === "b" ? { ...t, title: "earlier" } : t)) }); await wait(20); two.put({ tasks: two.d.tasks.map((t) => (t.id === "b" ? { ...t, title: "later" } : t)) }); await two.sync.run(); await one.sync.run(); await two.sync.run(); expect(one.d.tasks.find((t) => t.id === "b")!.title).toBe("later"); expect(two.d.tasks.find((t) => t.id === "b")!.title).toBe("later"); });
  test("removing goes across, but never takes a newer change with it", async () => { one.put({ tasks: one.d.tasks.filter((t) => t.id !== "c") }); await one.sync.run(); await two.sync.run(); expect(titles(two.d)).not.toContain("C"); one.put({ tasks: one.d.tasks.filter((t) => t.id !== "b") }); two.put({ tasks: two.d.tasks.map((t) => (t.id === "b" ? { ...t, title: "still needed" } : t)) }); await one.sync.run(); await two.sync.run(); await one.sync.run(); expect(titles(one.d)).toContain("still needed"); expect(titles(two.d)).toContain("still needed"); });
  test("one day keeps one entry with the words of both", async () => { one.put({ journal: [{ ...newEntry("2026-12-10"), html: "<p>morning</p>" }] }); await wait(5); two.put({ journal: [{ ...newEntry("2026-12-10"), html: "<p>evening</p>", tags: ["x"] }] }); await Promise.all([one.sync.run(), two.sync.run()]); for (let i = 0; i < 2; i++) { await one.sync.run(); await two.sync.run(); } for (const d of [one.d, two.d]) { const l = d.journal.filter((j) => j.date === "2026-12-10"); expect(l.length).toBe(1); expect(l[0]!.html).toContain("morning"); expect(l[0]!.html).toContain("evening"); expect(l[0]!.tags).toEqual(["x"]); } expect(one.d.journal).toEqual(two.d.journal); });
  test("a journal with a passcode is unreadable in the account, and opens on the other device", async () => {
    const file = new TextEncoder().encode("a voice"); await db.put("files", { [`${one.space}/v1`]: { type: "audio/webm;codecs=opus", data: file.buffer } }); one.put({ attachments: [{ id: "v1", kind: "voice", type: "audio/webm;codecs=opus", size: 7, createdAt: "" }] }); await one.sync.run(); expect((await two.remote.download("v1"))!.iv).toBeUndefined();
    one.put({ journal: one.d.journal.map((j) => ({ ...j, title: "a quiet secret" })) }); await one.sync.run(); await one.pass("green tea"); const sb = await sealBytes(one.key!, file); await db.put("files", { [`${one.space}/v1`]: { type: "audio/webm;codecs=opus", data: sb.data, iv: sb.iv } }); await one.sync.run();
    const dump = s.sql("select coalesce(string_agg(body::text, ' '), '') from (select body from public.planner_rows union all select body from public.planner_history) x"); expect(dump.includes("quiet secret")).toBe(false); expect(dump.includes("morning")).toBe(false); expect([...s.bytes.values()].map((x: any) => x.data.toString()).join()).not.toContain("a voice");
    await two.sync.run(); expect(two.lock()).toBe("locked"); expect(two.d.journal).toEqual([]); two.put({ tasks: [...two.d.tasks, newTask({ id: "while", title: "while locked" })] }); await two.sync.run(); await one.sync.run(); expect(one.d.journal.length).toBe(1); expect(titles(one.d)).toContain("while locked");
    await two.unlock("green tea"); expect(two.d.journal).toEqual(one.d.journal); const f = (await two.remote.download("v1"))!; expect(new TextDecoder().decode(await openBytes(two.key!, f.iv!, f.data))).toBe("a voice"); expect(await two.sync.pending()).toBe(0);
    two.put({ journal: two.d.journal.map((j) => ({ ...j, title: "from two" })) }); await two.sync.run(); await one.sync.run(); expect(one.d.journal[0]!.title).toBe("from two");
    one.lk = one.key = null; await one.sync.run(); await two.sync.run(); expect(two.lock()).toBe(""); expect(two.d.journal).toEqual(one.d.journal); expect(two.d.journal.length).toBe(1);
  }, 30_000);
  test("a large planner arrives whole, in pages", async () => { const p = await person("big@example.com"), a = new Device(p), b = new Device(p), entries: Record<string, number> = {}; for (let i = 0; i < 2400; i++) entries[`h${i % 8}|${new Date(Date.UTC(2025, 0, 1) + Math.floor(i / 8) * 864e5).toISOString().slice(0, 10)}`] = 1; a.put({ habits: Array.from({ length: 8 }, (_, i) => newHabit({ id: "h" + i, name: "h" + i, start: "2025-01-01" })), entries }); await a.sync.run(); await b.sync.first(); expect(Object.keys(b.d.entries).length).toBe(2400); expect(b.d).toEqual(a.d); expect(await b.sync.pending()).toBe(0); }, 40_000);
  test("a row this version cannot read stays in the account", async () => { const p = await person("odd@example.com"), a = new Device(p); await p.sb.from("planner_rows").insert({ kind: "tasks", id: "future", body: { shape: "unknown" } }); await a.sync.first(); a.put({ tasks: [newTask({ id: "x", title: "X" })] }); await a.sync.run(); expect((await rowsOf(p, "tasks")).data!.find((r: any) => r.id === "future")!.body).toEqual({ shape: "unknown" }); });
  test("history keeps the last ten versions", async () => { for (let i = 0; i < 14; i++) { one.put({ mood: { "2026-12-01": (i % 5) + 1 } }); await one.sync.run(); } expect(+s.sql("select max(c) from (select count(*) c from public.planner_history group by user_id, kind, id) x")).toBeLessThanOrEqual(10); }, 30_000);
});
test("a deleted account leaves nothing behind", async () => { const p = await person("gone@example.com"), a = new Device(p); a.put({ tasks: [newTask({ title: "x" })] }); await a.sync.run(); await a.remote.upload("f", { type: "image/png", data: new ArrayBuffer(4) }); await a.remote.removeAll(); expect((await p.sb.rpc("planner_delete_account")).error).toBeNull(); expect(s.sql(`select (select count(*) from auth.users where id='${p.id}') + (select count(*) from public.planner_rows where user_id='${p.id}') + (select count(*) from public.planner_history where user_id='${p.id}') + (select count(*) from storage.objects where name like '${p.id}/%')`)).toBe("0"); expect((await anon().auth.signInWithPassword({ email: "gone@example.com", password: "a long password" })).error?.code).toBe("invalid_credentials"); expect(+s.sql("select count(*) from auth.users")).toBeGreaterThan(2); });
