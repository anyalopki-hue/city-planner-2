import { db } from "./db";
import { normalize } from "./doc";
import { type Base, type Bases, join, type Kind, merge, oneEntryADay, type Rows, same, split } from "./rows";
import { type Data, type JournalEntry, type Key, KEYS } from "./types";
import type { Lock } from "./vault";

export interface Row { kind: string; id: string; body: unknown | null; edited_at: string; rev: number }
export interface Change { kind: Kind; id: string; body: unknown | null; base: number; edited_at: string }
export interface Answer { kind: string; id: string; rev: number; conflict?: boolean; body?: unknown | null; edited_at?: string }
export interface FileRow { type: string; data: ArrayBuffer; iv?: Uint8Array<ArrayBuffer> }
/** The account's side. */
export interface Remote { pull(after: number): Promise<Row[]>; push(rows: Change[]): Promise<Answer[]>; upload(id: string, f: FileRow): Promise<void>; download(id: string): Promise<FileRow | null>; remove(ids: string[]): Promise<void> }
/** The planner that is open. */
export interface Host {
  space: string; data(): Data; adopt(d: Data): void; save(): Promise<void>;
  lock(): "" | "locked" | "unlocked"; /** The mark of the passcode in use, "" without one. */ salt(): string; vault(): Promise<Lock | null>; setVault(v: Lock | null): Promise<void>;
  seal(v: unknown): Promise<{ iv: string; data: string }>; open(v: { iv: string; data: string }): Promise<unknown>;
}
interface Meta { cursor: number; stamps: Record<string, string>; /** File id → how it was sent. */ sent: Record<string, string> }
type Raw = Record<string, unknown>;
const isObj = (v: unknown): v is Raw => !!v && typeof v === "object" && !Array.isArray(v), CHUNK = 300;
const known = new Set<string>([...KEYS, "vault"]);

/** Keeps the open planner and the account the same. Nothing is queued: what has to be sent is always the difference between the planner and the last version the account is known to hold, so nothing is sent twice and nothing is forgotten. */
export class Sync {
  private base: Bases = {}; private meta: Meta = { cursor: 0, stamps: {}, sent: {} }; private held: Record<string, Row> = {}; private aside: Rows | null = null;
  private clean: Partial<Record<Key, unknown>> = {}; private cleanSalt = ""; private loaded = false; private written = new Set<Kind>(); private refused = new Set<string>(); private stopped = false;
  constructor(private host: Host, private remote: Remote) {}
  stop() { this.stopped = true; }
  private k = (x: string) => `${this.host.space}/sync/${x}`;

  private async load() {
    if (this.loaded) return; const m = await db.get<Meta>("kv", this.k("meta")); if (m) this.meta = m; this.held = (await db.get<Record<string, Row>>("kv", this.k("held"))) ?? {};
    this.aside = (await db.get<Rows>("kv", this.k("aside"))) ?? null; for (const k of [...KEYS, "vault"] as Kind[]) if (k !== "journal") this.base[k] = (await db.get<Record<string, Base>>("kv", this.k("base/" + k))) ?? {}; await this.loadJournal(); this.loaded = true;
  }
  private async loadJournal() { const b = await db.get<unknown>("kv", this.k("base/journal")); if (isObj(b) && typeof b.salt === "string" && typeof b.iv === "string") { this.base.journal = undefined; if (this.host.lock() === "unlocked" && b.salt === this.host.salt()) try { this.base.journal = (await this.host.open(b as unknown as Lock)) as Record<string, Base>; } catch { this.base.journal = {}; } } else this.base.journal = (b as Record<string, Base>) ?? {}; }
  /** What the account holds is written down only after the planner itself, so a stop in between can at worst repeat a step. */
  private async keep() {
    await this.host.save(); const out: Raw = { [this.k("meta")]: this.meta, [this.k("held")]: this.held };
    for (const k of [...this.written]) { const b = this.base[k]; if (k === "journal" && this.host.lock() === "locked" && b && Object.keys(b).length) continue; this.written.delete(k); if (b) out[this.k("base/" + k)] = k === "journal" && this.host.lock() === "unlocked" ? { salt: this.host.salt(), ...(await this.host.seal(b)) } : b; } if (!this.stopped) await db.put("kv", out);
  }
  /** Remembers when each row was changed here; two devices that changed the same place are settled by time. */
  touched(before: Data, after: Data, keys: Key[]) { const at = new Date().toISOString(); for (const k of keys) { const a = split(k, before[k]), b = split(k, after[k]); for (const id of new Set([...Object.keys(a), ...Object.keys(b)])) if (a[id] !== b[id] && (!isObj(a[id]) || !isObj(b[id]) || !("v" in (a[id] as Raw)) || (a[id] as Raw).v !== (b[id] as Raw).v)) this.meta.stamps[`${k}|${id}`] = at; } }

  private async changes(): Promise<Change[]> {
    const d = this.host.data(), out: Change[] = [], salt = this.host.salt(), vb = this.base.vault!.lock, now = new Date().toISOString();
    if (salt !== ((vb?.body as Lock | null)?.salt ?? "")) out.push({ kind: "vault", id: "lock", body: await this.host.vault(), base: vb?.rev ?? 0, edited_at: now });
    // Another passcode means that every entry has to go out once more, even though its words are the same.
    if (this.cleanSalt !== salt) { delete this.clean.journal; this.cleanSalt = salt; }
    for (const k of KEYS) {
      if (d[k] === this.clean[k] || (k === "journal" && this.host.lock() === "locked")) continue; const rows = split(k, d[k]), base = (this.base[k] ??= {}), n = out.length, at = (id: string) => this.meta.stamps[`${k}|${id}`] ?? now;
      for (const id in rows) { const b = base[id]; if (b && !b.odd && same(rows[id], b.body) && (k !== "journal" || (b as { salt?: string }).salt === salt)) continue; out.push({ kind: k, id, body: rows[id], base: b?.rev ?? 0, edited_at: at(id) }); }
      for (const id in base) if (!(id in rows) && base[id]!.body !== null && !base[id]!.odd) out.push({ kind: k, id, body: null, base: base[id]!.rev, edited_at: at(id) });
      if (out.length === n) this.clean[k] = d[k];
    }
    return out;
  }
  pending = async () => { await this.load(); return (await this.changes()).length; };

  /** Takes rows of the account into the open planner. Everything slow is done first; the planner itself is read, merged and replaced in one step, so typing meanwhile is never lost. */
  private async apply(rows: Row[]) {
    const vault = rows.find((r) => r.kind === "vault"); if (vault) await this.applyVault(vault); const locked = this.host.lock() === "locked", ready: (Row & { salt?: string; bad?: boolean })[] = [];
    for (const r of rows) {
      if (!known.has(r.kind) || r.kind === "vault") continue; if (r.kind !== "journal") { ready.push(r); continue; } if (locked) { this.held[r.id] = r; continue; } const s = isObj(r.body) ? r.body.sealed : null; if (!s) { ready.push({ ...r, salt: "" }); continue; }
      if (!this.host.salt()) { this.held[r.id] = r; continue; } try { ready.push({ ...r, body: await this.host.open(s as { iv: string; data: string }), salt: this.host.salt() }); } catch { this.held[r.id] = r; }
    }
    if (ready.length) {
      const d = this.host.data(), cur: Partial<Record<Key, Rows>> = {}, plain: [Key, string][] = [];
      for (const r of ready) { const k = r.kind as Key, all = (cur[k] ??= { ...split(k, d[k]) }), base = (this.base[k] ??= {}), was = base[r.id]; if (was && was.rev >= r.rev) continue; const mine = all[r.id] ?? null, before = was?.odd ? null : (was?.body ?? null), moved = !same(mine, before) && !(was?.odd && mine === null);
        const next = moved ? merge(before, mine, r.body, (this.meta.stamps[`${k}|${r.id}`] ?? "") > new Date(r.edited_at).toISOString()) : r.body; if (next === null || next === undefined) delete all[r.id]; else all[r.id] = next; base[r.id] = { rev: r.rev, body: r.body, ...(k === "journal" ? { salt: r.salt } : {}) } as Base; this.written.add(k); if (r.body !== null && same(next, r.body)) plain.push([k, r.id]); }
      const raw = Object.fromEntries(KEYS.map((k) => [k, cur[k] ? join(k, cur[k]!) : d[k]])), { data } = normalize(raw); for (const k of KEYS) if (!cur[k] && same(data[k], d[k])) (data as unknown as Raw)[k] = d[k];
      // The account's rows as this app reads them. One that cannot be read here stays in the account as it is.
      const read: Partial<Record<Key, Rows>> = {}; for (const [k, id] of plain) { const row = (read[k] ??= split(k, data[k]))[id], b = this.base[k]![id]!; if (row === undefined) b.odd = true; else b.body = row; }
      data.journal = oneEntryADay(data.journal); const keys = new Set<string>(); data.reports = data.reports.filter((r) => !keys.has(r.key) && keys.add(r.key)); this.host.adopt(data);
    }
    this.meta.cursor = Math.max(this.meta.cursor, ...rows.map((r) => r.rev));
  }
  private async applyVault(r: Row) {
    const v = r.body as Lock | null; this.base.vault!.lock = { rev: r.rev, body: v }; this.written.add("vault"); if ((v?.salt ?? "") === this.host.salt()) return;
    // The journal now opens with another passcode, or with none. What was written here and not sent yet waits until it can be put back.
    if (this.host.lock() !== "locked") { const base = this.base.journal ?? {}, mine = split("journal", this.host.data().journal), rest: Rows = {}; for (const id in mine) if (!same(mine[id], base[id]?.body)) rest[id] = mine[id]; if (Object.keys(rest).length) { this.aside = { ...this.aside, ...rest }; if (this.host.lock() === "" && v) await db.put("kv", { [this.k("aside")]: this.aside }); } }
    this.base.journal = {}; this.written.add("journal"); await this.host.setVault(v); if (!v) await this.back();
  }
  private async back() { if (!this.aside) return; const d = this.host.data(), rows = { ...split("journal", d.journal) }; for (const id in this.aside) rows[id] = rows[id] ? merge(null, this.aside[id], rows[id], false) : this.aside[id]; this.aside = null; this.host.adopt({ ...d, journal: oneEntryADay(Object.values(rows) as JournalEntry[]) }); await db.drop("kv", [this.k("aside")]); }
  /** The passcode was given on this device: rows that waited can be read now. */
  async unlocked() { await this.load(); await this.loadJournal(); this.base.journal ??= {}; const l = Object.values(this.held); this.held = {}; if (l.length) await this.apply(l); await this.back(); await this.keep(); }

  /** The first opening on a device: everything the account holds, or null when it is a new account. */
  async first(): Promise<number> { await this.load(); let n = 0; for (const l of [await this.all()]) { n = l.length; if (n) await this.apply(l); } await this.keep(); return n; }
  private async all() { const out: Row[] = []; for (let at = this.meta.cursor; ; ) { const l = await this.remote.pull(at); if (!l.length) return out; out.push(...l); at = l.at(-1)!.rev; if (l.length < 200) return out; } }

  private running: Promise<void> | null = null; private again = false;
  /** One round at a time; a call during a round asks for one more. */
  run(): Promise<void> { if (this.running) { this.again = true; return this.running; } return (this.running = (async () => { try { do { this.again = false; await this.alone(() => this.round()); } while (this.again && !this.stopped); } finally { this.running = null; } })()); }
  private alone = (fn: () => Promise<void>) => (typeof navigator !== "undefined" && navigator.locks ? (navigator.locks.request("planner2/" + this.host.space, fn) as Promise<void>) : fn());
  private async round() {
    // Another tab may have been here since; its notes are the newer ones.
    const m = await db.get<Meta>("kv", this.k("meta")); if (this.loaded && m && m.cursor > this.meta.cursor) { const s = this.meta.stamps; this.loaded = false; await this.load(); this.meta.stamps = { ...this.meta.stamps, ...s }; this.clean = {}; } await this.load();
    for (let turn = 0; turn < 6 && !this.stopped; turn++) {
      const came = await this.all(); if (this.stopped) return; if (came.length) { await this.apply(came); await this.keep(); } const list = await this.changes(); if (!list.length) break; await this.host.save(); const back: Row[] = [];
      for (let i = 0; i < list.length && !this.stopped; i += CHUNK) {
        const part = list.slice(i, i + CHUNK), salt = this.host.salt(), sealed: Change[] = []; for (const c of part) sealed.push(c.kind === "journal" && c.body && salt ? { ...c, body: { sealed: await this.host.seal(c.body) } } : c);
        const res = await this.remote.push(sealed); if (this.stopped) return; const sent = new Map(part.map((c) => [`${c.kind}|${c.id}`, c]));
        for (const a of res) { const c = sent.get(`${a.kind}|${a.id}`); if (!c) continue; if (a.conflict) { back.push({ kind: a.kind, id: a.id, rev: a.rev, body: a.body ?? null, edited_at: a.edited_at! }); continue; } (this.base[c.kind] ??= {})[c.id] = { rev: a.rev, body: c.body, ...(c.kind === "journal" ? { salt } : {}) } as Base; this.written.add(c.kind); if (this.meta.stamps[`${c.kind}|${c.id}`] === c.edited_at) delete this.meta.stamps[`${c.kind}|${c.id}`]; }
        await this.keep();
      }
      if (back.length) { const at = this.meta.cursor; await this.apply(back); this.meta.cursor = at; await this.keep(); }
    }
    await this.files();
  }
  private async files() {
    const list = this.host.data().attachments, want = this.host.salt() || "plain", ids = new Set(list.map((a) => a.id)); if (this.host.lock() === "locked") return; let moved = false;
    for (const a of list) { if (this.stopped) return; if (this.meta.sent[a.id] === want || this.refused.has(a.id + want)) continue; const f = await db.get<FileRow>("files", `${this.host.space}/${a.id}`); if (!f || !!f.iv !== (want !== "plain")) continue; try { await this.remote.upload(a.id, f); this.meta.sent[a.id] = want; moved = true; } catch (e) { if (!(e instanceof Refused)) throw e; this.refused.add(a.id + want); } }
    const gone = Object.keys(this.meta.sent).filter((id) => !ids.has(id)); if (gone.length) { await this.remote.remove(gone); for (const id of gone) delete this.meta.sent[id]; moved = true; } if (moved) await this.keep();
  }
  /** Files that the account will not take, for example because they are too large. */
  get left() { return this.refused.size; }
  fetch = (id: string) => this.remote.download(id);
}
/** The account answered and said no; trying the same again would not help. */
export class Refused extends Error {}
